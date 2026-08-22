<?php

namespace App\Services;

use App\Models\Attendance;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;

class ReportService
{
    public function getAdminReport(): array
    {
        $liveEntries = Attendance::with(['user', 'branch'])
            ->whereNull('check_out_time')
            ->latest('check_in_time')
            ->take(20)
            ->get();

        $avgStayMinutes = Attendance::whereNotNull('check_out_time')
            ->whereDate('check_in_time', Carbon::today())
            ->get()
            ->avg(fn($a) => Carbon::parse($a->check_in_time)->diffInMinutes(Carbon::parse($a->check_out_time)));

        $peakHourRow = Attendance::selectRaw("HOUR(check_in_time) as hour, COUNT(*) as total")
            ->whereDate('check_in_time', Carbon::today())
            ->groupBy('hour')
            ->orderByDesc('total')
            ->first();

        $peakHour = $peakHourRow
            ? Carbon::createFromTime($peakHourRow->hour)->format('g:00 A')
            : 'N/A';

        $today = Carbon::today()->format('M d, Y');

        // Sales & Revenue stats
        $grossRevenue = (float) Payment::whereIn('status', ['completed', 'approved'])->sum('amount');
        $monthlyRevenue = (float) Payment::whereIn('status', ['completed', 'approved'])
            ->whereMonth('payment_date', Carbon::now()->month)
            ->whereYear('payment_date', Carbon::now()->year)
            ->sum('amount');

        // Top selling plan (most payments)
        $topPlanRow = Payment::whereIn('status', ['completed', 'approved'])
            ->selectRaw('plan_id, COUNT(*) as total, SUM(amount) as revenue')
            ->groupBy('plan_id')
            ->orderByDesc('total')
            ->first();
        $topPlan = $topPlanRow ? \App\Models\Plan::find($topPlanRow->plan_id) : null;
        $topPlanRevenue = $topPlanRow ? (float) $topPlanRow->revenue : 0;

        // Recent transactions (payments) with user and plan info
        $transactions = Payment::with(['user' => fn($q) => $q->withTrashed(), 'plan:id,name'])
            ->latest('payment_date')
            ->take(20)
            ->get()
            ->map(fn($p) => [
                'id'       => $p->id,
                'date'     => $p->payment_date ? Carbon::parse($p->payment_date)->format('M d, Y') : '-',
                'time'     => $p->created_at ? Carbon::parse($p->created_at)->format('g:i A') : '-',
                'product'  => $p->plan->name ?? 'Membership',
                'customer' => $p->user->name ?? '-',
                'profit'   => '₱' . number_format((float) $p->amount, 2),
                'status'   => $p->status === 'approved' ? 'Completed' : ucfirst(str_replace('_', ' ', $p->status)),
                'method'   => ucfirst($p->payment_method ?? 'Cash'),
            ])
            ->values()
            ->toArray();

        // Avg stay by plan — completed attendance records joined with membership/plan
        $avgStay = Membership::where('status', 'active')
            ->with('plan:id,name')
            ->get()
            ->groupBy('plan_id')
            ->map(function ($memberships, $planId) {
                $plan = $memberships->first()->plan;
                $userIds = $memberships->pluck('user_id');
                $avg = Attendance::whereIn('user_id', $userIds)
                    ->whereNotNull('check_out_time')
                    ->get()
                    ->avg(fn($a) => Carbon::parse($a->check_in_time)->diffInMinutes(Carbon::parse($a->check_out_time)));
                return [
                    'plan'    => $plan->name ?? 'Unknown',
                    'minutes' => $avg ? (int) round($avg) : 0,
                ];
            })
            ->values()
            ->sortByDesc('minutes')
            ->values()
            ->toArray();

        // Coaches / staff on duty
        $coaches = User::where('role', 'staff')
            ->take(5)
            ->get(['id', 'name'])
            ->map(fn($s) => [
                'id'           => $s->id,
                'name'         => $s->name,
                'availability' => 'Available',
            ])
            ->toArray();

        return [
            'total_members'      => User::where('role', 'member')->count(),
            'total_staff'        => User::where('role', 'staff')->count(),
            'active_memberships' => Membership::where('status', 'active')->count(),
            'expired_memberships'=> Membership::where('status', 'expired')->count(),
            'total_revenue'      => $grossRevenue,
            'monthly_revenue'    => $monthlyRevenue,
            'today_attendance'   => Attendance::whereDate('check_in_time', Carbon::today())->count(),
            'monthly_attendance' => Attendance::whereMonth('check_in_time', Carbon::now()->month)
                ->whereYear('check_in_time', Carbon::now()->year)
                ->count(),
            'live_entries' => $liveEntries,
            'ops_stats' => [
                'live_checkins'      => $liveEntries->count(),
                'avg_stay_minutes'   => $avgStayMinutes ? (int) round($avgStayMinutes) : 0,
                'peak_hour'          => $peakHour,
            ],
            'sales_stats' => [
                'gross_revenue'    => $grossRevenue,
                'monthly_revenue'  => $monthlyRevenue,
                'top_plan_name'    => $topPlan?->name ?? 'N/A',
                'top_plan_revenue' => $topPlanRevenue,
                'net_profit'       => $monthlyRevenue,
            ],
            'transactions' => $transactions,
            'avg_stay'     => $avgStay,
            'coaches'      => $coaches,
            'reports' => [
                ['id' => 1, 'name' => 'Attendance Report',          'description' => 'Daily, weekly, and monthly attendance summaries', 'date' => $today],
                ['id' => 2, 'name' => 'Expired Members Report',     'description' => 'List of members with expired memberships',        'date' => $today],
                ['id' => 3, 'name' => 'Employee Attendance Report', 'description' => 'Staff check-in and check-out records',            'date' => $today],
                ['id' => 4, 'name' => 'Revenue Report',             'description' => 'Monthly membership revenue breakdown',            'date' => $today],
                ['id' => 5, 'name' => 'Branch Performance',         'description' => 'Member activity and growth with the branch',      'date' => $today],
                ['id' => 6, 'name' => 'New Members Reports',        'description' => 'Newly registered members by period',              'date' => $today],
            ],
        ];
    }

    public function getStaffReport(?int $branchId = null): array
    {
        $memberQuery = User::where('role', 'member')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $membershipQuery = Membership::where('status', 'active')
            ->when($branchId, fn($q) => $q->whereHas('user', fn($u) => $u->where('branch_id', $branchId)));

        $attendanceQuery = Attendance::query()
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $paymentQuery = Payment::whereIn('status', ['completed', 'approved'])
            ->when($branchId, fn($q) => $q->whereHas('user', fn($u) => $u->where('branch_id', $branchId)));

        // Revenue stats
        $totalRevenue = (float) (clone $paymentQuery)->sum('amount');
        $monthlyRevenue = (float) (clone $paymentQuery)
            ->whereMonth('payment_date', Carbon::now()->month)
            ->whereYear('payment_date', Carbon::now()->year)
            ->sum('amount');

        // Top selling plan
        $topPlanRow = (clone $paymentQuery)
            ->selectRaw('plan_id, COUNT(*) as total, SUM(amount) as revenue')
            ->groupBy('plan_id')
            ->orderByDesc('total')
            ->first();
        $topPlan = $topPlanRow ? \App\Models\Plan::find($topPlanRow->plan_id) : null;

        // Recent transactions
        $transactions = Payment::with(['user' => fn($q) => $q->withTrashed(), 'plan:id,name'])
            ->whereIn('status', ['completed', 'approved', 'pending', 'pending_verification'])
            ->when($branchId, fn($q) => $q->whereHas('user', fn($u) => $u->where('branch_id', $branchId)))
            ->latest('payment_date')
            ->take(20)
            ->get()
            ->map(fn($p) => [
                'id'       => $p->id,
                'date'     => $p->payment_date ? Carbon::parse($p->payment_date)->format('M d, Y') : '-',
                'time'     => $p->created_at ? Carbon::parse($p->created_at)->format('g:i A') : '-',
                'product'  => $p->plan->name ?? 'Membership',
                'customer' => $p->user->name ?? '-',
                'profit'   => '₱' . number_format((float) $p->amount, 2),
                'status'   => $p->status === 'approved' ? 'Completed' : ucfirst(str_replace('_', ' ', $p->status)),
                'method'   => ucfirst($p->payment_method ?? 'Cash'),
            ])
            ->values()
            ->toArray();

        return [
            'total_members' => (clone $memberQuery)->count(),
            'active_memberships' => (clone $membershipQuery)->count(),
            'today_attendance' => (clone $attendanceQuery)->whereDate('check_in_time', Carbon::today())->count(),
            'monthly_attendance' => (clone $attendanceQuery)
                ->whereMonth('check_in_time', Carbon::now()->month)
                ->whereYear('check_in_time', Carbon::now()->year)
                ->count(),
            'total_revenue' => $totalRevenue,
            'monthly_revenue' => $monthlyRevenue,
            'sales_stats' => [
                'gross_revenue'    => $totalRevenue,
                'monthly_revenue'  => $monthlyRevenue,
                'top_plan_name'    => $topPlan?->name ?? 'N/A',
            ],
            'transactions' => $transactions,
        ];
    }
}
