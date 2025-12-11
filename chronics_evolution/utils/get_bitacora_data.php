<?php
// utils/get_bitacora_data.php
session_start();
header('Content-Type: application/json');

require_once 'db_connect.php';

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $site_att = $input['site_att'] ?? '';

    if (empty($site_att)) {
        throw new Exception('Site ATT es requerido');
    }

    // Consulta para obtener datos de bitácora
    $query = "SELECT 
                site_att,
                date_update,
                user,
                evidencia,
                comentarios
              FROM chronics_evolution.bitacora 
              WHERE site_att = ? 
              ORDER BY date_update DESC 
              LIMIT 50"; // Límite de registros


    $stmt = $pdo->prepare($query);
    $stmt->execute([$site_att]);
    $data = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'data' => $data,
        'count' => count($data)
    ]);

} catch (Exception $e) {
    error_log("Bitacora Data Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error obteniendo datos de la bitácora',
        'error' => $e->getMessage()
    ]);
}
?>