<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Models\ActivityLog;
use App\Services\AuthService;
use App\Services\GoogleAuthService;
use App\Services\FirebaseAuthService;
use App\Services\GoogleDriveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class AuthController extends Controller
{
    public function __construct(
        private AuthService $authService
    ) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $key = 'login:' . $request->ip();

        if (RateLimiter::tooManyAttempts($key, 5)) {
            $seconds = RateLimiter::availableIn($key);
            return response()->json([
                'success' => false,
                'message' => "Too many login attempts. Please try again in {$seconds} seconds.",
            ], 429);
        }

        $result = $this->authService->login($request->validated());

        if (!$result) {
            RateLimiter::hit($key, 60);
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials.',
            ], 401);
        }

        RateLimiter::clear($key);

        // Log login activity for superadmin users
        $loggedInUser = $result['user'];
        if ($loggedInUser->role === 'superadmin') {
            ActivityLog::log($loggedInUser->id, 'superadmin_login', $loggedInUser->name . ' logged into the system', 'LogIn', 'blue');
        }

        return response()->json([
            'success' => true,
            'message' => 'Login successful.',
            'data' => [
                'user' => $result['user'],
                'token' => $result['token'],
            ],
        ]);
    }

    public function register(RegisterRequest $request): JsonResponse
    {
        $user = $this->authService->register($request->validated());
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Registration successful.',
            'data' => [
                'user' => $user,
                'token' => $token,
            ],
        ], 201);
    }

    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
            'data' => null,
        ]);
    }

    public function user(Request $request): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'User retrieved successfully.',
            'data' => $request->user()->load('branch'),
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'address' => ['sometimes', 'nullable', 'string', 'max:500'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:20'],
            'branch_id' => ['sometimes', 'nullable', 'integer', 'exists:branches,id'],
        ]);

        $request->user()->update($validated);

        ActivityLog::log($request->user()->id, 'profile_update', 'Updated profile information', 'PenLine', 'blue');

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully.',
            'data' => $request->user()->fresh()->load('branch'),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();

        if (!\Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Current password is incorrect.',
            ], 422);
        }

        $user->update(['password' => \Hash::make($validated['new_password'])]);

        ActivityLog::log($user->id, 'password_change', 'Changed account password', 'Lock', 'orange');

        return response()->json([
            'success' => true,
            'message' => 'Password changed successfully.',
        ]);
    }

    public function googleLogin(Request $request, GoogleAuthService $googleAuth): JsonResponse
    {
        $request->validate([
            'id_token' => ['required', 'string'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
        ]);

        $googleUser = $googleAuth->verifyIdToken($request->id_token);

        if (!$googleUser) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid Google token. Please try again.',
            ], 401);
        }

        $user = $googleAuth->findOrCreateMember($googleUser, $request->branch_id);
        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Google login successful.',
            'data' => [
                'user' => $user->load('branch'),
                'token' => $token,
            ],
        ]);
    }

    /**
     * Unified social login via Firebase Authentication.
     * Supports Google and Facebook sign-in.
     *
     * mode=login  → only sign in existing users (from Login page)
     * mode=register → create account if not found (from Sign Up page)
     */
    public function socialLogin(Request $request, FirebaseAuthService $firebaseAuth): JsonResponse
    {
        $request->validate([
            'id_token' => ['required', 'string'],
            'provider' => ['nullable', 'string', 'in:google,facebook'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'mode' => ['nullable', 'string', 'in:login,register'],
        ]);

        $firebaseUser = $firebaseAuth->verifyIdToken($request->id_token);

        if (!$firebaseUser) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid authentication token. Please try again.',
            ], 401);
        }

        $mode = $request->mode ?? 'register'; // default to register for backward compat

        if ($mode === 'login') {
            // Login mode: only find existing user, do NOT create
            $user = $firebaseAuth->findExistingMember($firebaseUser);
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'No account found with this email. Please sign up first.',
                ], 404);
            }
        } else {
            // Register mode: find or create
            $user = $firebaseAuth->findOrCreateMember($firebaseUser, $request->branch_id);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => ucfirst($firebaseUser['provider']) . ' login successful.',
            'data' => [
                'user' => $user->load('branch'),
                'token' => $token,
            ],
        ]);
    }

    public function validateGoogleEmail(Request $request, GoogleAuthService $googleAuth): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'string', 'email'],
        ]);

        $isGoogle = $googleAuth->isGoogleEmail($request->email);

        return response()->json([
            'success' => true,
            'data' => [
                'is_google' => $isGoogle,
                'email' => $request->email,
            ],
        ]);
    }

    public function uploadProfileImage(Request $request, GoogleDriveService $driveService): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ]);

        $user = $request->user();
        $file = $request->file('image');
        $fileName = "profile_{$user->id}_" . time() . '.' . $file->getClientOriginalExtension();

        // Try Google Drive first, fall back to local storage
        try {
            $result = $driveService->uploadFile($file, $fileName);
            $avatarUrl = $result['url'];
            $message = 'Profile image uploaded to Google Drive successfully.';
        } catch (\Exception $e) {
            \Log::warning('Google Drive upload failed, falling back to local storage', [
                'error' => $e->getMessage(),
            ]);

            // Fallback: store locally in public storage
            try {
                $path = $file->storeAs('profile-images', $fileName, 'public');
                $avatarUrl = url('storage/' . $path);
                $message = 'Profile image saved locally (Google Drive unavailable).';
            } catch (\Exception $localErr) {
                \Log::error('Profile image upload failed completely', [
                    'drive_error' => $e->getMessage(),
                    'local_error' => $localErr->getMessage(),
                ]);
                return response()->json([
                    'success' => false,
                    'message' => 'Failed to upload image: ' . $e->getMessage(),
                ], 500);
            }
        }

        $user->update(['avatar_url' => $avatarUrl]);

        ActivityLog::log($user->id, 'profile_image', 'Updated profile image', 'Upload', 'green');

        return response()->json([
            'success' => true,
            'message' => $message,
            'data' => [
                'avatar_url' => $avatarUrl,
                'user' => $user->fresh()->load('branch'),
            ],
        ]);
    }

    public function removeProfileImage(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->update(['avatar_url' => null]);

        return response()->json([
            'success' => true,
            'message' => 'Profile image removed successfully.',
            'data' => $user->fresh()->load('branch'),
        ]);
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'string', 'email'],
        ]);

        $user = \App\Models\User::where('email', $request->email)->first();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'No account found with that email address.',
            ], 404);
        }

        // Generate a 6-digit reset code
        $code = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        // Store the code in the password_reset_tokens table
        \DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $request->email],
            ['token' => \Hash::make($code), 'created_at' => now()]
        );

        // In production, send the code via email. For now, return it in response for testing.
        // In a real deployment, you would use: Mail::to($user)->send(new ResetPasswordMail($code));
        return response()->json([
            'success' => true,
            'message' => 'Password reset code has been generated. Please check your email.',
            'data' => [
                'reset_code' => $code, // Remove this in production — only for testing
            ],
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'string', 'email'],
            'code' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $record = \DB::table('password_reset_tokens')->where('email', $request->email)->first();

        if (!$record) {
            return response()->json([
                'success' => false,
                'message' => 'No password reset request found for this email.',
            ], 404);
        }

        // Check if code is expired (60 minutes)
        if (now()->diffInMinutes($record->created_at) > 60) {
            \DB::table('password_reset_tokens')->where('email', $request->email)->delete();
            return response()->json([
                'success' => false,
                'message' => 'Reset code has expired. Please request a new one.',
            ], 422);
        }

        if (!\Hash::check($request->code, $record->token)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid reset code.',
            ], 422);
        }

        $user = \App\Models\User::where('email', $request->email)->first();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'User not found.',
            ], 404);
        }

        $user->update(['password' => \Hash::make($request->password)]);

        // Clean up the token
        \DB::table('password_reset_tokens')->where('email', $request->email)->delete();

        return response()->json([
            'success' => true,
            'message' => 'Password has been reset successfully. You can now log in with your new password.',
        ]);
    }

    public function verifyAdminPassword(Request $request): JsonResponse
    {
        $request->validate([
            'admin_password' => ['required', 'string'],
        ]);

        // Find any admin user and verify the password
        $admins = \App\Models\User::where('role', 'admin')->get();
        foreach ($admins as $admin) {
            if (\Hash::check($request->admin_password, $admin->password)) {
                return response()->json([
                    'success' => true,
                    'message' => 'Admin password verified.',
                ]);
            }
        }

        return response()->json([
            'success' => false,
            'message' => 'Invalid admin password.',
        ], 403);
    }
}
