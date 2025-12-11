<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

try {
    require_once 'db_connect.php';
    
    // Consulta para obtener las últimas 5 semanas únicas
    $sql = "
    SELECT DISTINCT week 
    FROM sites_label 
    WHERE week IS NOT NULL AND week != ''
    ORDER BY week DESC 
    LIMIT 5
    ";
    
    $stmt = $pdo->query($sql);
    $weeks = $stmt->fetchAll(PDO::FETCH_COLUMN);
    
    if (empty($weeks)) {
        echo json_encode(['success' => true, 'data' => [], 'weeks' => []]);
        exit;
    }
    
    // Ordenar semanas de más antigua a más reciente para la gráfica
    sort($weeks);
    $week_placeholders = str_repeat('?,', count($weeks) - 1) . '?';
    
    // Consulta principal para contar sites por categoría y semana
    $data_sql = "
    SELECT 
        week,
        CASE 
            WHEN category IN ('Impacted by Deployment', 'Interference', 'Seasonality', 'Support', 'TEF') THEN 'Others'
            ELSE category
        END as category_group,
        category as original_category,
        COUNT(DISTINCT site_att) as site_count
    FROM sites_label 
    WHERE 
        week IN ($week_placeholders)
        AND label IN ('CHRONIC NEW', 'CHRONIC RECURRENT')
        AND category IN ('Eng. Definition', 'Execution', 'Operational', 'Impacted by Deployment', 'Interference', 'Seasonality', 'Support', 'TEF')
    GROUP BY week, category_group, original_category
    ORDER BY week, category_group, original_category
    ";
    
    $stmt = $pdo->prepare($data_sql);
    $stmt->execute($weeks);
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Estructurar datos para la gráfica
    $chart_data = [
        'weeks' => $weeks,
        'categories' => ['Eng. Definition', 'Execution', 'Operational', 'Others'],
        'datasets' => [],
        'others_detail' => [] // Nuevo: detalle de Others
    ];
    
    // Inicializar datos por categoría
    foreach ($chart_data['categories'] as $category) {
        $chart_data['datasets'][$category] = array_fill(0, count($weeks), 0);
    }
    
    // Inicializar detalle de Others
    $others_categories = ['Impacted by Deployment', 'Interference', 'Seasonality', 'Support', 'TEF'];
    foreach ($others_categories as $other_cat) {
        $chart_data['others_detail'][$other_cat] = array_fill(0, count($weeks), 0);
    }
    
    // Llenar con datos reales
    foreach ($results as $row) {
        $week_index = array_search($row['week'], $weeks);
        $category = $row['category_group'];
        $original_category = $row['original_category'];
        
        if ($week_index !== false) {
            if ($category === 'Others' && isset($chart_data['others_detail'][$original_category])) {
                $chart_data['others_detail'][$original_category][$week_index] = (int)$row['site_count'];
            }
            
            if (isset($chart_data['datasets'][$category])) {
                $chart_data['datasets'][$category][$week_index] += (int)$row['site_count'];
            }
        }
    }
    
    echo json_encode([
        'success' => true,
        'data' => $chart_data
    ]);
    
} catch (PDOException $e) {
    error_log("PDO Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error de base de datos',
        'error' => $e->getMessage()
    ]);
} catch (Exception $e) {
    error_log("General Error: " . $e->getMessage());
    echo json_encode([
        'success' => false,
        'message' => 'Error del servidor',
        'error' => $e->getMessage()
    ]);
}
?>