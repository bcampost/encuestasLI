<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (!Schema::hasTable('team_histories')) {
            return;
        }

        Schema::table('team_histories', function (Blueprint $table) {
            if (!Schema::hasColumn('team_histories', 'last_exit_date')) {
                $table->date('last_exit_date')->nullable()->after('last_hire_date');
            }
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('team_histories')) {
            return;
        }

        Schema::table('team_histories', function (Blueprint $table) {
            if (Schema::hasColumn('team_histories', 'last_exit_date')) {
                $table->dropColumn('last_exit_date');
            }
        });
    }
};
