<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Normaliza valores comunes viejos a los oficiales
        DB::table('questions')
            ->where('report_type', 'eos')
            ->whereNotNull('eos_key')
            ->update([
                'eos_key' => DB::raw("
                  CASE
                    WHEN LOWER(TRIM(eos_key)) IN ('procesos', 'procesos definidos', 'procesos claros', 'proceso definidos / claros')
                      THEN 'Procesos Definidos / Claros'
                    WHEN LOWER(TRIM(eos_key)) IN ('roles', 'roles definidos')
                      THEN 'Roles Definidos en el Equipo'
                    WHEN LOWER(TRIM(eos_key)) IN ('toma decisiones', 'decisiones objetivas')
                      THEN 'Toma Decisiones Objetivas'
                    WHEN LOWER(TRIM(eos_key)) IN ('crecimiento', 'oportunidad crecimiento')
                      THEN 'Oportunidad de Crecimiento'
                    WHEN LOWER(TRIM(eos_key)) IN ('1 a 1', 'reuniones 1 a 1')
                      THEN 'Reuniones 1 a 1'
                    WHEN LOWER(TRIM(eos_key)) IN ('pulso', 'juntas pulso')
                      THEN 'Juntas de Pulso'
                    WHEN LOWER(TRIM(eos_key)) IN ('actitud servicio')
                      THEN 'Actitud de Servicio'
                    ELSE eos_key
                  END
                ")
            ]);
    }

    public function down(): void
    {
        // No hacemos rollback (no hay forma segura de regresar valores originales)
    }
};
