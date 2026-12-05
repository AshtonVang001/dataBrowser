<?php
declare(strict_types=1);

/**
 * queries.php — predefined database queries for the Week 14 query interface.
 *
 *   GET api/queries.php?type=<name>&...params
 *
 * Only an allowlisted set of query types is accepted; there is no raw-SQL
 * interface. Every query is a prepared statement with bound, validated
 * parameters. Each response includes column headers so the client can render a
 * table even when there are zero rows.
 *
 * Response data shape:
 *   { "type": "...", "label": "...", "columns": [...], "rows": [ {..}, .. ] }
 */

require_once __DIR__ . '/../../backend/config/app.php';
require_once __DIR__ . '/../../backend/config/database.php';

try {
    $pdo = get_pdo();
} catch (Throwable $e) {
    error_log('queries.php db error: ' . $e->getMessage());
    send_error('Database is not available.', 500);
}

$type = (string) ($_GET['type'] ?? '');

try {
    switch ($type) {
        case 'all':
            respond('all', 'All games',
                ['id', 'title', 'genre', 'platform', 'release_year', 'rating', 'multiplayer'],
                $pdo->query('SELECT id, title, genre, platform, release_year, rating, multiplayer
                             FROM games ORDER BY id')->fetchAll());
            break;

        case 'by_genre':
            $genre = (string) ($_GET['genre'] ?? '');
            if (!in_array($genre, Game::GENRES, true)) {
                send_error('Unknown genre.', 400);
            }
            $stmt = $pdo->prepare('SELECT id, title, platform, release_year, rating
                                   FROM games WHERE genre = ? ORDER BY rating DESC');
            $stmt->execute([$genre]);
            respond('by_genre', 'Games in genre: ' . $genre,
                ['id', 'title', 'platform', 'release_year', 'rating'], $stmt->fetchAll());
            break;

        case 'multiplayer':
            $rows = $pdo->query('SELECT id, title, genre, platform, rating
                                 FROM games WHERE multiplayer = 1 ORDER BY title')->fetchAll();
            respond('multiplayer', 'Multiplayer games',
                ['id', 'title', 'genre', 'platform', 'rating'], $rows);
            break;

        case 'rating_above':
            $min = $_GET['min'] ?? '';
            if (!is_numeric($min)) {
                send_error('Minimum rating must be a number.', 400);
            }
            $min = max(0, min(10, (float) $min));
            $stmt = $pdo->prepare('SELECT id, title, genre, rating
                                   FROM games WHERE rating >= ? ORDER BY rating DESC');
            $stmt->execute([$min]);
            respond('rating_above', 'Games rated ' . number_format($min, 1) . ' or higher',
                ['id', 'title', 'genre', 'rating'], $stmt->fetchAll());
            break;

        case 'year_range':
            $from = $_GET['from'] ?? '';
            $to   = $_GET['to'] ?? '';
            if (!ctype_digit((string) $from) || !ctype_digit((string) $to)) {
                send_error('Year range must be whole numbers.', 400);
            }
            $from = (int) $from;
            $to   = (int) $to;
            if ($from > $to) {
                [$from, $to] = [$to, $from];
            }
            $stmt = $pdo->prepare('SELECT id, title, genre, release_year, rating
                                   FROM games WHERE release_year BETWEEN ? AND ?
                                   ORDER BY release_year');
            $stmt->execute([$from, $to]);
            // Build the label by concatenation: in a double-quoted string the
            // "–" (en dash, a multibyte char) would be swallowed into the
            // $from variable name, breaking the interpolation.
            respond('year_range', 'Games released ' . $from . '–' . $to,
                ['id', 'title', 'genre', 'release_year', 'rating'], $stmt->fetchAll());
            break;

        case 'count_by_genre':
            $rows = $pdo->query('SELECT genre, COUNT(*) AS total
                                 FROM games GROUP BY genre ORDER BY total DESC, genre')->fetchAll();
            respond('count_by_genre', 'Number of games per genre',
                ['genre', 'total'], $rows);
            break;

        case 'avg_rating_by_genre':
            $rows = $pdo->query('SELECT genre, ROUND(AVG(rating), 2) AS avg_rating,
                                        MIN(rating) AS min_rating, MAX(rating) AS max_rating
                                 FROM games GROUP BY genre ORDER BY avg_rating DESC')->fetchAll();
            respond('avg_rating_by_genre', 'Average / min / max rating per genre',
                ['genre', 'avg_rating', 'min_rating', 'max_rating'], $rows);
            break;

        default:
            send_error('Unknown query type.', 400);
    }
} catch (Throwable $e) {
    error_log('queries.php error: ' . $e->getMessage());
    send_error('A server error occurred while running the query.', 500);
}

function respond(string $type, string $label, array $columns, array $rows): void
{
    send_success([
        'type'    => $type,
        'label'   => $label,
        'columns' => $columns,
        'rows'    => $rows,
        'count'   => count($rows),
    ]);
}
