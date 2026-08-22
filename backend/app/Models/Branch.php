<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Branch extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'location',
        'capacity',
        'gym_type',
        'phone',
        'email',
        'revenue',
        'status',
    ];

    public function staff()
    {
        return $this->hasMany(User::class, 'branch_id')->where('role', 'staff');
    }

    public function manager()
    {
        return $this->hasOne(User::class, 'branch_id')->where('role', 'manager');
    }

    public function members()
    {
        return $this->hasMany(User::class, 'branch_id')->where('role', 'member');
    }

    public function attendance()
    {
        return $this->hasMany(Attendance::class);
    }
}
