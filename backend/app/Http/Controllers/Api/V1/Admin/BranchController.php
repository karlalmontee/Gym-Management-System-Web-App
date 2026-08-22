<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Branch;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class BranchController extends Controller
{
    public function index(): JsonResponse
    {
        $branches = Branch::withCount('staff', 'members')
            ->with('manager:id,name,email,phone,branch_id')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Branches retrieved successfully.',
            'data' => $branches,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['capacity', 'gym_type']);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'capacity' => ['nullable', 'integer', 'min:1'],
            'gym_type' => ['nullable', 'string', 'in:full,studio'],
        ]);

        // The DB column 'location' is NOT NULL, so default to empty string
        $validated['location'] = $validated['location'] ?? '';

        $branch = Branch::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Branch created successfully.',
            'data' => $branch->load('manager:id,name,email,phone,branch_id'),
        ], 201);
    }

    public function update(Request $request, Branch $branch): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['phone', 'status', 'manager_id']);

        $validated = $request->validate([
            'name'       => ['sometimes', 'string', 'max:255'],
            'location'   => ['sometimes', 'nullable', 'string', 'max:255'],
            'phone'      => ['nullable', 'string', 'max:20'],
            'status'     => ['nullable', 'string', 'in:active,inactive,maintenance'],
            'capacity'   => ['sometimes', 'nullable', 'integer', 'min:1'],
            'gym_type'   => ['sometimes', 'nullable', 'string', 'in:full,studio'],
            'manager_id' => ['sometimes', 'nullable', 'exists:users,id'],
        ]);

        // Handle manager assignment
        if (array_key_exists('manager_id', $validated)) {
            $newManagerId = $validated['manager_id'];
            unset($validated['manager_id']);

            // Remove current manager from this branch (set their branch_id to null)
            \App\Models\User::where('branch_id', $branch->id)
                ->where('role', 'manager')
                ->update(['branch_id' => null]);

            // Assign the new manager to this branch
            if ($newManagerId) {
                \App\Models\User::where('id', $newManagerId)->update([
                    'branch_id' => $branch->id,
                    'role' => 'manager',
                ]);
            }
        }

        // The DB column 'location' is NOT NULL, so default to empty string
        if (array_key_exists('location', $validated) && $validated['location'] === null) {
            $validated['location'] = '';
        }

        $branch->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Branch updated successfully.',
            'data'    => Branch::withCount('staff', 'members')->with('manager:id,name,email,phone,branch_id')->find($branch->id),
        ]);
    }

    public function destroy(Branch $branch): JsonResponse
    {
        $branch->delete();

        return response()->json(['success' => true, 'message' => 'Branch deleted successfully.']);
    }

    /**
     * Get dashboard data for a specific branch.
     */
    public function dashboard(Branch $branch): JsonResponse
    {
        $branchId = $branch->id;

        // Member growth for this branch — last 6 months
        $memberGrowth = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = Carbon::now()->subMonths($i);
            $memberGrowth[] = [
                'month' => $month->format('M'),
                'members' => User::where('role', 'member')
                    ->where('branch_id', $branchId)
                    ->whereYear('created_at', $month->year)
                    ->whereMonth('created_at', $month->month)
                    ->count(),
            ];
        }
        $running = 0;
        $baseCount = User::where('role', 'member')
            ->where('branch_id', $branchId)
            ->where('created_at', '<', Carbon::now()->subMonths(5)->startOfMonth())
            ->count();
        $running = $baseCount;
        foreach ($memberGrowth as &$point) {
            $running += $point['members'];
            $point['members'] = $running;
        }
        unset($point);

        // Peak hours for this branch — today
        $memberIds = User::where('branch_id', $branchId)->pluck('id');
        $peakHours = Attendance::selectRaw("HOUR(check_in_time) as hour, COUNT(*) as visitors")
            ->whereIn('user_id', $memberIds)
            ->whereDate('check_in_time', Carbon::today())
            ->groupBy('hour')
            ->orderBy('hour')
            ->get()
            ->map(fn($r) => [
                'hour' => Carbon::createFromTime($r->hour)->format('gA'),
                'visitors' => $r->visitors,
            ])
            ->values()
            ->toArray();

        // Revenue for this branch — last 4 weeks
        $revenueWeekly = [];
        for ($i = 3; $i >= 0; $i--) {
            $start = Carbon::now()->subWeeks($i)->startOfWeek();
            $end   = Carbon::now()->subWeeks($i)->endOfWeek();
            $revenueWeekly[] = [
                'week'    => 'Week ' . (4 - $i),
                'revenue' => (float) Payment::whereIn('status', ['completed', 'approved'])
                    ->whereIn('user_id', $memberIds)
                    ->whereBetween('payment_date', [$start, $end])
                    ->sum('amount'),
            ];
        }

        // Recent members for this branch
        $recentMembers = User::where('role', 'member')
            ->where('branch_id', $branchId)
            ->with(['activeMembership.plan'])
            ->latest()
            ->take(5)
            ->get(['id', 'name', 'email', 'created_at', 'branch_id', 'avatar_url']);

        $data = [
            'branch' => Branch::withCount('staff', 'members')
                ->with('manager:id,name,email,phone,branch_id')
                ->find($branchId),
            'total_members'      => User::where('role', 'member')->where('branch_id', $branchId)->count(),
            'total_staff'        => User::whereIn('role', ['staff', 'manager'])->where('branch_id', $branchId)->count(),
            'active_memberships' => Membership::whereHas('user', fn($q) => $q->where('branch_id', $branchId))
                ->where('status', 'active')->count(),
            'expired_memberships'=> Membership::whereHas('user', fn($q) => $q->where('branch_id', $branchId))
                ->where('status', 'expired')->count(),
            'total_revenue'      => (float) Payment::whereIn('status', ['completed', 'approved'])
                ->whereIn('user_id', $memberIds)->sum('amount'),
            'monthly_revenue'    => (float) Payment::whereIn('status', ['completed', 'approved'])
                ->whereIn('user_id', $memberIds)
                ->whereMonth('payment_date', Carbon::now()->month)
                ->whereYear('payment_date', Carbon::now()->year)
                ->sum('amount'),
            'today_attendance'   => Attendance::whereIn('user_id', $memberIds)
                ->whereDate('check_in_time', Carbon::today())->count(),
            'recent_members'     => $recentMembers,
            'member_growth'      => $memberGrowth,
            'peak_hours'         => $peakHours,
            'revenue_weekly'     => $revenueWeekly,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Branch dashboard data retrieved.',
            'data'    => $data,
        ]);
    }
}
