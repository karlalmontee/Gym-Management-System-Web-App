<?php

namespace App\Http\Controllers\Api\V1\Member;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MembershipController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $memberships = $request->user()
            ->memberships()
            ->with('plan')
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Membership history retrieved successfully.',
            'data' => $memberships,
        ]);
    }
}
