<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Company extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'location',
        'phone',
        'email',
        'revenue',
        'total_members',
        'website',
        'status',
        'created_by',
    ];

    /**
     * The super admin who created this company.
     */
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
