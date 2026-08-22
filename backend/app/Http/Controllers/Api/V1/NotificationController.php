<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class NotificationController extends Controller
{
    public function index(): JsonResponse
    {
        $user = Auth::user();
        $notifications = [];

        if ($user->role === 'staff') {
            // Payments assigned to this staff member awaiting approval
            $pendingPayments = Payment::where('pay_to_role', 'staff')
                ->where('pay_to_user_id', $user->id)
                ->where('status', Payment::STATUS_PENDING_VERIFICATION)
                ->with(['user:id,name', 'plan:id,name'])
                ->latest()
                ->take(10)
                ->get();

            foreach ($pendingPayments as $p) {
                $notifications[] = [
                    'id'       => 'pay-review-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Payment Awaiting Your Approval',
                    'message'  => ($p->user->name ?? 'A member') . ' submitted a receipt for ' . ($p->plan->name ?? 'a plan') . ' (₱' . number_format((float) $p->amount, 2) . ').',
                    'time'     => $p->updated_at->diffForHumans(),
                    'color'    => 'blue',
                    'isNew'    => $p->updated_at->gte(Carbon::today()->subDay()),
                    'category' => $p->updated_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }
        }

        if ($user->role === 'manager') {
            // Payments assigned directly to this manager awaiting approval
            $managerPayments = Payment::where('pay_to_role', 'manager')
                ->where('pay_to_user_id', $user->id)
                ->where('status', Payment::STATUS_PENDING_VERIFICATION)
                ->with(['user:id,name', 'plan:id,name'])
                ->latest()
                ->take(10)
                ->get();

            foreach ($managerPayments as $p) {
                $notifications[] = [
                    'id'       => 'pay-review-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Payment Awaiting Your Approval',
                    'message'  => ($p->user->name ?? 'A member') . ' submitted a receipt for ' . ($p->plan->name ?? 'a plan') . ' (₱' . number_format((float) $p->amount, 2) . ').',
                    'time'     => $p->updated_at->diffForHumans(),
                    'color'    => 'blue',
                    'isNew'    => $p->updated_at->gte(Carbon::today()->subDay()),
                    'category' => $p->updated_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }

            // Member paid to a staff in this manager's branch — notify manager
            $staffPendingInBranch = Payment::where('pay_to_role', 'staff')
                ->where('status', Payment::STATUS_PENDING_VERIFICATION)
                ->whereHas('payToUser', fn($q) => $q->where('branch_id', $user->branch_id))
                ->with(['user:id,name', 'plan:id,name', 'payToUser:id,name'])
                ->latest()
                ->take(10)
                ->get();

            foreach ($staffPendingInBranch as $p) {
                $notifications[] = [
                    'id'       => 'staff-pending-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Member Paid to Staff',
                    'message'  => ($p->user->name ?? 'A member') . ' paid ₱' . number_format((float) $p->amount, 2) . ' to ' . ($p->payToUser->name ?? 'a staff member') . ' for ' . ($p->plan->name ?? 'a plan') . '.',
                    'time'     => $p->updated_at->diffForHumans(),
                    'color'    => 'orange',
                    'isNew'    => $p->updated_at->gte(Carbon::today()->subDay()),
                    'category' => $p->updated_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }

            // Staff approved/rejected payments in this manager's branch
            $staffActionsInBranch = Payment::where('pay_to_role', 'staff')
                ->whereIn('status', [Payment::STATUS_APPROVED, Payment::STATUS_REJECTED])
                ->where('reviewed_at', '>=', Carbon::today()->subDays(7))
                ->whereHas('payToUser', fn($q) => $q->where('branch_id', $user->branch_id))
                ->with(['user:id,name', 'reviewer:id,name'])
                ->latest('reviewed_at')
                ->take(10)
                ->get();

            foreach ($staffActionsInBranch as $p) {
                $actionLabel = $p->status === Payment::STATUS_APPROVED ? 'approved' : 'rejected';
                $notifications[] = [
                    'id'       => 'staff-action-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Staff ' . ucfirst($actionLabel) . ' Payment',
                    'message'  => ($p->reviewer->name ?? 'A staff member') . " {$actionLabel} " . ($p->user->name ?? 'a member') . "'s payment of ₱" . number_format((float) $p->amount, 2) . '.',
                    'time'     => $p->reviewed_at->diffForHumans(),
                    'color'    => $p->status === Payment::STATUS_APPROVED ? 'green' : 'red',
                    'isNew'    => $p->reviewed_at->gte(Carbon::today()->subDay()),
                    'category' => $p->reviewed_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }
        }

        if ($user->role === 'admin' || $user->role === 'staff') {
            // Memberships expiring within 14 days
            $expiringSoon = Membership::where('status', 'active')
                ->whereBetween('end_date', [Carbon::today(), Carbon::today()->addDays(14)])
                ->with('user:id,name')
                ->orderBy('end_date')
                ->get();

            foreach ($expiringSoon as $m) {
                $daysLeft = Carbon::today()->diffInDays(Carbon::parse($m->end_date));
                $notifications[] = [
                    'id'       => 'exp-' . $m->id,
                    'type'     => 'alert',
                    'title'    => 'Membership Expiring Soon',
                    'message'  => ($m->user->name ?? 'A member') . "'s membership expires in {$daysLeft} days.",
                    'time'     => $m->end_date->diffForHumans(),
                    'color'    => 'orange',
                    'isNew'    => $daysLeft <= 7,
                    'category' => $daysLeft <= 7 ? 'new' : 'earlier',
                ];
            }

            // Recently expired memberships (last 30 days)
            $recentlyExpired = Membership::where('status', 'expired')
                ->where('end_date', '>=', Carbon::today()->subDays(30))
                ->with('user:id,name')
                ->orderByDesc('end_date')
                ->take(5)
                ->get();

            foreach ($recentlyExpired as $m) {
                $notifications[] = [
                    'id'       => 'expired-' . $m->id,
                    'type'     => 'alert',
                    'title'    => 'Membership Expired',
                    'message'  => ($m->user->name ?? 'A member') . "'s membership has expired as of " . $m->end_date->format('M d, Y') . '.',
                    'time'     => $m->end_date->diffForHumans(),
                    'color'    => 'red',
                    'isNew'    => $m->end_date->gte(Carbon::today()->subDays(3)),
                    'category' => $m->end_date->gte(Carbon::today()->subDays(3)) ? 'new' : 'earlier',
                ];
            }

            // New member registrations (last 7 days)
            $newMembers = User::where('role', 'member')
                ->where('created_at', '>=', Carbon::today()->subDays(7))
                ->latest()
                ->take(5)
                ->get(['id', 'name', 'created_at']);

            foreach ($newMembers as $u) {
                $notifications[] = [
                    'id'       => 'new-' . $u->id,
                    'type'     => 'member',
                    'title'    => 'New Member Registration',
                    'message'  => $u->name . ' has registered.',
                    'time'     => $u->created_at->diffForHumans(),
                    'color'    => 'blue',
                    'isNew'    => $u->created_at->gte(Carbon::today()->subDay()),
                    'category' => $u->created_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }
        }

        // Staff notifications: manager approved/rejected payments in this branch — notify all branch staff
        if ($user->role === 'staff') {
            $managerActionsInBranch = Payment::where('pay_to_role', 'manager')
                ->whereIn('status', [Payment::STATUS_APPROVED, Payment::STATUS_REJECTED])
                ->where('reviewed_at', '>=', Carbon::today()->subDays(7))
                ->whereHas('payToUser', fn($q) => $q->where('branch_id', $user->branch_id))
                ->with(['user:id,name', 'reviewer:id,name'])
                ->latest('reviewed_at')
                ->take(10)
                ->get();

            foreach ($managerActionsInBranch as $p) {
                $actionLabel = $p->status === Payment::STATUS_APPROVED ? 'approved' : 'rejected';
                $notifications[] = [
                    'id'       => 'mgr-action-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Branch Manager ' . ucfirst($actionLabel) . ' Payment',
                    'message'  => ($p->reviewer->name ?? 'Branch Manager') . " {$actionLabel} " . ($p->user->name ?? 'a member') . "'s payment of ₱" . number_format((float) $p->amount, 2) . '.',
                    'time'     => $p->reviewed_at->diffForHumans(),
                    'color'    => $p->status === Payment::STATUS_APPROVED ? 'green' : 'red',
                    'isNew'    => $p->reviewed_at->gte(Carbon::today()->subDay()),
                    'category' => $p->reviewed_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }
        }

        if ($user->role === 'member') {
            // Member's own membership status
            $membership = Membership::where('user_id', $user->id)
                ->latest('end_date')
                ->first();

            if ($membership) {
                if ($membership->status === 'expired') {
                    $notifications[] = [
                        'id'       => 'my-exp-' . $membership->id,
                        'type'     => 'alert',
                        'title'    => 'Membership Expired',
                        'message'  => 'Your membership expired on ' . $membership->end_date->format('M d, Y') . '. Please renew.',
                        'time'     => $membership->end_date->diffForHumans(),
                        'color'    => 'red',
                        'isNew'    => true,
                        'category' => 'new',
                    ];
                } elseif ($membership->status === 'active' && $membership->end_date->lte(Carbon::today()->addDays(14))) {
                    $daysLeft = Carbon::today()->diffInDays(Carbon::parse($membership->end_date));
                    $notifications[] = [
                        'id'       => 'my-expiring-' . $membership->id,
                        'type'     => 'alert',
                        'title'    => 'Membership Expiring Soon',
                        'message'  => "Your membership expires in {$daysLeft} days. Renew now.",
                        'time'     => $membership->end_date->diffForHumans(),
                        'color'    => 'orange',
                        'isNew'    => true,
                        'category' => 'new',
                    ];
                }
            }

            // Member's approved payments (last 30 days)
            $approvedPayments = Payment::where('user_id', $user->id)
                ->where('status', Payment::STATUS_APPROVED)
                ->where('reviewed_at', '>=', Carbon::today()->subDays(30))
                ->with(['reviewer:id,name', 'plan:id,name'])
                ->latest('reviewed_at')
                ->take(5)
                ->get();

            foreach ($approvedPayments as $p) {
                $notifications[] = [
                    'id'       => 'my-approved-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Payment Approved',
                    'message'  => 'Your payment of ₱' . number_format((float) $p->amount, 2) . ' for ' . ($p->plan->name ?? 'a plan') . ' was approved by ' . ($p->reviewer->name ?? 'reviewer') . '. Membership activated!',
                    'time'     => $p->reviewed_at->diffForHumans(),
                    'color'    => 'green',
                    'isNew'    => $p->reviewed_at->gte(Carbon::today()->subDay()),
                    'category' => $p->reviewed_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }

            // Member's rejected payments (last 30 days)
            $rejectedPayments = Payment::where('user_id', $user->id)
                ->where('status', Payment::STATUS_REJECTED)
                ->where('reviewed_at', '>=', Carbon::today()->subDays(30))
                ->with(['reviewer:id,name', 'plan:id,name'])
                ->latest('reviewed_at')
                ->take(5)
                ->get();

            foreach ($rejectedPayments as $p) {
                $notifications[] = [
                    'id'       => 'my-rejected-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Payment Rejected',
                    'message'  => 'Your payment of ₱' . number_format((float) $p->amount, 2) . ' for ' . ($p->plan->name ?? 'a plan') . ' was rejected' . ($p->admin_notes ? ': ' . $p->admin_notes : '.') . ' Please re-upload.',
                    'time'     => $p->reviewed_at->diffForHumans(),
                    'color'    => 'red',
                    'isNew'    => $p->reviewed_at->gte(Carbon::today()->subDay()),
                    'category' => $p->reviewed_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }
        }

        return response()->json([
            'success' => true,
            'data'    => $notifications,
        ]);
    }
}
