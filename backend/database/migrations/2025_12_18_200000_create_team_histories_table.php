<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('team_histories', function (Blueprint $table) {
            $table->id();
            $table->foreignId('manager_id')->constrained('managers')->cascadeOnDelete();
            $table->date('last_hire_date')->nullable();
            $table->date('last_exit_date')->nullable();
            $table->timestamps();

            $table->unique('manager_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('team_histories');
    }
};
