<?php

namespace App\Services;

use App\Models\User;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Http;

class FirebaseAuthService
{
    // Firebase public keys URL (X.509 certificates, not JWK)
    private const FIREBASE_CERTS_URL = 'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

    private string $projectId;

    public function __construct()
    {
        $this->projectId = config('services.firebase.project_id', '');
    }

    /**
     * Verify a Firebase ID token and return user info.
     * Works for both Google and Facebook sign-in via Firebase.
     */
    public function verifyIdToken(string $idToken): ?array
    {
        try {
            \Log::info('Firebase token verification attempt', [
                'project_id' => $this->projectId,
                'token_length' => strlen($idToken),
            ]);

            // Fetch Firebase's public keys (X.509 certificates)
            $response = Http::get(self::FIREBASE_CERTS_URL);
            if (!$response->successful()) {
                \Log::error('Failed to fetch Firebase public keys');
                return null;
            }

            $keys = $response->json();
            if (empty($keys)) {
                \Log::error('No keys found in Firebase certs response');
                return null;
            }

            // Decode token header to get key ID (kid)
            $tokenParts = explode('.', $idToken);
            if (count($tokenParts) !== 3) {
                \Log::error('Invalid Firebase token format');
                return null;
            }

            $header = json_decode(base64_decode(strtr($tokenParts[0], '-_', '+/')), true);
            $kid = $header['kid'] ?? null;

            if (!$kid || !isset($keys[$kid])) {
                \Log::error('No matching key found for kid: ' . ($kid ?? 'none'));
                return null;
            }

            // Firebase provides X.509 certificates (PEM format directly)
            $publicKey = openssl_pkey_get_public($keys[$kid]);
            if (!$publicKey) {
                \Log::error('Failed to parse Firebase public key');
                return null;
            }

            // Verify and decode the token
            JWT::$leeway = 60;
            $payload = json_decode(json_encode(JWT::decode($idToken, new Key($publicKey, 'RS256'))), true);

            // Verify Firebase-specific claims
            $expectedIssuer = 'https://securetoken.google.com/' . $this->projectId;
            if (($payload['iss'] ?? '') !== $expectedIssuer) {
                \Log::error('Invalid issuer. Expected: ' . $expectedIssuer . ', Got: ' . ($payload['iss'] ?? 'none'));
                return null;
            }

            if (($payload['aud'] ?? '') !== $this->projectId) {
                \Log::error('Invalid audience. Expected: ' . $this->projectId . ', Got: ' . ($payload['aud'] ?? 'none'));
                return null;
            }

            if (($payload['exp'] ?? 0) < time()) {
                \Log::error('Firebase token expired');
                return null;
            }

            // Determine the sign-in provider
            $provider = 'email';
            if (isset($payload['firebase']['sign_in_provider'])) {
                $signInProvider = $payload['firebase']['sign_in_provider'];
                if ($signInProvider === 'google.com') {
                    $provider = 'google';
                } elseif ($signInProvider === 'facebook.com') {
                    $provider = 'facebook';
                }
            }

            \Log::info('Firebase token verified successfully', [
                'email' => $payload['email'] ?? 'N/A',
                'provider' => $provider,
            ]);

            return [
                'firebase_uid' => $payload['sub'],
                'email' => $payload['email'] ?? null,
                'name' => $payload['name'] ?? '',
                'avatar' => $payload['picture'] ?? null,
                'email_verified' => $payload['email_verified'] ?? false,
                'provider' => $provider,
            ];
        } catch (\Throwable $e) {
            \Log::error('Firebase token verification exception', [
                'error' => $e->getMessage(),
                'class' => get_class($e),
            ]);
            return null;
        }
    }

    /**
     * Find an existing member user from Firebase auth data (login-only, no creation).
     */
    public function findExistingMember(array $firebaseUser): ?User
    {
        $user = User::where('email', $firebaseUser['email'])->first();

        if ($user) {
            // Link the social account if not already linked
            $updateData = [];
            if ($firebaseUser['provider'] === 'google' && !$user->google_id) {
                $updateData['google_id'] = $firebaseUser['firebase_uid'];
            }
            if ($firebaseUser['provider'] === 'facebook' && !$user->facebook_id) {
                $updateData['facebook_id'] = $firebaseUser['firebase_uid'];
            }
            if ($firebaseUser['avatar'] && !$user->avatar_url) {
                $updateData['avatar_url'] = $firebaseUser['avatar'];
            }
            if (!empty($updateData)) {
                $user->update($updateData);
            }
        }

        return $user;
    }

    /**
     * Find or create a member user from Firebase auth data.
     */
    public function findOrCreateMember(array $firebaseUser, ?int $branchId = null): User
    {
        // First try to find by email (most reliable across providers)
        $user = User::where('email', $firebaseUser['email'])->first();

        if ($user) {
            // Link the social account if not already linked
            $updateData = [];
            if ($firebaseUser['provider'] === 'google' && !$user->google_id) {
                $updateData['google_id'] = $firebaseUser['firebase_uid'];
            }
            if ($firebaseUser['provider'] === 'facebook' && !$user->facebook_id) {
                $updateData['facebook_id'] = $firebaseUser['firebase_uid'];
            }
            if ($firebaseUser['avatar'] && !$user->avatar_url) {
                $updateData['avatar_url'] = $firebaseUser['avatar'];
            }
            if (!empty($updateData)) {
                $user->update($updateData);
            }
            return $user;
        }

        // Create new member user
        return User::create([
            'name' => $firebaseUser['name'] ?: 'Member',
            'email' => $firebaseUser['email'],
            'google_id' => $firebaseUser['provider'] === 'google' ? $firebaseUser['firebase_uid'] : null,
            'facebook_id' => $firebaseUser['provider'] === 'facebook' ? $firebaseUser['firebase_uid'] : null,
            'avatar_url' => $firebaseUser['avatar'],
            'password' => bcrypt(Str::random(32)),
            'role' => 'member',
            'branch_id' => $branchId,
            'email_verified_at' => $firebaseUser['email_verified'] ? now() : null,
        ]);
    }
}
