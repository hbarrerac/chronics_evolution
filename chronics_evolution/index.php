<?php
session_start();

// Redirigir al dashboard si está logueado, sino al login
if (isset($_SESSION['logged_in']) && $_SESSION['logged_in'] === true) {
    header('Location: dashboard.php');
    exit;
} else {
    header('Location: auth/login.php');
    exit;
}
?>