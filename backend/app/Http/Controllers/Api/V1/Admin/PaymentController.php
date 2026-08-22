<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Membership;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    /**
     * List all payments with filtering.
     */
    public function index(Request $request): JsonResponse
    {
        $hasPayToColumns = \Schema::hasColumn('payments', 'pay_to_role');

        $eagerLoads = [
            'user' => fn($q) => $q->withTrashed(),
            'plan',
            'reviewer:id,name',
        ];
        if ($hasPayToColumns) {
            $eagerLoads['payToUser'] = fn($q) => $q->select('id', 'name', 'email', 'role');
        }

        $query = Payment::with($eagerLoads)->latest();

        // Filter by status
        if ($request->filled('status')) {
            $status = $request->status;
            // "Pending Review" filter should include both pending states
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

        // Stats
        $stats = [
            'total' => Payment::count(),
            'pending_verification' => Payment::whereIn('status', [
                Payment::STATUS_PENDING_PAYMENT,
                Payment::STATUS_PENDING_VERIFICATION,
            ])->count(),
            'approved' => Payment::where('status', Payment::STATUS_APPROVED)->count(),
            'rejected' => Payment::where('status', Payment::STATUS_REJECTED)->count(),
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
     * View a single payment with full details.
     */
    public function show(Payment $payment): JsonResponse
    {
        $eagerLoads = [
            'user' => fn($q) => $q->withTrashed(),
            'plan',
            'reviewer:id,name',
        ];
        if (\Schema::hasColumn('payments', 'pay_to_role')) {
            $eagerLoads['payToUser'] = fn($q) => $q->select('id', 'name', 'email', 'role');
        }
        $payment->load($eagerLoads);

        return response()->json([
            'success' => true,
            'data' => $payment,
        ]);
    }

    /**
     * Approve a payment → activate membership.
     * Admin can approve both pending_payment (cash verified at counter) and pending_verification.
     */
    public function approve(Request $request, Payment $payment): JsonResponse
    {
        if (!in_array($payment->status, [Payment::STATUS_PENDING_PAYMENT, Payment::STATUS_PENDING_VERIFICATION])) {
            return response()->json([
                'success' => false,
                'message' => 'Only pending payments can be approved.',
            ], 422);
        }

        $updateData = [
            'status' => Payment::STATUS_APPROVED,
            'admin_notes' => $request->notes ?? null,
        ];
        if (\Schema::hasColumn('payments', 'reviewed_by')) {
            $updateData['reviewed_by'] = $request->user()->id;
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
     * Admin can reject both pending_payment and pending_verification.
     */
    public function reject(Request $request, Payment $payment): JsonResponse
    {
        if (!in_array($payment->status, [Payment::STATUS_PENDING_PAYMENT, Payment::STATUS_PENDING_VERIFICATION])) {
            return response()->json([
                'success' => false,
                'message' => 'Only pending payments can be rejected.',
            ], 422);
        }

        $validated = $request->validate([
            'notes' => ['required', 'string', 'max:500'],
        ]);

        $updateData = [
            'status' => Payment::STATUS_REJECTED,
            'admin_notes' => $validated['notes'],
        ];
        if (\Schema::hasColumn('payments', 'reviewed_by')) {
            $updateData['reviewed_by'] = $request->user()->id;
            $updateData['reviewed_at'] = now();
        }
        $payment->update($updateData);

        return response()->json([
            'success' => true,
            'message' => 'Payment rejected.',
            'data' => $payment->fresh()->load(['user' => fn($q) => $q->withTrashed(), 'plan', 'reviewer:id,name']),
        ]);
    }

    /**
     * Delete a payment record (cleanup for deleted users or stale records).
     */
    public function destroy(Payment $payment): JsonResponse
    {
        $payment->delete();

        return response()->json([
            'success' => true,
            'message' => 'Payment record deleted.',
        ]);
    }
}
