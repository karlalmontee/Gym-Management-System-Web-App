<?php
error_reporting(E_ALL);
ini_set('display_errors', '1');

$basePath = __DIR__ . '/..';
$logFile = $basePath . '/storage/logs/laravel.log';

// Step 1: Clear
if (isset($_GET['step']) && $_GET['step'] === '1') {
    file_put_contents($logFile, '');
    echo "<h2 style='color:green'>✅ Log cleared! (size: " . filesize($logFile) . " bytes)</h2>";
    echo "<h3>Now do this:</h3>";
    echo "<ol>";
    echo "<li>Go to <a href='https://gymflow.autopilotvirtual.com/member/register' target='_blank'>gymflow.autopilotvirtual.com/member/register</a></li>";
    echo "<li>Click <b>Google</b> button and choose an account</li>";
    echo "<li>After you see the error, <a href='?step=2'>click here for Step 2</a></li>";
    echo "</ol>";
    exit;
}

// Step 2: Read fresh log
if (isset($_GET['step']) && $_GET['step'] === '2') {
    $size = file_exists($logFile) ? filesize($logFile) : 0;
    echo "<h2>Fresh Log After Sign-in Attempt</h2>";
    echo "<p>Log size: <b>" . number_format($size) . " bytes</b></p>";
    
    if ($size === 0) {
        echo "<h3 style='color:green'>✅ No errors in log! The backend might be working now.</h3>";
        echo "<p>The 500 error might be from an older cached response. Try hard-refreshing (Ctrl+Shift+R) on the register page.</p>";
    } else {
        $content = file_get_contents($logFile);
        echo "<pre style='background:#111;color:#0f0;padding:10px;font-size:11px;max-height:800px;overflow:auto;white-space:pre-wrap;'>" . htmlspecialchars($content) . "</pre>";
    }
    exit;
}

// Default: show instructions
echo "<h2>Debug Steps</h2>";
echo "<p>Current log size: <b>" . number_format(file_exists($logFile) ? filesize($logFile) : 0) . " bytes</b></p>";
echo "<h3><a href='?step=1'>👉 Click here to start Step 1 (clear log)</a></h3>";
