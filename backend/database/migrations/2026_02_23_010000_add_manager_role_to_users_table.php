<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver === 'sqlite') {
            // SQLite: rebuild the table since it can't alter enum/check constraints
            DB::statement("PRAGMA foreign_keys = OFF");

            DB::statement("CREATE TABLE users_temp AS SELECT * FROM users");
            Schema::drop('users');

            Schema::create('users', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('email');
                $table->timestamp('email_verified_at')->nullable();
                $table->string('password');
                $table->enum('role', ['admin', 'staff', 'member', 'manager'])->default('member');
                $table->foreignId('branch_id')->nullable()->constrained('branches')->nullOnDelete();
                $table->string('phone')->nullable();
                $table->string('address')->nullable();
                $table->rememberToken();
                $table->timestamps();
                $table->softDeletes();
            });

            DB::statement("INSERT INTO users SELECT * FROM users_temp");
            DB::statement("DROP TABLE users_temp");
            DB::statement("PRAGMA foreign_keys = ON");
        } else {
            // MySQL / MariaDB / PostgreSQL: simply modify the column
            DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'staff', 'member', 'manager') NOT NULL DEFAULT 'member'");
        }
    }

    public function down(): void
    {
        $driver = Schema::getConnection()->getDriverName();

        if ($driver !== 'sqlite') {
            DB::statement("ALTER TABLE users MODIFY COLUMN role ENUM('admin', 'staff', 'member') NOT NULL DEFAULT 'member'");
        }
    }
};
