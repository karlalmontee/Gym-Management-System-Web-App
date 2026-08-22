<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');

echo "<h3>Adding facebook_id column to users table...</h3>";

$basePath = __DIR__ . '/..';

// Load .env manually
$envFile = $basePath . '/.env';
$env = [];
if (file_exists($envFile)) {
    $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (str_starts_with(trim($line), '#')) continue;
        if (strpos($line, '=') === false) continue;
        [$key, $val] = explode('=', $line, 2);
        $env[trim($key)] = trim($val);
    }
}

$host = $env['DB_HOST'] ?? 'localhost';
$db = $env['DB_DATABASE'] ?? '';
$user = $env['DB_USERNAME'] ?? '';
$pass = $env['DB_PASSWORD'] ?? '';
$port = $env['DB_PORT'] ?? '3306';

try {
    $pdo = new PDO("mysql:host=$host;port=$port;dbname=$db", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Database connected<br>";

    // Check if column already exists
    $stmt = $pdo->query("SHOW COLUMNS FROM users LIKE 'facebook_id'");
    if ($stmt->rowCount() > 0) {
        echo "⚠️ facebook_id column already exists — skipping<br>";
    } else {
        // Find google_id column position
        $stmt = $pdo->query("SHOW COLUMNS FROM users LIKE 'google_id'");
        if ($stmt->rowCount() > 0) {
            $pdo->exec("ALTER TABLE users ADD COLUMN facebook_id VARCHAR(255) NULL AFTER google_id");
        } else {
            $pdo->exec("ALTER TABLE users ADD COLUMN facebook_id VARCHAR(255) NULL");
        }
        echo "✅ facebook_id column added successfully<br>";
    }

    // Also add FIREBASE_PROJECT_ID reminder
    echo "<h3>Don't forget!</h3>";
    echo "Add this line to your <b>.env</b> file on the server:<br>";
    echo "<code>FIREBASE_PROJECT_ID=gymflow-75341</code><br>";

    echo "<h3>✅ Migration complete!</h3>";
    echo "<p><b>⚠️ DELETE this file after running!</b></p>";

} catch (PDOException $e) {
    echo "❌ Database error: " . $e->getMessage() . "<br>";
}
