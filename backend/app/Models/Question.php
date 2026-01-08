<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Question extends Model
{
    use HasFactory;

    protected $table = 'questions';

    protected $fillable = [
        'titulo',
        'categoria',
        'tipo',
        'activa',
        'report_type',
        'kpi_key',
        'eos_key',
    ];

    protected $casts = [
        'activa' => 'boolean',
    ];
}
