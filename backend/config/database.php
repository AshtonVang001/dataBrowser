<?php
declare(strict_types=1);

/**
 * database.php — builds the PDO connection from config.local.php.
 *
 * PDO is used with exceptions on and emulated prepares off, so every query
 * goes through real server-side prepared statements (safe against SQL
 * injection). The connection is created once and reused per request.
 */

function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $configFile = __DIR__ . '/config.local.php';
    if (!is_file($configFile)) {
        throw new RuntimeException(
            'Missing backend/config/config.local.php. Copy config.local.example.php and set your credentials.'
        );
    }
    $c = require $configFile;

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=%s',
        $c['host'],
        $c['port'],
        $c['database'],
        $c['charset']
    );

    $pdo = new PDO($dsn, $c['username'], $c['password'], [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    return $pdo;
}
