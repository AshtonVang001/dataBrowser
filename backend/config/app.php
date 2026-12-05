<?php
declare(strict_types=1);

/**
 * app.php — shared bootstrap: path constants and the repository factory.
 *
 * Only this file decides which persistence backend is "live". Stage 3 used the
 * JSON file; Stage 4 switched make_game_repository() to the MySQL repository.
 * Endpoints never hard-code the backend, so the switch happens in one place.
 */

define('BASE_PATH', dirname(__DIR__, 2));          // project root
define('PUBLIC_PATH', BASE_PATH . '/public');
define('UPLOAD_DIR', PUBLIC_PATH . '/img/uploads');
define('SEED_FILE', BASE_PATH . '/database/seed.json');
define('JSON_DATA_FILE', BASE_PATH . '/backend/data/games.json');

require_once __DIR__ . '/../utils/response.php';
require_once __DIR__ . '/../utils/validation.php';
require_once __DIR__ . '/../models/Game.php';
require_once __DIR__ . '/../services/ImageService.php';
require_once __DIR__ . '/../repositories/JsonGameRepository.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/../repositories/GameRepository.php';

/**
 * Return the active game repository.
 *
 * Stage 4 (current): MySQL is the single source of truth — every CRUD request
 * goes through GameRepository on a PDO connection using prepared statements.
 *
 * The Stage 3 JsonGameRepository is still required above so the JSON stage
 * stays demonstrable, but it is no longer the live store. Swapping persistence
 * happens only here; no endpoint changes.
 */
function make_game_repository()
{
    return new GameRepository(get_pdo());
}

function make_image_service(): ImageService
{
    return new ImageService(UPLOAD_DIR, 'uploads/');
}
