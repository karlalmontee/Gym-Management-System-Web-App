<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $branchId = $request->user()->branch_id;

        $query = Attendance::with(['user:id,name,email,role,branch_id', 'branch:id,name'])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        if ($request->filled('type')) {
            $role = strtolower($request->type);
            if ($role === 'members') $role = 'member';
            if ($role === 'staffs') $role = 'staff';
            $query->whereHas('user', fn($q) => $q->where('role', $role));
        }

        $records = $query->latest('check_in_time')->paginate($request->per_page ?? 50);

        $stats = [
            'total_checkins' => Attendance::when($branchId, fn($q) => $q->where('branch_id', $branchId))->count(),
            'active_now' => Attendance::when($branchId, fn($q) => $q->where('branch_id', $branchId))->whereNull('check_out_time')->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'stats' => $stats,
                'records' => $records,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'branch_id' => ['required', 'exists:branches,id'],
            'check_in_time' => ['required', 'date'],
            'check_out_time' => ['nullable', 'date', 'after:check_in_time'],
        ]);

        // Prevent duplicate check-in if user already has an active attendance
        $activeAttendance = Attendance::where('user_id', $validated['user_id'])
            ->whereNull('check_out_time')
            ->first();

        if ($activeAttendance) {
            return response()->json([
                'success' => false,
                'message' => 'You are already clocked in. Please clock out first before clocking in again.',
            ], 422);
        }

        $attendance = Attendance::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Attendance recorded successfully.',
            'data' => $attendance->load(['user:id,name,email,role', 'branch:id,name']),
        ], 201);
    }

    public function checkout(Request $request, Attendance $attendance): JsonResponse
    {
        $branchId = $request->user()->branch_id;

        if ($branchId && $attendance->branch_id !== $branchId) {
            return response()->json(['success' => false, 'message' => 'Unauthorized.'], 403);
        }

        if ($attendance->check_out_time) {
            return response()->json(['success' => false, 'message' => 'Already checked out.'], 422);
        }

        $attendance->update([
            'check_out_time' => $request->check_out_time ?? now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Check-out recorded successfully.',
            'data' => $attendance->fresh()->load(['user:id,name,email,role', 'branch:id,name']),
        ]);
    }
}
