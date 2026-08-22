<?php

namespace App\Http\Controllers\Api\V1\Member;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Membership;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $activeMembership = $user->memberships()
            ->where('status', 'active')
            ->with('plan')
            ->first();

        // Weekly attendance — member's check-ins/check-outs per day for the last 7 days
        $weeklyAttendance = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = Carbon::now()->subDays($i);
            $dayLabel = $day->format('D');
            $checkIns = $user->attendance()
                ->whereDate('check_in_time', $day)
                ->count();
            $checkOuts = $user->attendance()
                ->whereDate('check_in_time', $day)
                ->whereNotNull('check_out_time')
                ->count();
            $weeklyAttendance[] = [
                'time' => $dayLabel,
                'timeIn' => $checkIns,
                'timeOut' => $checkOuts,
            ];
        }

        // Gym traffic — hourly visitor count at member's branch for today
        $branchId = $user->branch_id;
        $trafficQuery = Attendance::whereDate('check_in_time', Carbon::today());
        if ($branchId) {
            $trafficQuery->where('branch_id', $branchId);
        }
        $trafficRaw = $trafficQuery
            ->selectRaw("HOUR(check_in_time) as hour, COUNT(*) as visitors")
            ->groupBy('hour')
            ->orderBy('hour')
            ->get();

        $gymTraffic = [];
        foreach ($trafficRaw as $row) {
            $gymTraffic[] = [
                'time' => Carbon::createFromTime($row->hour)->format('gA'),
                'visitors' => $row->visitors,
            ];
        }

        $data = [
            'membership' => $activeMembership,
            'total_visits' => $user->attendance()->count(),
            'this_month_visits' => $user->attendance()
                ->whereMonth('check_in_time', Carbon::now()->month)
                ->whereYear('check_in_time', Carbon::now()->year)
                ->count(),
            'recent_attendance' => $user->attendance()
                ->with('branch:id,name')
                ->latest('check_in_time')
                ->take(5)
                ->get(),
            'weekly_attendance' => $weeklyAttendance,
            'gym_traffic' => $gymTraffic,
        ];

        return response()->json([
            'success' => true,
            'message' => 'Member dashboard data retrieved.',
            'data' => $data,
        ]);
    }
}
