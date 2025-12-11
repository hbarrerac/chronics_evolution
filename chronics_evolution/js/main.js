// js/main.js

class LoadManager {
    constructor() {
        this.initEventListeners();
        console.log('📤 LoadManager inicializado');
    }

    initEventListeners() {
        // Manejar clic en "Load Chronics"
        document.querySelectorAll('.load-link[data-type="chronics"]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.openLoadChronicsModal();
            });
        });

        // Manejar clic en "Template (Load Chronics)"
        document.querySelectorAll('.load-link[data-type="template"]').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.downloadTemplate();
            });
        });
    }

    openLoadChronicsModal() {
        // Crear modal dinámicamente
        const modalHTML = `
            <div id="loadChronicsModal" class="reclasification-popup active">
                <div class="popup-content" style="max-width: 600px;">
                    <div class="popup-header">
                        <h3>Cargar Chronics</h3>
                    </div>
                    <div class="popup-body">
                        <div class="form-group">
                            <label for="chronicFile" class="required-field">Archivo CSV:</label>
                            <div class="file-upload">
                                <input type="file" id="chronicFile" accept=".csv,.txt" required>
                                <label for="chronicFile" class="file-upload-label">
                                    <i>📁</i>
                                    <span>Haz clic para seleccionar archivo CSV</span>
                                    <div class="file-name" id="chronicFileName">No se ha seleccionado ningún archivo</div>
                                </label>
                            </div>
                            <div style="font-size: 12px; color: #666; margin-top: 5px;">
                                Formatos permitidos: CSV (Max. 10MB)<br>
                                Columnas requeridas: site_att, label, week, category, triage_comments<br>
                                <strong>Labels válidos:</strong> OK, CHRONIC RECURRENT, PRECHRONIC 1, MONITORING, PRECHRONIC 2, CHRONIC NEW, MOVER RECURRENT, SOLVED<br>
                                <strong>Categories válidas:</strong> Eng. Definition, CQI Dynamic Below Target, CQI Dynamic, Seasonality, Alpha, Mover Support, Monitoring, Operational, Execution, Support, Interference, Impacted by Deployment
                            </div>
                        </div>
                        
                        <div id="uploadProgress" style="display: none;">
                            <div style="background: #f0f0f0; border-radius: 10px; height: 20px; margin: 10px 0;">
                                <div id="progressBar" style="background: var(--primary-color); height: 100%; border-radius: 10px; width: 0%; transition: width 0.3s;"></div>
                            </div>
                            <div id="progressText" style="text-align: center; font-size: 12px; color: var(--dark-gray);"></div>
                        </div>

                        <div id="uploadResults" style="display: none;"></div>
                    </div>
                    <div class="popup-footer">
                        <button type="button" class="popup-btn cancel" onclick="window.loadManager.closeLoadModal()">Cancelar</button>
                        <button type="button" class="popup-btn save" id="uploadBtn" onclick="window.loadManager.uploadFile()">Cargar Archivo</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.setupFileInput();
    }

    setupFileInput() {
        const fileInput = document.getElementById('chronicFile');
        const fileName = document.getElementById('chronicFileName');

        fileInput.addEventListener('change', function() {
            if (this.files.length > 0) {
                fileName.textContent = this.files[0].name;
            } else {
                fileName.textContent = 'No se ha seleccionado ningún archivo';
            }
        });
    }

    closeLoadModal() {
        const modal = document.getElementById('loadChronicsModal');
        if (modal) {
            modal.remove();
        }
    }

    uploadFile() {
        const fileInput = document.getElementById('chronicFile');
        const file = fileInput.files[0];
        const uploadBtn = document.getElementById('uploadBtn');
        const progressContainer = document.getElementById('uploadProgress');
        const progressBar = document.getElementById('progressBar');
        const progressText = document.getElementById('progressText');
        const resultsContainer = document.getElementById('uploadResults');
    
        if (!file) {
            alert('Por favor selecciona un archivo');
            return;
        }
    
        // Validar tipo de archivo
        if (!file.name.toLowerCase().endsWith('.csv')) {
            alert('Por favor selecciona un archivo CSV');
            return;
        }
    
        // Mostrar progreso
        uploadBtn.disabled = true;
        uploadBtn.textContent = 'Cargando...';
        progressContainer.style.display = 'block';
        progressBar.style.width = '0%';
        progressText.textContent = 'Iniciando carga...';
        resultsContainer.style.display = 'none';
    
        const formData = new FormData();
        formData.append('chronic_file', file);
    
        // Simular progreso
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += 5;
            if (progress <= 90) {
                progressBar.style.width = progress + '%';
                progressText.textContent = `Procesando... ${progress}%`;
            }
        }, 100);
    
        // ✅ CORREGIR: Usar la ruta correcta a utils/load_chronics.php
        fetch('utils/load_chronics.php', {
            method: 'POST',
            body: formData
        })
        .then(response => {
            console.log('📡 Respuesta del servidor - Status:', response.status);
            console.log('📡 Respuesta del servidor - OK:', response.ok);
            
            // Si hay error 500, intentar leer como texto para ver el error PHP
            if (!response.ok) {
                return response.text().then(text => {
                    console.error('❌ Error del servidor:', text);
                    throw new Error(`Error del servidor (${response.status}): ${text.substring(0, 200)}`);
                });
            }
            
            // Verificar si la respuesta es JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                return response.text().then(text => {
                    console.error('❌ Respuesta no JSON:', text);
                    throw new Error('La respuesta del servidor no es JSON. Posible error PHP.');
                });
            }
            
            return response.json();
        })
        .then(data => {
            clearInterval(progressInterval);
            progressBar.style.width = '100%';
            progressText.textContent = 'Completado';

            if (data.success) {
                resultsContainer.innerHTML = `
                    <div style="background: #d4edda; color: #155724; padding: 15px; border-radius: 5px; border: 1px solid #c3e6cb;">
                        <strong>✅ ${data.message}</strong>
                        ${data.errors > 0 ? `
                            <div style="margin-top: 10px; font-size: 12px;">
                                <strong>Errores encontrados (${data.errors}):</strong>
                                <div style="max-height: 100px; overflow-y: auto; margin-top: 5px;">
                                    ${data.error_messages.map(msg => `<div>• ${msg}</div>`).join('')}
                                </div>
                            </div>
                        ` : ''}
                    </div>
                `;
                
                // ✅ CERRAR EL MODAL AUTOMÁTICAMENTE después de 2 segundos
                setTimeout(() => {
                    this.closeLoadModal();
                    
                    // Recargar datos de la tabla
                    if (window.tableManager && window.tableManager.reloadData) {
                        window.tableManager.reloadData();
                    }
                    
                    // Mostrar notificación de éxito
                    if (window.historiaManager && window.historiaManager.showNotification) {
                        window.historiaManager.showNotification('Datos cargados correctamente', 'success');
                    }
                }, 2000);
                
            } else {
                resultsContainer.innerHTML = `
                    <div style="background: #f8d7da; color: #721c24; padding: 15px; border-radius: 5px; border: 1px solid #f5c6cb;">
                        <strong>❌ Error:</strong> ${data.message}
                    </div>
                `;
            }

            resultsContainer.style.display = 'block';
            uploadBtn.disabled = false;
            uploadBtn.textContent = 'Cargar Archivo';
        })
        .catch(error => {
            clearInterval(progressInterval);
            console.error('❌ Error en carga:', error);
            
            resultsContainer.innerHTML = `
                <div style="background: #f8d7da; color: #721c24; padding: 15px; border-radius: 5px; border: 1px solid #f5c6cb;">
                    <strong>❌ Error:</strong> ${error.message}<br>
                    <small>Revisa la consola del navegador para más detalles</small>
                </div>
            `;
            resultsContainer.style.display = 'block';
            uploadBtn.disabled = false;
            uploadBtn.textContent = 'Cargar Archivo';
        });
    }

    downloadTemplate() {
        // Crear contenido CSV de plantilla con valores válidos en columnas adicionales
        const templateContent = `site_att,label,week,category,triage_comments,,,VALID_LABELS,VALID_CATEGORIES
        SITE001,OK,2025-01,Eng. Definition,Comentario inicial de triage,,,OK,Eng. Definition
        SITE002,CHRONIC RECURRENT,2025-1,CQI Dynamic Below Target,Comentario inicial de triage,,,CHRONIC RECURRENT,CQI Dynamic Below Target
        SITE003,PRECHRONIC 1,2025-01,CQI Dynamic,,,,PRECHRONIC 1,CQI Dynamic
        SITE004,MONITORING,2025-1,Seasonality,Comentario inicial de triage,,,MONITORING,Seasonality
        SITE005,PRECHRONIC 2,2025-01,Alpha,Comentario inicial de triage,,,PRECHRONIC 2,Alpha
        SITE006,CHRONIC NEW,2025-1,Monitoring,,,,CHRONIC NEW,Monitoring
        SITE007,MOVER RECURRENT,2025-01,Operational,Comentario inicial de triage,,,MOVER RECURRENT,Operational
        SITE008,SOLVED,2025-1,Operational DCQI,Comentario inicial de triage,,,SOLVED,Operational DCQI
        SITE009,OK,2025-01,Execution,,,,,Execution
        SITE010,CHRONIC RECURRENT,2025-1,Support,Comentario inicial de triage,,,,Support
        SITE011,PRECHRONIC 1,2025-01,Support DCQI,Comentario inicial de triage,,,,Support DCQI
        SITE012,MONITORING,2025-1,Interference,Comentario inicial de triage,,,,Interference
        SITE013,PRECHRONIC 2,2025-01,Impacted by Deployment,Comentario inicial de triage,,,,Impacted by Deployment
        SITE014,CHRONIC NEW,2025-1,Impacted by Deployment DCQI,Comentario inicial de triage,,,,Impacted by Deployment DCQI
    
    `;
        
        // Crear y descargar archivo
        const blob = new Blob([templateContent], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'template_load_chronics.csv';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        // Mostrar notificación
        if (window.historiaManager && window.historiaManager.showNotification) {
            window.historiaManager.showNotification('Plantilla descargada correctamente', 'success');
        }
    }
}

class HistoriaManager {
    constructor() {
        this.tableManager = null;
        this.chartManager = null;
        this.bitacoraManager = null;
        this.filtersManager = null;
        this.cardsManager = null;
        this.loadManager = null;
        this.isInitialized = false;
        
        // Bind methods para mantener el contexto
        this.handleRowSelected = this.handleRowSelected.bind(this);
        this.handleCardFilterApplied = this.handleCardFilterApplied.bind(this);
        this.handleCardFilterCleared = this.handleCardFilterCleared.bind(this);
        this.handleAllFiltersCleared = this.handleAllFiltersCleared.bind(this);
        this.handleCambioAccept = this.handleCambioAccept.bind(this);
        this.handleCambioReject = this.handleCambioReject.bind(this);
        this.handleEditRequest = this.handleEditRequest.bind(this);
        this.handleTableFilterChanged = this.handleTableFilterChanged.bind(this);
        this.handleClearCardFilters = this.handleClearCardFilters.bind(this);
        
        this.initialize();
    }

    initialize() {
        if (this.isInitialized) return;
        
        console.log('🔄 Inicializando HistoriaManager...');
        this.initializeModules();
        this.bindGlobalEvents();
        this.isInitialized = true;
        console.log('✅ HistoriaManager inicializado');
    }

    initializeModules() {
        console.log('🔧 Inicializando módulos...');
    
        try {
            // Inicializar módulos en orden
            this.filtersManager = new FiltersManager();
            console.log('📋 FiltersManager creado');
        
            this.tableManager = new TableManager();
            console.log('📊 TableManager creado');
        
            this.chartManager = new ChartManager();
            console.log('📈 ChartManager creado');
        
            this.bitacoraManager = new BitacoraManager();
            console.log('📝 BitacoraManager creado');
        
            this.cardsManager = new CardsManager();
            console.log('🃏 CardsManager creado');

            // ✅ AGREGAR: Inicializar LoadManager
            this.loadManager = new LoadManager();
            console.log('📤 LoadManager creado');
        
            // Hacer managers disponibles globalmente
            window.filtersManager = this.filtersManager;
            window.tableManager = this.tableManager;
            window.cardsManager = this.cardsManager;
            window.bitacoraManager = this.bitacoraManager;
            window.loadManager = this.loadManager;
            window.historiaManager = this;
        
            console.log('✅ Módulos creados, verificando estado...');
            this.checkModulesReady();
        
        } catch (error) {
            console.error('❌ Error inicializando módulos:', error);
            this.showNotification('Error inicializando la aplicación', 'error');
        }
    }

    checkModulesReady() {
        let attempts = 0;
        const maxAttempts = 15;
        
        const checkInterval = setInterval(() => {
            attempts++;
            
            const modulesReady = this.tableManager && this.tableManager.isInitialized &&
                                this.filtersManager && this.filtersManager.isInitialized &&
                                this.chartManager && this.bitacoraManager && 
                                this.cardsManager && this.loadManager;
            
            console.log(`⏳ Verificando módulos (${attempts}/${maxAttempts}):`, {
                tableManager: !!this.tableManager?.isInitialized,
                filtersManager: !!this.filtersManager?.isInitialized,
                chartManager: !!this.chartManager,
                bitacoraManager: !!this.bitacoraManager,
                cardsManager: !!this.cardsManager,
                loadManager: !!this.loadManager
            });
            
            if (modulesReady) {
                clearInterval(checkInterval);
                console.log('✅ Todos los módulos están listos, cargando datos...');
                this.loadInitialData();
            } else if (attempts >= maxAttempts) {
                clearInterval(checkInterval);
                console.warn('⚠️ Timeout esperando módulos, cargando datos de todos modos...');
                this.loadInitialData();
            }
        }, 200);
    }

    async loadInitialData() {
        console.log('🔄 Cargando datos iniciales...');
        
        try {
            const response = await fetch('utils/get_sites_data.php');
            
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }
            
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                throw new Error('La respuesta no es JSON');
            }
            
            const data = await response.json();
            
            if (data.success) {
                this.handleDataLoaded(data);
            } else {
                console.error('❌ Error en datos iniciales:', data.message || data.error);
                this.showNotification('Error cargando datos: ' + (data.message || data.error), 'error');
                this.loadSampleData();
            }
        } catch (error) {
            console.error('❌ Error cargando datos iniciales:', error);
            this.showNotification('Error de conexión al cargar datos', 'error');
            this.loadSampleData();
        }
    }

    handleDataLoaded(data) {
        console.log('✅ Datos cargados exitosamente:', data);
        
        // Actualizar tarjetas
        if (this.cardsManager) {
            this.cardsManager.updateTotalsCards(data);
        }
        
        // Actualizar tabla - manejar ambos formatos de datos
        let tableData;
        if (data.data && data.data.all) {
            tableData = data.data.all;
        } else if (data.all) {
            tableData = data.all;
        } else {
            tableData = data;
        }
        
        if (this.tableManager) {
            this.tableManager.updateTable(tableData);
        }
        
        // Re-inicializar filtros después de que la tabla esté renderizada
        setTimeout(() => {
            if (this.filtersManager) {
                console.log('🔄 Re-inicializando filtros con datos cargados...');
                this.filtersManager.initTableFilters();
            }
        }, 500);
    }

    loadSampleData() {
        console.log('🔄 Cargando datos de ejemplo...');
        
        const sampleData = [
            { week: '2025-40', site_att: 'DIFALO0001', label: 'CHRONIC', category: 'OPERATIONAL', reclasification: '' },
            { week: '2025-40', site_att: 'DIFALO0002', label: 'MONITORING', category: 'OPERATIONAL', reclasification: '' },
            { week: '2025-40', site_att: 'DIFALO0003', label: 'NEW', category: 'OPERATIONAL', reclasification: '' },
            { week: '2025-40', site_att: 'DIFALO0004', label: 'NEW', category: 'OPERATIONAL', reclasification: '' },
            { week: '2025-40', site_att: 'DIFALO0005', label: 'CHRONIC', category: 'OPERATIONAL', reclasification: 'Eng. Definition' }
        ];
        
        if (this.cardsManager) {
            this.cardsManager.updateTotalsCards(sampleData);
        }
        
        if (this.tableManager) {
            this.tableManager.updateTable(sampleData);
        }
        
        setTimeout(() => {
            if (this.filtersManager) {
                this.filtersManager.initTableFilters();
            }
        }, 500);
        
        this.showNotification('Usando datos de ejemplo', 'warning');
    }

    bindGlobalEvents() {
        console.log('🔗 Vinculando eventos globales...');
        
        // Evento de selección de fila
        document.addEventListener('rowSelected', this.handleRowSelected);

        // Eventos de filtros de tarjetas
        document.addEventListener('cardFilterApplied', this.handleCardFilterApplied);
        document.addEventListener('cardFilterCleared', this.handleCardFilterCleared);
        document.addEventListener('allFiltersCleared', this.handleAllFiltersCleared);

        // Eventos de cambios en la tabla
        document.addEventListener('cambioAccept', this.handleCambioAccept);
        document.addEventListener('cambioReject', this.handleCambioReject);

        // Evento de edición
        document.addEventListener('editRequested', this.handleEditRequest);

        // Eventos de sincronización
        document.addEventListener('tableFilterChanged', this.handleTableFilterChanged);
        document.addEventListener('clearCardFilters', this.handleClearCardFilters);

        console.log('✅ Eventos globales vinculados');
    }

    // ========== MANEJADORES DE EVENTOS ==========

    handleRowSelected(e) {
        console.log('📨 Evento rowSelected recibido:', e.detail);
        const siteData = e.detail;
        
        // Cargar gráfico
        if (this.chartManager && siteData.site_att) {
            console.log('📈 Cargando gráfico para:', siteData.site_att);
            this.chartManager.loadChartData(siteData.site_att);
        }
        
        // Cargar bitácora
        if (this.bitacoraManager && siteData.site_att) {
            console.log('📋 Cargando bitácora para:', siteData.site_att);
            this.bitacoraManager.loadBitacoraData(siteData.site_att);
        }
    }

    handleCardFilterApplied(e) {
        console.log('🎯 Evento cardFilterApplied recibido:', e.detail);
        
        // Aplicar filtro con múltiples fallbacks
        this.applyCardFilterWithFallbacks(e.detail.filterType, e.detail.filterValue);
    }

    handleCardFilterCleared() {
        console.log('🗑️ Evento cardFilterCleared recibido');
        this.clearFiltersWithFallbacks();
    }

    handleAllFiltersCleared() {
        console.log('🧹 Evento allFiltersCleared recibido');
        this.clearFiltersWithFallbacks();
    }

    handleCambioAccept(e) {
        console.log('✅ Evento cambioAccept recibido:', e.detail);
        // Este evento ahora es manejado por TableManager directamente
    }

    handleCambioReject(e) {
        console.log('❌ Evento cambioReject recibido:', e.detail);
        // Este evento ahora es manejado por TableManager directamente
    }

    handleEditRequest(e) {
        console.log('✏️ Evento editRequested recibido:', e.detail);
        this.processEditRequest(e.detail);
    }

    handleTableFilterChanged() {
        console.log('🔀 Filtros de tabla cambiados');
        // Sincronización adicional si es necesaria
    }

    handleClearCardFilters() {
        console.log('🗑️ Limpiando filtros de tarjetas desde FiltersManager');
        if (this.cardsManager) {
            this.cardsManager.clearCardFilter();
        }
    }

    // ========== MÉTODOS DE APLICACIÓN DE FILTROS ==========

    applyCardFilterWithFallbacks(filterType, filterValue) {
        console.log(`🔄 Aplicando filtro: ${filterType} = ${filterValue}`);
        
        let filterApplied = false;
        
        // Intentar con TableManager local
        if (this.tableManager && this.tableManager.applyFilter) {
            console.log('✅ Usando TableManager local...');
            this.tableManager.applyFilter(filterType, filterValue);
            filterApplied = true;
        }
        
        // Fallback 1: TableManager global
        if (!filterApplied && window.tableManager && window.tableManager.applyFilter) {
            console.log('🔄 Usando TableManager global...');
            window.tableManager.applyFilter(filterType, filterValue);
            filterApplied = true;
        }
        
        // Fallback 2: Aplicar directamente si hay datos
        if (!filterApplied && this.tableManager && this.tableManager.data) {
            console.log('🔧 Aplicando filtro directamente...');
            this.applyDirectFilter(filterType, filterValue);
            filterApplied = true;
        }
        
        if (!filterApplied) {
            console.error('❌ No se pudo aplicar el filtro');
            this.showNotification('Error aplicando filtro', 'error');
        }
    }

    applyDirectFilter(filterType, filterValue) {
        // Lógica de filtrado directo como respaldo
        const filteredData = this.tableManager.data.filter(row => {
            switch(filterType) {
                case 'category':
                    if (filterValue !== 'Others') {
                        return row.category === filterValue;
                    } else {
                        const category = row.category?.toLowerCase() || '';
                        return category.includes('interference') || 
                               category.includes('impacted by deployment') || 
                               category.includes('seasonality') || 
                               category.includes('support');
                    }
                case 'reclasification':
                    return row.reclasification && row.reclasification.trim() !== '';
                default:
                    return true;
            }
        });
        
        this.tableManager.filteredData = filteredData;
        this.tableManager.renderTable();
        console.log(`📊 Filtro directo aplicado: ${filteredData.length} registros`);
    }

    clearFiltersWithFallbacks() {
        console.log('🧹 Limpiando filtros...');
        
        let cleared = false;
        
        // Intentar con TableManager local
        if (this.tableManager && this.tableManager.clearFilter) {
            this.tableManager.clearFilter();
            cleared = true;
        }
        
        // Fallback: TableManager global
        if (!cleared && window.tableManager && window.tableManager.clearFilter) {
            window.tableManager.clearFilter();
            cleared = true;
        }
        
        if (!cleared) {
            console.warn('⚠️ No se pudo limpiar filtros automáticamente');
        }
    }

    // ========== MÉTODOS DE PROCESAMIENTO ==========

    async processCambioAccept(detail) {
        const { site_att, week, category, reclasification } = detail;
        
        try {
            const formData = new FormData();
            formData.append('site_att', site_att);
            formData.append('week', week);
            formData.append('original_category', category);
            formData.append('new_reclasification', reclasification);
            formData.append('comments', 'Cambio aceptado desde el sistema');
            
            const response = await fetch('utils/accept_cambio.php', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification('Cambio aceptado correctamente', 'success');
                this.loadInitialData();
            } else {
                this.showNotification('Error al aceptar el cambio: ' + (result.message || result.error), 'error');
            }
        } catch (error) {
            console.error('❌ Error aceptando cambio:', error);
            this.showNotification('Error de conexión', 'error');
        }
    }

    async processCambioReject(detail) {
        const { site_att, week } = detail;
        
        try {
            const formData = new FormData();
            formData.append('site_att', site_att);
            formData.append('week', week);
            formData.append('comments', 'Cambio rechazado desde el sistema');
            
            const response = await fetch('utils/reject_cambio.php', {
                method: 'POST',
                body: formData
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification('Cambio rechazado correctamente', 'success');
                this.loadInitialData();
            } else {
                this.showNotification('Error al rechazar el cambio: ' + (result.message || result.error), 'error');
            }
        } catch (error) {
            console.error('❌ Error rechazando cambio:', error);
            this.showNotification('Error de conexión', 'error');
        }
    }

    processEditRequest(detail) {
        const { site_att, week } = detail;
        console.log('✏️ Solicitada edición para:', { site_att, week });
        this.showNotification(`Edición para ${site_att} - ${week} (función en desarrollo)`, 'info');
    }

    // ========== UTILIDADES ==========

    showNotification(message, type = 'info') {
        // Remover notificación anterior si existe
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : type === 'warning' ? '#ffc107' : '#17a2b8'};
            color: white;
            border-radius: 4px;
            z-index: 10000;
            box-shadow: 0 2px 10px rgba(0,0,0,0.2);
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            font-size: 14px;
            font-weight: 500;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 5000);
    }
}

// ========== FUNCIONES GLOBALES PARA BITÁCORA ==========

window.saveBitacoraComment = function() {
    console.log('💾 Guardando comentario en bitácora...');
    
    const comments = document.getElementById('bitacoraComments').value.trim();
    const fileInput = document.getElementById('bitacoraFile');
    const file = fileInput.files[0];
    
    // ✅ VALIDACIÓN: Ambos campos son requeridos
    if (!comments) {
        alert('Los comentarios son requeridos para guardar en la bitácora.');
        document.getElementById('bitacoraComments').focus();
        return;
    }
    
    if (!file) {
        alert('La evidencia es requerida para guardar en la bitácora.');
        document.getElementById('bitacoraFile').focus();
        return;
    }
    
    // Obtener el site_att actual del BitacoraManager
    if (!window.bitacoraManager || !window.bitacoraManager.currentSiteAtt) {
        // Fallback: intentar obtener del tableManager si está disponible
        if (window.tableManager && window.tableManager.selectedRow) {
            const cells = window.tableManager.selectedRow.cells;
            const site_att = cells[1].textContent.trim();
            if (site_att) {
                console.log('🔄 Usando site_att del tableManager:', site_att);
                saveBitacoraWithSite(site_att, comments, file);
                return;
            }
        }
        alert('Error: No hay un site seleccionado.');
        return;
    }
    
    const site_att = window.bitacoraManager.currentSiteAtt;
    saveBitacoraWithSite(site_att, comments, file);
};

function saveBitacoraWithSite(site_att, comments, file) {
    console.log('💾 Guardando comentario para:', site_att);
    
    // Crear FormData
    const formData = new FormData();
    formData.append('site_att', site_att);
    formData.append('comments', comments);
    
    if (file) {
        formData.append('evidence_file', file);
    }
    
    // Enviar la solicitud
    fetch('utils/add_bitacora_comment.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(result => {
        if (result.success) {
            closeBitacoraPopup();
            
            // Recargar la bitácora
            if (window.bitacoraManager && window.bitacoraManager.loadBitacoraData) {
                window.bitacoraManager.loadBitacoraData(site_att);
            }
            
            alert('Comentario agregado exitosamente a la bitácora');
        } else {
            throw new Error(result.message || result.error || 'Error al guardar el comentario');
        }
    })
    .catch(error => {
        console.error('❌ Error guardando comentario:', error);
        alert('Error al guardar el comentario: ' + error.message);
    });
}

window.closeBitacoraPopup = function() {
    console.log('🗑️ Cerrando popup de bitácora...');
    const popup = document.getElementById('bitacoraCommentPopup');
    if (popup) {
        popup.classList.remove('active');
    }
};

// ========== FUNCIONES GLOBALES PARA POPUPS ==========

window.confirmCambioAction = function() {
    console.log('🌍 Función global confirmCambioAction llamada');
    
    const comments = document.getElementById('cambioComments').value.trim();
    const fileInput = document.getElementById('cambioFile');
    const file = fileInput.files[0];
    
    // ✅ VALIDACIÓN: Ambos campos son requeridos
    if (!comments) {
        alert('Los comentarios son requeridos para esta acción.');
        document.getElementById('cambioComments').focus();
        return;
    }
    
    if (!file) {
        alert('La evidencia es requerida para esta acción.');
        document.getElementById('cambioFile').focus();
        return;
    }
    
    console.log('💾 Confirmando acción de cambio con:', {
        comments,
        hasFile: !!file
    });
    
    // Obtener datos del cambio desde el popup
    const cambioData = window.currentCambioData;
    if (!cambioData) {
        console.error('❌ No hay datos de cambio disponibles');
        alert('Error: No hay datos de cambio disponibles.');
        return;
    }
    
    // VERIFICAR QUE LOS DATOS ESTÉN CORRECTOS
    console.log('📋 Datos del cambio:', cambioData);
    
    // Determinar endpoint según la acción
    const endpoint = cambioData.action === 'accept' 
        ? 'utils/accept_cambio.php' 
        : 'utils/reject_cambio.php';
    
    console.log('📤 Enviando a:', endpoint, 'con datos:', cambioData);
    
    // Crear FormData
    const formData = new FormData();
    formData.append('site_att', cambioData.site_att);
    formData.append('week', cambioData.week);
    formData.append('comments', comments);
    
    if (cambioData.action === 'accept') {
        // ✅ CORREGIDO: Usar las propiedades correctas del objeto cambioData
        formData.append('original_category', cambioData.category || cambioData.original_category);
        formData.append('new_reclasification', cambioData.reclasification || cambioData.new_reclasification);
        
        // Validar que los valores no sean undefined
        const originalCategory = cambioData.category || cambioData.original_category;
        const newReclasification = cambioData.reclasification || cambioData.new_reclasification;
        
        if (!originalCategory || originalCategory === 'undefined') {
            alert('Error: Categoría original no válida.');
            return;
        }
        
        if (!newReclasification || newReclasification === 'undefined') {
            alert('Error: Nueva reclasificación no válida.');
            return;
        }
    }
    
    if (file) {
        formData.append('evidence_file', file);
    }
    
    // Enviar la solicitud
    fetch(endpoint, {
        method: 'POST',
        body: formData
    })
    .then(response => {
        console.log('📡 Respuesta del servidor - Status:', response.status);
        return response.json();
    })
    .then(result => {
        console.log('📡 Respuesta del servidor - Data:', result);
        
        if (result.success) {
            // Cerrar popup
            closeCambioPopup();
            
            // Recargar datos
            if (window.historiaManager && window.historiaManager.loadInitialData) {
                window.historiaManager.loadInitialData();
                console.log('✅ Datos recargados después de', cambioData.action);
            } else {
                console.warn('⚠️ historiaManager no disponible, recargando página...');
                location.reload();
            }
            
            // Mensaje de éxito
            const actionText = cambioData.action === 'accept' ? 'aceptado' : 'rechazado';
            alert(`Cambio ${actionText} exitosamente con evidencia adjunta`);
            
        } else {
            throw new Error(result.message || result.error || `Error al ${cambioData.action} el cambio`);
        }
    })
    .catch(error => {
        console.error(`❌ Error en ${cambioData.action} cambio:`, error);
        alert(`Error al ${cambioData.action} el cambio: ` + error.message);
    });
};

window.closeCambioPopup = function() {
    console.log('🌍 Función global closeCambioPopup llamada');
    const popup = document.getElementById('cambioPopup');
    if (popup) {
        popup.classList.remove('active');
    }
    // Limpiar datos
    window.currentCambioData = null;
};

// Función para mostrar el popup de cambios (necesaria para setear window.currentCambioData)
window.showCambioPopup = function(cambioData) {
    console.log('🌍 Función global showCambioPopup llamada:', cambioData);
    window.currentCambioData = cambioData;
    
    // Configurar el popup según la acción
    const popup = document.getElementById('cambioPopup');
    const header = document.getElementById('cambioPopupTitle');
    const saveBtn = document.getElementById('cambioConfirmBtn');
    
    if (!popup || !header || !saveBtn) {
        console.error('❌ Elementos críticos del popup no encontrados');
        return;
    }
    
    // Remover clases anteriores
    popup.classList.remove('accept', 'reject');
    
    if (cambioData.action === 'accept') {
        header.textContent = 'Aceptar Cambio de Reclasificación';
        saveBtn.textContent = 'Aceptar Cambio';
        saveBtn.style.backgroundColor = '#28a745';
        popup.classList.add('accept');
    } else {
        header.textContent = 'Rechazar Cambio de Reclasificación';
        saveBtn.textContent = 'Rechazar Cambio';
        saveBtn.style.backgroundColor = '#dc3545';
        popup.classList.add('reject');
    }
    
    // Resetear formulario
    document.getElementById('cambioComments').value = '';
    document.getElementById('cambioFile').value = '';
    document.getElementById('cambioFileName').textContent = 'No se ha seleccionado ningún archivo';
    document.getElementById('cambioCharCount').textContent = '0';
    
    // Configurar event listeners para el nuevo popup
    setupCambioPopupEvents();
    
    // Mostrar popup
    popup.classList.add('active');
    
    // Enfocar el textarea
    setTimeout(() => {
        const textarea = document.getElementById('cambioComments');
        if (textarea) {
            textarea.focus();
        }
    }, 100);
};

// Configurar eventos del popup de cambios
function setupCambioPopupEvents() {
    // Contador de caracteres
    const commentsTextarea = document.getElementById('cambioComments');
    const charCount = document.getElementById('cambioCharCount');
    
    if (commentsTextarea && charCount) {
        commentsTextarea.addEventListener('input', () => {
            charCount.textContent = commentsTextarea.value.length;
        });
    }
    
    // Mostrar nombre del archivo seleccionado
    const fileInput = document.getElementById('cambioFile');
    const fileName = document.getElementById('cambioFileName');
    
    if (fileInput && fileName) {
        fileInput.addEventListener('change', () => {
            if (fileInput.files.length > 0) {
                const file = fileInput.files[0];
                fileName.textContent = file.name;
                
                // Validar tamaño (5MB máximo)
                if (file.size > 5 * 1024 * 1024) {
                    alert('El archivo es demasiado grande. Máximo 5MB permitido.');
                    fileInput.value = '';
                    fileName.textContent = 'No se ha seleccionado ningún archivo';
                }
            } else {
                fileName.textContent = 'No se ha seleccionado ningún archivo';
            }
        });
    }
    
    // Cerrar popup con ESC
    const closeOnEsc = (e) => {
        if (e.key === 'Escape') {
            closeCambioPopup();
            document.removeEventListener('keydown', closeOnEsc);
        }
    };
    document.addEventListener('keydown', closeOnEsc);
    
    // Cerrar al hacer clic fuera del contenido
    const popup = document.getElementById('cambioPopup');
    if (popup) {
        popup.addEventListener('click', (e) => {
            if (e.target === popup) {
                closeCambioPopup();
            }
        });
    }
}

// También agregar estas funciones globales para el popup de reclasificación
window.confirmReclasificationSave = function() {
    console.log('🌍 Función global confirmReclasificationSave llamada');
    if (window.tableManager && window.tableManager.confirmSave) {
        window.tableManager.confirmSave();
    } else {
        console.error('❌ tableManager no disponible para guardar reclasificación');
        alert('Error: No se puede guardar la reclasificación en este momento.');
    }
};

window.closeReclasificationPopup = function() {
    console.log('🌍 Función global closeReclasificationPopup llamada');
    if (window.tableManager && window.tableManager.closePopup) {
        window.tableManager.closePopup();
    } else {
        // Fallback: cerrar el popup directamente
        const popup = document.getElementById('reclasificationPopup');
        if (popup) {
            popup.classList.remove('active');
        }
    }
};

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    console.log('📄 DOM completamente cargado, iniciando aplicación...');
    window.historiaManager = new HistoriaManager();
});