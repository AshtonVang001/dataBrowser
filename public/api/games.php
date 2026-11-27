<?php
declare(strict_types=1);

/**
 * games.php — CRUD endpoint for the collection.
 *
 *   GET  api/games.php            -> list all games
 *   GET  api/games.php?id=5       -> one game
 *   POST api/games.php            -> action = create | update | delete
 *
 * Create/update accept multipart form data so an optional cover image can be
 * uploaded in the same request (FormData + XHR on the client). The image and
 * the record are kept consistent: a newly uploaded file is removed if the save
 * fails, and the previous image is replaced only after a successful update.
 */

require_once __DIR__ . '/../../backend/config/app.php';

$repo   = make_game_repository();
$images = make_image_service();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        handle_get($repo);
    } elseif ($method === 'POST') {
        handle_post($repo, $images);
    } else {
        send_error('Method not allowed.', 405);
    }
} catch (Throwable $e) {
    // Never leak internal details to the client; log them for the developer.
    error_log('games.php error: ' . $e->getMessage());
    send_error('A server error occurred. Please try again.', 500);
}

// --- handlers --------------------------------------------------------------

function handle_get($repo): void
{
    if (isset($_GET['id'])) {
        if (!ctype_digit((string) $_GET['id'])) {
            send_error('Invalid id.', 400);
        }
        $game = $repo->find((int) $_GET['id']);
        if (!$game) {
            send_error('Game not found.', 404);
        }
        send_success($game);
    }

    send_success($repo->findAll());
}

function handle_post($repo, ImageService $images): void
{
    // Accept either form fields (multipart) or a JSON body.
    $input = $_POST;
    if (empty($input)) {
        $json = json_decode((string) file_get_contents('php://input'), true);
        if (is_array($json)) {
            $input = $json;
        }
    }

    $action = $input['action'] ?? '';

    switch ($action) {
        case 'create':
            create_game($repo, $images, $input);
            break;
        case 'update':
            update_game($repo, $images, $input);
            break;
        case 'delete':
            delete_game($repo, $images, $input);
            break;
        default:
            send_error('Unknown action.', 400);
    }
}

function create_game($repo, ImageService $images, array $input): void
{
    $result = validate_game_input($input);
    if ($result['errors']) {
        send_error(implode(' ', $result['errors']), 422);
    }
    $game = $result['game'];
    $game->id = null; // server assigns the id on insert

    // Optional cover image uploaded with the form.
    $uploadedPath = take_uploaded_image($images);
    if ($uploadedPath !== null) {
        $game->image = $uploadedPath;
    }

    try {
        $saved = $repo->insert($game);
    } catch (Throwable $e) {
        // Roll back the just-uploaded file so we don't leave an orphan.
        $images->deleteManaged($uploadedPath);
        throw $e;
    }
    send_success($saved, 201);
}

function update_game($repo, ImageService $images, array $input): void
{
    if (!isset($input['id']) || !ctype_digit((string) $input['id'])) {
        send_error('A valid id is required to update.', 400);
    }
    $existing = $repo->find((int) $input['id']);
    if (!$existing) {
        send_error('Game not found.', 404);
    }

    $result = validate_game_input($input);
    if ($result['errors']) {
        send_error(implode(' ', $result['errors']), 422);
    }
    $game = $result['game'];
    $game->id = $existing->id;

    // Image rules: use a newly uploaded file if present; otherwise KEEP the
    // existing image (do not wipe it just because the form omitted the field).
    $uploadedPath = take_uploaded_image($images);
    if ($uploadedPath !== null) {
        $game->image = $uploadedPath;
    } else {
        $game->image = $existing->image;
    }

    try {
        $saved = $repo->update($game);
    } catch (Throwable $e) {
        $images->deleteManaged($uploadedPath);
        throw $e;
    }
    if (!$saved) {
        $images->deleteManaged($uploadedPath);
        send_error('Game not found.', 404);
    }

    // Replacement succeeded: remove the previous image if it was replaced.
    if ($uploadedPath !== null && $existing->image !== $uploadedPath) {
        $images->deleteManaged($existing->image);
    }
    send_success($saved);
}

function delete_game($repo, ImageService $images, array $input): void
{
    if (!isset($input['id']) || !ctype_digit((string) $input['id'])) {
        send_error('A valid id is required to delete.', 400);
    }
    $existing = $repo->find((int) $input['id']);
    if (!$existing) {
        send_error('Game not found.', 404);
    }
    if ($repo->delete((int) $input['id'])) {
        $images->deleteManaged($existing->image);
        send_success(['id' => (int) $input['id']]);
    }
    send_error('Game not found.', 404);
}

/**
 * Save an optional uploaded image. Returns the stored relative path, or null
 * when no file was provided. Sends an error response and exits on a bad file.
 */
function take_uploaded_image(ImageService $images): ?string
{
    if (!isset($_FILES['image']) || ($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    $res = $images->saveUpload($_FILES['image']);
    if ($res['error'] !== null) {
        send_error($res['error'], 422);
    }
    return $res['path'];
}
