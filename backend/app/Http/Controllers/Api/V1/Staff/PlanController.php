<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlanController extends Controller
{
    public function index(): JsonResponse
    {
        $user = auth()->user();
        $branchId = $user->branch_id;

        $plans = Plan::with('branch:id,name')
            ->withCount('memberships')
            ->where(function ($q) use ($branchId, $user) {
            // Show approved plans for staff's branch (or global plans)
            $q->where(function ($approved) use ($branchId) {
                    $approved->where('approval_status', 'approved')
                        ->where(function ($branch) use ($branchId) {
                    $branch->whereNull('branch_id');
                    if ($branchId) {
                        $branch->orWhere('branch_id', $branchId);
                    }
                }
                );
            }
            );
            // Also show the staff's own pending/rejected plans
            $q->orWhere(function ($own) use ($user) {
                    $own->where('created_by', $user->id)
                        ->whereIn('approval_status', ['pending', 'rejected']);
                }
                );
            })
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Plans retrieved successfully.',
            'data' => $plans,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'duration_in_days' => 'required|integer|min:1',
            'description' => 'nullable|string',
            'features' => 'nullable|array',
            'plan_type' => 'nullable|string',
            'branch_id' => 'nullable|integer|exists:branches,id',
        ]);

        $user = auth()->user();
        $validated['created_by'] = $user->id;
        $validated['approval_status'] = 'pending';
        // Staff can only create plans for their own branch
        if ($user->role === 'staff' && $user->branch_id) {
            $validated['branch_id'] = $user->branch_id;
        }

        $plan = Plan::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Plan submitted for manager approval.',
            'data' => $plan,
        ], 201);
    }

    public function pending(): JsonResponse
    {
        $user = auth()->user();

        $query = Plan::with(['branch:id,name', 'creator:id,name,email'])
            ->where('approval_status', 'pending');

        // Managers and admins see ALL pending plans
        // Staff only see pending plans for their own branch
        if ($user->role === 'staff') {
            $branchId = $user->branch_id;
            $query->where(function ($q) use ($branchId) {
                $q->whereNull('branch_id');
                if ($branchId) {
                    $q->orWhere('branch_id', $branchId);
                }
            });
        }

        $plans = $query->orderBy('created_at', 'desc')->get();

        return response()->json([
            'success' => true,
            'data' => $plans,
        ]);
    }

    public function approve(Plan $plan): JsonResponse
    {
        $user = auth()->user();

        if (!in_array($user->role, ['manager', 'admin'])) {
            return response()->json(['success' => false, 'message' => 'Only managers can approve plans.'], 403);
        }

        // Branch check: only if manager has a branch AND plan has a branch AND they differ
        if ($user->role === 'manager' && $user->branch_id && $plan->branch_id) {
            if ((int)$plan->branch_id != (int)$user->branch_id) {
                return response()->json(['success' => false, 'message' => 'You can only approve plans from your own branch.'], 403);
            }
        }

        $plan->update(['approval_status' => 'approved']);

        return response()->json([
            'success' => true,
            'message' => 'Plan approved successfully.',
            'data' => $plan,
        ]);
    }

    public function reject(Plan $plan): JsonResponse
    {
        $user = auth()->user();

        if (!in_array($user->role, ['manager', 'admin'])) {
            return response()->json(['success' => false, 'message' => 'Only managers can reject plans.'], 403);
        }

        // Branch check: only if manager has a branch AND plan has a branch AND they differ
        if ($user->role === 'manager' && $user->branch_id && $plan->branch_id) {
            if ((int)$plan->branch_id != (int)$user->branch_id) {
                return response()->json(['success' => false, 'message' => 'You can only reject plans from your own branch.'], 403);
            }
        }

        $plan->update(['approval_status' => 'rejected']);


        return response()->json([
            'success' => true,
            'message' => 'Plan rejected.',
            'data' => $plan,
        ]);
    }

    public function update(Request $request, Plan $plan): JsonResponse
    {
        $user = auth()->user();

        // Staff can only edit their own pending plans
        if ($user->role === 'staff') {
            if ($plan->created_by !== $user->id || $plan->approval_status !== 'pending') {
                return response()->json(['success' => false, 'message' => 'You can only edit your own pending plans.'], 403);
            }
        }

        // Managers can only edit plans from their own branch
        if ($user->role === 'manager' && $user->branch_id) {
            if ($plan->branch_id !== null && (int)$plan->branch_id !== (int)$user->branch_id) {
                return response()->json(['success' => false, 'message' => 'You can only edit plans from your own branch.'], 403);
            }
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'price' => 'sometimes|numeric|min:0',
            'duration_in_days' => 'sometimes|integer|min:1',
            'description' => 'nullable|string',
            'features' => 'nullable|array',
            'plan_type' => 'nullable|string',
            'branch_id' => 'nullable|integer|exists:branches,id',
        ]);

        $plan->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Plan updated successfully.',
            'data' => $plan->fresh(),
        ]);
    }

    public function destroy(Plan $plan): JsonResponse
    {
        $user = auth()->user();

        // Staff can only delete their own pending plans
        if ($user->role === 'staff') {
            if ($plan->created_by !== $user->id || $plan->approval_status !== 'pending') {
                return response()->json(['success' => false, 'message' => 'You can only delete your own pending plans.'], 403);
            }
        }

        // Managers can only delete plans from their own branch
        if ($user->role === 'manager' && $user->branch_id) {
            if ($plan->branch_id !== null && (int)$plan->branch_id !== (int)$user->branch_id) {
                return response()->json(['success' => false, 'message' => 'You can only delete plans from your own branch.'], 403);
            }
        }

        $plan->delete();

        return response()->json([
            'success' => true,
            'message' => 'Plan deleted successfully.',
        ]);
    }
}
