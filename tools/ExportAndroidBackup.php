<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Exports the data of the OLD Laravel/MySQL system into the backup format of the Android app.
 *
 * 1. Copy this file to  app/Console/Commands/ExportAndroidBackup.php  in the Laravel project
 * 2. php artisan export:android-backup
 * 3. Copy storage/app/cp-accounts-laravel-export.json to the tablet
 * 4. In the app: Backup & Restore -> Choose backup file…
 */
class ExportAndroidBackup extends Command
{
    protected $signature = 'export:android-backup {--path=cp-accounts-laravel-export.json}';
    protected $description = 'Export all business data as a JSON file the CP Accounts Android app can restore';

    private const TABLES = [
        'users', 'suppliers', 'products', 'purchases', 'purchase_products', 'inventory',
        'daily_sales', 'sales_items', 'sales_adjustments', 'supplier_payments',
        'transactions', 'my_account',
    ];

    public function handle(): int
    {
        $tables = [];
        foreach (self::TABLES as $table) {
            if (!Schema::hasTable($table)) {
                $tables[$table] = [];
                $this->warn("Table $table not found – exported as empty");
                continue;
            }
            // Decimals stay strings like "12.50"; the app converts them to whole paisa when restoring.
            $tables[$table] = DB::table($table)->orderBy('id')->get()
                ->map(fn ($row) => (array) $row)->all();
            $this->info(sprintf('%-20s %d rows', $table, count($tables[$table])));
        }

        $payload = [
            'app' => 'cp-accounts',
            'format' => 1,
            'source' => 'laravel',
            'exported_at' => now()->format('Y-m-d H:i:s'),
            'tables' => $tables,
        ];

        $path = $this->option('path');
        \Storage::disk('local')->put($path, json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION));
        $this->info('Written to ' . storage_path('app/' . $path));
        return self::SUCCESS;
    }
}
