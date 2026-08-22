<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class GoogleDriveService
{
    /**
     * Upload a file — stores locally in public storage.
     *
     * @param UploadedFile $file The uploaded file
     * @param string $fileName Desired file name
     * @return array{id: string, url: string, name: string}
     */
    public function uploadFile(UploadedFile $file, string $fileName): array
    {
        $path = $file->storeAs('profile-images', $fileName, 'public');

        return [
            'id' => $fileName,
            'name' => $fileName,
            'url' => url('storage/' . $path),
            'web_view_link' => url('storage/' . $path),
        ];
    }

    /**
     * Delete a file from local storage.
     */
    public function deleteFile(string $fileId): bool
    {
        try {
            $path = 'profile-images/' . $fileId;
            if (Storage::disk('public')->exists($path)) {
                return Storage::disk('public')->delete($path);
            }
            return true;
        } catch (\Exception $e) {
            return false;
        }
    }
}
