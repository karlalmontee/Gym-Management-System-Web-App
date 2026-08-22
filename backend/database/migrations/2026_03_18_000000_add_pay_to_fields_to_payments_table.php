<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            if (!Schema::hasColumn('payments', 'pay_to_role')) {
                $table->string('pay_to_role')->nullable()->after('payment_method');
            }
            if (!Schema::hasColumn('payments', 'pay_to_user_id')) {
                $table->unsignedBigInteger('pay_to_user_id')->nullable()->after('pay_to_role');
                $table->foreign('pay_to_user_id')->references('id')->on('users')->nullOnDelete();
                $table->index('pay_to_role');
                $table->index('pay_to_user_id');
            }
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['pay_to_user_id']);
            $table->dropIndex(['pay_to_role']);
            $table->dropIndex(['pay_to_user_id']);
            $table->dropColumn(['pay_to_role', 'pay_to_user_id']);
        });
    }
};
