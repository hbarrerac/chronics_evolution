<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

session_start();

// Simular sesión para testing (COMENTA ESTO EN PRODUCCIÓN)
$_SESSION['logged_in'] = true;
$_SESSION['role'] = 'admin';
$_SESSION['username'] = 'testuser';

header('Content-Type: application/json');

try {
    // Verificar si se envió un archivo
    if (!isset($_FILES['chronic_file'])) {
        throw new Exception('No se recibió ningún archivo');
    }

    echo json_encode([
        'success' => true,
        'message' => 'Archivo recibido correctamente',
        'file_info' => [
            'name' => $_FILES['chronic_file']['name'],
            'size' => $_FILES['chronic_file']['size'],
            'type' => $_FILES['chronic_file']['type']
        ]
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Error: ' . $e->getMessage()
    ]);
}
?>