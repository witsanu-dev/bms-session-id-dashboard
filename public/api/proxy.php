<?php
/**
 * BMS SQL Proxy Bridge
 * 
 * This script bypasses CORS and Mixed Content (HTTPS/HTTP) issues by 
 * proxying SQL requests through the server side.
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-BMS-Target-URL');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// 1. Validate Input
$targetUrl = $_SERVER['HTTP_X_BMS_TARGET_URL'] ?? null;
$authToken = $_SERVER['HTTP_AUTHORIZATION'] ?? null;
$method = $_SERVER['REQUEST_METHOD'];

if (!$targetUrl) {
    echo json_encode(['MessageCode' => 400, 'Message' => 'Missing target URL']);
    exit;
}

// 2. Setup cURL
$ch = curl_init($targetUrl);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);

if ($method === 'POST') {
    $rawBody = file_get_contents('php://input');
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $rawBody);
}

$headers = ['Accept: application/json'];
if ($authToken) {
    $headers[] = 'Authorization: ' . $authToken;
}
if ($method === 'POST') {
    $headers[] = 'Content-Type: application/json';
}

curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
curl_setopt($ch, CURLOPT_TIMEOUT, 90);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false); 
curl_setopt($ch, CURLOPT_SSL_VERIFYHOST, false);

// 4. Execute
$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$error = curl_error($ch);

curl_close($ch);

// 5. Return Response
if ($error) {
    http_response_code(502);
    echo json_encode([
        'MessageCode' => 502, 
        'Message' => 'Proxy Gateway Error: ' . $error,
        'proxy_target' => $targetUrl
    ]);
} else {
    http_response_code($httpCode);
    echo $response;
}
