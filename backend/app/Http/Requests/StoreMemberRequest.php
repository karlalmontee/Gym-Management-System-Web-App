<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Prepare the data for validation.
     * FormData sends empty values as empty strings, which causes
     * 'exists' validation rules to fail. Convert them to null.
     */
    protected function prepareForValidation(): void
    {
        $fieldsToNullify = ['password', 'phone', 'branch_id', 'plan_id'];

        $updates = [];
        foreach ($fieldsToNullify as $field) {
            if ($this->has($field) && $this->input($field) === '') {
                $updates[$field] = null;
            }
        }

        if (!empty($updates)) {
            $this->merge($updates);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->whereNull('deleted_at')],
            'password' => ['nullable', 'string', 'min:8'],
            'phone' => ['nullable', 'string', 'max:20'],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'plan_id' => ['nullable', 'exists:plans,id'],
            'photo' => ['nullable', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ];
    }
}
