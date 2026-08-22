<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            if (!Schema::hasColumn('plans', 'approval_status')) {
                $table->string('approval_status')->default('approved')->after('branch_id');
            }
            if (!Schema::hasColumn('plans', 'created_by')) {
                $table->unsignedBigInteger('created_by')->nullable()->after('approval_status');
            }
        });
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->dropColumn(['approval_status', 'created_by']);
        });
    }
};
