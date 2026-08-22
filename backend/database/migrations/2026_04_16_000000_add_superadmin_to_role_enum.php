<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Add 'superadmin' and 'manager' to the role enum
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'staff', 'member', 'manager', 'superadmin'])
                ->change()
                ->default('member');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Revert back to original enum
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'staff', 'member'])
                ->change()
                ->default('member');
        });
    }
};
