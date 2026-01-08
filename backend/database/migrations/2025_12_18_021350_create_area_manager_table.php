<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasTable('area_manager')) {
            return; // ya existe, no la vuelvas a crear
        }

        Schema::create('area_manager', function (Blueprint $table) {
            $table->id();
            $table->foreignId('area_id')->constrained()->cascadeOnDelete();
            $table->foreignId('manager_id')->constrained()->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['area_id', 'manager_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('area_manager');
    }
};
