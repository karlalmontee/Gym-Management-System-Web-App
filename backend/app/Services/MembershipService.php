<?php

namespace App\Services;

use App\Models\Membership;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\User;
use Carbon\Carbon;

class MembershipService
{
    public function assignPlan(User $user, Plan $plan): Membership
    {
        // Expire any active memberships
        $user->memberships()->where('status', 'active')->update(['status' => 'expired']);

        $startDate = Carbon::now();
        $endDate = $startDate->copy()->addDays($plan->duration_in_days);

        $membership = Membership::create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'status' => 'active',
        ]);

        // Create payment record
        Payment::create([
            'user_id' => $user->id,
            'plan_id' => $plan->id,
            'amount' => $plan->price,
            'payment_date' => $startDate,
            'status' => 'completed',
        ]);

        return $membership;
    }

    public function getActiveMembership(User $user): ?Membership
    {
        return $user->memberships()
            ->where('status', 'active')
            ->where('end_date', '>=', Carbon::now())
            ->with('plan')
            ->first();
    }

    public function checkAndExpireMemberships(): int
    {
        return Membership::where('status', 'active')
            ->where('end_date', '<', Carbon::now())
            ->update(['status' => 'expired']);
    }
}
