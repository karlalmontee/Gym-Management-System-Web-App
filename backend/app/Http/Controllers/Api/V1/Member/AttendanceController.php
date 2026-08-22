<?php

namespace App\Http\Controllers\Api\V1\Member;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $attendance = $request->user()
            ->attendance()
            ->with('branch:id,name')
            ->latest('check_in_time')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'message' => 'Attendance history retrieved successfully.',
            'data' => $attendance,
        ]);
    }

    public function checkin(Request $request): JsonResponse
    {
        $user = $request->user();

        // Prevent duplicate check-in if already checked in
        $active = $user->attendance()->whereNull('check_out_time')->first();
        if ($active) {
            return response()->json([
                'success' => false,
                'message' => 'You are already checked in.',
            ], 422);
        }

        $attendance = Attendance::create([
            'user_id' => $user->id,
            'branch_id' => $user->branch_id,
            'check_in_time' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Time In recorded successfully.',
            'data' => $attendance->load('branch:id,name'),
        ], 201);
    }

    public function checkout(Request $request): JsonResponse
    {
        $user = $request->user();

        $active = $user->attendance()->whereNull('check_out_time')->latest('check_in_time')->first();
        if (!$active) {
            return response()->json([
                'success' => false,
                'message' => 'No active check-in found.',
            ], 422);
        }

        $active->update([
            'check_out_time' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Time Out recorded successfully.',
            'data' => $active->fresh()->load('branch:id,name'),
        ]);
    }
}
