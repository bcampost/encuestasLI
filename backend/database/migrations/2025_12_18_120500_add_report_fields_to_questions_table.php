<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            // Si ya no usarás categoría, la dejamos nullable para no romper nada viejo
            if (Schema::hasColumn('questions', 'categoria')) {
                $table->string('categoria')->nullable()->change();
            }

            // Asignación obligatoria: kpi o eos
            if (!Schema::hasColumn('questions', 'report_type')) {
                $table->string('report_type', 10)->nullable()->after('tipo'); // 'kpi' | 'eos'
            }

            if (!Schema::hasColumn('questions', 'kpi_key')) {
                $table->string('kpi_key', 20)->nullable()->after('report_type'); // franco|lider|proactivo|efectivo
            }

            if (!Schema::hasColumn('questions', 'eos_key')) {
                $table->string('eos_key', 60)->nullable()->after('kpi_key'); // clave EOS
            }
        });
    }

    public function down(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            if (Schema::hasColumn('questions', 'eos_key')) $table->dropColumn('eos_key');
            if (Schema::hasColumn('questions', 'kpi_key')) $table->dropColumn('kpi_key');
            if (Schema::hasColumn('questions', 'report_type')) $table->dropColumn('report_type');
            // no regresamos categoria a not-null, para no romper datos
        });
    }
};
