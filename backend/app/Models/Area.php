<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Area extends Model
{
    protected $fillable = ['nombre', 'activa'];

    protected $casts = [
        'activa' => 'boolean',
    ];

    public function managers()
    {
        return $this->belongsToMany(Manager::class)->withTimestamps();
    }
}
