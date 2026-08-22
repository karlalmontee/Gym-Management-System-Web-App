<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\User;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Delete the static super admin account if it exists
        User::where('email', 'superadmin@gymflow.com')
            ->forceDelete(); // Use forceDelete to remove soft-deleted entries
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Intentionally left empty - we don't want to restore the static account
    }
};
