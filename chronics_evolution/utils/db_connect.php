<?php

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

/**
 * db_connect.php - Conexión segura a base de datos
 */

// Requerir el sistema de configuración segura
require_once __DIR__ . '/secure_config.php';

try {

    $config = getDatabaseConfig();
    
    // Crear conexión PDO
    $pdo = new PDO(
        "mysql:host={$config['db_host']};dbname={$config['db_name']};charset=utf8mb4",
        $config['db_user'],
        $config['db_pass'],
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false
        ]
    );
    
} catch (Exception $e) {
    // Log del error
    error_log("Database connection error: " . $e->getMessage());
    
    // Respuesta para el usuario
    http_response_code(500);
    header('Content-Type: application/json');
    
    // Mensaje detallado para debugging
    die(json_encode([
        'error' => 'Database connection failed',
        'message' => $e->getMessage()
    ]));
}

return $pdo;
?>