<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ActivityLog extends Model
{
    protected $fillable = [
        'user_id',
        'action',
        'description',
        'icon',
        'color',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function log(int $userId, string $action, string $description, string $icon = 'Activity', string $color = 'blue'): ?self
    {
        try {
            return self::create([
                'user_id' => $userId,
                'action' => $action,
                'description' => $description,
                'icon' => $icon,
                'color' => $color,
            ]);
        } catch (\Exception $e) {
            \Log::warning('ActivityLog::log failed: ' . $e->getMessage());
            return null;
        }
    }
}
