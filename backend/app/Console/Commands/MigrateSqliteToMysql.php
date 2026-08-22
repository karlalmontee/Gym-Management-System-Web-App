<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class MigrateSqliteToMysql extends Command
{
    protected $signature = 'db:migrate-sqlite-to-mysql';
    protected $description = 'Export data from SQLite and import into MySQL database';

    // Tables in the correct order (respects foreign key dependencies)
    private array $tables = [
        'branches',
        'users',
        'plans',
        'memberships',
        'attendance',
        'payments',
        'activity_logs',
        'personal_access_tokens',
    ];

    public function handle(): int
    {
        $this->info('=== SQLite to MySQL Data Migration ===');
        $this->newLine();

        // Step 1: Connect to SQLite and read all data
        $this->info('Step 1: Reading data from SQLite...');

        $sqlitePath = database_path('database.sqlite');
        if (!file_exists($sqlitePath)) {
            $this->error("SQLite database not found at: {$sqlitePath}");
            return Command::FAILURE;
        }

        // Configure a temporary SQLite connection
        config(['database.connections.sqlite_source' => [
            'driver'   => 'sqlite',
            'database' => $sqlitePath,
            'prefix'   => '',
            'foreign_key_constraints' => true,
        ]]);

        $data = [];
        foreach ($this->tables as $table) {
            try {
                $rows = DB::connection('sqlite_source')->table($table)->get()->toArray();
                $data[$table] = array_map(fn($row) => (array) $row, $rows);
                $this->info("  ✓ {$table}: " . count($data[$table]) . " rows");
            } catch (\Exception $e) {
                $this->warn("  ⚠ {$table}: skipped ({$e->getMessage()})");
                $data[$table] = [];
            }
        }

        $this->newLine();

        // Step 2: Verify MySQL connection
        $this->info('Step 2: Verifying MySQL connection...');
        try {
            DB::connection('mysql')->getPdo();
            $this->info('  ✓ MySQL connection successful!');
        } catch (\Exception $e) {
            $this->error("  ✗ Cannot connect to MySQL: {$e->getMessage()}");
            $this->newLine();
            $this->error('Please check your .env MySQL credentials and try again.');
            return Command::FAILURE;
        }

        $this->newLine();

        // Step 3: Run migrations on MySQL
        $this->info('Step 3: Running migrations on MySQL...');
        $this->call('migrate', ['--force' => true, '--database' => 'mysql']);

        $this->newLine();

        // Step 4: Import data into MySQL
        $this->info('Step 4: Importing data into MySQL...');

        // Disable foreign key checks during import
        DB::connection('mysql')->statement('SET FOREIGN_KEY_CHECKS=0');

        foreach ($this->tables as $table) {
            if (empty($data[$table])) {
                $this->info("  - {$table}: no data to import");
                continue;
            }

            try {
                // Clear existing data
                DB::connection('mysql')->table($table)->truncate();

                // Insert in chunks to avoid memory issues
                $chunks = array_chunk($data[$table], 100);
                foreach ($chunks as $chunk) {
                    DB::connection('mysql')->table($table)->insert($chunk);
                }

                $this->info("  ✓ {$table}: " . count($data[$table]) . " rows imported");
            } catch (\Exception $e) {
                $this->error("  ✗ {$table}: failed - {$e->getMessage()}");
            }
        }

        // Re-enable foreign key checks
        DB::connection('mysql')->statement('SET FOREIGN_KEY_CHECKS=1');

        $this->newLine();
        $this->info('=== Migration Complete! ===');
        $this->info('Your data has been migrated from SQLite to MySQL.');
        $this->newLine();
        $this->info('Next steps:');
        $this->info('1. Verify your data in the MySQL database');
        $this->info('2. Make sure DB_CONNECTION=mysql in your .env');
        $this->info('3. Test your application locally with MySQL');

        return Command::SUCCESS;
    }
}
