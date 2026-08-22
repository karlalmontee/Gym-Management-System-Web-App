<?php

namespace App\Console\Commands;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Console\Command;

class PurgeDeletedUsers extends Command
{
    protected $signature = 'users:purge-deleted {--force : Skip confirmation and purge all expired archived users} {--all : Purge ALL soft-deleted users regardless of age}';
    protected $description = 'Permanently delete soft-deleted users that have been archived for more than 30 days';

    public function handle()
    {
        if ($this->option('all')) {
            $count = User::onlyTrashed()->count();
            if ($count === 0) {
                $this->info('No soft-deleted users found.');
                return 0;
            }
            if ($this->option('force') || $this->confirm("Permanently delete ALL {$count} soft-deleted user(s)?")) {
                User::onlyTrashed()->forceDelete();
                $this->info("Successfully purged {$count} soft-deleted user(s).");
            } else {
                $this->info('Operation cancelled.');
            }
            return 0;
        }

        // Default: only purge users archived for 30+ days
        $cutoff = Carbon::now()->subDays(30);
        $expiredUsers = User::onlyTrashed()
            ->where('deleted_at', '<=', $cutoff)
            ->get();

        $count = $expiredUsers->count();

        if ($count === 0) {
            $this->info('No expired archived users found (30-day threshold).');
            return 0;
        }

        if ($this->option('force') || $this->confirm("Permanently delete {$count} user(s) archived for 30+ days?")) {
            foreach ($expiredUsers as $user) {
                $this->line("Purging: {$user->name} ({$user->email}) - archived {$user->deleted_at->diffForHumans()}");
                $user->forceDelete();
            }
            $this->info("Successfully purged {$count} expired archived user(s).");
        } else {
            $this->info('Operation cancelled.');
        }

        return 0;
    }
}
