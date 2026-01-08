<?php
// backend/app/Models/Manager.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Manager extends Model
{
    use HasFactory;

    protected $fillable = [
        'nombre',
        'email',
        'activo',
        'team_last_hire_at',
        'team_last_termination_at',
    ];

    protected $casts = [
        'activo' => 'boolean',
        'team_last_hire_at' => 'date:Y-m-d',
        'team_last_termination_at' => 'date:Y-m-d',
    ];

    public function areas()
    {
        return $this->belongsToMany(Area::class)->withTimestamps();
    }
}
