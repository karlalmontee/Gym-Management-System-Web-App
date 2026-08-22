<?php

namespace App\Services;

use App\Models\User;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Http;

class GoogleAuthService
{
    private const GOOGLE_CERTS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
    private const GOOGLE_ISS = ['accounts.google.com', 'https://accounts.google.com'];

    public function __construct()
    {
        // No initialization needed for JWT-based verification
    }

    /**
     * Verify a Google ID token and return the payload (user info).
     */
    public function verifyIdToken(string $idToken): ?array
    {
        try {
            $clientId = config('services.google.client_id');
            \Log::info('Google token verification attempt', [
                'client_id_configured' => $clientId,
                'client_id_length' => strlen($clientId ?? ''),
                'token_length' => strlen($idToken),
                'token_prefix' => substr($idToken, 0, 20) . '...',
            ]);

            // Fetch Google's public keys
            $response = Http::get(self::GOOGLE_CERTS_URL);
            if (!$response->successful()) {
                \Log::error('Failed to fetch Google public keys');
                return null;
            }

            $keys = $response->json()['keys'] ?? [];
            if (empty($keys)) {
                \Log::error('No keys found in Google certs response');
                return null;
            }

            // Decode the token header to get the key ID (kid)
            $tokenParts = explode('.', $idToken);
            if (count($tokenParts) !== 3) {
                \Log::error('Invalid token format');
                return null;
            }

            $header = json_decode(base64_decode(strtr($tokenParts[0], '-_', '+/')), true);
            $kid = $header['kid'] ?? null;

            if (!$kid) {
                \Log::error('No kid found in token header');
                return null;
            }

            // Find the matching public key
            $publicKey = null;
            foreach ($keys as $key) {
                if ($key['kid'] === $kid) {
                    $publicKey = $this->convertJwkToPem($key);
                    break;
                }
            }

            if (!$publicKey) {
                \Log::error('No matching public key found for kid: ' . $kid);
                return null;
            }

            // Verify and decode the token
            JWT::$leeway = 60; // Allow 60 seconds of clock skew
            $payload = (array) JWT::decode($idToken, new Key($publicKey, 'RS256'));

            // Verify the token claims
            if (!in_array($payload['iss'] ?? '', self::GOOGLE_ISS)) {
                \Log::error('Invalid issuer: ' . ($payload['iss'] ?? 'none'));
                return null;
            }

            if (($payload['aud'] ?? '') !== $clientId) {
                \Log::error('Invalid audience. Expected: ' . $clientId . ', Got: ' . ($payload['aud'] ?? 'none'));
                return null;
            }

            if (($payload['exp'] ?? 0) < time()) {
                \Log::error('Token expired');
                return null;
            }

            \Log::info('Google token verified successfully', ['email' => $payload['email'] ?? 'N/A']);
            return [
                'google_id' => $payload['sub'],
                'email' => $payload['email'],
                'name' => $payload['name'] ?? '',
                'avatar' => $payload['picture'] ?? null,
                'email_verified' => $payload['email_verified'] ?? false,
            ];
        } catch (\Exception $e) {
            \Log::error('Google token verification exception', [
                'error' => $e->getMessage(),
                'class' => get_class($e),
            ]);
            return null;
        }
    }

    /**
     * Convert JWK (JSON Web Key) to PEM format
     */
    private function convertJwkToPem(array $jwk): string
    {
        $n = $this->base64UrlDecode($jwk['n']);
        $e = $this->base64UrlDecode($jwk['e']);

        // Encode modulus and exponent as proper ASN.1 DER integers
        $modInt = $this->encodeDerInteger($n);
        $expInt = $this->encodeDerInteger($e);

        // RSA public key sequence: SEQUENCE { modulus INTEGER, exponent INTEGER }
        $rsaKeySeq = $modInt . $expInt;
        $rsaKeySeq = "\x30" . $this->encodeDerLength(strlen($rsaKeySeq)) . $rsaKeySeq;

        // Wrap in BIT STRING (prepend 0x00 unused-bits byte)
        $bitString = "\x03" . $this->encodeDerLength(strlen($rsaKeySeq) + 1) . "\x00" . $rsaKeySeq;

        // Algorithm identifier: rsaEncryption OID with NULL params
        $rsaOID = "\x30\x0d\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00";

        // SubjectPublicKeyInfo: SEQUENCE { algorithm, bitString }
        $publicKeyInfo = $rsaOID . $bitString;
        $publicKeyInfo = "\x30" . $this->encodeDerLength(strlen($publicKeyInfo)) . $publicKeyInfo;

        return "-----BEGIN PUBLIC KEY-----\n" .
               chunk_split(base64_encode($publicKeyInfo), 64, "\n") .
               "-----END PUBLIC KEY-----";
    }

    /**
     * Base64 URL decode
     */
    private function base64UrlDecode(string $input): string
    {
        $remainder = strlen($input) % 4;
        if ($remainder) {
            $padlen = 4 - $remainder;
            $input .= str_repeat('=', $padlen);
        }
        return base64_decode(strtr($input, '-_', '+/'));
    }

    /**
     * Encode a binary string as an ASN.1 DER INTEGER.
     * Prepends 0x00 if the high bit is set (so it's treated as positive).
     */
    private function encodeDerInteger(string $bytes): string
    {
        // Remove any leading zero bytes (normalize)
        $bytes = ltrim($bytes, "\x00");
        if ($bytes === '') {
            $bytes = "\x00";
        }

        // If high bit is set, prepend 0x00 so the integer is positive
        if (ord($bytes[0]) & 0x80) {
            $bytes = "\x00" . $bytes;
        }

        return "\x02" . $this->encodeDerLength(strlen($bytes)) . $bytes;
    }

    /**
     * Encode length for ASN.1 DER format
     */
    private function encodeDerLength(int $length): string
    {
        if ($length <= 0x7F) {
            return chr($length);
        }

        $temp = ltrim(pack('N', $length), chr(0));
        return pack('Ca*', 0x80 | strlen($temp), $temp);
    }

    /**
     * Find or create a member user from Google sign-in data.
     */
    public function findOrCreateMember(array $googleUser, ?int $branchId = null): User
    {
        // First try to find by google_id
        $user = User::where('google_id', $googleUser['google_id'])->first();

        if ($user) {
            return $user;
        }

        // Then try to find by email (existing user linking their Google account)
        $user = User::where('email', $googleUser['email'])->first();

        if ($user) {
            $user->update([
                'google_id' => $googleUser['google_id'],
                'avatar_url' => $googleUser['avatar'],
            ]);
            return $user;
        }

        // Create new member user
        return User::create([
            'name' => $googleUser['name'],
            'email' => $googleUser['email'],
            'google_id' => $googleUser['google_id'],
            'avatar_url' => $googleUser['avatar'],
            'password' => bcrypt(Str::random(32)),
            'role' => 'member',
            'branch_id' => $branchId,
            'email_verified_at' => $googleUser['email_verified'] ? now() : null,
        ]);
    }

    /**
     * Validate that an email belongs to a real Google/Gmail account.
     * Uses Google People API or simply checks the domain for gmail.com / googlemail.com.
     * Returns true if the email domain is a Google-managed domain.
     */
    public function isGoogleEmail(string $email): bool
    {
        $domain = strtolower(substr(strrchr($email, '@'), 1));
        $googleDomains = ['gmail.com', 'googlemail.com'];

        if (in_array($domain, $googleDomains)) {
            return true;
        }

        // For Google Workspace domains, try MX record lookup
        try {
            $mxRecords = [];
            if (getmxrr($domain, $mxRecords)) {
                foreach ($mxRecords as $mx) {
                    if (str_contains(strtolower($mx), 'google') || str_contains(strtolower($mx), 'gmail')) {
                        return true;
                    }
                }
            }
        } catch (\Exception $e) {
            // Fall through
        }

        return false;
    }
}
