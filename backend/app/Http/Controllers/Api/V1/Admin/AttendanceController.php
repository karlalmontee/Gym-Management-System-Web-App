<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function index(Request $request)
    {
        $query = Attendance::with(['user', 'branch'])
            ->orderByDesc('check_in_time');

        if ($request->filled('type')) {
            $type = strtolower($request->type);
            if ($type === 'staffs' || $type === 'staff') {
                $query->whereHas('user', fn($q) => $q->whereIn('role', ['staff', 'manager']));
            } else {
                $query->whereHas('user', fn($q) => $q->where('role', 'member'));
            }
        }

        if ($request->filled('branch_id')) {
            $query->where('branch_id', $request->branch_id);
        }

        if ($request->filled('date')) {
            $query->whereDate('check_in_time', $request->date);
        }

        $records = $query->paginate(50);

        $stats = [
            'total_checkins'    => Attendance::count(),
            'active_now'        => Attendance::whereNull('check_out_time')->count(),
            'expiring_soon'     => \App\Models\Membership::where('status', 'active')
                ->whereBetween('end_date', [now(), now()->addDays(7)])
                ->count(),
            'recently_expired'  => \App\Models\Membership::where('status', 'expired')
                ->where('end_date', '>=', now()->subDays(7))
                ->count(),
        ];

        return response()->json([
            'success' => true,
            'data'    => [
                'stats'   => $stats,
                'records' => $records,
            ],
        ]);
    }
}
