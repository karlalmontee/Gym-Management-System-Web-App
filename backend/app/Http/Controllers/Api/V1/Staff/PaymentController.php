<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    /**
     * Check if pay_to columns exist in the payments table.
     */
    private function hasPayToColumns(): bool
    {
        return \Schema::hasColumn('payments', 'pay_to_role');
    }

    /**
     * Apply scope: show only payments relevant to this staff/manager.
     *
     * When pay_to columns EXIST:
     *   Staff  → payments where pay_to_role=staff AND pay_to_user_id=self
     *   Manager → payments assigned to them OR staff payments in same branch
     *
     * When pay_to columns DON'T EXIST (migration not run yet):
     *   Staff/Manager → all payments from members in the same branch
     */
    private function applyUserScope($query, $user)
    {
        $branchId = $user->branch_id;

        if ($this->hasPayToColumns()) {
            if ($user->role === 'staff') {
                $query->where('pay_to_role', 'staff')
                      ->where('pay_to_user_id', $user->id);
            } elseif ($user->role === 'manager') {
                $query->where(function ($q) use ($user, $branchId) {
                    $q->where(function ($sub) use ($user) {
                        $sub->where('pay_to_role', 'manager')
                            ->where('pay_to_user_id', $user->id);
                    })
                    ->orWhere(function ($sub) use ($branchId) {
                        $sub->where('pay_to_role', 'staff')
                            ->whereHas('payToUser', function ($uq) use ($branchId) {
                                $uq->where('branch_id', $branchId);
                            });
                    });
                });
            }
        } else {
            // Fallback: show payments from members in the same branch
            if ($branchId) {
                $query->whereHas('user', function ($q) use ($branchId) {
                    $q->where('branch_id', $branchId);
                });
            }
        }

        return $query;
    }

    /**
     * List payments assigned to the current staff/manager.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Payment::with([
            'user' => fn($q) => $q->withTrashed(),
            'plan',
            'reviewer:id,name',
        ])->latest();

        // Conditionally eager load payToUser if the column exists
        if ($this->hasPayToColumns()) {
            $query->with('payToUser:id,name,email');
        }

        $this->applyUserScope($query, $user);

        // Filter by status
        if ($request->filled('status')) {
            $status = $request->status;
            if ($status === 'pending_verification') {
                $query->whereIn('status', [
                    Payment::STATUS_PENDING_PAYMENT,
                    Payment::STATUS_PENDING_VERIFICATION,
                ]);
            } else {
                $query->where('status', $status);
            }
        }

        // Filter by member search
        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $payments = $query->paginate($request->per_page ?? 50);

        // Stats scoped to what this user can see
        $statsQuery = Payment::query();
        $this->applyUserScope($statsQuery, $user);

        $stats = [
            'total' => (clone $statsQuery)->count(),
            'pending_verification' => (clone $statsQuery)->whereIn('status', [
                Payment::STATUS_PENDING_PAYMENT,
                Payment::STATUS_PENDING_VERIFICATION,
            ])->count(),
            'approved' => (clone $statsQuery)->where('status', Payment::STATUS_APPROVED)->count(),
            'rejected' => (clone $statsQuery)->where('status', Payment::STATUS_REJECTED)->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'payments' => $payments,
                'stats' => $stats,
            ],
        ]);
    }

    /**
     * View a single payment.
     */
    public function show(Payment $payment): JsonResponse
    {
        $eagerLoads = [
            'user' => fn($q) => $q->withTrashed(),
            'plan',
            'reviewer:id,name',
        ];

        if ($this->hasPayToColumns()) {
            $eagerLoads['payToUser'] = fn($q) => $q->select('id', 'name', 'email');
        }

        $payment->load($eagerLoads);

        return response()->json([
            'success' => true,
            'data' => $payment,
        ]);
    }

    /**
     * Approve a payment → activate membership.
     */
    public function approve(Request $request, Payment $payment): JsonResponse
    {
        $user = $request->user();

        if (!in_array($payment->status, [Payment::STATUS_PENDING_PAYMENT, Payment::STATUS_PENDING_VERIFICATION])) {
            return response()->json([
                'success' => false,
                'message' => 'Only pending payments can be approved.',
            ], 422);
        }

        // Authorization check
        if ($this->hasPayToColumns()) {
            if ($user->role === 'staff' && ($payment->pay_to_role !== 'staff' || $payment->pay_to_user_id !== $user->id)) {
                return response()->json(['success' => false, 'message' => 'You can only approve payments assigned to you.'], 403);
            }

            if ($user->role === 'manager') {
                $isAssignedToMe = $payment->pay_to_role === 'manager' && $payment->pay_to_user_id === $user->id;
                $isStaffInMyBranch = $payment->pay_to_role === 'staff' && $payment->payToUser && $payment->payToUser->branch_id === $user->branch_id;
                if (!$isAssignedToMe && !$isStaffInMyBranch) {
                    return response()->json(['success' => false, 'message' => 'Unauthorized.'], 403);
                }
            }
        } else {
            // Fallback: only allow if the member is in the same branch
            $memberBranchId = $payment->user?->branch_id;
            if ($memberBranchId !== $user->branch_id) {
                return response()->json(['success' => false, 'message' => 'You can only manage payments from members in your branch.'], 403);
            }
        }

        $updateData = [
            'status' => Payment::STATUS_APPROVED,
            'admin_notes' => $request->notes ?? null,
        ];

        // Only set reviewed_by/reviewed_at if columns exist
        if (\Schema::hasColumn('payments', 'reviewed_by')) {
            $updateData['reviewed_by'] = $user->id;
            $updateData['reviewed_at'] = now();
        }

        $payment->update($updateData);

        // Expire existing active membership
        Membership::where('user_id', $payment->user_id)
            ->where('status', 'active')
            ->update(['status' => 'expired']);

        // Create new active membership
        $plan = $payment->plan;
        Membership::create([
            'user_id' => $payment->user_id,
            'plan_id' => $plan->id,
            'start_date' => now()->toDateString(),
            'end_date' => now()->addDays($plan->duration_in_days ?? 30)->toDateString(),
            'status' => 'active',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment approved and membership activated.',
            'data' => $payment->fresh()->load(['user' => fn($q) => $q->withTrashed(), 'plan', 'reviewer:id,name']),
        ]);
    }

    /**
     * Reject a payment.
     */
    public function reject(Request $request, Payment $payment): JsonResponse
    {
        $user = $request->user();

        if (!in_array($payment->status, [Payment::STATUS_PENDING_PAYMENT, Payment::STATUS_PENDING_VERIFICATION])) {
            return response()->json([
                'success' => false,
                'message' => 'Only pending payments can be rejected.',
            ], 422);
        }

        // Authorization check
        if ($this->hasPayToColumns()) {
            if ($user->role === 'staff' && ($payment->pay_to_role !== 'staff' || $payment->pay_to_user_id !== $user->id)) {
                return response()->json(['success' => false, 'message' => 'You can only reject payments assigned to you.'], 403);
            }

            if ($user->role === 'manager') {
                $isAssignedToMe = $payment->pay_to_role === 'manager' && $payment->pay_to_user_id === $user->id;
                $isStaffInMyBranch = $payment->pay_to_role === 'staff' && $payment->payToUser && $payment->payToUser->branch_id === $user->branch_id;
                if (!$isAssignedToMe && !$isStaffInMyBranch) {
                    return response()->json(['success' => false, 'message' => 'Unauthorized.'], 403);
                }
            }
        } else {
            $memberBranchId = $payment->user?->branch_id;
            if ($memberBranchId !== $user->branch_id) {
                return response()->json(['success' => false, 'message' => 'You can only manage payments from members in your branch.'], 403);
            }
        }

        $validated = $request->validate([
            'notes' => ['required', 'string', 'max:500'],
        ]);

        $updateData = [
            'status' => Payment::STATUS_REJECTED,
            'admin_notes' => $validated['notes'],
        ];

        if (\Schema::hasColumn('payments', 'reviewed_by')) {
            $updateData['reviewed_by'] = $user->id;
            $updateData['reviewed_at'] = now();
        }

        $payment->update($updateData);

        return response()->json([
            'success' => true,
            'message' => 'Payment rejected.',
            'data' => $payment->fresh()->load(['user' => fn($q) => $q->withTrashed(), 'plan', 'reviewer:id,name']),
        ]);
    }
}
