<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        // Check for existing admin by email, including soft-deleted
        $admin = User::withTrashed()
            ->where('email', 'admin@gymflow.com')
            ->first();

        if ($admin) {
            // Restore if soft-deleted
            if ($admin->trashed()) {
                $admin->restore();
            }
            // Admin already exists, don't overwrite their password
            return;
        }

        // Also skip if any other admin exists
        if (User::where('role', 'admin')->exists()) {
            return;
        }

        User::create([
            'name' => 'Admin',
            'email' => 'admin@gymflow.com',
            'password' => Hash::make('Benzpogi12345'),
            'role' => 'admin',
        ]);
    }
}
