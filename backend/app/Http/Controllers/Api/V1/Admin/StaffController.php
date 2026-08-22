<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Services\AuthService;
use App\Services\GoogleDriveService;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class StaffController extends Controller
{
    public function __construct(
        private AuthService $authService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $staff = User::whereIn('role', ['staff', 'manager'])
            ->with(['branch', 'attendance' => function ($q) {
                $q->latest('check_in_time')->limit(20);
            }])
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
            'message' => 'Staff retrieved successfully.',
            'data' => $staff,
        ]);
    }

    public function store(Request $request, GoogleDriveService $driveService): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['phone', 'branch_id', 'role']);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->whereNull('deleted_at')],
            'password' => ['required', 'string', 'min:8'],
            'phone' => ['nullable', 'string', 'max:20'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'role' => ['nullable', 'string', 'in:staff,manager'],
            'photo' => ['nullable', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ]);

        $role = $validated['role'] ?? 'staff';
        unset($validated['role']);
        $validated['_role'] = $role;

        if ($request->hasFile('photo')) {
            $file = $request->file('photo');
            $fileName = 'staff_' . time() . '.' . $file->getClientOriginalExtension();
            
            try {
                $result = $driveService->uploadFile($file, $fileName);
                $validated['avatar_url'] = $result['url'];
            } catch (\Exception $e) {
                \Log::warning('Google Drive upload failed for staff, falling back to local storage', [
                    'error' => $e->getMessage(),
                ]);
                $path = $file->storeAs('profile-images', $fileName, 'public');
                $validated['avatar_url'] = url('storage/' . $path);
            }
        }
        unset($validated['photo']);

        $staff = $this->authService->createStaff($validated);

        ActivityLog::log($request->user()->id, 'staff_created', 'Created staff account: ' . $validated['name'], 'Users', 'green');

        return response()->json([
            'success' => true,
            'message' => 'Staff account created successfully.',
            'data' => $staff->load('branch'),
        ], 201);
    }

    public function update(Request $request, User $staff, GoogleDriveService $driveService): JsonResponse
    {
        if (!in_array($staff->role, ['staff', 'manager'])) {
            return response()->json(['success' => false, 'message' => 'User is not a staff member.'], 422);
        }

        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['phone', 'branch_id', 'role']);

        $validated = $request->validate([
            'name'      => ['sometimes', 'string', 'max:255'],
            'email'     => ['sometimes', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->ignore($staff->id)->whereNull('deleted_at')],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'phone'     => ['nullable', 'string', 'max:20'],
            'role'      => ['nullable', 'string', 'in:staff,manager'],
            'photo'     => ['nullable', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ]);

        if ($request->hasFile('photo')) {
            $file = $request->file('photo');
            $fileName = 'staff_' . $staff->id . '_' . time() . '.' . $file->getClientOriginalExtension();
            
            try {
                $result = $driveService->uploadFile($file, $fileName);
                $validated['avatar_url'] = $result['url'];
            } catch (\Exception $e) {
                \Log::warning('Google Drive upload failed for staff, falling back to local storage', [
                    'error' => $e->getMessage(),
                ]);
                $path = $file->storeAs('profile-images', $fileName, 'public');
                $validated['avatar_url'] = url('storage/' . $path);
            }
        }
        unset($validated['photo']);

        $staff->update($validated);

        ActivityLog::log($request->user()->id, 'staff_updated', 'Updated staff: ' . $staff->name, 'PenLine', 'blue');

        return response()->json([
            'success' => true,
            'message' => 'Staff updated successfully.',
            'data'    => $staff->fresh()->load('branch'),
        ]);
    }

    public function destroy(User $staff): JsonResponse
    {
        if (!in_array($staff->role, ['staff', 'manager'])) {
            return response()->json(['success' => false, 'message' => 'User is not a staff member.'], 422);
        }

        ActivityLog::log(request()->user()->id, 'staff_deleted', 'Deleted staff: ' . $staff->name, 'Trash2', 'red');

        $staff->delete();

        return response()->json(['success' => true, 'message' => 'Staff deleted successfully.']);
    }
}
