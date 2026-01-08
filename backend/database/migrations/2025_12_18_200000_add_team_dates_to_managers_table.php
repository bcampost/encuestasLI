<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('managers', function (Blueprint $table) {
            if (!Schema::hasColumn('managers', 'team_last_hire_at')) {
                $table->date('team_last_hire_at')->nullable()->after('email');
            }
            if (!Schema::hasColumn('managers', 'team_last_termination_at')) {
                $table->date('team_last_termination_at')->nullable()->after('team_last_hire_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('managers', function (Blueprint $table) {
            if (Schema::hasColumn('managers', 'team_last_hire_at')) {
                $table->dropColumn('team_last_hire_at');
            }
            if (Schema::hasColumn('managers', 'team_last_termination_at')) {
                $table->dropColumn('team_last_termination_at');
            }
        });
    }
};
