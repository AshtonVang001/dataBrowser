<?php
declare(strict_types=1);

/**
 * ImageService — validates and stores uploaded cover images safely.
 *
 * Security measures (see the assignment's image-upload checklist):
 *   - checks the PHP upload error code and that the file was really uploaded
 *   - enforces a maximum file size
 *   - verifies the file is a genuine image by its CONTENT (getimagesize +
 *     finfo), not the client-supplied name or extension
 *   - only allows JPEG and PNG
 *   - generates a random, safe filename with a server-decided extension, so a
 *     malicious ".php" name can never be written or executed
 *   - stores files under img/uploads/ and records only the relative path
 */
final class ImageService
{
    private const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

    /** Real image content MIME => extension we will assign. */
    private const ALLOWED = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
    ];

    private string $uploadDir;          // absolute path to public/img/uploads
    private string $relativePrefix;     // path prefix stored in the record

    public function __construct(string $uploadDir, string $relativePrefix = 'uploads/')
    {
        $this->uploadDir = rtrim($uploadDir, '/');
        $this->relativePrefix = $relativePrefix;
    }

    /**
     * Validate and store one uploaded file (a single entry from $_FILES).
     * Returns ['error' => string|null, 'path' => string|null]. On success,
     * 'path' is the relative image path to save in the record.
     */
    public function saveUpload(array $file): array
    {
        $code = $file['error'] ?? UPLOAD_ERR_NO_FILE;
        if ($code === UPLOAD_ERR_NO_FILE) {
            return ['error' => 'No file was uploaded.', 'path' => null];
        }
        if ($code !== UPLOAD_ERR_OK) {
            return ['error' => $this->describeUploadError((int) $code), 'path' => null];
        }
        if (!is_uploaded_file($file['tmp_name'])) {
            // Guards against a forged path not coming from a real HTTP upload.
            return ['error' => 'Upload could not be verified.', 'path' => null];
        }
        if (($file['size'] ?? 0) > self::MAX_BYTES) {
            return ['error' => 'Image is too large (max 2 MB).', 'path' => null];
        }

        // Confirm the bytes really are an image and read its true type.
        $info = @getimagesize($file['tmp_name']);
        if ($info === false) {
            return ['error' => 'The uploaded file is not a valid image.', 'path' => null];
        }
        $mime = $info['mime'] ?? '';

        // Double-check with fileinfo on the actual content.
        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $detected = $finfo->file($file['tmp_name']);
        if ($detected !== $mime || !isset(self::ALLOWED[$mime])) {
            return ['error' => 'Only JPEG and PNG images are allowed.', 'path' => null];
        }

        $ext = self::ALLOWED[$mime];
        $name = bin2hex(random_bytes(8)) . '.' . $ext; // server-chosen, safe
        $target = $this->uploadDir . '/' . $name;

        if (!is_dir($this->uploadDir)) {
            @mkdir($this->uploadDir, 0775, true);
        }
        if (!move_uploaded_file($file['tmp_name'], $target)) {
            return ['error' => 'Could not save the uploaded image.', 'path' => null];
        }
        // Not executable; readable by the web server only.
        @chmod($target, 0644);

        return ['error' => null, 'path' => $this->relativePrefix . $name];
    }

    /**
     * Delete an app-managed uploaded image. Refuses to touch anything outside
     * img/uploads/ (so seed covers and path-traversal targets are never
     * removed).
     */
    public function deleteManaged(?string $relativePath): void
    {
        if (!$relativePath || !str_starts_with($relativePath, $this->relativePrefix)) {
            return;
        }
        $name = basename($relativePath); // strip any directory component
        $full = $this->uploadDir . '/' . $name;
        $real = realpath($full);
        if ($real !== false && str_starts_with($real, realpath($this->uploadDir)) && is_file($real)) {
            @unlink($real);
        }
    }

    private function describeUploadError(int $code): string
    {
        switch ($code) {
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                return 'The uploaded image is too large.';
            case UPLOAD_ERR_PARTIAL:
                return 'The image was only partially uploaded.';
            case UPLOAD_ERR_NO_TMP_DIR:
            case UPLOAD_ERR_CANT_WRITE:
                return 'The server could not store the image.';
            default:
                return 'Image upload failed.';
        }
    }
}
