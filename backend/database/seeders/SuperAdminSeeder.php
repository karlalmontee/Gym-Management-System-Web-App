<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        // Use withTrashed() to find soft-deleted users too,
        // preventing unique constraint violations on the email column
        $user = User::withTrashed()
            ->where('email', 'superadmin@gymflow.com')
            ->first();

        if ($user) {
            // Restore if soft-deleted
            if ($user->trashed()) {
                $user->restore();
            }

            // Pass plain-text password — the User model's 'hashed' cast
            // (see User::casts()) will hash it exactly once via bcrypt.
            // DO NOT wrap with Hash::make() here or the password will be
            // double-hashed and login will always fail with 401.
            $user->update([
                'name' => 'Super Admin',
                'password' => 'Superadmin12345',
                'role' => 'superadmin',
            ]);
        } else {
            User::create([
                'name' => 'Super Admin',
                'email' => 'superadmin@gymflow.com',
                'password' => 'Superadmin12345',
                'role' => 'superadmin',
            ]);
        }
    }
}
