<?php
declare(strict_types=1);

/**
 * Game — the PHP counterpart of the JavaScript Game class. It mirrors the same
 * fields and types so an item round-trips cleanly between the browser, the
 * server, and the data store (JSON file or MySQL).
 */
final class Game implements JsonSerializable
{
    /** Allowed category values. Kept in sync with Game.GENRES in the JS. */
    public const GENRES = [
        'Action-Adventure', 'Battle Royale', 'Metroidvania', 'Party',
        'Platformer', 'Sandbox', 'Simulation', 'Sports',
    ];

    public const PLATFORMS = ['PC', 'Nintendo Switch', 'PlayStation', 'Xbox', 'Mobile'];

    public ?int $id;
    public string $title;
    public string $genre;
    public string $platform;
    public int $releaseYear;
    public float $rating;
    public bool $multiplayer;
    public string $image;

    public function __construct(array $data = [])
    {
        $this->id          = isset($data['id']) && $data['id'] !== '' ? (int) $data['id'] : null;
        $this->title       = (string) ($data['title'] ?? '');
        $this->genre       = (string) ($data['genre'] ?? '');
        $this->platform    = (string) ($data['platform'] ?? '');
        $this->releaseYear = (int) ($data['releaseYear'] ?? 0);
        $this->rating      = (float) ($data['rating'] ?? 0);
        $this->multiplayer = self::toBool($data['multiplayer'] ?? false);
        $this->image       = (string) ($data['image'] ?? '');
    }

    public static function fromArray(array $data): Game
    {
        return new Game($data);
    }

    /** Normalize mixed truthy values (true/1/"1"/"true"/"on") to a real bool. */
    public static function toBool($value): bool
    {
        if (is_bool($value)) {
            return $value;
        }
        if (is_numeric($value)) {
            return (int) $value !== 0;
        }
        $v = strtolower(trim((string) $value));
        return in_array($v, ['1', 'true', 'yes', 'on'], true);
    }

    /** Shape used for JSON responses (json_encode calls this automatically). */
    public function jsonSerialize(): array
    {
        return [
            'id'          => $this->id,
            'title'       => $this->title,
            'genre'       => $this->genre,
            'platform'    => $this->platform,
            'releaseYear' => $this->releaseYear,
            'rating'      => $this->rating,
            'multiplayer' => $this->multiplayer,
            'image'       => $this->image,
        ];
    }
}
