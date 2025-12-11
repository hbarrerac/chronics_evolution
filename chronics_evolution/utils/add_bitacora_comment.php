<?php
// utils/add_bitacora_comment.php
session_start();
header('Content-Type: application/json');

// Verificar autenticación
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

require_once 'db_connect.php';

// Configuración para archivos - RUTA ABSOLUTA
$upload_dir = $_SERVER['DOCUMENT_ROOT'] . '/chronics_evolution/evidence/';
$max_file_size = 5 * 1024 * 1024; // 5MB
$allowed_types = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'xls', 'xlsx'];

try {
    // Usar $_POST para datos del formulario
    $site_att = $_POST['site_att'] ?? '';
    $comentarios_usuario = $_POST['comments'] ?? '';

    if (empty($site_att)) {
        throw new Exception('Site ATT es requerido');
    }

    if (empty($comentarios_usuario)) {
        throw new Exception('Los comentarios son requeridos');
    }

    // Manejar archivo subido
    $evidencia_nombre = '';
    if (isset($_FILES['evidence_file']) && $_FILES['evidence_file']['error'] === UPLOAD_ERR_OK) {
        $file = $_FILES['evidence_file'];
        
        // Validaciones del archivo
        if ($file['size'] > $max_file_size) {
            throw new Exception('El archivo es demasiado grande. Máximo 5MB permitido.');
        }
        
        $file_extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
        if (!in_array($file_extension, $allowed_types)) {
            throw new Exception('Tipo de archivo no permitido. Formatos aceptados: ' . implode(', ', $allowed_types));
        }
        
        // Generar nombre único para el archivo
        $evidencia_nombre = time() . '_' . uniqid() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $file['name']);
        $upload_path = $upload_dir . $evidencia_nombre;
        
        // Mover el archivo a la carpeta de evidencias
        if (!move_uploaded_file($file['tmp_name'], $upload_path)) {
            $error = error_get_last();
            throw new Exception('Error al guardar el archivo en el servidor: ' . $error['message']);
        }
    } else {
        throw new Exception('La evidencia es requerida');
    }

    // Insertar en bitácora
    $bitacora_query = "INSERT INTO chronics_evolution.bitacora 
                       (site_att, date_update, user, comentarios, evidencia) 
                       VALUES (?, NOW(), ?, ?, ?)";
    
    $usuario = $_SESSION['username'] ?? 'Sistema';
    
    $stmt = $pdo->prepare($bitacora_query);
    $stmt->execute([$site_att, $usuario, $comentarios_usuario, $evidencia_nombre]);

    echo json_encode([
        'success' => true,
        'message' => 'Comentario agregado exitosamente a la bitácora',
        'evidencia' => $evidencia_nombre
    ]);

} catch (Exception $e) {
    // Eliminar archivo si se subió pero hubo error después
    if (isset($upload_path) && file_exists($upload_path)) {
        unlink($upload_path);
    }
    
    error_log("Add Bitacora Comment Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error agregando comentario a la bitácora',
        'error' => $e->getMessage()
    ]);
}

exit();
?>