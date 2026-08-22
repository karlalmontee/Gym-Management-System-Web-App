<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ArchivedController extends Controller
{
    /**
     * List all soft-deleted (archived) users with days remaining before auto-purge.
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::onlyTrashed()
            ->with('branch:id,name')
            ->select('id', 'name', 'email', 'role', 'branch_id', 'phone', 'avatar_url', 'deleted_at', 'created_at');

        // Search filter
        if ($request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        // Role filter
        if ($request->role && in_array($request->role, ['member', 'staff', 'manager'])) {
            $query->where('role', $request->role);
        }

        // Sort by duration (days remaining before permanent deletion)
        $sortDirection = $request->sort === 'longest' ? 'asc' : 'desc';
        $query->orderBy('deleted_at', $sortDirection);

        $archived = $query->paginate($request->per_page ?? 15);

        // Add computed fields
        $archived->getCollection()->transform(function ($user) {
            $deletedAt = Carbon::parse($user->deleted_at);
            $purgeDate = $deletedAt->copy()->addDays(30);
            $daysRemaining = max(0, (int) Carbon::now()->diffInDays($purgeDate, false));

            $user->days_remaining = $daysRemaining;
            $user->purge_date = $purgeDate->format('Y-m-d');
            $user->deleted_ago = $deletedAt->diffForHumans();
            return $user;
        });

        return response()->json([
            'success' => true,
            'message' => 'Archived users retrieved successfully.',
            'data' => $archived,
        ]);
    }

    /**
     * Restore a soft-deleted user.
     */
    public function restore(int $id): JsonResponse
    {
        $user = User::onlyTrashed()->find($id);

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Archived user not found.',
            ], 404);
        }

        DB::beginTransaction();
        try {
            $user->restore();
            DB::commit();

            return response()->json([
                'success' => true,
                'message' => "User \"{$user->name}\" has been restored successfully.",
                'data' => $user->load('branch:id,name'),
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to restore user.',
            ], 500);
        }
    }

    /**
     * Permanently delete a soft-deleted user.
     */
    public function forceDelete(int $id): JsonResponse
    {
        $user = User::onlyTrashed()->find($id);

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Archived user not found.',
            ], 404);
        }

        $userName = $user->name;

        DB::beginTransaction();
        try {
            $user->forceDelete();
            DB::commit();

            return response()->json([
                'success' => true,
                'message' => "User \"{$userName}\" has been permanently deleted.",
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'success' => false,
                'message' => 'Failed to permanently delete user.',
            ], 500);
        }
    }

    /**
     * Get summary stats for the archived section.
     */
    public function stats(): JsonResponse
    {
        $totalArchived = User::onlyTrashed()->count();
        $archivedMembers = User::onlyTrashed()->where('role', 'member')->count();
        $archivedStaff = User::onlyTrashed()->whereIn('role', ['staff', 'manager'])->count();

        // Users expiring within 7 days
        $expiringSoon = User::onlyTrashed()
            ->where('deleted_at', '<=', Carbon::now()->subDays(23))
            ->count();

        return response()->json([
            'success' => true,
            'data' => [
                'total' => $totalArchived,
                'members' => $archivedMembers,
                'staff' => $archivedStaff,
                'expiring_soon' => $expiringSoon,
            ],
        ]);
    }
}
