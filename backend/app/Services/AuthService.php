<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Hash;

class AuthService
{
    public function register(array $data): User
    {
        return User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => 'member',
            'branch_id' => $data['branch_id'] ?? null,
            'phone' => $data['phone'] ?? null,
        ]);
    }

    public function login(array $credentials): ?array
    {
        // Verify credentials manually instead of using Auth::attempt().
        // Auth::attempt() relies on the session-based 'web' guard, but
        // statefulApi() was removed from the middleware stack (no session
        // support on API routes). Without sessions, Auth::attempt() fails
        // on production. Manual Hash::check() keeps login fully stateless.
        $user = User::where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return null;
        }

        // Revoke all previous tokens for this user to prevent token accumulation
        // and ensure only one active session per user at a time
        $user->tokens()->delete();

        $token = $user->createToken('auth-token')->plainTextToken;

        return [
            'user' => $user,
            'token' => $token,
        ];
    }

    public function logout(User $user): void
    {
        $user->currentAccessToken()->delete();
    }

    public function createStaff(array $data): User
    {
        return User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => $data['_role'] ?? 'staff',
            'branch_id' => $data['branch_id'] ?? null,
            'phone' => $data['phone'] ?? null,
            'avatar_url' => $data['avatar_url'] ?? null,
        ]);
    }

    public function createSuperAdmin(array $data): User
    {
        return User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => 'superadmin',
            'phone' => $data['phone'] ?? null,
            'avatar_url' => $data['avatar_url'] ?? null,
        ]);
    }
}
