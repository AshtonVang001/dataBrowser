<?php
declare(strict_types=1);

/**
 * migrate.php — import the original JSON collection into MySQL (Week 13).
 *
 * Run from the project root:  php database/migrate.php
 *
 * Properties required by the assignment:
 *   - validates the JSON structure before touching the database
 *   - preserves the original seed ids (insertWithId)
 *   - is idempotent: re-running skips ids that already exist and NEVER
 *     overwrites a record that may have been edited in the app
 *   - runs inside a transaction and reports successes/skips/failures
 *
 * It assumes the schema already exists (run database/schema.sql first).
 */

require_once __DIR__ . '/../backend/config/database.php';
require_once __DIR__ . '/../backend/models/Game.php';
require_once __DIR__ . '/../backend/utils/validation.php';
require_once __DIR__ . '/../backend/repositories/GameRepository.php';

$seedFile = __DIR__ . '/seed.json';

$raw = @file_get_contents($seedFile);
if ($raw === false) {
    fwrite(STDERR, "Could not read $seedFile\n");
    exit(1);
}
$items = json_decode($raw, true);
if (!is_array($items)) {
    fwrite(STDERR, "seed.json is not a valid JSON array\n");
    exit(1);
}

try {
    $pdo = get_pdo();
} catch (Throwable $e) {
    fwrite(STDERR, 'Database connection failed: ' . $e->getMessage() . "\n");
    exit(1);
}
$repo = new GameRepository($pdo);

$inserted = 0;
$skipped  = 0;
$failed   = 0;

$pdo->beginTransaction();
try {
    foreach ($items as $i => $item) {
        // Validate each record the same way the API would.
        $check = validate_game_input($item);
        if ($check['errors']) {
            fwrite(STDERR, "  row $i invalid: " . implode(' ', $check['errors']) . "\n");
            $failed++;
            continue;
        }
        $game = $check['game'];
        $game->id = isset($item['id']) ? (int) $item['id'] : null;

        if ($game->id !== null && $repo->exists($game->id)) {
            // Already present — do not overwrite possibly-edited data.
            $skipped++;
            continue;
        }

        if ($game->id !== null) {
            $repo->insertWithId($game);
        } else {
            $repo->insert($game);
        }
        $inserted++;
    }
    $pdo->commit();
} catch (Throwable $e) {
    $pdo->rollBack();
    fwrite(STDERR, 'Migration aborted, rolled back: ' . $e->getMessage() . "\n");
    exit(1);
}

echo "Migration complete.\n";
echo "  inserted: $inserted\n";
echo "  skipped (already present): $skipped\n";
echo "  failed (invalid): $failed\n";
exit($failed > 0 ? 2 : 0);
