<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/Game.php';

/**
 * Validate and sanitize an incoming game payload (an associative array from
 * JSON or form fields). All user input is treated as untrusted.
 *
 * Returns ['errors' => string[], 'game' => Game|null]. When 'errors' is empty,
 * 'game' is a clean Game ready to persist. The caller decides the id handling
 * (keep for update, ignore for insert).
 */
function validate_game_input(array $input): array
{
    $errors = [];

    $title = trim((string) ($input['title'] ?? ''));
    if ($title === '') {
        $errors[] = 'Title is required.';
    } elseif (mb_strlen($title) > 100) {
        $errors[] = 'Title must be 100 characters or fewer.';
    }

    $genre = (string) ($input['genre'] ?? '');
    if (!in_array($genre, Game::GENRES, true)) {
        $errors[] = 'Genre must be one of the allowed categories.';
    }

    $platform = (string) ($input['platform'] ?? '');
    if (!in_array($platform, Game::PLATFORMS, true)) {
        $errors[] = 'Platform must be one of the allowed platforms.';
    }

    // Release year: a plausible integer range.
    $yearRaw = $input['releaseYear'] ?? '';
    if (!is_numeric($yearRaw) || (string) (int) $yearRaw !== (string) $yearRaw) {
        $errors[] = 'Release year must be a whole number.';
        $year = 0;
    } else {
        $year = (int) $yearRaw;
        if ($year < 1970 || $year > 2100) {
            $errors[] = 'Release year must be between 1970 and 2100.';
        }
    }

    // Rating: 0–10 float.
    $ratingRaw = $input['rating'] ?? '';
    if (!is_numeric($ratingRaw)) {
        $errors[] = 'Rating must be a number.';
        $rating = 0.0;
    } else {
        $rating = round((float) $ratingRaw, 1);
        if ($rating < 0 || $rating > 10) {
            $errors[] = 'Rating must be between 0 and 10.';
        }
    }

    $multiplayer = Game::toBool($input['multiplayer'] ?? false);

    // Image is an optional path/filename managed by the server; never trust a
    // caller-supplied path with directory separators.
    $image = trim((string) ($input['image'] ?? ''));
    if ($image !== '' && (str_contains($image, '..') || str_starts_with($image, '/'))) {
        $errors[] = 'Image path is not valid.';
        $image = '';
    }

    if ($errors) {
        return ['errors' => $errors, 'game' => null];
    }

    $game = new Game([
        'id'          => $input['id'] ?? null,
        'title'       => $title,
        'genre'       => $genre,
        'platform'    => $platform,
        'releaseYear' => $year,
        'rating'      => $rating,
        'multiplayer' => $multiplayer,
        'image'       => $image,
    ]);

    return ['errors' => [], 'game' => $game];
}
