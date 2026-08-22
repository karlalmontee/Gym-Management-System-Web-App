<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

abstract class Controller
{
    /**
     * Convert empty string values to null for specified fields.
     * FormData sends empty values as '' instead of null, which causes
     * 'exists' and other validation rules to fail.
     */
    protected function nullifyEmptyFields(Request $request, array $fields): void
    {
        $updates = [];
        foreach ($fields as $field) {
            if ($request->has($field) && $request->input($field) === '') {
                $updates[$field] = null;
            }
        }

        if (!empty($updates)) {
            $request->merge($updates);
        }
    }
}
