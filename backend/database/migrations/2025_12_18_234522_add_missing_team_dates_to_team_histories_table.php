<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void
  {
    Schema::table('team_histories', function (Blueprint $table) {
      if (!Schema::hasColumn('team_histories', 'last_hire_date')) {
        $table->date('last_hire_date')->nullable()->after('manager_id');
      }
      if (!Schema::hasColumn('team_histories', 'last_exit_date')) {
        $table->date('last_exit_date')->nullable()->after('last_hire_date');
      }
    });
  }

  public function down(): void
  {
    Schema::table('team_histories', function (Blueprint $table) {
      if (Schema::hasColumn('team_histories', 'last_hire_date')) $table->dropColumn('last_hire_date');
      if (Schema::hasColumn('team_histories', 'last_exit_date')) $table->dropColumn('last_exit_date');
    });
  }
};
