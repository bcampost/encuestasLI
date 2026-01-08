<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            // categoria ya no se usa en UI: la hacemos nullable
            if (Schema::hasColumn('questions', 'categoria')) {
                $table->string('categoria', 120)->nullable()->change();
            }

            // Nuevos campos para asignación en reportes
            if (!Schema::hasColumn('questions', 'report_type')) {
                $table->string('report_type', 10)->nullable()->after('activa'); // 'kpi' | 'eos'
            }

            if (!Schema::hasColumn('questions', 'kpi_key')) {
                $table->string('kpi_key', 20)->nullable()->after('report_type'); // franco|lider|proactivo|efectivo
            }

            if (!Schema::hasColumn('questions', 'eos_key')) {
                $table->string('eos_key', 80)->nullable()->after('kpi_key'); // label EOS
            }
        });
    }

    public function down(): void
    {
        Schema::table('questions', function (Blueprint $table) {
            if (Schema::hasColumn('questions', 'eos_key')) {
                $table->dropColumn('eos_key');
            }
            if (Schema::hasColumn('questions', 'kpi_key')) {
                $table->dropColumn('kpi_key');
            }
            if (Schema::hasColumn('questions', 'report_type')) {
                $table->dropColumn('report_type');
            }

            // (Opcional) si quieres revertir categoria a NOT NULL, lo dejo comentado
            // if (Schema::hasColumn('questions', 'categoria')) {
            //     $table->string('categoria', 120)->nullable(false)->change();
            // }
        });
    }
};
