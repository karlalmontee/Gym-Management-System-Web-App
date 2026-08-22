<?php

namespace App\Http\Controllers\Api\V1\Member;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\User;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PaymentController extends Controller
{
    /**
     * List member's payment history.
     */
    public function index(Request $request): JsonResponse
    {
        $payments = Payment::where('user_id', $request->user()->id)
            ->with(['plan:id,name,price,duration_in_days', 'payToUser:id,name,role'])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $payments,
        ]);
    }

    /**
     * Create a new payment request (member selects a plan).
     *
     * BUSINESS RULE: Only ONE pending payment allowed at a time.
     * If the member already has a pending payment for ANY plan, they must
     * cancel it first before selecting a different plan.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
        ]);

        $plan = Plan::findOrFail($validated['plan_id']);

        // Check if member has ANY pending payment (not just for this plan)
        $existingPending = Payment::where('user_id', $request->user()->id)
            ->whereIn('status', [Payment::STATUS_PENDING_PAYMENT, Payment::STATUS_PENDING_VERIFICATION])
            ->with('plan:id,name,price,duration_in_days')
            ->first();

        if ($existingPending) {
            $samePlan = $existingPending->plan_id === $plan->id;
            return response()->json([
                'success' => false,
                'message' => $samePlan
                    ? 'You already have a pending payment for this plan.'
                    : 'You already have a pending payment for "' . ($existingPending->plan->name ?? 'another plan') . '". Cancel it first to select a different plan.',
                'data' => $existingPending,
            ], 422);
        }

        $payment = Payment::create([
            'user_id' => $request->user()->id,
            'plan_id' => $plan->id,
            'amount' => $plan->price,
            'payment_date' => now()->toDateString(),
            'status' => Payment::STATUS_PENDING_PAYMENT,
            'payment_method' => 'cash',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Payment request created. Please pay at the counter and upload your receipt.',
            'data' => $payment->load('plan:id,name,price,duration_in_days'),
        ], 201);
    }

    /**
     * Cancel a pending payment so the member can select a different plan.
     * Only pending_payment status can be cancelled (not yet reviewed).
     */
    public function cancel(Request $request, Payment $payment): JsonResponse
    {
        if ($payment->user_id !== $request->user()->id) {
            return response()->json(['success' => false, 'message' => 'Unauthorized.'], 403);
        }

        if (!in_array($payment->status, [Payment::STATUS_PENDING_PAYMENT])) {
            return response()->json([
                'success' => false,
                'message' => 'Only payments awaiting receipt upload can be cancelled. Contact admin for help.',
            ], 422);
        }

        $payment->update(['status' => 'cancelled']);

        return response()->json([
            'success' => true,
            'message' => 'Payment cancelled. You can now select a different plan.',
        ]);
    }

    /**
     * Upload payment receipt.
     */
    public function uploadReceipt(Request $request, Payment $payment): JsonResponse
    {
        // Ensure the payment belongs to the authenticated member
        if ($payment->user_id !== $request->user()->id) {
            return response()->json(['success' => false, 'message' => 'Unauthorized.'], 403);
        }

        // Only allow upload for pending_payment or rejected payments
        if (!in_array($payment->status, [Payment::STATUS_PENDING_PAYMENT, Payment::STATUS_REJECTED])) {
            return response()->json([
                'success' => false,
                'message' => 'Receipt can only be uploaded for pending or rejected payments.',
            ], 422);
        }

        // Check if pay_to columns exist in the database
        $hasPayToColumns = \Schema::hasColumn('payments', 'pay_to_role');

        $validationRules = [
            'receipt' => ['required', 'file', 'mimes:jpeg,jpg,png,pdf', 'max:5120'],
            'payment_date' => ['sometimes', 'date'],
        ];

        // Only validate pay_to fields if the columns exist
        if ($hasPayToColumns) {
            $validationRules['pay_to_role'] = ['sometimes', 'string', 'in:manager,staff'];
            $validationRules['pay_to_user_id'] = ['sometimes', 'exists:users,id'];
        }

        $validated = $request->validate($validationRules);

        try {
            // Upload receipt file directly to public/receipts (works on shared hosting without symlinks)
            $file = $request->file('receipt');
            $fileName = 'receipt_' . $payment->id . '_' . time() . '.' . $file->getClientOriginalExtension();

            $destinationPath = public_path('receipts');

            // Create directory if it doesn't exist
            if (!is_dir($destinationPath)) {
                mkdir($destinationPath, 0755, true);
            }

            $file->move($destinationPath, $fileName);

            $receiptUrl = url('receipts/' . $fileName);

            $updateData = [
                'receipt_image' => $receiptUrl,
                'status' => Payment::STATUS_PENDING_VERIFICATION,
                'payment_date' => $validated['payment_date'] ?? $payment->payment_date,
                'admin_notes' => null, // Clear previous rejection notes
            ];

            // Only add pay_to fields if the columns exist in the database
            if ($hasPayToColumns) {
                if (isset($validated['pay_to_role'])) {
                    $updateData['pay_to_role'] = $validated['pay_to_role'];
                }
                if (isset($validated['pay_to_user_id'])) {
                    $updateData['pay_to_user_id'] = $validated['pay_to_user_id'];
                }
            }

            $payment->update($updateData);

            $payToLabel = ($validated['pay_to_role'] ?? '') === 'manager' ? 'branch manager' : 'staff';

            return response()->json([
                'success' => true,
                'message' => "Receipt uploaded successfully. Waiting for {$payToLabel} verification.",
                'data' => $payment->fresh()->load('plan:id,name,price,duration_in_days'),
            ]);
        } catch (\Exception $e) {
            \Log::error('Receipt upload failed', [
                'payment_id' => $payment->id,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Failed to upload receipt: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Get available plans for selection.
     */
    public function availablePlans(): JsonResponse
    {
        $plans = Plan::orderBy('price')->get();

        return response()->json([
            'success' => true,
            'data' => $plans,
        ]);
    }

    /**
     * Get staff and managers from the member's branch for pay-to selection.
     */
    public function getBranchPayees(Request $request): JsonResponse
    {
        $member = $request->user();
        $branchId = $member->branch_id;

        \Log::info('getBranchPayees called', [
            'member_id' => $member->id,
            'member_name' => $member->name,
            'branch_id' => $branchId,
        ]);

        if (!$branchId) {
            return response()->json([
                'success' => true,
                'data' => ['staff' => [], 'managers' => []],
                'debug' => 'Member has no branch_id assigned.',
            ]);
        }

        // SoftDeletes on User model already filters deleted_at IS NULL
        $staff = User::where('branch_id', $branchId)
            ->where('role', 'staff')
            ->select('id', 'name', 'email', 'avatar_url')
            ->get();

        $managers = User::where('branch_id', $branchId)
            ->where('role', 'manager')
            ->select('id', 'name', 'email', 'avatar_url')
            ->get();

        \Log::info('getBranchPayees result', [
            'branch_id' => $branchId,
            'staff_count' => $staff->count(),
            'manager_count' => $managers->count(),
        ]);

        return response()->json([
            'success' => true,
            'data' => [
                'staff' => $staff,
                'managers' => $managers,
            ],
        ]);
    }
}

