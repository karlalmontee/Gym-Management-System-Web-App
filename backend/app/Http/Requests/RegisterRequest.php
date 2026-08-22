<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('branch_id') && $this->input('branch_id') === '') {
            $this->merge(['branch_id' => null]);
        }

        // Normalize phone number to +639XXXXXXXXX format
        if ($this->has('phone') && $this->input('phone')) {
            $phone = preg_replace('/[\s\-\(\)]/', '', $this->input('phone'));
            if (preg_match('/^0(9\d{9})$/', $phone, $m)) {
                $phone = '+63' . $m[1];
            } elseif (preg_match('/^(9\d{9})$/', $phone, $m)) {
                $phone = '+63' . $m[1];
            } elseif (preg_match('/^63(9\d{9})$/', $phone, $m)) {
                $phone = '+63' . $m[1];
            } elseif (preg_match('/^\+63(9\d{9})$/', $phone)) {
                // Already normalized
            }
            $this->merge(['phone' => $phone]);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->whereNull('deleted_at')],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'branch_id' => ['nullable', 'integer', 'exists:branches,id'],
            'phone' => ['nullable', 'string', 'regex:/^\+639\d{9}$/', \Illuminate\Validation\Rule::unique('users', 'phone')->whereNull('deleted_at')],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.regex' => 'Please enter a valid Philippine mobile number (e.g., +639XXXXXXXXX, 09XXXXXXXXX, or 9XXXXXXXXX).',
            'phone.unique' => 'This phone number is already registered to another account.',
        ];
    }
}
