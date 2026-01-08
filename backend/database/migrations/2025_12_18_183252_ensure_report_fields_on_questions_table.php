<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            // categoria nullable (si aún existe y está NOT NULL, esto NO lo cambia;
            // para eso necesitamos doctrine/dbal o migración específica)
            if (Schema::hasColumn('questions', 'categoria') === false) {
                $table->string('categoria', 120)->nullable()->after('titulo');
            }

            if (!Schema::hasColumn('questions', 'report_type')) {
                $table->string('report_type', 10)->nullable()->after('activa'); // 'kpi' | 'eos'
            }

            if (!Schema::hasColumn('questions', 'kpi_key')) {
                $table->string('kpi_key', 20)->nullable()->after('report_type'); // franco|lider|proactivo|efectivo
            }

            if (!Schema::hasColumn('questions', 'eos_key')) {
                $table->string('eos_key', 60)->nullable()->after('kpi_key'); // label de EOS
            }
        });

        // Si "categoria" existe pero está NOT NULL y tú la quieres nullable:
        // eso requiere doctrine/dbal o una migración manual por SQL.
        // Si quieres, te la dejo con SQL directo cuando me pases el SHOW CREATE TABLE.
    }

    public function down(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            // OJO: en producción casi nunca conviene "down" destructivo,
            // pero aquí lo dejo consistente.
            if (Schema::hasColumn('questions', 'eos_key')) $table->dropColumn('eos_key');
            if (Schema::hasColumn('questions', 'kpi_key')) $table->dropColumn('kpi_key');
            if (Schema::hasColumn('questions', 'report_type')) $table->dropColumn('report_type');
            // categoria no la tocamos aquí por seguridad
        });
    }
};
