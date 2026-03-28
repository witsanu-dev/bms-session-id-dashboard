<?php
/**
 * BMS Session SQLite Bridge (T091)
 * Small PHP API for saving/retrieving a Master Session ID in a SQLite database.
 * 
 * Deployment: Place this in public/api/session.php
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Preflight request handling
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit;
}

$db_file = __DIR__ . '/session.db';
$pdo = new PDO("sqlite:$db_file");

// Initialize table if not exists
$pdo->exec("CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)");

// -- HANDLE GET (Retrieve Master Session) --
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare("SELECT value FROM config WHERE key = 'master_session_id'");
    $stmt->execute();
    $row = $stmt->fetch(PDO::FETCH_ASSOC);

    echo json_encode([
        'sessionId' => $row ? $row['value'] : null,
        'status' => 'ok'
    ]);
    exit;
}

// -- HANDLE POST (Save/Update Master Session) --
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    $sessionId = $input['sessionId'] ?? null;

    if (!$sessionId) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing sessionId']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT OR REPLACE INTO config (key, value, updated_at) VALUES ('master_session_id', :val, CURRENT_TIMESTAMP)");
    $stmt->execute([':val' => $sessionId]);

    echo json_encode([
        'status' => 'success',
        'sessionId' => $sessionId
    ]);
    exit;
}
