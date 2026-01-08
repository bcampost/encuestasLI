<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Si no existe la tabla, la creamos completa (porque ahorita NO existe)
        if (!Schema::hasTable('rocks')) {
            Schema::create('rocks', function (Blueprint $table) {
                $table->id();

                $table->foreignId('manager_id')->constrained('managers')->cascadeOnDelete();
                $table->foreignId('area_id')->nullable()->constrained('areas')->nullOnDelete();

                $table->unsignedSmallInteger('anio')->default((int) date('Y'));
                $table->enum('quarter', ['Q1', 'Q2', 'Q3', 'Q4'])->default('Q1');
                $table->boolean('es_q_anterior')->default(false);

                // Campo por compatibilidad (lo podemos usar en reportes: "Q1 2025")
                $table->string('periodo')->nullable();

                $table->string('nombre', 160);
                $table->enum('status', ['cumplio', 'no_cumplio'])->default('cumplio');

                $table->timestamps();
            });

            return;
        }

        // Si SÍ existe, entonces solo agregamos columnas faltantes
        Schema::table('rocks', function (Blueprint $table) {
            if (!Schema::hasColumn('rocks', 'area_id')) {
                $table->foreignId('area_id')->nullable()->after('manager_id')->constrained('areas')->nullOnDelete();
            }
            if (!Schema::hasColumn('rocks', 'anio')) {
                $table->unsignedSmallInteger('anio')->default((int) date('Y'))->after('area_id');
            }
            if (!Schema::hasColumn('rocks', 'quarter')) {
                $table->enum('quarter', ['Q1', 'Q2', 'Q3', 'Q4'])->default('Q1')->after('anio');
            }
            if (!Schema::hasColumn('rocks', 'es_q_anterior')) {
                $table->boolean('es_q_anterior')->default(false)->after('quarter');
            }
            if (!Schema::hasColumn('rocks', 'periodo')) {
                $table->string('periodo')->nullable()->after('es_q_anterior');
            }
            if (!Schema::hasColumn('rocks', 'nombre')) {
                $table->string('nombre', 160)->after('periodo');
            }
            if (!Schema::hasColumn('rocks', 'status')) {
                $table->enum('status', ['cumplio', 'no_cumplio'])->default('cumplio')->after('nombre');
            }
        });
    }

    public function down(): void
    {
        // Como esta migración puede crear la tabla desde cero, el rollback debe borrar la tabla
        Schema::dropIfExists('rocks');
    }
};
