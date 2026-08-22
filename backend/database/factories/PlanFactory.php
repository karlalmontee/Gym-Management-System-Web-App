<?php

namespace Database\Factories;

use App\Models\Plan;
use Illuminate\Database\Eloquent\Factories\Factory;

class PlanFactory extends Factory
{
    protected $model = Plan::class;

    public function definition(): array
    {
        return [
            'name' => fake()->randomElement(['Basic', 'Standard', 'Premium', 'VIP']),
            'price' => fake()->randomFloat(2, 9.99, 99.99),
            'duration_in_days' => fake()->randomElement([30, 60, 90, 365]),
            'description' => fake()->sentence(),
        ];
    }
}
