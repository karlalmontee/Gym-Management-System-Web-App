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

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        // Member growth — count of members registered each month for the last 6 months
        $memberGrowth = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = Carbon::now()->subMonths($i);
            $memberGrowth[] = [
                'month' => $month->format('M'),
                'members' => User::where('role', 'member')
                    ->whereYear('created_at', $month->year)
                    ->whereMonth('created_at', $month->month)
                    ->count(),
            ];
        }
        // Make cumulative so the chart shows growth over time
        $running = 0;
        $baseCount = User::where('role', 'member')
            ->where('created_at', '<', Carbon::now()->subMonths(5)->startOfMonth())
            ->count();
        $running = $baseCount;
        foreach ($memberGrowth as &$point) {
            $running += $point['members'];
            $point['members'] = $running;
        }
        unset($point);

        // Peak hours — attendance check-ins grouped by hour for today
        $peakHours = Attendance::selectRaw("HOUR(check_in_time) as hour, COUNT(*) as visitors")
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

        // If no data today, return empty array (frontend will show static fallback)
        // Revenue — last 4 weeks
        $revenueWeekly = [];
        for ($i = 3; $i >= 0; $i--) {
            $start = Carbon::now()->subWeeks($i)->startOfWeek();
            $end   = Carbon::now()->subWeeks($i)->endOfWeek();
            $revenueWeekly[] = [
                'week'    => 'Week ' . (4 - $i),
                'revenue' => (float) Payment::whereIn('status', ['completed', 'approved'])
                    ->whereBetween('payment_date', [$start, $end])
                    ->sum('amount'),
            ];
        }

        $data = [
            'total_members'     => User::where('role', 'member')->count(),
            'total_staff'       => User::where('role', 'staff')->count(),
            'total_branches'    => Branch::count(),
            'active_memberships'=> Membership::where('status', 'active')->count(),
            'expired_memberships'=> Membership::where('status', 'expired')->count(),
            'total_revenue'     => Payment::whereIn('status', ['completed', 'approved'])->sum('amount'),
            'monthly_revenue'   => Payment::whereIn('status', ['completed', 'approved'])
                ->whereMonth('payment_date', Carbon::now()->month)
                ->whereYear('payment_date', Carbon::now()->year)
                ->sum('amount'),
            'today_attendance'  => Attendance::whereDate('check_in_time', Carbon::today())->count(),
            'recent_members'    => User::where('role', 'member')
                ->with(['activeMembership.plan', 'branch:id,name'])
                ->latest()
                ->take(5)
                ->get(['id', 'name', 'email', 'created_at', 'branch_id']),
            'member_growth'     => $memberGrowth,
            'peak_hours'        => $peakHours,
            'revenue_weekly'    => $revenueWeekly,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Admin dashboard data retrieved.',
            'data'    => $data,
        ]);
    }
}
