<?php
// utils/update_reclasification.php
session_start();

// HEADERS PRIMERO - antes de cualquier output
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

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

// Limpiar buffer de salida para evitar output accidental
if (ob_get_length()) ob_clean();

try {
    // Usar $_POST para datos del formulario
    $site_att = $_POST['site_att'] ?? '';
    $week = $_POST['week'] ?? '';
    $new_reclasification = $_POST['new_reclasification'] ?? '';
    $new_category = $_POST['category'] ?? '';
    $original_reclasification = $_POST['original_reclasification'] ?? '';
    $original_category = $_POST['original_category'] ?? '';
    $comentarios_usuario = $_POST['comments'] ?? '';
    $is_admin_or_subadmin = isset($_POST['isAdminOrSubadmin']) ? filter_var($_POST['isAdminOrSubadmin'], FILTER_VALIDATE_BOOLEAN) : false;

    if (empty($site_att) || empty($week)) {
        throw new Exception('Site ATT y Week son requeridos');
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
            error_log("❌ Error move_uploaded_file:");
            error_log("   - Origen: " . $file['tmp_name']);
            error_log("   - Destino: " . $upload_path);
            error_log("   - Error: " . $error['message']);
            error_log("   - Destino existe: " . (file_exists($upload_dir) ? 'SÍ' : 'NO'));
            error_log("   - Destino escribible: " . (is_writable($upload_dir) ? 'SÍ' : 'NO'));
            error_log("   - Origen existe: " . (file_exists($file['tmp_name']) ? 'SÍ' : 'NO'));
    
            throw new Exception('Error al guardar el archivo en el servidor: ' . $error['message']);
        }
    }

    // Iniciar transacción
    $pdo->beginTransaction();

    // 1. Actualizar la reclasificación y/o categoría en sites_label
    $update_fields = [];
    $update_values = [];
    
    // Determinar qué campos actualizar
    $has_category_change = $is_admin_or_subadmin && $new_category !== $original_category;
    $has_reclasification_change = $new_reclasification !== $original_reclasification;
    
    if ($has_category_change) {
        $update_fields[] = "category = ?";
        $update_values[] = $new_category;
    }
    
    if ($has_reclasification_change) {
        $update_fields[] = "reclasification = ?";
        $update_values[] = $new_reclasification;
    }
    
    // Si no hay cambios, lanzar error
    if (empty($update_fields)) {
        throw new Exception('No hay cambios para actualizar');
    }
    
    // Agregar condiciones WHERE
    $update_values[] = $site_att;
    $update_values[] = $week;
    
    $update_query = "UPDATE chronics_evolution.sites_label 
                     SET " . implode(', ', $update_fields) . " 
                     WHERE site_att = ? AND week = ?";
    
    $stmt = $pdo->prepare($update_query);
    $stmt->execute($update_values);
    
    $affected_rows = $stmt->rowCount();

    if ($affected_rows === 0) {
        throw new Exception('No se encontró el registro para actualizar');
    }

    // 2. Registrar en bitácora con los nuevos campos
    $bitacora_query = "INSERT INTO chronics_evolution.bitacora 
                       (site_att, date_update, user, comentarios, evidencia, reclasificacion, estatus) 
                       VALUES (?, NOW(), ?, ?, ?, ?, ?)";
    
    $usuario = $_SESSION['username'] ?? 'Sistema';
    
    // Construir mensaje de bitácora según los cambios
    $comentarios_bitacora = "";
    
    if ($has_category_change && $has_reclasification_change) {
        $comentarios_bitacora = "Se actualizó categoría de '$original_category' a '$new_category' y reclasificación de '$original_reclasification' a '$new_reclasification'";
    } elseif ($has_category_change) {
        $comentarios_bitacora = "Se actualizó categoría de '$original_category' a '$new_category'";
    } elseif ($has_reclasification_change) {
        $comentarios_bitacora = "Se actualizó reclasificación de '$original_reclasification' a '$new_reclasification'";
    }
    
    if (!empty($comentarios_usuario)) {
        $comentarios_bitacora .= "\n" . $comentarios_usuario;        
    }
    
    // Configurar campos de reclasificación y estatus
    $reclasificacion_bitacora = "Si"; // Siempre "Si" cuando se manda a reclasificar
    $estatus_bitacora = "pendiente"; // "pendiente" cuando se manda a reclasificar
    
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
        'message' => 'Cambios guardados exitosamente',
        'affected_rows' => $affected_rows,
        'evidencia' => $evidencia_nombre,
        'changes' => [
            'category_changed' => $has_category_change,
            'reclasification_changed' => $has_reclasification_change
        ]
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
    
    error_log("Update Reclasification Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error guardando cambios',
        'error' => $e->getMessage()
    ]);
}

// Asegurar que no haya output adicional
exit();
?>