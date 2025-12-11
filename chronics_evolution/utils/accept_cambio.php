<?php
// utils/accept_cambio.php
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
    $week = $_POST['week'] ?? '';
    $original_category = $_POST['original_category'] ?? '';
    $new_reclasification = $_POST['new_reclasification'] ?? '';
    $comentarios_usuario = $_POST['comments'] ?? '';

    if (empty($site_att) || empty($week) || empty($new_reclasification)) {
        throw new Exception('Datos incompletos para aceptar el cambio');
    }

    if (empty($comentarios_usuario)) {
        throw new Exception('Los comentarios son requeridos para aceptar el cambio');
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
    }

    // Iniciar transacción
    $pdo->beginTransaction();

    // 1. Actualizar sites_label: category = reclasification, reclasification = '', cambio_aceptado = 'SI'
    $update_query = "UPDATE chronics_evolution.sites_label 
                     SET category = ?, 
                         reclasification = '', 
                         cambio_aceptado = 'SI'
                     WHERE site_att = ? AND week = ?";
    
    $stmt = $pdo->prepare($update_query);
    $stmt->execute([$new_reclasification, $site_att, $week]);
    
    $affected_rows = $stmt->rowCount();

    if ($affected_rows === 0) {
        throw new Exception('No se encontró el registro para actualizar');
    }

    // 2. Registrar en bitácora con los nuevos campos
    $bitacora_query = "INSERT INTO chronics_evolution.bitacora 
                       (site_att, date_update, user, comentarios, evidencia, reclasificacion, estatus) 
                       VALUES (?, NOW(), ?, ?, ?, ?, ?)";
    
    $usuario = $_SESSION['username'] ?? 'Sistema';
    $comentarios_bitacora = "Cambio ACEPTADO: Categoría actualizada de '$original_category' a '$new_reclasification'\n\nComentarios:\n$comentarios_usuario";
    
    // Configurar campos de reclasificación y estatus
    $reclasificacion_bitacora = "Si"; // Siempre "Si" cuando se procesa una reclasificación
    $estatus_bitacora = "Si"; // "Si" cuando se ACEPTA el cambio
    
    $stmt_bitacora = $pdo->prepare($bitacora_query);
    $stmt_bitacora->execute([
        $site_att, 
        $usuario, 
        $comentarios_bitacora, 
        $evidencia_nombre,
        $reclasificacion_bitacora,
        $estatus_bitacora
    ]);

    // Confirmar transacción
    $pdo->commit();

    echo json_encode([
        'success' => true,
        'message' => 'Cambio aceptado exitosamente',
        'affected_rows' => $affected_rows,
        'evidencia' => $evidencia_nombre
    ]);

} catch (Exception $e) {
    // Revertir transacción en caso de error
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    
    // Eliminar archivo si se subió pero hubo error después
    if (isset($upload_path) && file_exists($upload_path)) {
        unlink($upload_path);
    }
    
    error_log("Accept Cambio Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error aceptando el cambio',
        'error' => $e->getMessage()
    ]);
}
?>