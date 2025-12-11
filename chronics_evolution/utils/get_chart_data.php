<?php
// utils/get_chart_data.php
session_start();
header('Content-Type: application/json');

require_once 'db_connect.php';

try {
    $input = json_decode(file_get_contents('php://input'), true);
    $site_att = $input['site_att'] ?? '';
    $months = $input['months'] ?? 6;

    if (empty($site_att)) {
        throw new Exception('Site ATT es requerido');
    }

    // Calcular fecha de inicio (6 meses atrás)
    $start_date = date('Y-m-d', strtotime("-$months months"));
    
    // Consulta para obtener datos de calidad 4G
    $query = "SELECT 
                DATE,
                `4G Composite Quality` as composite_quality
              FROM cellsenal_e2e.`4g_site_cqi_day`
              WHERE SITE_ATT = ? 
                AND DATE >= ?
              ORDER BY DATE ASC 
              LIMIT 180"; // Máximo 6 meses de datos


    $stmt = $pdo->prepare($query);
    $stmt->execute([$site_att, $start_date]);
    $data = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        'success' => true,
        'data' => $data,
        'count' => count($data)
    ]);

} catch (Exception $e) {
    error_log("Chart Data Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error obteniendo datos del gráfico',
        'error' => $e->getMessage()
    ]);
}
?>