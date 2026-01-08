<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class TeamHistory extends Model
{
    use HasFactory;

    protected $fillable = [
        'manager_id',
        'last_hire_date',
        'last_exit_date',
    ];

    protected $casts = [
        'last_hire_date' => 'date:Y-m-d',
        'last_exit_date' => 'date:Y-m-d',
    ];
}
