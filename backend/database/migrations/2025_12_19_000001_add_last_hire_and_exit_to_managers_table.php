<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('managers', function (Blueprint $table) {
            // Estas son las columnas que tu TeamHistoryController está usando:
            if (!Schema::hasColumn('managers', 'last_hire_date')) {
                $table->date('last_hire_date')->nullable()->after('email');
            }

            if (!Schema::hasColumn('managers', 'last_exit_date')) {
                $table->date('last_exit_date')->nullable()->after('last_hire_date');
            }
        });
    }

    public function down(): void
    {
        Schema::table('managers', function (Blueprint $table) {
            if (Schema::hasColumn('managers', 'last_hire_date')) {
                $table->dropColumn('last_hire_date');
            }
            if (Schema::hasColumn('managers', 'last_exit_date')) {
                $table->dropColumn('last_exit_date');
            }
        });
    }
};
