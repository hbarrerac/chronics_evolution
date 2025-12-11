<?php
// utils/reject_cambio.php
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
    $comentarios_usuario = $_POST['comments'] ?? '';

    if (empty($site_att) || empty($week)) {
        throw new Exception('Datos incompletos para rechazar el cambio');
    }

    if (empty($comentarios_usuario)) {
        throw new Exception('Los comentarios son requeridos para rechazar el cambio');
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

    // 1. Obtener la reclasificación actual antes de borrarla (para el registro)
    $select_query = "SELECT reclasification, category FROM chronics_evolution.sites_label 
                     WHERE site_att = ? AND week = ?";
    $stmt_select = $pdo->prepare($select_query);
    $stmt_select->execute([$site_att, $week]);
    $current_data = $stmt_select->fetch();

    if (!$current_data) {
        throw new Exception('No se encontró el registro');
    }

    $reclasification = $current_data['reclasification'];
    $category = $current_data['category'];

    // 2. Actualizar sites_label: reclasification = '', cambio_aceptado = 'NO'
    $update_query = "UPDATE chronics_evolution.sites_label 
                     SET reclasification = '', 
                         cambio_aceptado = 'NO'
                     WHERE site_att = ? AND week = ?";
    
    $stmt = $pdo->prepare($update_query);
    $stmt->execute([$site_att, $week]);
    
    $affected_rows = $stmt->rowCount();

    if ($affected_rows === 0) {
        throw new Exception('No se pudo actualizar el registro');
    }

    // 3. Registrar en bitácora con los nuevos campos
    $bitacora_query = "INSERT INTO chronics_evolution.bitacora 
                       (site_att, date_update, user, comentarios, evidencia, reclasificacion, estatus) 
                       VALUES (?, NOW(), ?, ?, ?, ?, ?)";
    
    $usuario = $_SESSION['username'] ?? 'Sistema';
    $comentarios_bitacora = "Cambio RECHAZADO: Reclasificación '$reclasification' descartada. Categoría mantiene '$category'\n\nComentarios:\n$comentarios_usuario";
    
    // Configurar campos de reclasificación y estatus
    $reclasificacion_bitacora = "Si"; // Siempre "Si" cuando se procesa una reclasificación
    $estatus_bitacora = "No"; // "No" cuando se RECHAZA el cambio
    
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
        'message' => 'Cambio rechazado exitosamente',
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
    
    error_log("Reject Cambio Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error rechazando el cambio',
        'error' => $e->getMessage()
    ]);
}
?>