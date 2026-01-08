<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            if (!Schema::hasColumn('questions', 'report_type')) {
                $table->string('report_type', 20)->nullable()->after('activa'); // 'kpi' | 'eos'
            }
            if (!Schema::hasColumn('questions', 'kpi_key')) {
                $table->string('kpi_key', 30)->nullable()->after('report_type'); // 'franco'|'lider'|'proactivo'|'efectivo'
            }
            if (!Schema::hasColumn('questions', 'eos_key')) {
                $table->string('eos_key', 60)->nullable()->after('kpi_key'); // 'procesos','roles', etc...
            }

            // opcional: ya no usaremos categoria, pero no la borramos para no romper nada
        });
    }

    public function down(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            if (Schema::hasColumn('questions', 'eos_key')) $table->dropColumn('eos_key');
            if (Schema::hasColumn('questions', 'kpi_key')) $table->dropColumn('kpi_key');
            if (Schema::hasColumn('questions', 'report_type')) $table->dropColumn('report_type');
        });
    }
};
