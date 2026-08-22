<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            if (!Schema::hasColumn('plans', 'plan_type')) {
                $table->string('plan_type')->default('monthly')->after('description');
            }
            if (!Schema::hasColumn('plans', 'branch_id')) {
                $table->unsignedBigInteger('branch_id')->nullable()->after('plan_type');
                $table->foreign('branch_id')->references('id')->on('branches')->onDelete('set null');
            }
        });
    }

    public function down(): void
    {
        Schema::table('plans', function (Blueprint $table) {
            $table->dropForeign(['branch_id']);
            $table->dropColumn(['plan_type', 'branch_id']);
        });
    }
};
