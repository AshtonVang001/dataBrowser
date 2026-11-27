<?php
declare(strict_types=1);

require_once __DIR__ . '/../models/Game.php';

/**
 * JsonGameRepository — Stage 3 persistence backed by a JSON file.
 *
 * This is the "demonstrate PHP can persist changes through JSON before MySQL"
 * checkpoint. It is superseded as the live store by GameRepository (MySQL) in
 * Stage 4, but is preserved so the JSON stage stays demonstrable.
 *
 * Safety:
 *   - the data file is initialized from the read-only seed on first use
 *   - every change takes an exclusive lock and does a read-modify-write, so a
 *     concurrent request cannot interleave and clobber records
 *   - a decode failure aborts the write instead of overwriting good data
 */
final class JsonGameRepository
{
    private string $file;
    private string $seedFile;

    public function __construct(string $dataFile, string $seedFile)
    {
        $this->file = $dataFile;
        $this->seedFile = $seedFile;
    }

    /** @return Game[] */
    public function findAll(): array
    {
        $rows = $this->readRows();
        return array_map(fn (array $r) => Game::fromArray($r), $rows);
    }

    public function find(int $id): ?Game
    {
        foreach ($this->readRows() as $row) {
            if ((int) ($row['id'] ?? 0) === $id) {
                return Game::fromArray($row);
            }
        }
        return null;
    }

    public function insert(Game $game): Game
    {
        return $this->mutate(function (array &$rows) use ($game): Game {
            $game->id = $this->nextId($rows);
            $rows[] = $game->jsonSerialize();
            return $game;
        });
    }

    public function update(Game $game): ?Game
    {
        return $this->mutate(function (array &$rows) use ($game): ?Game {
            foreach ($rows as $i => $row) {
                if ((int) ($row['id'] ?? 0) === $game->id) {
                    $rows[$i] = $game->jsonSerialize();
                    return $game;
                }
            }
            return null; // id not found
        });
    }

    public function delete(int $id): bool
    {
        return $this->mutate(function (array &$rows) use ($id): bool {
            foreach ($rows as $i => $row) {
                if ((int) ($row['id'] ?? 0) === $id) {
                    array_splice($rows, $i, 1);
                    return true;
                }
            }
            return false;
        });
    }

    // --- internals ---------------------------------------------------------

    private function nextId(array $rows): int
    {
        $max = 0;
        foreach ($rows as $row) {
            $max = max($max, (int) ($row['id'] ?? 0));
        }
        return $max + 1;
    }

    /** Read rows without locking (callers that only read). */
    private function readRows(): array
    {
        $this->ensureFile();
        $contents = file_get_contents($this->file);
        $decoded = json_decode($contents, true);
        return is_array($decoded) ? $decoded : [];
    }

    /**
     * Run $fn as an atomic read-modify-write under an exclusive lock. $fn
     * receives the rows by reference, mutates them, and returns a value that
     * is passed back to the caller.
     */
    private function mutate(callable $fn)
    {
        $this->ensureFile();
        $fp = fopen($this->file, 'c+');
        if ($fp === false) {
            throw new RuntimeException('Could not open data file.');
        }
        try {
            flock($fp, LOCK_EX);
            $contents = stream_get_contents($fp);
            $rows = $contents === '' ? [] : json_decode($contents, true);
            if (!is_array($rows)) {
                // Refuse to overwrite a file we cannot parse.
                throw new RuntimeException('Data file is corrupt; aborting write.');
            }

            $result = $fn($rows);

            $json = json_encode(array_values($rows), JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, $json . "\n");
            fflush($fp);
            return $result;
        } finally {
            flock($fp, LOCK_UN);
            fclose($fp);
        }
    }

    /** Create the writable data file from the seed the first time it is used. */
    private function ensureFile(): void
    {
        if (is_file($this->file)) {
            return;
        }
        $dir = dirname($this->file);
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $seed = is_file($this->seedFile) ? file_get_contents($this->seedFile) : '[]';
        file_put_contents($this->file, $seed);
    }
}
