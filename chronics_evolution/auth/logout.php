<?php
// Iniciar sesión si no está iniciada
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Debug: mostrar estado antes de cerrar
error_log("?? Cerrando sesión para usuario: " . ($_SESSION['username'] ?? 'unknown'));

// Limpiar todas las variables de sesión
$_SESSION = [];

// Borrar cookie de sesión
if (isset($_COOKIE[session_name()])) {
    setcookie(session_name(), '', time() - 3600, '/');
}

// Destruir sesión
session_destroy();

// Headers para evitar cache
header("Cache-Control: no-cache, no-store, must-revalidate");
header("Pragma: no-cache");
header("Expires: 0");

// Redirigir al login
header('Location: login.php');
exit;
?>