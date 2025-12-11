<?php
session_start();

// Verificar autenticación manualmente
if (!isset($_SESSION['logged_in']) || $_SESSION['logged_in'] !== true) {
    header('Location: auth/login.php');
    exit;
}

// Asegurar que todas las variables de sesión existen
$user_id = $_SESSION['user_id'] ?? '';
$username = $_SESSION['username'] ?? '';
$full_name = $_SESSION['full_name'] ?? 'Usuario';
$role = $_SESSION['role'] ?? 'user';
$email = $_SESSION['email'] ?? $username . '@chronics.com';

$profile_mapping = [
  'admin' => [
      'name' => 'Admin',
      'cards' => ['all', 'eng_definition', 'execution', 'operational', 'others', 'reclasification','operational_dcqi'],
      'filters' => 'all'
  ],
  'subadmin' => [
      'name' => 'SubAdmin', 
      'cards' => ['all', 'eng_definition', 'execution', 'operational', 'others', 'reclasification','operational_dcqi'],
      'filters' => 'all'
  ],
  'capacidad' => [
      'name' => 'Capacidad',
      'cards' => ['all', 'eng_definition', 'execution', 'reclasification'],
      'filters' => 'capacidad'
  ],
  'diseno' => [
      'name' => 'Diseño',
      'cards' => ['all', 'eng_definition', 'execution', 'reclasification'],
      'filters' => 'diseno'
  ],
  'soporte' => [
      'name' => 'Soporte',
      'cards' => ['all', 'support', 'reclasification'],
      'filters' => 'soporte'
  ],
  'deployment' => [
      'name' => 'Deployment',
      'cards' => ['all', 'deployment', 'reclasification'],
      'filters' => 'deployment'
  ],
  'operaciones' => [
      'name' => 'Operaciones',
      'cards' => ['all', 'operational','operational_dcqi', 'reclasification'],
      'filters' => 'operaciones'
  ]
];

// CORRECCIÓN: Determinar perfil basado SOLO en el role, no en username
$current_profile = $profile_mapping[$role] ?? $profile_mapping['admin'];

// Definir permisos de menú
$menu_permissions = [
    'admin' => ['prechronic', 'graph_ppt', 'download_tracker', 'load_chronics'],
    'subadmin' => ['graph_ppt', 'download_tracker'],
    'capacidad' => ['graph_ppt'],
    'diseno' => [],
    'soporte' => [],
    'deployment' => [],
    'operaciones' => []
];

$allowed_menu = $menu_permissions[$role] ?? [];

?>

<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  
  <title>Chronic Evolution - Dashboard</title>
  <link rel="stylesheet" href="css/main.css">
  <link rel="stylesheet" href="css/components/graph_ppt.css">
</head>
<body>
  <div class="container">
    <div class="sidebar">
      <div class="user-info">
        <h3><?php echo htmlspecialchars($full_name); ?></h3><br>
        <p class="user-role"><?php echo htmlspecialchars('Online'); ?></p><br>
        <p class="user-email"><?php echo htmlspecialchars($email); ?></p><br>
        <br><br>
        <ul>
            <li><a href="dashboard.php" class="nav-active">Dashboard</a></li>
            
            <!-- Prechronic Sections - Solo admin y subadmin -->
            <?php if (in_array('prechronic', $allowed_menu)): ?>
            <li><a href="#" class="prechronic-link" data-type="prechronic1">Prechronic 1</a></li>
            <li><a href="#" class="prechronic-link" data-type="prechronic2">Prechronic 2</a></li>
            <?php endif; ?>
            
            <!-- Gráfico PPT - Solo admin, subadmin y capacidad -->
            <?php if (in_array('graph_ppt', $allowed_menu) || $role === 'capacidad'): ?>
            <li><a href="#" class="graph-link" data-type="ppt">PPT Graph</a></li>
            <?php endif; ?>
            
            <!-- Download Tracker - Solo admin y subadmin -->
            <?php if (in_array('download_tracker', $allowed_menu)): ?>
            <li><a href="#" class="download-link" data-type="week">Download Tracker Week</a></li>
            <li><a href="#" class="download-link" data-type="year">Download Tracker Year</a></li>
            <?php endif; ?>
            
            <!-- Carga de Datos - Solo admin y subadmin -->
            <?php if (in_array('load_chronics', $allowed_menu)): ?>
            <li><a href="#" class="load-link" data-type="chronics">Load Chronics</a></li>
            <li><a href="#" class="load-link" data-type="template">Template (Load Chronics)</a></li>
            <?php endif; ?>
            
            <li><a href="auth/logout.php" class="logout-btn">Logout</a></li>
        </ul>
      </div>
    </div>
    <div class="main">
      <div class="menu-superior">
        <!-- Tarjetas de totales dinámicas según perfil -->
        <div class="totals-cards-container">
          <div class="totals-grid">
            <!-- Total Registros -->
            <?php if (in_array('all', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="all" data-filter-value="all">
              <div class="total-card-content">
                <div class="total-card-value" id="total-registros">0</div>
                <div class="total-card-label">Total</div>
              </div>
            </div>
            <?php endif; ?>
            
            <!-- Eng. Definition -->
            <?php if (in_array('eng_definition', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="category" data-filter-value="Eng. Definition">
              <div class="total-card-content">
                <div class="total-card-value" id="total-eng-definition">0</div>
                <div class="total-card-label">Eng. Definition</div>
              </div>
            </div>
            <?php endif; ?>
            
            <!-- Execution -->
            <?php if (in_array('execution', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="category" data-filter-value="Execution">
              <div class="total-card-content">
                <div class="total-card-value" id="total-execution">0</div>
                <div class="total-card-label">Execution</div>
              </div>
            </div>
            <?php endif; ?>
            
            <!-- Support -->
            <?php if (in_array('support', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="category" data-filter-value="Support">
              <div class="total-card-content">
                <div class="total-card-value" id="total-support">0</div>
                <div class="total-card-label">Support</div>
              </div>
            </div>
            <?php endif; ?>
            
            <!-- Deployment -->
            <?php if (in_array('deployment', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="category" data-filter-value="Impacted by Deployment">
              <div class="total-card-content">
                <div class="total-card-value" id="total-deployment">0</div>
                <div class="total-card-label">Deployment</div>
              </div>
            </div>
            <?php endif; ?>
            
            <!-- Others -->
            <?php if (in_array('others', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="category" data-filter-value="Others">
              <div class="total-card-content">
                <div class="total-card-value" id="total-others">0</div>
                <div class="total-card-label">Others</div>
              </div>
            </div>
            <?php endif; ?>

            <!-- Operational -->
            <?php if (in_array('operational', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="category" data-filter-value="Operational">
              <div class="total-card-content">
                <div class="total-card-value" id="total-operational">0</div>
                <div class="total-card-label">Operational</div>
              </div>
            </div>
            <?php endif; ?>

            <!-- En la sección de tarjetas, después de Operational -->
            <?php if (in_array('operational_dcqi', $current_profile['cards'])): ?>
              <div class="total-card" data-filter-type="category" data-filter-value="Operational DCQI">
                <div class="total-card-content">
                  <div class="total-card-value" id="total-operational-dcqi">0</div>
                  <div class="total-card-label">Operational DCQI</div>
                </div>
              </div>
            <?php endif; ?>

            <!-- Nueva tarjeta Prechronic 2 - Solo para perfiles que tienen reclasification -->
            <?php if (in_array('reclasification', $current_profile['cards'])): ?>
              <div class="total-card" data-filter-type="prechronic2" data-filter-value="operational">
                <div class="total-card-content">
                  <div class="total-card-value" id="total-prechronic2">0</div>
                  <div class="total-card-label">
                    PRECHRONIC 2 <span style="font-size: 0.8em; opacity: 0.8;">| Operational</span>
                  </div>
                </div>
              </div>
            <?php endif; ?>
            
            <!-- RECLASIFICATION -->
            <?php if (in_array('reclasification', $current_profile['cards'])): ?>
            <div class="total-card" data-filter-type="reclasification" data-filter-value="has_reclasification">
              <div class="total-card-content">
                <div class="total-card-value" id="total-reclasification">0</div>
                <div class="total-card-label">RECLASIFICATION</div>
              </div>
            </div>
            <?php endif; ?>
          </div>
        </div>
      </div>
      <div class="historia">
        <div class="historia-tabla">
          <table>
            <thead>
              <tr>
                <th>WEEK</th>
                <th>SITE ATT</th>
                <th>LABEL</th>
                <th>CATEGORY</th>
                <th>RECLASIFICATION</th>
                <th>Cambio?</th>
                <th>ACTION</th>
              </tr>
              <tr class="filters">
                <th><input type="text" placeholder="Filtrar WEEK"></th>
                <th>
                  <div class="dropdown-filter" data-col="1">
                    <input type="text" placeholder="SITE ATT">
                    <div class="dropdown-options"></div>
                  </div>
                </th>
                <th>
                  <div class="dropdown-filter" data-col="2">
                    <input type="text" placeholder="LABEL">
                    <div class="dropdown-options"></div>
                  </div>
                </th>
                <th>
                  <div class="dropdown-filter" data-col="3">
                    <input type="text" placeholder="CATEGORY">
                    <div class="dropdown-options"></div>
                  </div>
                </th>
                <th>
                  <div class="dropdown-filter" data-col="4">
                    <input type="text" placeholder="RECLASIFICATION">
                    <div class="dropdown-options"></div>
                  </div>
                </th>
                <th></th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <!-- Los datos se cargarán dinámicamente -->
            </tbody>
          </table>
        </div>
        <div class="historia-detalle">
          <div class="historia-grafico"></div>
          <div class="historia-bitacora"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal para Nuevo Comentario en Bitácora -->
<div id="bitacoraCommentPopup" class="reclasification-popup">
    <div class="popup-content">
        <div class="popup-header">
            <h3>Nuevo Comentario en Bitácora</h3>
        </div>
        <div class="popup-body">
            <div class="form-group">
                <label for="bitacoraComments" class="required-field">Comentarios:</label>
                <textarea 
                    id="bitacoraComments" 
                    placeholder="Describe la actividad o comentario..."
                    maxlength="500"
                    required
                ></textarea>
                <div style="text-align: right; font-size: 12px; color: #666; margin-top: 5px;">
                    <span id="bitacoraCharCount">0</span>/500 caracteres
                </div>
            </div>
            <div class="form-group">
                <label class="required-field">Evidencia (opcional):</label>
                <div class="file-upload">
                    <input type="file" id="bitacoraFile" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx">
                    <label for="bitacoraFile" class="file-upload-label">
                        <i>📎</i>
                        <span>Haz clic para seleccionar un archivo</span>
                        <div class="file-name" id="bitacoraFileName">No se ha seleccionado ningún archivo</div>
                    </label>
                </div>
                <div style="font-size: 12px; color: #666; margin-top: 5px;">
                    Formatos permitidos: JPG, PNG, PDF, DOC, XLS (Max. 5MB)
                </div>
            </div>
        </div>
        <div class="popup-footer">
            <button type="button" class="popup-btn cancel" onclick="closeBitacoraPopup()">Cancelar</button>
            <button type="button" class="popup-btn save" onclick="saveBitacoraComment()">Guardar Comentario</button>
        </div>
    </div>
</div>
  

<!-- En dashboard.php, actualizar el popup de reclasificación -->
<div id="reclasificationPopup" class="reclasification-popup">
    <div class="popup-content">
        <div class="popup-header">
            <h3>Completar Reclasificación</h3>
        </div>
        <div class="popup-body">
            <div class="form-group">
                <label for="reclasificationComments" class="required-field">Comentarios:</label>
                <textarea 
                    id="reclasificationComments" 
                    placeholder="Describe el motivo de la reclasificación..."
                    maxlength="500"
                    required
                ></textarea>
                <div style="text-align: right; font-size: 12px; color: #666; margin-top: 5px;">
                    <span id="charCount">0</span>/500 caracteres
                </div>
            </div>
            <div class="form-group">
                <label class="required-field">Evidencia:</label>
                <div class="file-upload">
                    <input type="file" id="reclasificationFile" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx" required>
                    <label for="reclasificationFile" class="file-upload-label">
                        <i>📎</i>
                        <span>Haz clic para seleccionar un archivo</span>
                        <div class="file-name" id="fileName">No se ha seleccionado ningún archivo</div>
                    </label>
                </div>
                <div style="font-size: 12px; color: #666; margin-top: 5px;">
                    Formatos permitidos: JPG, PNG, PDF, DOC, XLS (Max. 5MB)
                </div>
            </div>
        </div>
        <div class="popup-footer">
            <button type="button" class="popup-btn cancel" onclick="closeReclasificationPopup()">Cancelar</button>
            <button type="button" class="popup-btn save" onclick="confirmReclasificationSave()">Guardar Reclasificación</button>
        </div>
    </div>
</div>

<!-- En dashboard.php, actualizar el popup de cambios -->
<div id="cambioPopup" class="reclasification-popup">
    <div class="popup-content">
        <div class="popup-header">
            <h3 id="cambioPopupTitle">Confirmar Cambio</h3>
        </div>
        <div class="popup-body">
            <div class="form-group">
                <label for="cambioComments" class="required-field">Comentarios:</label>
                <textarea 
                    id="cambioComments" 
                    placeholder="Describe los motivos de esta acción..."
                    maxlength="500"
                    required
                ></textarea>
                <div style="text-align: right; font-size: 12px; color: #666; margin-top: 5px;">
                    <span id="cambioCharCount">0</span>/500 caracteres
                </div>
            </div>
            <div class="form-group">
                <label class="required-field">Evidencia:</label>
                <div class="file-upload">
                    <input type="file" id="cambioFile" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx" required>
                    <label for="cambioFile" class="file-upload-label">
                        <i>📎</i>
                        <span>Haz clic para seleccionar un archivo</span>
                        <div class="file-name" id="cambioFileName">No se ha seleccionado ningún archivo</div>
                    </label>
                </div>
                <div style="font-size: 12px; color: #666; margin-top: 5px;">
                    Formatos permitidos: JPG, PNG, PDF, DOC, XLS (Max. 5MB)
                </div>
            </div>
        </div>
        <div class="popup-footer">
            <button type="button" class="popup-btn cancel" onclick="closeCambioPopup()">Cancelar</button>
            <button type="button" class="popup-btn save" id="cambioConfirmBtn" onclick="confirmCambioAction()">Confirmar</button>
        </div>
    </div>
</div>

<!-- Modal para Graph PPT -->
<div id="graphPptPopup" class="reclasification-popup">
    <div class="popup-content" style="max-width: 900px;">
        <div class="popup-header">
            <h3>PPT Graph - Evolución Semanal</h3>
            <span class="close-btn" onclick="closeGraphPptPopup()">&times;</span>
        </div>
        <div class="popup-body">
            <div class="graph-container">
                <canvas id="pptChart" width="800" height="400"></canvas>
            </div>
            <div class="graph-legends" id="chartLegends"></div>
        </div>
        <div class="popup-footer">
            <button type="button" class="popup-btn" onclick="exportChartAsImage()">Exportar Imagen</button>
            <button type="button" class="popup-btn cancel" onclick="closeGraphPptPopup()">Cerrar</button>
        </div>
    </div>
</div>

  <!-- Script para pasar la configuración del perfil a JavaScript -->
  <script>
    window.userProfile = {
      role: '<?php echo $role; ?>',
      profileType: '<?php echo $current_profile['filters']; ?>',
      allowedCategories: <?php echo json_encode($current_profile['cards']); ?>,
      allowedMenu: <?php echo json_encode($allowed_menu); ?>
    };

    // En el script existente, actualizar esta parte:
    document.addEventListener('DOMContentLoaded', function() {
      const graphLink = document.querySelector('.graph-link[data-type="ppt"]');
      if (graphLink) {
        graphLink.addEventListener('click', function(e) {
            e.preventDefault();
            if (window.graphPptManager) {
                window.graphPptManager.open();
            }
        });
      }
    });

    document.addEventListener('DOMContentLoaded', function() {
    // Manejar clic en Prechronic 2
    document.querySelectorAll('.prechronic-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const type = this.getAttribute('data-type');
            
            // Remover clase activa de todos los items del menú
            document.querySelectorAll('.sidebar ul li a').forEach(item => {
                item.classList.remove('nav-active');
            });
            
            // Agregar clase activa al item clickeado
            this.classList.add('nav-active');
            
            if (type === 'prechronic2') {
                // Aplicar filtro de Prechronic 2 en la tabla
                if (window.tableManager && window.tableManager.data) {
                    // Filtrar los datos actuales por label='PRECHRONIC 2'
                    const filteredData = window.tableManager.data.filter(row => 
                        row.label && row.label === 'PRECHRONIC 2'
                    );
                    
                    window.tableManager.filteredData = filteredData;
                    window.tableManager.renderTable();
                    
                    // Mostrar notificación
                    if (window.historiaManager) {
                        window.historiaManager.showNotification(`Mostrando ${filteredData.length} registros de Prechronic 2`, 'info');
                    }
                }
            }
        });
      });
    });
  </script>

  <!-- Scripts al final del body para asegurar que el DOM esté cargado -->
  <script src="js/modules/table_manager.js"></script>
  <script src="js/modules/chart_manager.js"></script>
  <script src="js/modules/bitacora_manager.js"></script>
  <script src="js/modules/filters_manager.js"></script>
  <script src="js/modules/cards_manager.js"></script>
  <script src="js/main.js"></script>
  <script src="js/modules/graph_ppt_manager.js"></script>
  <script src="js/lib/chart.min.js"></script>
  <!-- <script src="js/lib/chartjs-plugin-datalabels.min.js"></script> -->

</body>
</html>