<?php

ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// utils/secure_config.php
/**
 * Sistema de configuración segura unificado
 * Reemplaza múltiples archivos de configuración
 */

function getDatabaseConfig() {
    static $config = null;
    
    if ($config !== null) {
        return $config; // Cache para múltiples llamadas
    }
    


    $encrypted_config = __DIR__ . '/../config/secure_config.enc';

    if (file_exists($encrypted_config) && is_readable($encrypted_config)) {
        try {
            $config = loadEncryptedConfig();

            if ($config) {
                return $config;
            }
        } catch (Exception $e) {
            error_log("Error cargando config cifrada: " . $e->getMessage());
        }
    }
    
    // 2. Fallback a config simple (desarrollo)
    $simple_config = __DIR__ . '/../config/config.php';
    if (file_exists($simple_config)) {
        $config = require $simple_config;
        
        // Validar configuración mínima
        if (validateConfig($config)) {
            return $config;
        }
    }
    
    throw new Exception("No se pudo cargar ninguna configuración de base de datos");
}

function loadEncryptedConfig() {
    $config_key_file = __DIR__ . '/../config/config_key.php';
    
    if (!file_exists($config_key_file)) {
        throw new Exception("Archivo de clave no encontrado");
    }
    
    require_once $config_key_file;
    
    if (!defined('CONFIG_KEY')) {
        throw new Exception("Clave de configuración no definida");
    }
    
    $encrypted_file = __DIR__ . '/../config/secure_config.enc';
    $encrypted_data = base64_decode(file_get_contents($encrypted_file));

    $iv = substr(hash('sha256', CONFIG_KEY), 0, 16);
    
    $decrypted = openssl_decrypt($encrypted_data, 'aes-256-cbc', CONFIG_KEY, 0, $iv);


    if (!$decrypted) {
        throw new Exception("Error al descifrar configuración");
    }
    
    $config = json_decode($decrypted, true);
    
    if (!validateConfig($config)) {
        throw new Exception("Configuración cifrada inválida");
    }
   
    return $config;
}

function validateConfig($config) {
    $required = ['db_host', 'db_name', 'db_user', 'db_pass'];
    
    foreach ($required as $key) {
        if (!isset($config[$key]) || empty($config[$key])) {
            error_log("Configuración inválida: falta '$key'");
            return false;
        }
    }
    
    return true;
}

// Función para migrar config simple a cifrada (opcional)
function migrateToEncryptedConfig($new_key = null) {
    $simple_config = __DIR__ . '/../config/config.php';
    
    if (!file_exists($simple_config)) {
        throw new Exception("Archivo de configuración simple no encontrado");
    }
    
    $config = require $simple_config;
    
    if (!$new_key) {
        $new_key = bin2hex(random_bytes(16)); // Clave aleatoria segura
    }
    
    $iv = substr(hash('sha256', $new_key), 0, 16);
    $encrypted = openssl_encrypt(
        json_encode($config), 
        'aes-256-cbc', 
        $new_key, 
        0, 
        $iv
    );
    
    // Guardar archivo cifrado
    file_put_contents(
        __DIR__ . '/../config/secure_config.enc', 
        base64_encode($encrypted)
    );
    
    // Guardar nueva clave
    file_put_contents(
        __DIR__ . '/../config/config_key.php', 
        "<?php\ndefine('CONFIG_KEY', '$new_key');\n?>"
    );
    
    return true;
}
?>