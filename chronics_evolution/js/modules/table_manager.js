// js/modules/table_manager.js
class TableManager {
    constructor() {
        this.data = [];
        this.filteredData = [];
        this.currentFilter = null;
        this.selectedRow = null;
        this.isInitialized = false;
        this.isEditing = false;
        this.currentSaveData = null;
        
        // Bind methods
        this.handleTableClick = this.handleTableClick.bind(this);
        this.handleEditClick = this.handleEditClick.bind(this);
        this.startEdit = this.startEdit.bind(this);
        this.saveEdit = this.saveEdit.bind(this);
        this.cancelEdit = this.cancelEdit.bind(this);
        this.showPopup = this.showPopup.bind(this);
        this.confirmSave = this.confirmSave.bind(this);
        this.closePopup = this.closePopup.bind(this);
        this.handleCambioAccept = this.handleCambioAccept.bind(this);
        this.handleCambioReject = this.handleCambioReject.bind(this);
        
        console.log('🆕 TableManager instanciado');
        this.initialize();
    }

    initialize() {
        if (this.isInitialized) {
            console.log('✅ TableManager ya está inicializado');
            return;
        }
        
        console.log('🔄 Inicializando TableManager...');
        
        if (!this.isDOMReady()) {
            console.warn('⏳ DOM no listo, reintentando en 100ms...');
            setTimeout(() => this.initialize(), 100);
            return;
        }
        
        this.bindTableEvents();
        this.bindCambioEvents();
        this.isInitialized = true;
        console.log('✅ TableManager inicializado completamente');
    }

    isDOMReady() {
        const tbody = document.querySelector('.historia-tabla tbody');
        return !!tbody;
    }

    bindTableEvents() {
        const tbody = document.querySelector('.historia-tabla tbody');
        
        if (tbody) {
            console.log('🎯 tbody encontrado, vinculando eventos...');
            tbody.addEventListener('click', this.handleTableClick);
            console.log('✅ Eventos de tabla vinculados');
        } else {
            console.warn('⚠️ tbody no encontrado, reintentando en 500ms...');
            setTimeout(() => this.bindTableEvents(), 500);
            return;
        }
    }

    bindCambioEvents() {
        // Escuchar eventos de cambio desde main.js
        document.addEventListener('cambioAccept', this.handleCambioAccept);
        document.addEventListener('cambioReject', this.handleCambioReject);
        console.log('✅ Eventos de cambio vinculados en TableManager');
    }

    handleTableClick(e) {
        const target = e.target;
        
        // Si es un botón de cambio, no hacer selección de fila
        if (target.closest('.cambio-buttons')) {
            return;
        }
        
        // Buscar la fila clickeada
        const row = target.closest('tr');
        if (row && row.parentNode.nodeName === 'TBODY') {
            this.selectRow(row);
        }
        
        // Manejar clic en ícono de edición
        if (target.classList.contains('edit-icon')) {
            e.stopPropagation();
            this.handleEditClick(target, row);
        }
        
        // Manejar botones de edición
        if (target.classList.contains('save-btn')) {
            e.stopPropagation();
            this.saveEdit(row);
        }
        
        if (target.classList.contains('cancel-btn')) {
            e.stopPropagation();
            this.cancelEdit(row);
        }
    }

    selectRow(row) {
        // Remover selección anterior
        if (this.selectedRow) {
            this.selectedRow.classList.remove('selected');
        }
        
        // Seleccionar nueva fila
        row.classList.add('selected');
        this.selectedRow = row;
        
        // Obtener datos de la fila
        const cells = row.cells;
        const siteData = {
            site_att: cells[1].textContent.trim(),
            week: cells[0].textContent.trim(),
            category: cells[3].textContent.trim(),
            reclasification: cells[4].textContent.trim()
        };
        
        console.log('📍 Fila seleccionada:', siteData);
        
        // Disparar evento personalizado
        this.dispatchRowSelected(siteData);
    }

    dispatchRowSelected(siteData) {
        const event = new CustomEvent('rowSelected', { 
            detail: siteData,
            bubbles: true
        });
        document.dispatchEvent(event);
    }

    handleEditClick(editIcon, row) {
        if (this.isEditing) {
            alert('Ya hay una edición en curso. Termina la edición actual primero.');
            return;
        }
        
        this.startEdit(row);
    }

    reloadData() {
        console.log('🔄 Recargando datos de la tabla...');
        if (window.historiaManager && window.historiaManager.loadInitialData) {
            window.historiaManager.loadInitialData();
        } else {
            // Fallback: recargar datos directamente
            this.loadDataFromServer();
        }
    }
    
    // Y este método auxiliar si no existe:
    loadDataFromServer() {
        fetch('utils/get_sites_data.php')
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    this.updateTable(data.data || data);
                }
            })
            .catch(error => {
                console.error('❌ Error recargando datos:', error);
            });
    }

    // ========== SISTEMA DE EDICIÓN ==========

    startEdit(row) {
        console.log('✏️ Iniciando edición...');
        
        if (this.isEditing) {
            console.warn('⚠️ Ya hay una edición en curso');
            alert('Ya hay una edición en curso. Termina la edición actual primero.');
            return;
        }
        
        this.isEditing = true;
        const categoryCell = row.cells[3];
        const reclasificationCell = row.cells[4];
        const originalCategoryValue = categoryCell.textContent.trim();
        const originalReclasificationValue = reclasificationCell.textContent.trim();
        
        console.log('📝 Valores originales:', {
            originalCategoryValue,
            originalReclasificationValue
        });
        
        // Guardar referencias al contenido original
        categoryCell._originalContent = categoryCell.innerHTML;
        categoryCell._originalValue = originalCategoryValue;
        reclasificationCell._originalContent = reclasificationCell.innerHTML;
        reclasificationCell._originalValue = originalReclasificationValue;
        
        // Obtener perfil de usuario
        const userProfile = window.userProfile || { role: 'admin' };
        const isAdminOrSubadmin = userProfile.role === 'admin' || userProfile.role === 'subadmin';
        
        console.log('👤 Perfil de usuario:', userProfile.role, 'isAdminOrSubadmin:', isAdminOrSubadmin);
        
        // ========== DROPDOWN PARA CATEGORY (SOLO ADMIN/SUBADMIN) ==========
        if (isAdminOrSubadmin) {
            // Crear dropdown para CATEGORY
            const categorySelect = document.createElement('select');
            categorySelect.className = 'category-edit';
            
            categorySelect.innerHTML = `
                <option value="">-- Seleccionar --</option>
                <option value="Eng. Definition" ${originalCategoryValue === 'Eng. Definition' ? 'selected' : ''}>Eng. Definition</option>
                <option value="CQI Dynamic Below Target" ${originalCategoryValue === 'CQI Dynamic Below Target' ? 'selected' : ''}>CQI Dynamic Below Target</option>
                <option value="CQI Dynamic Trend" ${originalCategoryValue === 'CQI Dynamic Trend' ? 'selected' : ''}>CQI Dynamic Trend</option>
                <option value="Seasonality" ${originalCategoryValue === 'Seasonality' ? 'selected' : ''}>Seasonality</option>
                <option value="Alpha" ${originalCategoryValue === 'Alpha' ? 'selected' : ''}>Alpha</option>
                <option value="Monitoring" ${originalCategoryValue === 'Monitoring' ? 'selected' : ''}>Monitoring</option>
                <option value="Operational" ${originalCategoryValue === 'Operational' ? 'selected' : ''}>Operational</option>
                <option value="Operational DCQI" ${originalCategoryValue === 'Operational DCQI' ? 'selected' : ''}>Operational DCQI</option>
                <option value="Execution" ${originalCategoryValue === 'Execution' ? 'selected' : ''}>Execution</option>
                <option value="Support" ${originalCategoryValue === 'Support' ? 'selected' : ''}>Support</option>
                <option value="Support DCQI" ${originalCategoryValue === 'Support DCQI' ? 'selected' : ''}>Support DCQI</option>
                <option value="Interference" ${originalCategoryValue === 'Interference' ? 'selected' : ''}>Interference</option>
                <option value="Impacted by Deployment" ${originalCategoryValue === 'Impacted by Deployment' ? 'selected' : ''}>Impacted by Deployment</option>
                <option value="Impacted by Deployment DCQI" ${originalCategoryValue === 'Impacted by Deployment DCQI' ? 'selected' : ''}>Impacted by Deployment DCQI</option>
                <option value="TEF" ${originalCategoryValue === 'TEF' ? 'selected' : ''}>TEF</option>
                <option value="Others" ${originalCategoryValue === 'Others' ? 'selected' : ''}>Others</option>
            `;
            
            // Reemplazar contenido de CATEGORY
            categoryCell.innerHTML = '';
            categoryCell.appendChild(categorySelect);
        }
        
        // ========== DROPDOWN PARA RECLASIFICATION (PARA TODOS) ==========
        // Crear dropdown de reclasificación (comportamiento original)
        const reclasificationSelect = document.createElement('select');
        reclasificationSelect.className = 'reclasification-edit';
        reclasificationSelect.innerHTML = `
            <option value="">-- Seleccionar --</option>
            <option value="Operational" ${originalReclasificationValue === 'Operational' ? 'selected' : ''}>Operational</option>
            <option value="Eng. Definition" ${originalReclasificationValue === 'Eng. Definition' ? 'selected' : ''}>Eng. Definition</option>
            <option value="Execution" ${originalReclasificationValue === 'Execution' ? 'selected' : ''}>Execution</option>
            <option value="Support" ${originalReclasificationValue === 'Support' ? 'selected' : ''}>Support</option>
            <option value="Impacted by Deployment" ${originalReclasificationValue === 'Impacted by Deployment' ? 'selected' : ''}>Impacted by Deployment</option>
            <option value="Interference" ${originalReclasificationValue === 'Interference' ? 'selected' : ''}>Interference</option>
            <option value="Alpha" ${originalReclasificationValue === 'Alpha' ? 'selected' : ''}>Alpha</option>
            <option value="Dynamic CQI" ${originalReclasificationValue === 'Dynamic CQI' ? 'selected' : ''}>Dynamic CQI</option>
        `;
        
        // Reemplazar contenido de RECLASIFICATION
        reclasificationCell.innerHTML = '';
        reclasificationCell.appendChild(reclasificationSelect);
        
        // Agregar botones de acción
        const actionCell = row.cells[6];
        actionCell._originalContent = actionCell.innerHTML;
        
        const editActions = document.createElement('div');
        editActions.className = 'edit-actions';
        editActions.innerHTML = `
            <button class="save-btn" title="Guardar cambios">✓</button>
            <button class="cancel-btn" title="Cancelar edición">✗</button>
        `;
        
        actionCell.innerHTML = '';
        actionCell.appendChild(editActions);
        
        console.log('✅ Modo edición activado - Referencias guardadas:', {
            hasCategoryEdit: isAdminOrSubadmin,
            hasOriginalContent: !!categoryCell._originalContent && !!reclasificationCell._originalContent,
            isAdminOrSubadmin: isAdminOrSubadmin
        });
    }

    async saveEdit(row) {
        console.log('💾 Intentando guardar edición...');
        
        const categoryCell = row.cells[3];
        const reclasificationCell = row.cells[4];
        
        const userProfile = window.userProfile || { role: 'admin' };
        const isAdminOrSubadmin = userProfile.role === 'admin' || userProfile.role === 'subadmin';
        
        let newCategoryValue = categoryCell._originalValue;
        let newReclasificationValue = reclasificationCell._originalValue;
        
        // Obtener valores actuales de los dropdowns
        if (isAdminOrSubadmin) {
            const categorySelect = categoryCell.querySelector('select');
            if (categorySelect) {
                newCategoryValue = categorySelect.value;
            }
        }
        
        const reclasificationSelect = reclasificationCell.querySelector('select');
        if (reclasificationSelect) {
            newReclasificationValue = reclasificationSelect.value;
        }
        
        const originalCategoryValue = categoryCell._originalValue;
        const originalReclasificationValue = reclasificationCell._originalValue;
        
        console.log('💾 Preparando guardado:', {
            newCategoryValue,
            newReclasificationValue,
            originalCategoryValue,
            originalReclasificationValue,
            isAdminOrSubadmin
        });
        
        // Validar que haya al menos UN cambio
        const hasCategoryChange = isAdminOrSubadmin && newCategoryValue !== originalCategoryValue;
        const hasReclasificationChange = newReclasificationValue !== originalReclasificationValue;
        
        if (!hasCategoryChange && !hasReclasificationChange) {
            console.log('ℹ️ No hay cambios, cancelando...');
            alert('No hay cambios para guardar.');
            this.cancelEdit(row);
            return;
        }
        
        // Validar que los campos modificados tengan valores seleccionados
        if (isAdminOrSubadmin && hasCategoryChange && !newCategoryValue) {
            alert('Por favor selecciona una opción de categoría o cancela la edición.');
            return;
        }
        
        if (hasReclasificationChange && !newReclasificationValue) {
            alert('Por favor selecciona una opción de reclasificación o cancela la edición.');
            return;
        }
        
        // Preparar datos para el popup
        const saveData = {
            site_att: row.cells[1].textContent.trim(),
            week: row.cells[0].textContent.trim(),
            category: newCategoryValue,
            new_reclasification: newReclasificationValue,
            original_category: originalCategoryValue,
            original_reclasification: originalReclasificationValue,
            row: row,
            actionCell: row.cells[6],
            isAdminOrSubadmin: isAdminOrSubadmin,
            hasCategoryChange: hasCategoryChange,
            hasReclasificationChange: hasReclasificationChange
        };
        
        console.log('📋 Mostrando popup con datos:', saveData);
        
        // Mostrar popup en lugar de guardar directamente
        this.showPopup(saveData);
    }
    
    cancelEdit(row) {
        if (!row) {
            console.warn('⚠️ Fila no disponible en cancelEdit');
            this.isEditing = false;
            return;
        }
        
        console.log('❌ Cancelando edición...');
        
        const reclasificationCell = row.cells[4];
        const actionCell = row.cells[6];
        
        // Restaurar contenido original de la celda de reclasificación
        if (reclasificationCell && reclasificationCell._originalContent !== undefined) {
            console.log('🔄 Restaurando celda de reclasificación...');
            reclasificationCell.innerHTML = reclasificationCell._originalContent;
            // Limpiar la referencia
            delete reclasificationCell._originalContent;
            delete reclasificationCell._originalValue;
        } else {
            console.warn('⚠️ No hay contenido original para restaurar en reclasificationCell');
        }
        
        // Restaurar contenido original de la celda de acción
        if (actionCell && actionCell._originalContent !== undefined) {
            console.log('🔄 Restaurando celda de acción...');
            actionCell.innerHTML = actionCell._originalContent;
            // Limpiar la referencia
            delete actionCell._originalContent;
        } else {
            console.warn('⚠️ No hay contenido original para restaurar en actionCell');
        }
        
        this.isEditing = false;
        console.log('✅ Edición cancelada completamente');
        
        // Re-vincular eventos después de cancelar
        setTimeout(() => {
            this.bindTableEvents();
        }, 50);
    }

    // ========== POPUP DE RECLASIFICACIÓN ==========

    showPopup(saveData) {
        if (!saveData) {
            console.error('❌ saveData es null en showPopup');
            return;
        }
        
        // Cerrar cualquier modal abierto primero
        if (typeof closeAllModals === 'function') {
            closeAllModals();
        }
        
        this.currentSaveData = saveData;
        
        // Mostrar el popup
        const popup = document.getElementById('reclasificationPopup');
        if (!popup) {
            console.error('❌ Popup de reclasificación no encontrado');
            return;
        }
        
        popup.classList.add('active');
        
        // Resetear formulario
        document.getElementById('reclasificationComments').value = '';
        document.getElementById('reclasificationFile').value = '';
        document.getElementById('fileName').textContent = 'No se ha seleccionado ningún archivo';
        document.getElementById('charCount').textContent = '0';
        
        // Enfocar el textarea
        setTimeout(() => {
            const textarea = document.getElementById('reclasificationComments');
            if (textarea) {
                textarea.focus();
            }
        }, 100);
        
        // Agregar event listeners específicos para este popup
        this.setupReclasificationPopupEvents();
        
        console.log('✅ Popup de reclasificación mostrado para:', saveData.site_att, saveData.week);
    }

    setupReclasificationPopupEvents() {
        // Contador de caracteres
        const commentsTextarea = document.getElementById('reclasificationComments');
        const charCount = document.getElementById('charCount');
        
        if (commentsTextarea && charCount) {
            commentsTextarea.addEventListener('input', () => {
                charCount.textContent = commentsTextarea.value.length;
            });
        }
        
        // Mostrar nombre del archivo seleccionado
        const fileInput = document.getElementById('reclasificationFile');
        const fileName = document.getElementById('fileName');
        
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
                this.closePopup();
                document.removeEventListener('keydown', closeOnEsc);
            }
        };
        document.addEventListener('keydown', closeOnEsc);
        
        // Cerrar al hacer clic fuera del contenido
        const popup = document.getElementById('reclasificationPopup');
        if (popup) {
            popup.addEventListener('click', (e) => {
                if (e.target === popup) {
                    this.closePopup();
                }
            });
        }
    }

    closePopup() {
        const popup = document.getElementById('reclasificationPopup');
        if (popup) {
            popup.classList.remove('active');
        }
        
        // Limpiar datos
        setTimeout(() => {
            this.currentSaveData = null;
            this.isEditing = false;
            console.log('🧹 currentSaveData limpiado (reclasificación)');
        }, 500);
    }

    async saveReclasificationToServer(formData) {
        try {
            console.log('📤 Enviando FormData con archivo...');
            const response = await fetch('utils/update_reclasification.php', {
                method: 'POST',
                body: formData
            });
            
            console.log('📡 Respuesta del servidor - Status:', response.status);
            
            // Verificar el tipo de contenido primero
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                // Si no es JSON, obtener el texto para debug
                const textResponse = await response.text();
                console.error('❌ El servidor devolvió HTML en lugar de JSON:', textResponse.substring(0, 500));
                
                throw new Error('Error del servidor: La respuesta no es JSON válido. Verifica los logs del servidor.');
            }
            
            const result = await response.json();
            console.log('📡 Respuesta del servidor - Data:', result);
            
            if (result.success) {
                console.log('✅ Reclasificación guardada exitosamente');
                this.showNotification('Reclasificación guardada correctamente', 'success');
                this.closePopup();
                
                // Recargar datos
                if (window.historiaManager && window.historiaManager.loadInitialData) {
                    window.historiaManager.loadInitialData();
                }
            } else {
                throw new Error(result.message || result.error || 'Error desconocido al guardar');
            }
            
        } catch (error) {
            console.error('❌ Error guardando reclasificación:', error);
            
            let errorMessage = 'Error guardando la reclasificación';
            
            if (error.message.includes('HTML') || error.message.includes('JSON')) {
                errorMessage = 'Error del servidor. Por favor, contacta al administrador del sistema.';
            } else if (error.message.includes('network') || error.message.includes('fetch')) {
                errorMessage = 'Error de conexión. Verifica tu internet e intenta nuevamente.';
            } else {
                errorMessage = error.message;
            }
            
            this.showNotification(errorMessage, 'error');
            alert(`Error: ${errorMessage}`);
        }
    }

    async confirmSave() {
        if (!this.currentSaveData) {
            console.error('❌ currentSaveData es null');
            return;
        }
        
        // Guardar referencia local antes de cualquier operación asíncrona
        const saveData = this.currentSaveData;
        const comments = document.getElementById('reclasificationComments').value.trim();
        const fileInput = document.getElementById('reclasificationFile');
        const file = fileInput.files[0];
        
        console.log('💾 Confirmando guardado con:', {
            site_att: saveData.site_att,
            week: saveData.week,
            comments,
            hasFile: !!file,
            isAdminOrSubadmin: saveData.isAdminOrSubadmin
        });
        
        // ✅ VALIDACIÓN MODIFICADA: Solo requerir evidencia para NO admin/subadmin
        if (!comments) {
            alert('Los comentarios son requeridos para guardar los cambios.');
            document.getElementById('reclasificationComments').focus();
            return;
        }
        
        // Solo validar archivo si NO es admin/subadmin
        if (!saveData.isAdminOrSubadmin && !file) {
            alert('La evidencia es requerida para guardar la reclasificación.');
            document.getElementById('reclasificationFile').focus();
            return;
        }
        
        try {
            // Preparar FormData para enviar archivo
            const formData = new FormData();
            formData.append('site_att', saveData.site_att);
            formData.append('week', saveData.week);
            formData.append('category', saveData.category);
            formData.append('new_reclasification', saveData.new_reclasification);
            formData.append('original_reclasification', saveData.original_reclasification);
            formData.append('original_category', saveData.original_category);
            formData.append('isAdminOrSubadmin', saveData.isAdminOrSubadmin);
            formData.append('comments', comments);
            
            if (file) {
                formData.append('evidence_file', file);
            }
            
            console.log('📤 Enviando FormData con archivo...');
            
            const response = await fetch('utils/update_reclasification.php', {
                method: 'POST',
                body: formData
            });
            
            console.log('📡 Respuesta del servidor - Status:', response.status);
            
            const result = await response.json();
            console.log('📡 Respuesta del servidor - Data:', result);
            
            if (result.success) {
                this.isEditing = false;
                this.closePopup();
                
                // Recargar datos
                if (typeof loadInitialData === 'function') {
                    loadInitialData();
                    console.log('✅ Datos recargados después de guardar cambios');
                } else {
                    console.warn('⚠️ loadInitialData no disponible, recargando página...');
                    location.reload();
                }
                
                const message = saveData.isAdminOrSubadmin ? 
                    'Cambios guardados exitosamente' : 
                    'Reclasificación guardada exitosamente con evidencia adjunta';
                
                alert(message);
                console.log('✅ Cambios guardados exitosamente');
            } else {
                throw new Error(result.message || result.error || 'Error desconocido al guardar');
            }
        } catch (error) {
            console.error('❌ Error guardando cambios:', error);
            alert('Error al guardar los cambios: ' + error.message);
        }
    }

    // ========== MANEJADORES DE EVENTOS DE CAMBIO ==========

    handleCambioAccept(e) {
        console.log('✅ Evento cambioAccept recibido en TableManager:', e.detail);
        this.showCambioPopup(e.detail, 'accept');
    }

    handleCambioReject(e) {
        console.log('❌ Evento cambioReject recibido en TableManager:', e.detail);
        this.showCambioPopup(e.detail, 'reject');
    }

    showCambioPopup(cambioData, action) {
        console.log('🔄 Mostrando popup de cambio:', { cambioData, action });
        
        // Configurar datos para el popup global
        window.currentCambioData = {
            ...cambioData,
            action: action
        };
        
        // Llamar a la función global para mostrar el popup
        if (window.showCambioPopup) {
            window.showCambioPopup(window.currentCambioData);
        } else {
            console.error('❌ Función global showCambioPopup no disponible');
            alert('Error: No se puede mostrar el popup de confirmación.');
        }
    }

    // ========== FILTROS ==========

    updateTable(data) {
        console.log('📊 Actualizando tabla con datos:', data);
        
        if (!data) {
            console.warn('⚠️ No hay datos para actualizar la tabla');
            this.renderEmptyTable();
            return;
        }
        
        this.data = Array.isArray(data) ? data : [];
        this.filteredData = [...this.data];
        this.renderTable();
    }

    renderTable() {
        const tbody = document.querySelector('.historia-tabla tbody');
        if (!tbody) {
            console.warn('⚠️ No se encontró tbody en la tabla');
            return;
        }

        console.log('🎨 Renderizando tabla...');
        tbody.innerHTML = '';

        if (this.filteredData.length === 0) {
            this.renderEmptyTable();
            return;
        }

        this.filteredData.forEach(row => {
            const tr = document.createElement('tr');
            const hasReclasification = row.reclasification && row.reclasification.trim() !== '';
            
            tr.style.cursor = 'pointer';
            tr.title = 'Click para ver detalles';
            
            tr.innerHTML = `
                <td>${this.escapeHtml(row.week || '')}</td>
                <td>${this.escapeHtml(row.site_att || '')}</td>
                <td>${this.escapeHtml(row.label || '')}</td>
                <td>${this.escapeHtml(row.category || '')}</td>
                <td>${this.escapeHtml(row.reclasification || '')}</td>
                <td class="cambio-cell">
                    ${hasReclasification ? 
                        `<div class="cambio-buttons">
                            <button class="cambio-btn ok-btn" data-site="${row.site_att}" data-week="${row.week}" data-category="${row.category}" data-reclasification="${row.reclasification}">✓</button>
                            <button class="cambio-btn x-btn" data-site="${row.site_att}" data-week="${row.week}">✗</button>
                        </div>` 
                        : ''}
                </td>
                <td><span class="edit-icon" data-site="${row.site_att}" data-week="${row.week}">✏️</span></td>
            `;
            tbody.appendChild(tr);
        });

        this.addCambioEventListeners();
        console.log(`✅ Tabla actualizada con ${this.filteredData.length} registros`);
        
        // Re-vincular eventos después de actualizar la tabla
        setTimeout(() => {
            this.bindTableEvents();
        }, 100);
    }

    renderEmptyTable() {
        const tbody = document.querySelector('.historia-tabla tbody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 20px;">No hay datos disponibles</td></tr>';
        }
    }

    addCambioEventListeners() {
        console.log('🔗 Añadiendo event listeners a botones de cambio...');
        
        // Botón OK (✓) - ACEPTAR
        document.querySelectorAll('.ok-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const site_att = btn.getAttribute('data-site');
                const week = btn.getAttribute('data-week');
                const category = btn.getAttribute('data-category');
                const reclasification = btn.getAttribute('data-reclasification');
                
                console.log('✅ Solicitando aceptar cambio:', { site_att, week, category, reclasification });
                
                const event = new CustomEvent('cambioAccept', {
                    detail: { site_att, week, category, reclasification },
                    bubbles: true
                });
                document.dispatchEvent(event);
            });
        });

        // Botón X (✗) - RECHAZAR
        document.querySelectorAll('.x-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const site_att = btn.getAttribute('data-site');
                const week = btn.getAttribute('data-week');
                
                console.log('❌ Solicitando rechazar cambio:', { site_att, week });
                
                const event = new CustomEvent('cambioReject', {
                    detail: { site_att, week },
                    bubbles: true
                });
                document.dispatchEvent(event);
            });
        });
        
        console.log('✅ Event listeners de cambio añadidos');
    }

    // En table_manager.js - Método applyFilter corregido
applyFilter(filterType, filterValue) {
    console.log(`🎯 Aplicando filtro desde tarjeta: ${filterType} = ${filterValue}`);
    
    if (!this.data || this.data.length === 0) {
        console.warn('⚠️ No hay datos para filtrar');
        return;
    }
    
    this.currentFilter = { type: filterType, value: filterValue };
    
    let filteredData = [...this.data];
    const userProfile = window.userProfile || { role: 'admin' };
    
    // ✅ LÓGICA ESPECIAL PARA PERFIL OPERACIONES
    if (userProfile.profileType === 'operaciones') {
        console.log('🎯 Aplicando filtro especial para perfil operaciones');
        
        switch(filterType) {
            case 'category':
                if (filterValue === 'Operational') {
                    // Operational: Solo CHRONIC NEW y CHRONIC RECURRENT
                    filteredData = this.data.filter(row => 
                        row.category && row.category === 'Operational' &&
                        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
                    );
                } else if (filterValue === 'Operational DCQI') {
                    // Operational DCQI: Solo CHRONIC NEW y CHRONIC RECURRENT
                    filteredData = this.data.filter(row => 
                        row.category && row.category === 'Operational DCQI' &&
                        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
                    );
                } else {
                    filteredData = this.data.filter(row => 
                        row.category && row.category === filterValue
                    );
                }
                break;
                
            case 'reclasification':
                // Reclasification: Solo registros con reclasificación que son CHRONIC
                filteredData = this.data.filter(row => 
                    row.reclasification && row.reclasification.trim() !== '' &&
                    row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
                );
                break;
                
            case 'prechronic2':
                // Prechronic 2: Solo PRECHRONIC 2 con Operational en category o reclasification
                filteredData = this.data.filter(row => 
                    row.label && row.label === 'PRECHRONIC 2' && 
                    ((row.category && row.category === 'Operational') || 
                     (row.reclasification && row.reclasification === 'Operational'))
                );
                break;
                
            case 'all':
                // Total: CHRONIC (NEW + RECURRENT) + PRECHRONIC 2 + Operational DCQI (solo CHRONIC)
                filteredData = this.data.filter(row => {
                    const isChronic = row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT');
                    const isPrechronic2 = row.label && row.label === 'PRECHRONIC 2';
                    const isOperationalDCQI = row.category && row.category === 'Operational DCQI' && isChronic;
                    
                    return isChronic || isPrechronic2 || isOperationalDCQI;
                });
                break;
                
            default:
                filteredData = [...this.data];
        }
    } else {
        // ✅ LÓGICA CORREGIDA PARA ADMIN/SUBADMIN 
    switch(filterType) {
        case 'category':
            if (filterValue !== 'Others') {
                // TODAS las categorías normales: Solo CHRONIC NEW y CHRONIC RECURRENT
                filteredData = this.data.filter(row => 
                    row.category && row.category === filterValue &&
                    row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
                );
            } else {
                // Others: Categorías específicas CON filtro de label CHRONIC y COINCIDENCIA EXACTA
                filteredData = this.data.filter(row => {
                    if (!row.category || !row.label) return false;
                    const isChronic = row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT';
                    if (!isChronic) return false;
                    
                    // COINCIDENCIA EXACTA con las categorías de Others
                    return row.category === 'Interference' || 
                           row.category === 'Impacted by Deployment' || 
                           row.category === 'Seasonality' || 
                           row.category === 'TEF' || 
                           row.category === 'Support';
                });
            }
            break;
            
        case 'reclasification':
            // Reclasification: Solo CHRONIC NEW y CHRONIC RECURRENT con reclasificación
            filteredData = this.data.filter(row => 
                row.reclasification && row.reclasification.trim() !== '' &&
                row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
            );
            break;
            
        case 'prechronic2':
            // Prechronic 2: SIN filtro CHRONIC, solo categorías Operational y Operational DCQI
            filteredData = this.data.filter(row => 
                row.label && row.label === 'PRECHRONIC 2' && 
                ((row.category && row.category === 'Operational') || 
                 (row.category && row.category === 'Operational DCQI'))
            );
            break;
            
        case 'all':
            // Total: Solo CHRONIC NEW y CHRONIC RECURRENT
            filteredData = this.data.filter(row => 
                row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
            );
            break;
            
        default:
            filteredData = [...this.data];
    }
    }
    
    this.filteredData = filteredData;
    this.renderTable();
    
    // Sincronizar con los filtros de la tabla
    this.syncWithTableFilters(filterType, filterValue);
    
    console.log(`📊 Filtro aplicado: ${this.filteredData.length} de ${this.data.length} registros`);
}

    syncWithTableFilters(filterType, filterValue) {
        if (filterType !== 'category') return;
        
        console.log(`🔄 Sincronizando filtro de tarjeta con tabla: ${filterValue}`);
        
        if (window.filterInstances && window.filterInstances.length > 0) {
            window.filterInstances.forEach(instance => {
                if (instance.colIndex === 3) {
                    const checkboxes = instance.optionsContainer.querySelectorAll('input[type="checkbox"]');
                    
                    // Desmarcar todos primero
                    checkboxes.forEach(cb => {
                        cb.checked = false;
                    });
                    
                    if (filterValue === 'Others') {
                        const othersCategories = [
                            'Interference',
                            'Impacted by Deployment', 
                            'Seasonality',
                            'Support'
                        ];
                        
                        checkboxes.forEach(cb => {
                            if (othersCategories.includes(cb.value)) {
                                cb.checked = true;
                            }
                        });
                    } else {
                        checkboxes.forEach(cb => {
                            if (cb.value === filterValue) {
                                cb.checked = true;
                            }
                        });
                    }
                    
                    if (window.applyFilters) {
                        setTimeout(() => {
                            window.applyFilters();
                        }, 100);
                    }
                }
            });
        }
    }

    clearFilter() {
        console.log('🧹 Limpiando filtro desde TableManager...');
        
        this.currentFilter = null;
        this.filteredData = [...this.data];
        this.renderTable();
        
        this.clearTableFilters();
        
        console.log('✅ Filtro limpiado');
    }

    clearTableFilters() {
        console.log('🗑️ Limpiando filtros de tabla...');
        
        if (window.filterInstances) {
            window.filterInstances.forEach(instance => {
                const checkboxes = instance.optionsContainer.querySelectorAll('input[type="checkbox"]');
                checkboxes.forEach(cb => {
                    cb.checked = false;
                });
            });
            
            document.querySelectorAll('.filters input[type="text"]').forEach(input => {
                input.value = '';
            });
            
            if (window.applyFilters) {
                setTimeout(() => {
                    window.applyFilters();
                }, 100);
            }
        }
    }

    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // ========== NUEVOS MÉTODOS PARA MEJORAR LA EXPERIENCIA ==========

    /**
     * Método para manejar errores de manera centralizada
     */
    handleError(error, context = '') {
        console.error(`❌ Error en ${context}:`, error);
        
        // Mostrar mensaje de error al usuario
        const errorMessage = error.message || 'Ha ocurrido un error inesperado';
        alert(`Error: ${errorMessage}`);
        
        // En un entorno de producción, podrías enviar el error a un servicio de monitoreo
        if (typeof window.trackError === 'function') {
            window.trackError(error, context);
        }
    }

    /**
     * Método para validar datos antes de procesarlos
     */
    validateRowData(rowData) {
        if (!rowData) {
            throw new Error('Datos de fila no válidos');
        }
        
        const requiredFields = ['site_att', 'week', 'category'];
        const missingFields = requiredFields.filter(field => !rowData[field]);
        
        if (missingFields.length > 0) {
            throw new Error(`Campos requeridos faltantes: ${missingFields.join(', ')}`);
        }
        
        return true;
    }

    /**
     * Método para mejorar el rendimiento en tablas grandes
     */
    renderTableWithVirtualization() {
        // Implementación básica de virtualización para tablas con muchos datos
        const tbody = document.querySelector('.historia-tabla tbody');
        if (!tbody) return;

        const visibleRows = 50; // Número de filas visibles a la vez
        const buffer = 10; // Filas adicionales para buffer
        
        // En una implementación real, esto manejaría el scroll y renderizaría solo las filas visibles
        if (this.filteredData.length > 1000) {
            console.warn('⚠️ Tabla muy grande, considera implementar virtualización completa');
        }
        
        this.renderTable(); // Por ahora usamos el renderizado normal
    }

    /**
     * Método para exportar datos de la tabla
     */
    exportTableData(format = 'csv') {
        try {
            if (!this.filteredData.length) {
                alert('No hay datos para exportar');
                return;
            }

            let content = '';
            const headers = ['Week', 'Site ATT', 'Label', 'Category', 'Reclasification'];
            
            if (format === 'csv') {
                content = headers.join(',') + '\n';
                this.filteredData.forEach(row => {
                    const rowData = [
                        `"${row.week || ''}"`,
                        `"${row.site_att || ''}"`,
                        `"${row.label || ''}"`,
                        `"${row.category || ''}"`,
                        `"${row.reclasification || ''}"`
                    ];
                    content += rowData.join(',') + '\n';
                });
            }
            
            // Crear y descargar archivo
            const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `table_data_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            console.log('✅ Datos exportados exitosamente');
        } catch (error) {
            this.handleError(error, 'exportTableData');
        }
    }

    filterByLabel(label) {
        console.log(`🎯 Aplicando filtro por label: ${label}`);
        
        if (!this.data || this.data.length === 0) {
            console.warn('⚠️ No hay datos para filtrar');
            return;
        }
        
        this.currentFilter = { type: 'label', value: label };
        
        const filteredData = this.data.filter(row => 
            row.label && row.label === label
        );
        
        this.filteredData = filteredData;
        this.renderTable();
        
        console.log(`📊 Filtro por label aplicado: ${this.filteredData.length} de ${this.data.length} registros`);
        
        return filteredData.length;
    }

    /**
     * Método para buscar en la tabla
     */
    searchInTable(searchTerm) {
        if (!searchTerm.trim()) {
            this.filteredData = [...this.data];
            this.renderTable();
            return;
        }

        const term = searchTerm.toLowerCase();
        this.filteredData = this.data.filter(row => 
            (row.site_att && row.site_att.toLowerCase().includes(term)) ||
            (row.label && row.label.toLowerCase().includes(term)) ||
            (row.category && row.category.toLowerCase().includes(term)) ||
            (row.reclasification && row.reclasification.toLowerCase().includes(term))
        );
        
        this.renderTable();
        console.log(`🔍 Búsqueda completada: ${this.filteredData.length} resultados para "${searchTerm}"`);
    }

    /**
     * Método para ordenar la tabla
     */
    sortTable(columnIndex, ascending = true) {
        if (!this.filteredData.length) return;

        const columnKeys = ['week', 'site_att', 'label', 'category', 'reclasification'];
        const key = columnKeys[columnIndex];

        if (!key) {
            console.warn('⚠️ Columna no válida para ordenar');
            return;
        }

        this.filteredData.sort((a, b) => {
            const aVal = a[key] || '';
            const bVal = b[key] || '';
            
            if (ascending) {
                return aVal.localeCompare(bVal);
            } else {
                return bVal.localeCompare(aVal);
            }
        });

        this.renderTable();
        console.log(`📊 Tabla ordenada por columna ${columnIndex} (${ascending ? 'ascendente' : 'descendente'})`);
    }

    /**
     * Método para limpiar recursos cuando ya no se necesita la instancia
     */
    destroy() {
        const tbody = document.querySelector('.historia-tabla tbody');
        if (tbody) {
            tbody.removeEventListener('click', this.handleTableClick);
        }
        
        this.data = [];
        this.filteredData = [];
        this.selectedRow = null;
        this.isInitialized = false;
        this.isEditing = false;
        this.currentSaveData = null;
        
        console.log('🧹 TableManager destruido y recursos liberados');
    }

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

window.TableManager = TableManager;

// Hacer métodos disponibles globalmente para el popup
window.confirmReclasificationSave = function() {
    if (window.tableManager) {
        window.tableManager.confirmSave();
    }
};

window.closeReclasificationPopup = function() {
    if (window.tableManager) {
        window.tableManager.closePopup();
    }
};

// Exportar para uso en módulos ES6 si es necesario
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TableManager;
}