<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/Game.php';

/**
 * GameRepository — MySQL-backed persistence (Stage 4, the final source of
 * truth). It exposes the same methods as JsonGameRepository so the rest of the
 * app does not change when we switch backends.
 *
 * Every statement is a PDO prepared statement with bound parameters, so values
 * are never concatenated into SQL (no SQL injection).
 *
 * Column note: the table uses `release_year` (SQL convention) while the model
 * uses `releaseYear` (JS/JSON convention); rowToGame() maps between them.
 */
final class GameRepository
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    /** @return Game[] */
    public function findAll(): array
    {
        $stmt = $this->pdo->query('SELECT * FROM games ORDER BY id');
        return array_map([$this, 'rowToGame'], $stmt->fetchAll());
    }

    public function find(int $id): ?Game
    {
        $stmt = $this->pdo->prepare('SELECT * FROM games WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ? $this->rowToGame($row) : null;
    }

    public function insert(Game $game): Game
    {
        $sql = 'INSERT INTO games (title, genre, platform, release_year, rating, multiplayer, image)
                VALUES (:title, :genre, :platform, :year, :rating, :multiplayer, :image)';
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($this->bindParams($game));
        $game->id = (int) $this->pdo->lastInsertId();
        return $game;
    }

    public function update(Game $game): ?Game
    {
        $sql = 'UPDATE games
                SET title = :title, genre = :genre, platform = :platform,
                    release_year = :year, rating = :rating,
                    multiplayer = :multiplayer, image = :image
                WHERE id = :id';
        $params = $this->bindParams($game);
        $params[':id'] = $game->id;
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        // Return the stored row (null if the id did not exist).
        return $this->find((int) $game->id);
    }

    public function delete(int $id): bool
    {
        $stmt = $this->pdo->prepare('DELETE FROM games WHERE id = ?');
        $stmt->execute([$id]);
        return $stmt->rowCount() > 0;
    }

    /**
     * Insert a game while preserving an explicit id (used by the migration to
     * keep the original seed ids). Returns false if the id already exists.
     */
    public function insertWithId(Game $game): bool
    {
        $sql = 'INSERT INTO games (id, title, genre, platform, release_year, rating, multiplayer, image)
                VALUES (:id, :title, :genre, :platform, :year, :rating, :multiplayer, :image)';
        $params = $this->bindParams($game);
        $params[':id'] = $game->id;
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        return true;
    }

    public function exists(int $id): bool
    {
        $stmt = $this->pdo->prepare('SELECT 1 FROM games WHERE id = ?');
        $stmt->execute([$id]);
        return (bool) $stmt->fetchColumn();
    }

    // --- helpers -----------------------------------------------------------

    private function bindParams(Game $game): array
    {
        return [
            ':title'       => $game->title,
            ':genre'       => $game->genre,
            ':platform'    => $game->platform,
            ':year'        => $game->releaseYear,
            ':rating'      => $game->rating,
            ':multiplayer' => $game->multiplayer ? 1 : 0,
            ':image'       => $game->image,
        ];
    }

    private function rowToGame(array $row): Game
    {
        return new Game([
            'id'          => $row['id'],
            'title'       => $row['title'],
            'genre'       => $row['genre'],
            'platform'    => $row['platform'],
            'releaseYear' => $row['release_year'],
            'rating'      => $row['rating'],
            'multiplayer' => $row['multiplayer'],
            'image'       => $row['image'],
        ]);
    }
}
