<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->string('titulo');
            $table->string('categoria');
            $table->enum('tipo', ['rating_1_10', 'open_text'])->default('rating_1_10');
            $table->boolean('activa')->default(true);
            $table->timestamps();

            $table->index(['categoria']);
            $table->index(['tipo']);
            $table->index(['activa']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('questions');
    }
};
