<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Membership;
use App\Models\Payment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;

class NotificationController extends Controller
{
    public function index(): JsonResponse
    {
        $notifications = [];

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

        // Recent payments (last 7 days)
        $recentPayments = Payment::where('status', 'completed')
            ->where('payment_date', '>=', Carbon::today()->subDays(7))
            ->with('user:id,name')
            ->latest('payment_date')
            ->take(5)
            ->get();

        foreach ($recentPayments as $p) {
            $notifications[] = [
                'id'       => 'pay-' . $p->id,
                'type'     => 'payment',
                'title'    => 'Payment Received',
                'message'  => 'Payment of ₱' . number_format((float) $p->amount, 2) . ' received from ' . ($p->user->name ?? 'a member') . '.',
                'time'     => $p->payment_date->diffForHumans(),
                'color'    => 'green',
                'isNew'    => $p->payment_date->gte(Carbon::today()->subDay()),
                'category' => $p->payment_date->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
            ];
        }

        // Staff/Manager payment actions (approved/rejected) in the last 7 days — admin oversight
        try {
            $staffManagerActions = Payment::whereIn('status', [Payment::STATUS_APPROVED, Payment::STATUS_REJECTED])
                ->where('reviewed_at', '>=', Carbon::today()->subDays(7))
                ->whereIn('pay_to_role', ['staff', 'manager'])
                ->with(['user:id,name', 'reviewer:id,name,role'])
                ->latest('reviewed_at')
                ->take(10)
                ->get();

            foreach ($staffManagerActions as $p) {
                $actionLabel = $p->status === Payment::STATUS_APPROVED ? 'approved' : 'rejected';
                $reviewerRole = $p->reviewer->role ?? 'staff';
                $roleLabel = $reviewerRole === 'manager' ? 'Branch Manager' : 'Staff';
                $notifications[] = [
                    'id'       => 'staff-mgr-action-' . $p->id,
                    'type'     => 'payment',
                    'title'    => $roleLabel . ' ' . ucfirst($actionLabel) . ' Payment',
                    'message'  => ($p->reviewer->name ?? 'Someone') . " ({$roleLabel}) {$actionLabel} " . ($p->user->name ?? 'a member') . "'s payment of ₱" . number_format((float) $p->amount, 2) . '.',
                    'time'     => $p->reviewed_at->diffForHumans(),
                    'color'    => $p->status === Payment::STATUS_APPROVED ? 'green' : 'red',
                    'isNew'    => $p->reviewed_at->gte(Carbon::today()->subDay()),
                    'category' => $p->reviewed_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }
        } catch (\Exception $e) {
            // pay_to_role column may not exist yet — skip silently
        }

        // Pending payments assigned to staff/managers awaiting review
        try {
            $pendingStaffMgr = Payment::where('status', Payment::STATUS_PENDING_VERIFICATION)
                ->whereIn('pay_to_role', ['staff', 'manager'])
                ->with(['user:id,name', 'payToUser:id,name,role'])
                ->latest()
                ->take(5)
                ->get();

            foreach ($pendingStaffMgr as $p) {
                $assignedRole = $p->pay_to_role === 'manager' ? 'Branch Manager' : 'Staff';
                $notifications[] = [
                    'id'       => 'pending-assign-' . $p->id,
                    'type'     => 'payment',
                    'title'    => 'Payment Pending ' . $assignedRole . ' Review',
                    'message'  => ($p->user->name ?? 'A member') . "'s payment (₱" . number_format((float) $p->amount, 2) . ') is awaiting review by ' . ($p->payToUser->name ?? $assignedRole) . '.',
                    'time'     => $p->updated_at->diffForHumans(),
                    'color'    => 'orange',
                    'isNew'    => $p->updated_at->gte(Carbon::today()->subDay()),
                    'category' => $p->updated_at->gte(Carbon::today()->subDay()) ? 'new' : 'earlier',
                ];
            }
        } catch (\Exception $e) {
            // pay_to_role column may not exist yet — skip silently
        }

        return response()->json([
            'success' => true,
            'data'    => $notifications,
        ]);
    }
}
