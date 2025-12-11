<?php
// utils/get_sites_data.php - VERSIÓN CON MAPEO DE USUARIOS A PERFILES
session_start();

// Headers primero
header('Content-Type: application/json');

// Verificar autenticación
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    echo json_encode(['success' => false, 'message' => 'No autorizado']);
    exit;
}

// Obtener rol del usuario y username
$user_role = $_SESSION['role'] ?? 'admin';
$username = $_SESSION['username'] ?? '';



try {
    require_once 'db_connect.php';
    
    // 1. Definir filtros por perfil
    $profile_filters = [
        'admin' => "1=1", // Todos los registros
        'subadmin' => "1=1", // Todos los registros
        'capacidad' => "(category IN ('Eng. Definition', 'Execution') OR reclasification IN ('Eng. Definition', 'Execution'))",
        'diseno' => "(category IN ('Eng. Definition', 'Execution') OR reclasification IN ('Eng. Definition', 'Execution'))",
        'soporte' => "(category = 'Support' OR reclasification = 'Support')",
        'deployment' => "(category = 'Impacted by Deployment' OR reclasification = 'Impacted by Deployment')",
        'operaciones' => "(category = 'Operational' OR category = 'Operational DCQI' OR reclasification = 'Operational')"
    ];
    
    $current_filter = $profile_filters[$user_role] ?? $profile_filters['admin'];
    
    // 2. Definir todas las consultas con filtro de perfil
    $base_condition = "WHERE week = (SELECT MAX(week) FROM sites_label) 
                       AND (label='CHRONIC NEW' or label='CHRONIC RECURRENT')
                       AND $current_filter";
    
    $base_condition_1 = "WHERE week = (SELECT MAX(week) FROM sites_label) 
                       AND (label='PRECHRONIC 2') AND (category='Operational' or reclasification='Operational')
                       AND $current_filter";

    $base_condition_2 = "WHERE week = (SELECT MAX(week) FROM sites_label) 
                       AND (label='CHRONIC NEW' or label='CHRONIC RECURRENT' or label='PRECHRONIC 2')
                       AND $current_filter";
    
    $queries = [
        'all' => "SELECT week, site_att, label, category, reclasification
                  FROM sites_label
                  $base_condition_2
                  ORDER BY category desc",
                  
        'eng_definition' => "SELECT COUNT(site_att) as cnt_eng_def
                            FROM sites_label
                            $base_condition AND category='Eng. Definition'",
                            
        'execution' => "SELECT COUNT(site_att) as cnt_execution
                       FROM sites_label
                       $base_condition AND category='Execution'",
                       
        'operational' => "SELECT COUNT(site_att) as cnt_operational
                         FROM sites_label
                         $base_condition_2",
                         
        'support' => "SELECT COUNT(site_att) as cnt_support
                     FROM sites_label
                     $base_condition AND category='Support'",
                     
        'deployment' => "SELECT COUNT(site_att) as cnt_deployment
                        FROM sites_label
                        $base_condition AND category='Impacted by Deployment'",
                        
        'others' => "SELECT COUNT(site_att) as cnt_others
                    FROM sites_label
                    $base_condition AND (category='Interference' OR category='Seasonality' OR category='Impacted by Deployment' OR category='Support' OR category='TEF')",
                    
        'reclasification' => "SELECT COUNT(site_att) as cnt_reclasification
                             FROM sites_label
                             $base_condition AND reclasification != ''",
        
        'prechronic2' => "SELECT COUNT(site_att) as cnt_prechronic2
                 FROM sites_label
                 $base_condition_1 AND (category='Operational' OR reclasification='Operational')",
        
    ];

    // 3. Ejecutar todas las consultas
    $resultados = [];
    foreach ($queries as $key => $sql) {
        $stmt = $pdo->query($sql);
        $resultados[$key] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    // 4. Devolver resultados con información del perfil
    echo json_encode([
        'success' => true,
        'data' => $resultados,
        'profile' => [
            'role' => $user_role,
            'username' => $username,
            'filter' => $current_filter
        ],
        'debug' => [
            'table_exists' => true,
            'profile_applied' => $user_role,
            'username' => $username
        ]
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