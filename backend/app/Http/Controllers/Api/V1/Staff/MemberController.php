<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\GoogleDriveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MemberController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $branchId = $request->user()->branch_id;

        $members = User::where('role', 'member')
            ->with(['activeMembership.plan', 'branch'])
            ->where('branch_id', $branchId)
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'message' => 'Members retrieved successfully.',
            'data' => $members,
        ]);
    }

    public function show(User $member): JsonResponse
    {
        $member->load(['activeMembership.plan', 'branch', 'attendance' => function ($q) {
            $q->latest()->limit(20);
        }]);

        return response()->json([
            'success' => true,
            'data' => $member,
        ]);
    }

    public function store(Request $request, GoogleDriveService $driveService): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['password', 'phone', 'gender', 'date_of_birth', 'address', 'branch_id', 'plan_id']);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->whereNull('deleted_at')],
            'password' => ['nullable', 'string', 'min:8'],
            'phone' => ['nullable', 'string', 'max:20'],
            'gender' => ['nullable', 'string', 'max:10'],
            'date_of_birth' => ['nullable', 'date'],
            'address' => ['nullable', 'string', 'max:500'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'plan_id' => ['nullable', 'exists:plans,id'],
            'photo' => ['nullable', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ]);

        $branchId = $request->user()->branch_id;

        $userData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'] ?? 'password123',
            'role' => 'member',
            'phone' => $validated['phone'] ?? null,
            'gender' => $validated['gender'] ?? null,
            'date_of_birth' => $validated['date_of_birth'] ?? null,
            'address' => $validated['address'] ?? null,
            'branch_id' => $branchId ?? ($validated['branch_id'] ?? null),
        ];

        if ($request->hasFile('photo')) {
            $file = $request->file('photo');
            $fileName = 'member_' . time() . '.' . $file->getClientOriginalExtension();
            try {
                $result = $driveService->uploadFile($file, $fileName);
                $userData['avatar_url'] = $result['url'];
            } catch (\Exception $e) {
                $path = $file->storeAs('profile-images', $fileName, 'public');
                $userData['avatar_url'] = url('storage/' . $path);
            }
        }

        $user = User::create($userData);

        if (!empty($validated['plan_id'])) {
            $plan = \App\Models\Plan::find($validated['plan_id']);
            if ($plan) {
                $user->memberships()->create([
                    'plan_id' => $plan->id,
                    'start_date' => now(),
                    'end_date' => now()->addDays($plan->duration_in_days ?? 30),
                    'status' => 'active',
                ]);
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Member created successfully.',
            'data' => $user->load(['activeMembership.plan', 'branch']),
        ], 201);
    }

    public function update(Request $request, User $member, GoogleDriveService $driveService): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['phone', 'gender', 'date_of_birth', 'address', 'plan_id']);

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->ignore($member->id)->whereNull('deleted_at')],
            'phone' => ['nullable', 'string', 'max:20'],
            'gender' => ['nullable', 'string', 'max:10'],
            'date_of_birth' => ['nullable', 'date'],
            'address' => ['nullable', 'string', 'max:500'],
            'plan_id' => ['nullable', 'exists:plans,id'],
            'photo' => ['nullable', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ]);

        if ($request->hasFile('photo')) {
            $file = $request->file('photo');
            $fileName = 'member_' . $member->id . '_' . time() . '.' . $file->getClientOriginalExtension();
            try {
                $result = $driveService->uploadFile($file, $fileName);
                $validated['avatar_url'] = $result['url'];
            } catch (\Exception $e) {
                $path = $file->storeAs('profile-images', $fileName, 'public');
                $validated['avatar_url'] = url('storage/' . $path);
            }
        }

        // Handle plan assignment (update or create membership)
        if (array_key_exists('plan_id', $validated) && $validated['plan_id']) {
            $plan = \App\Models\Plan::find($validated['plan_id']);
            if ($plan) {
                $currentMembership = $member->activeMembership;
                if ($currentMembership && $currentMembership->plan_id != $plan->id) {
                    $currentMembership->update(['status' => 'expired']);
                }
                if (!$currentMembership || $currentMembership->plan_id != $plan->id) {
                    $member->memberships()->create([
                        'plan_id' => $plan->id,
                        'start_date' => now(),
                        'end_date' => now()->addDays($plan->duration_in_days ?? 30),
                        'status' => 'active',
                    ]);
                }
            }
        }

        unset($validated['photo'], $validated['plan_id']);

        $member->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Member updated successfully.',
            'data' => $member->fresh()->load(['activeMembership.plan', 'branch']),
        ]);
    }

    public function destroy(User $member): JsonResponse
    {
        $member->delete();

        return response()->json([
            'success' => true,
            'message' => 'Member deleted successfully.',
        ]);
    }
}
