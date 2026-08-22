<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureSingleAdmin
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->input('role') === 'admin') {
            $existingAdmin = User::where('role', 'admin')->exists();

            if ($existingAdmin) {
                return response()->json([
                    'success' => false,
                    'message' => 'An admin account already exists. Only one admin is allowed.',
                ], 403);
            }
        }

        return $next($request);
    }
}
