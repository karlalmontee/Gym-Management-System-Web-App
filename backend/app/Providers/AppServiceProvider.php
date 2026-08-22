<?php

namespace App\Providers;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Ensure SQLite WAL mode is enabled for concurrency support.
        // WAL allows simultaneous reads while a write is in progress,
        // preventing "database is locked" errors with multiple tabs/users.
        if (DB::getDriverName() === 'sqlite') {
            DB::statement('PRAGMA journal_mode=WAL;');
            DB::statement('PRAGMA busy_timeout=5000;');
            DB::statement('PRAGMA synchronous=NORMAL;');
        }
    }
}
