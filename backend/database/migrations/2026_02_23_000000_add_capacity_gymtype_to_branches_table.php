<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->integer('capacity')->default(500)->after('location');
            $table->string('gym_type')->default('full')->after('capacity');
            $table->string('phone')->nullable()->after('gym_type');
            $table->string('status')->default('active')->after('phone');
        });
    }

    public function down(): void
    {
        Schema::table('branches', function (Blueprint $table) {
            $table->dropColumn(['capacity', 'gym_type', 'phone', 'status']);
        });
    }
};
