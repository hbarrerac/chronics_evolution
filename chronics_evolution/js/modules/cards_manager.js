// js/modules/cards_manager.js
class CardsManager {
    constructor() {
        this.filterState = {
            cardFilter: null,
            isSyncing: false
        };
        this.initialize();
    }

    initialize() {
        this.bindCardEvents();
        this.addClearFiltersButton();
        console.log('✅ CardsManager inicializado');
    }

    bindCardEvents() {
        console.log('🔗 Vinculando eventos de tarjetas...');
        
        const cardsContainer = document.querySelector('.totals-grid');
        if (cardsContainer) {
            cardsContainer.addEventListener('click', this.handleCardClick.bind(this));
            console.log('✅ Eventos de tarjetas vinculados');
        } else {
            console.warn('⚠️ Contenedor de tarjetas no encontrado, reintentando...');
            setTimeout(() => this.bindCardEvents(), 500);
        }
    }

    handleCardClick(event) {
        const card = event.target.closest('.total-card');
        if (!card) return;
        
        event.preventDefault();
        event.stopPropagation();
        
        const filterType = card.getAttribute('data-filter-type');
        const filterValue = card.getAttribute('data-filter-value');
        
        console.log('🎯 Click en tarjeta:', { filterType, filterValue, card });
        
        if (!filterType || !filterValue) {
            console.warn('⚠️ Tarjeta no tiene atributos data-filter-*:', card);
            return;
        }
        
        this.applyCardFilter(filterType, filterValue, card);
    }

    applyCardFilter(filterType, filterValue, clickedCard) {
        console.log('🔄 Aplicando filtro de tarjeta...');
        
        if (clickedCard.classList.contains('active')) {
            console.log('🗑️ Tarjeta ya activa, limpiando filtro...');
            this.clearCardFilter();
            return;
        }
    
        console.log('✅ Activando tarjeta y aplicando filtro...');
        document.querySelectorAll('.total-card').forEach(card => {
            card.classList.remove('active');
        });
        
        clickedCard.classList.add('active');
        this.filterState.cardFilter = { type: filterType, value: filterValue };
        this.filterState.isSyncing = true;
        
        const event = new CustomEvent('cardFilterApplied', {
            detail: { filterType, filterValue },
            bubbles: true
        });
        document.dispatchEvent(event);
        
        setTimeout(() => {
            this.filterState.isSyncing = false;
            console.log('✅ Filtro de tarjeta aplicado completamente');
        }, 100);
    }

    clearCardFilter() {
        console.log('🗑️ Limpiando filtro de tarjeta...');
        
        this.filterState.cardFilter = null;
        this.filterState.isSyncing = true;
        
        document.querySelectorAll('.total-card').forEach(card => {
            card.classList.remove('active');
        });
        
        const event = new CustomEvent('cardFilterCleared', {
            bubbles: true
        });
        document.dispatchEvent(event);
        
        setTimeout(() => {
            this.filterState.isSyncing = false;
        }, 100);
    }

    // En cards_manager.js - Método updateTotalsCards corregido para operaciones
updateTotalsCards(data) {
    if (!data) {
        console.warn('⚠️ No hay datos para calcular totales');
        return;
    }

    const allData = data.data?.all || data.all || data;
    const userProfile = window.userProfile || { role: 'admin', profileType: 'all' };

    console.log('📊 Actualizando tarjetas para perfil:', userProfile.profileType);

    // ✅ LÓGICA CORREGIDA PARA PERFIL OPERACIONES
    if (userProfile.profileType === 'operaciones') {
        console.log('🎯 Aplicando lógica especial para perfil operaciones');
        
        // CALCULAR CORRECTAMENTE SEGÚN LOS REQUERIMIENTOS
        const totalChronic = allData.filter(row => 
            row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT') &&
            row.category && row.category === 'Operational'
        ).length;
        
        const totalPrechronic2 = allData.filter(row => 
            row.label && row.label === 'PRECHRONIC 2' && 
            ((row.category && row.category === 'Operational') || 
             (row.reclasification && row.reclasification === 'Operational'))
        ).length;
        
        const totalOperationalDCQI = allData.filter(row => 
            row.category && row.category === 'Operational DCQI' &&
            row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
        ).length;
        
        // Total: CHRONIC (NEW + RECURRENT) + PRECHRONIC 2 + Operational DCQI
        const totalRegistros = totalChronic + totalPrechronic2 + totalOperationalDCQI;
        
        // Operational: Solo CHRONIC NEW + CHRONIC RECURRENT que son Operational
        const totalOperational = totalChronic;
        
        // Reclasification: Solo registros que tienen reclasificación y son CHRONIC Operational
        const totalReclasification = allData.filter(row => 
            row.reclasification && row.reclasification.trim() !== '' &&
            row.reclasification === 'Operational' &&  // Solo reclasificación a Operational
            row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
        ).length;
        
        console.log('🔍 Detalles cálculo operaciones CORREGIDO:', {
            totalChronic,
            totalPrechronic2, 
            totalOperationalDCQI,
            totalRegistros,
            totalOperational,
            totalReclasification
        });
        
        // Actualizar valores
        this.updateCardValuesForOperations({
            registros: totalRegistros,
            operational: totalOperational,
            reclasification: totalReclasification,
            prechronic2: totalPrechronic2,
            'operational-dcqi': totalOperationalDCQI
        });
        
    } else {
        // LÓGICA NORMAL PARA OTROS PERFILES
        this.updateStandardTotals(allData, userProfile);
    }

    console.log('✅ Tarjetas actualizadas para perfil:', userProfile.profileType);
}
    
    // Método para cálculos estándar (otros perfiles)
    // En cards_manager.js - updateStandardTotals CORREGIDO
// En cards_manager.js - updateStandardTotals CORREGIDO
// En cards_manager.js - updateStandardTotals CORREGIDO
updateStandardTotals(allData, userProfile) {
    console.log('🔍 Calculando totales para perfil admin/subadmin');
    
    // Total: Solo CHRONIC
    const totalRegistros = allData.filter(row => 
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Eng. Definition: Solo CHRONIC
    const totalEngDefinition = allData.filter(row => 
        row.category && row.category === 'Eng. Definition' &&
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Execution: Solo CHRONIC  
    const totalExecution = allData.filter(row => 
        row.category && row.category === 'Execution' &&
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Operational: Solo CHRONIC
    const totalOperational = allData.filter(row => 
        row.category && row.category === 'Operational' &&
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Operational DCQI: Solo CHRONIC
    const totalOperationalDCQI = allData.filter(row => 
        row.category && row.category === 'Operational DCQI' &&
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Support: Solo CHRONIC
    const totalSupport = allData.filter(row => 
        row.category && row.category === 'Support' &&
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Deployment: Solo CHRONIC
    const totalDeployment = allData.filter(row => 
        row.category && row.category === 'Impacted by Deployment' &&
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Others: Categorías específicas CON filtro de label CHRONIC y COINCIDENCIA EXACTA
    const totalOthers = allData.filter(row => {
        if (!row.category || !row.label) return false;
        const isChronic = row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT';
        if (!isChronic) return false;
        
        // COINCIDENCIA EXACTA con las categorías de Others
        return row.category === 'Interference' || 
               row.category === 'Impacted by Deployment' || 
               row.category === 'Seasonality' || 
               row.category === 'TEF' || 
               row.category === 'Support';
    }).length;
    
    // Reclasification: Solo CHRONIC con reclasificación
    const totalReclasification = allData.filter(row => 
        row.reclasification && row.reclasification.trim() !== '' &&
        row.label && (row.label === 'CHRONIC NEW' || row.label === 'CHRONIC RECURRENT')
    ).length;
    
    // Prechronic 2: SIN filtro CHRONIC, solo categorías Operational y Operational DCQI
    const totalPrechronic2 = allData.filter(row => 
        row.label && row.label === 'PRECHRONIC 2' && 
        ((row.category && row.category === 'Operational') || 
         (row.category && row.category === 'Operational DCQI'))
    ).length;

    console.log('📊 Totales calculados para admin/subadmin:', {
        totalRegistros,
        totalEngDefinition,
        totalExecution, 
        totalOperational,
        totalOperationalDCQI,
        totalSupport,
        totalDeployment,
        totalOthers,
        totalReclasification,
        totalPrechronic2
    });

    // Actualizar tarjetas
    this.updateCardValue('total-registros', totalRegistros);
    
    if (userProfile.allowedCategories?.includes('eng_definition')) {
        this.updateCardValue('total-eng-definition', totalEngDefinition);
    }
    if (userProfile.allowedCategories?.includes('execution')) {
        this.updateCardValue('total-execution', totalExecution);
    }
    if (userProfile.allowedCategories?.includes('operational')) {
        this.updateCardValue('total-operational', totalOperational);
    }
    if (userProfile.allowedCategories?.includes('operational_dcqi')) {
        this.updateCardValue('total-operational-dcqi', totalOperationalDCQI);
    }
    if (userProfile.allowedCategories?.includes('support')) {
        this.updateCardValue('total-support', totalSupport);
    }
    if (userProfile.allowedCategories?.includes('deployment')) {
        this.updateCardValue('total-deployment', totalDeployment);
    }
    if (userProfile.allowedCategories?.includes('others')) {
        this.updateCardValue('total-others', totalOthers);
    }
    if (userProfile.allowedCategories?.includes('reclasification')) {
        this.updateCardValue('total-reclasification', totalReclasification);
        this.updateCardValue('total-prechronic2', totalPrechronic2);
    }
}
    
    // Actualizar valores para perfil operaciones
    updateCardValuesForOperations(values) {
        console.log('🔄 Actualizando valores para operaciones:', values);
        
        // Mapeo de valores a elementos
        const updates = [
            { id: 'total-registros', value: values.registros },
            { id: 'total-operational', value: values.operational },
            { id: 'total-reclasification', value: values.reclasification },
            { id: 'total-prechronic2', value: values.prechronic2 },
            { id: 'total-operational-dcqi', value: values['operational-dcqi'] }
        ];
        
        updates.forEach(update => {
            const element = document.getElementById(update.id);
            if (element) {
                element.textContent = update.value;
                console.log(`✅ Actualizada tarjeta: ${update.id} = ${update.value}`);
            } else {
                console.warn(`⚠️ No se encontró elemento: ${update.id}`);
            }
        });
    }

    updateCardValue(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        } else {
            console.warn(`⚠️ Elemento #${elementId} no encontrado`);
        }
    }

    addClearFiltersButton() {
        if (document.getElementById('clear-filters-btn')) return;
        
        const clearBtn = document.createElement('button');
        clearBtn.id = 'clear-filters-btn';
        clearBtn.textContent = '🧹 Limpiar Todos los Filtros';
        clearBtn.title = 'Limpiar todos los filtros activos';
        clearBtn.style.cssText = `
            padding: 8px 12px;
            background: #d9534f;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            margin: 10px;
        `;
        
        clearBtn.addEventListener('click', this.clearAllFilters.bind(this));
        
        const menuSuperior = document.querySelector('.menu-superior');
        if (menuSuperior) {
            menuSuperior.appendChild(clearBtn);
            console.log('✅ Botón limpiar filtros añadido');
        } else {
            console.warn('⚠️ Menu superior no encontrado para añadir botón');
        }
    }

    clearAllFilters() {
        console.log('🧹 Limpiando todos los filtros...');
        
        this.filterState.isSyncing = true;
        this.filterState.cardFilter = null;
        
        document.querySelectorAll('.total-card').forEach(card => {
            card.classList.remove('active');
        });
        
        if (window.filtersManager) {
            window.filtersManager.clearAllFilters();
        }
        
        const event = new CustomEvent('allFiltersCleared', {
            bubbles: true
        });
        document.dispatchEvent(event);
        
        setTimeout(() => {
            this.filterState.isSyncing = false;
        }, 100);
        
        console.log('✅ Todos los filtros limpiados');
    }
}

window.CardsManager = CardsManager;