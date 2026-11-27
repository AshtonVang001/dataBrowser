<?php
declare(strict_types=1);

/**
 * JSON response helpers. Every endpoint returns the same envelope shape so the
 * JavaScript client can handle responses uniformly:
 *
 *   success: { "success": true,  "data": ... }
 *   error:   { "success": false, "error": { "message": "..." } }
 */

function send_json(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES);
    exit;
}

function send_success($data = null, int $status = 200): void
{
    send_json(['success' => true, 'data' => $data], $status);
}

/**
 * Send an error response. $message is safe to show to the user; never pass raw
 * SQL or exception text here (log that server-side instead).
 */
function send_error(string $message, int $status = 400): void
{
    send_json(['success' => false, 'error' => ['message' => $message]], $status);
}
