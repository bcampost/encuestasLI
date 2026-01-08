<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('evaluations', function (Blueprint $table) {
            $table->id();

            $table->foreignId('manager_id')->constrained('managers')->cascadeOnDelete();

            // info opcional del evaluador (por ahora simple)
            $table->string('evaluator_name')->nullable();
            $table->string('evaluator_email')->nullable();

            // estado simple
            $table->string('status')->default('submitted'); // submitted | draft (por si luego quieres)
            $table->timestamp('submitted_at')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('evaluations');
    }
};
