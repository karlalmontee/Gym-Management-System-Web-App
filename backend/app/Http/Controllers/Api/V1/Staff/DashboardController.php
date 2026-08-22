<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $branchId = $request->user()->branch_id;

        // Base queries scoped to the staff's branch (if assigned)
        $memberQuery = User::where('role', 'member')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $attendanceQuery = Attendance::query()
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $membershipQuery = Membership::where('status', 'active')
            ->when($branchId, fn($q) => $q->whereHas('user', fn($u) => $u->where('branch_id', $branchId)));

        $paymentQuery = Payment::whereIn('status', ['completed', 'approved'])
            ->when($branchId, fn($q) => $q->whereHas('user', fn($u) => $u->where('branch_id', $branchId)));

        // Member growth — last 6 months cumulative (branch-scoped)
        $memberGrowth = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = Carbon::now()->subMonths($i);
            $memberGrowth[] = [
                'month' => $month->format('M'),
                'members' => (clone $memberQuery)
                    ->whereYear('created_at', $month->year)
                    ->whereMonth('created_at', $month->month)
                    ->count(),
            ];
        }
        $baseCount = (clone $memberQuery)
            ->where('created_at', '<', Carbon::now()->subMonths(5)->startOfMonth())
            ->count();
        $running = $baseCount;
        foreach ($memberGrowth as &$point) {
            $running += $point['members'];
            $point['members'] = $running;
        }
        unset($point);

        // Peak hours — today (branch-scoped)
        $peakHours = (clone $attendanceQuery)
            ->selectRaw("HOUR(check_in_time) as hour, COUNT(*) as visitors")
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

        // Revenue — last 4 weeks (branch-scoped)
        $revenueWeekly = [];
        for ($i = 3; $i >= 0; $i--) {
            $start = Carbon::now()->subWeeks($i)->startOfWeek();
            $end   = Carbon::now()->subWeeks($i)->endOfWeek();
            $revenueWeekly[] = [
                'week'    => 'Week ' . (4 - $i),
                'revenue' => (float) (clone $paymentQuery)
                    ->whereBetween('payment_date', [$start, $end])
                    ->sum('amount'),
            ];
        }

        $data = [
            'total_members' => (clone $memberQuery)->count(),
            'active_memberships' => (clone $membershipQuery)->count(),
            'today_attendance' => (clone $attendanceQuery)->whereDate('check_in_time', Carbon::today())->count(),
            'monthly_revenue' => (float) (clone $paymentQuery)
                ->whereMonth('payment_date', Carbon::now()->month)
                ->whereYear('payment_date', Carbon::now()->year)
                ->sum('amount'),
            'new_this_month' => (clone $memberQuery)
                ->whereMonth('created_at', Carbon::now()->month)
                ->whereYear('created_at', Carbon::now()->year)
                ->count(),
            'recent_checkins' => (clone $attendanceQuery)
                ->with('user:id,name,email')
                ->latest('check_in_time')
                ->take(10)
                ->get(),
            'recent_members' => (clone $memberQuery)
                ->with(['activeMembership.plan'])
                ->latest()
                ->take(5)
                ->get(['id', 'name', 'email', 'created_at', 'branch_id']),
            'member_growth'  => $memberGrowth,
            'peak_hours'     => $peakHours,
            'revenue_weekly' => $revenueWeekly,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Staff dashboard data retrieved.',
            'data' => $data,
        ]);
    }
}
