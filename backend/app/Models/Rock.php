<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class Rock extends Model
{
    use HasFactory;

    protected $fillable = [
        'manager_id',
        'nombre',
        'anio',
        'quarter',
        'status',
        'es_q_anterior',
    ];

    protected $casts = [
        'anio' => 'integer',
        'es_q_anterior' => 'boolean',
    ];
}
