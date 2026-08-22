<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlanController extends Controller
{
    public function index(): JsonResponse
    {
        $plans = Plan::with('branch:id,name')->withCount('memberships')->get();

        return response()->json([
            'success' => true,
            'message' => 'Plans retrieved successfully.',
            'data' => $plans,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['description']);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'duration_in_days' => ['required', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'features' => ['nullable', 'array'],
            'features.*' => ['string'],
            'plan_type' => ['nullable', 'string', 'max:50'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
        ]);

        $plan = Plan::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Plan created successfully.',
            'data' => $plan,
        ], 201);
    }

    public function update(Request $request, Plan $plan): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['description']);

        $validated = $request->validate([
            'name'             => ['sometimes', 'string', 'max:255'],
            'price'            => ['sometimes', 'numeric', 'min:0'],
            'duration_in_days' => ['sometimes', 'integer', 'min:1'],
            'description'      => ['nullable', 'string'],
            'features'         => ['nullable', 'array'],
            'features.*'       => ['string'],
            'plan_type'        => ['nullable', 'string', 'max:50'],
            'branch_id'        => ['nullable', 'integer', 'exists:branches,id'],
        ]);

        $plan->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Plan updated successfully.',
            'data'    => $plan->fresh()->load('branch:id,name')->loadCount('memberships'),
        ]);
    }

    public function destroy(Plan $plan): JsonResponse
    {
        $plan->delete();

        return response()->json(['success' => true, 'message' => 'Plan deleted successfully.']);
    }
}
