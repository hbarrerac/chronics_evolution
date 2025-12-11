<?php
session_start();
header('Content-Type: application/json');

// Verificar autenticación y permisos
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

// Solo admin y subadmin pueden cargar datos
if (!in_array($_SESSION['role'], ['admin', 'subadmin'])) {
    echo json_encode(['success' => false, 'message' => 'Permisos insuficientes']);
    exit;
}

// Definir valores válidos para label y category
$valid_labels = [
    'OK',
    'CHRONIC RECURRENT',
    'PRECHRONIC 1',
    'MONITORING',
    'PRECHRONIC 2',
    'CHRONIC NEW',
    'MOVER RECURRENT',
    'SOLVED',
    ''
];

$valid_categories = [
    'Eng. Definition',
    'CQI Dynamic Below Target',
    'CQI Dynamic Trend',
    'Seasonality',
    'Alpha',
    'Monitoring',
    'Operational',
    'Operational DCQI',
    'Execution',
    'Support',
    'Support DCQI',
    'Interference',
    'Impacted by Deployment',
    'Impacted by Deployment DCQI',
    'TEF',
    'Others',
    ''
];

try {
    // Verificar si se envió un archivo
    if (!isset($_FILES['chronic_file']) || $_FILES['chronic_file']['error'] !== UPLOAD_ERR_OK) {
        throw new Exception('No se ha seleccionado un archivo válido');
    }

    $file = $_FILES['chronic_file'];
    
    // Validar tipo de archivo
    $allowed_types = ['text/csv', 'application/vnd.ms-excel', 'text/plain'];
    $file_type = mime_content_type($file['tmp_name']);
    
    if (!in_array($file_type, $allowed_types)) {
        throw new Exception('Tipo de archivo no permitido. Solo se permiten archivos CSV.');
    }

    // Validar tamaño (max 10MB)
    if ($file['size'] > 10 * 1024 * 1024) {
        throw new Exception('El archivo es demasiado grande. Máximo 10MB.');
    }

    // ✅ Obtener la conexión directamente
    $pdo = require_once 'db_connect.php';

    // ✅ OBTENER EL USUARIO DEL LOGIN
    $username = $_SESSION['username'] ?? '';
    if (empty($username)) {
        throw new Exception('No se pudo identificar el usuario de la sesión');
    }

    // Procesar el archivo CSV - PRIMERO VALIDAR TODO
    $validation_errors = [];
    $valid_rows = [];

    if (($handle = fopen($file['tmp_name'], 'r')) !== FALSE) {
        // Leer encabezados
        $headers = fgetcsv($handle);
        
        // Validar encabezados requeridos
        $required_headers = ['site_att', 'label', 'week', 'category', 'triage_comments'];
        $missing_headers = array_diff($required_headers, $headers);
        
        if (!empty($missing_headers)) {
            throw new Exception('Encabezados faltantes en el CSV: ' . implode(', ', $missing_headers));
        }

        // Obtener índices de columnas
        $site_att_index = array_search('site_att', $headers);
        $label_index = array_search('label', $headers);
        $week_index = array_search('week', $headers);
        $category_index = array_search('category', $headers);
        $triage_comments_index = array_search('triage_comments', $headers);

        $row_number = 1;
        while (($data = fgetcsv($handle)) !== FALSE) {
            $row_number++;
            
            // Saltar filas vacías
            if (empty(implode('', $data))) {
                continue;
            }

            // Obtener datos
            $site_att = trim($data[$site_att_index] ?? '');
            $label = trim($data[$label_index] ?? '');
            $week = trim($data[$week_index] ?? '');
            $category = trim($data[$category_index] ?? '');
            $triage_comments = trim($data[$triage_comments_index] ?? '');

            // ✅ Si todas las columnas principales están vacías, saltar la fila
            if (empty($site_att) && empty($label) && empty($week) && empty($category) && empty($triage_comments)) {
                continue;
            }

            // Validaciones básicas
            if (empty($site_att) || empty($week)) {
                $validation_errors[] = "Fila $row_number: site_att y week son obligatorios";
                continue;
            }

            // ✅ VALIDAR LABEL
            if (!in_array($label, $valid_labels)) {
                $validation_errors[] = "Fila $row_number: Label '$label' no válido. Valores permitidos: " . implode(', ', $valid_labels);
                continue;
            }

            // ✅ VALIDAR CATEGORY
            if (!in_array($category, $valid_categories)) {
                $validation_errors[] = "Fila $row_number: Category '$category' no válida. Valores permitidos: " . implode(', ', $valid_categories);
                continue;
            }

            // Si pasa todas las validaciones, agregar a filas válidas
            $valid_rows[] = [
                'site_att' => $site_att,
                'label' => $label,
                'week' => $week,
                'category' => $category,
                'triage_comments' => $triage_comments,
                'row_number' => $row_number
            ];
        }

        fclose($handle);

        // ✅ SI HAY ERRORES DE VALIDACIÓN, NO PROCESAR NADA
        if (!empty($validation_errors)) {
            throw new Exception("Se encontraron errores de validación en el archivo CSV:\n" . implode("\n", array_slice($validation_errors, 0, 10)) . (count($validation_errors) > 10 ? "\n... y " . (count($validation_errors) - 10) . " errores más" : ""));
        }

        // ✅ SI NO HAY ERRORES, PROCESAR TODAS LAS FILAS VÁLIDAS
        $pdo->beginTransaction();

        $processed = 0;
        $error_messages = [];

        // Preparar statements
        $site_stmt = $pdo->prepare("
            INSERT INTO sites_label (site_att, label, labelppt, week, week_short, category) 
            VALUES (?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE 
                label = VALUES(label),
                labelppt = VALUES(labelppt),
                week_short = VALUES(week_short),
                category = VALUES(category)
        ");

        $bitacora_stmt = $pdo->prepare("
            INSERT INTO bitacora (site_att, comentarios, date_update, user) 
            VALUES (?, ?, NOW(), ?)
        ");

        // AGREGADO: preparar statement para obtener Comentarios Adicionales
        $comentarios_stmt = $pdo->prepare("
            SELECT `Comentarios Adicionales`
            FROM `cellsenal_e2e`.`4g_chronic_weekly`
            WHERE site_att = ?
            LIMIT 1
        ");

        foreach ($valid_rows as $row) {
            try {
                $site_att = $row['site_att'];
                $label = $row['label'];
                $week = $row['week'];
                $category = $row['category'];
                $triage_comments = $row['triage_comments'];

                // NORMALIZAR week
                $normalized_week = '';
                $week_short = '';
                $week_parts = explode('-', $week);
                
                if (count($week_parts) === 2) {
                    $year = $week_parts[0];
                    $week_num = $week_parts[1];
                    
                    // Normalizar week a formato con cero (2024-01)
                    $week_num_normalized = str_pad($week_num, 2, '0', STR_PAD_LEFT);
                    $normalized_week = $year . '-' . $week_num_normalized;
                    
                    // Generar week_short en formato sin cero (2024-1)
                    $week_num_clean = ltrim($week_num, '0');
                    $week_short = $week_num_clean === '' ? '0' : $week_num_clean;
                    $week_short = $year . '-' . $week_num_clean;
                } else {
                    $normalized_week = $week;
                    $week_short = $week;
                }

                // GENERAR AUTOMÁTICAMENTE: labelppt (mismo que label)
                $labelppt = $label;

                // Insertar en sites_label
                $site_stmt->execute([$site_att, $label, $labelppt, $normalized_week, $week_short, $category]);
                
                // OBTENER COMENTARIOS ADICIONALES DE 4g_chronic_weekly
                $comentarios_stmt->execute([$site_att]);
                $comentarios_adicionales = $comentarios_stmt->fetchColumn();
                if ($comentarios_adicionales === false) {
                    $comentarios_adicionales = '';
                }

                // Insertar en bitacora con Comentarios Adicionales (si existen)
                if (!empty($comentarios_adicionales)) {
                    $bitacora_stmt->execute([$site_att, $comentarios_adicionales, $username]);
                }

                $processed++;

            } catch (Exception $e) {
                $error_messages[] = "Fila {$row['row_number']}: " . $e->getMessage();
            }
        }

        // ✅ SI HUBO ERRORES DURANTE LA INSERCIÓN, HACER ROLLBACK
        if (!empty($error_messages)) {
            $pdo->rollBack();
            throw new Exception("Errores durante la inserción de datos:\n" . implode("\n", array_slice($error_messages, 0, 10)) . (count($error_messages) > 10 ? "\n... y " . (count($error_messages) - 10) . " errores más" : ""));
        }

        $pdo->commit();

        echo json_encode([
            'success' => true,
            'message' => "Procesamiento completado: $processed registros insertados/actualizados correctamente",
            'processed' => $processed,
            'errors' => 0,
            'error_messages' => []
        ]);

    } else {
        throw new Exception('No se pudo abrir el archivo CSV');
    }

} catch (Exception $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    
    echo json_encode([
        'success' => false,
        'message' => 'Error: ' . $e->getMessage()
    ]);
}
?>
