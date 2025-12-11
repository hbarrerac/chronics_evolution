// js/modules/filters_manager.js
class FiltersManager {
    constructor() {
        this.instances = [];
        this.isInitialized = false;
        this.isSyncing = false;
        
        // Bind methods para mantener el contexto
        this.closeAllDropdowns = this.closeAllDropdowns.bind(this);
        this.showDropdown = this.showDropdown.bind(this);
        this.applyFilters = this.applyFilters.bind(this);
        this.handleFilterChange = this.handleFilterChange.bind(this);
        this.clearCardFilters = this.clearCardFilters.bind(this);
        
        this.initialize();
    }

    initialize() {
        if (this.isInitialized) return;
        
        console.log('🔄 Inicializando FiltersManager...');
        this.initTableFilters();
        this.isInitialized = true;
        console.log('✅ FiltersManager inicializado');
    }

    initTableFilters() {
        const table = document.querySelector('.historia-tabla table');
        if (!table) {
            console.warn('❌ Tabla no encontrada para inicializar filtros');
            setTimeout(() => this.initTableFilters(), 500);
            return;
        }

        const rows = Array.from(table.querySelectorAll('tbody tr'));
        const dropdownPlaceholders = table.querySelectorAll('.dropdown-filter');
        const weekInput = table.querySelector('.filters input[placeholder="Filtrar WEEK"]');

        // Limpiar filtros existentes
        document.querySelectorAll('.dropdown-options').forEach(el => {
            if (el.parentElement === document.body) {
                el.remove();
            }
        });

        this.instances = [];

        if (rows.length === 0) {
            console.warn('⚠️ No hay filas en la tabla para inicializar filtros');
            return;
        }

        dropdownPlaceholders.forEach(drop => {
            const colIndex = parseInt(drop.dataset.col);
            const searchInput = drop.querySelector('input');

            const optionsDiv = document.createElement('div');
            optionsDiv.className = 'dropdown-options';
            optionsDiv.style.position = 'fixed';
            optionsDiv.style.display = 'none';
            optionsDiv.style.boxSizing = 'border-box';
            optionsDiv.style.visibility = 'hidden';

            const values = [...new Set(rows.map(r => {
                const cell = r.children[colIndex];
                return cell ? cell.textContent.trim() : '';
            }))].filter(v => v !== '').sort();

            const optionsContainer = document.createElement('div');
            optionsContainer.className = 'options-container';

            values.forEach(v => {
                const opt = document.createElement('div');
                opt.className = 'option';

                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.value = v;

                const label = document.createElement('label');
                label.textContent = v;
                label.style.marginLeft = '6px';
                label.style.cursor = 'pointer';

                opt.appendChild(checkbox);
                opt.appendChild(label);
                optionsContainer.appendChild(opt);

                opt.addEventListener('click', (e) => {
                    if (e.target.tagName.toLowerCase() !== 'input') {
                        checkbox.checked = !checkbox.checked;
                    }
                });

                // Event listener para sincronización
                checkbox.addEventListener('change', () => {
                    if (!this.isSyncing) {
                        console.log(`🔀 Cambio en checkbox: ${v} = ${checkbox.checked}`);
                        this.handleFilterChange();
                    }
                });
            });

            const buttonsDiv = document.createElement('div');
            buttonsDiv.className = 'dropdown-buttons';

            const applyBtn = document.createElement('button');
            applyBtn.type = 'button';
            applyBtn.textContent = 'Apply';
            applyBtn.className = 'apply-btn';

            const clearBtn = document.createElement('button');
            clearBtn.type = 'button';
            clearBtn.textContent = 'Clear';
            clearBtn.className = 'clear-btn';

            buttonsDiv.appendChild(applyBtn);
            buttonsDiv.appendChild(clearBtn);
            optionsDiv.appendChild(optionsContainer);
            optionsDiv.appendChild(buttonsDiv);
            document.body.appendChild(optionsDiv);

            this.instances.push({ 
                drop, 
                searchInput, 
                optionsDiv, 
                optionsContainer, 
                colIndex, 
                applyBtn, 
                clearBtn 
            });

            // Filtro dentro del dropdown
            searchInput.addEventListener('input', () => {
                const term = searchInput.value.toLowerCase();
                optionsContainer.querySelectorAll('.option').forEach(o => {
                    o.style.display = o.textContent.toLowerCase().includes(term) ? '' : 'none';
                });
                this.adjustDropdownPosition(optionsDiv, drop);
            });

            // Mostrar dropdown - CORREGIDO: usar this.closeAllDropdowns
            searchInput.addEventListener('focus', () => {
                this.closeAllDropdowns();
                this.showDropdown(drop, optionsDiv);
            });

            // Click fuera → cerrar
            document.addEventListener('click', (e) => {
                if (!drop.contains(e.target) && !optionsDiv.contains(e.target)) {
                    optionsDiv.style.display = 'none';
                }
            });

            // Apply
            applyBtn.addEventListener('click', () => {
                optionsDiv.style.display = 'none';
                this.applyFilters();
            });

            // Clear - CORREGIDO: usar arrow function para mantener contexto
            clearBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                
                console.log('🎯 Botón Clear del dropdown clickeado');
                
                // Limpiar checkboxes
                optionsContainer.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                    cb.checked = false;
                });
                
                // Cerrar el dropdown
                optionsDiv.style.display = 'none';
                
                // Limpiar el input de búsqueda
                searchInput.value = '';
                
                // Aplicar filtros
                this.applyFilters();
                
                // Limpiar filtros de tarjetas
                this.clearCardFilters();
            });

            window.addEventListener('scroll', () => {
                if (optionsDiv.style.display !== 'none') this.adjustDropdownPosition(optionsDiv, drop);
            }, true);

            window.addEventListener('resize', () => {
                if (optionsDiv.style.display !== 'none') this.adjustDropdownPosition(optionsDiv, drop);
            });

            const th = drop.closest('th');
            if (th) {
                const observer = new ResizeObserver(() => {
                    if (optionsDiv.style.display !== 'none') this.adjustDropdownPosition(optionsDiv, drop);
                });
                observer.observe(th);
            }
        });

        if (weekInput) {
            weekInput.addEventListener('input', () => {
                if (!this.isSyncing) {
                    this.applyFilters();
                }
            });
        }

        window.filterInstances = this.instances;

        console.log(`✅ Filtros inicializados: ${this.instances.length} dropdowns creados`);
    }

    closeAllDropdowns() {
        console.log('🗑️ Cerrando todos los dropdowns...');
        document.querySelectorAll('.dropdown-options').forEach(el => {
            el.style.display = 'none';
        });
    }

    showDropdown(placeholder, optionsDiv) {
        optionsDiv.style.display = 'block';
        this.adjustDropdownPosition(optionsDiv, placeholder);
        optionsDiv.style.visibility = 'visible';
        console.log('🔽 Dropdown mostrado');
    }

    adjustDropdownPosition(optionsDiv, placeholder) {
        const th = placeholder.closest('th');
        if (!th) return;
        const thRect = th.getBoundingClientRect();
        const margin = 4;

        const availableBelow = window.innerHeight - thRect.bottom - margin;
        const availableAbove = thRect.top - margin;

        let top, maxHeight;
        if (availableBelow >= 180 || availableBelow >= availableAbove) {
            top = thRect.bottom + margin;
            maxHeight = Math.max(150, availableBelow - 10);
        } else {
            maxHeight = Math.max(150, availableAbove - 10);
            top = Math.max(8, thRect.top - maxHeight - margin);
        }

        const width = thRect.width;
        let left = thRect.left;

        if (left + width > window.innerWidth - 8) {
            left = window.innerWidth - width - 8;
        }

        optionsDiv.style.left = `${left}px`;
        optionsDiv.style.top = `${top}px`;
        optionsDiv.style.width = `${width}px`;
        optionsDiv.style.maxHeight = `${maxHeight}px`;

        const oc = optionsDiv.querySelector('.options-container');
        if (oc) {
            oc.style.maxHeight = `${maxHeight - 45}px`;
            oc.style.overflowY = 'auto';
        }
    }

    handleFilterChange() {
        // Disparar evento cuando cambian los filtros de tabla
        const event = new CustomEvent('tableFilterChanged', {
            bubbles: true
        });
        document.dispatchEvent(event);
        
        // Aplicar filtros después de un pequeño delay
        setTimeout(() => {
            this.applyFilters();
        }, 50);
    }

    applyFilters() {
        if (this.isSyncing) return;
        
        console.log('🎯 Aplicando filtros de tabla...');
        const table = document.querySelector('.historia-tabla table');
        if (!table) {
            console.warn('❌ Tabla no encontrada para aplicar filtros');
            return;
        }

        const rows = Array.from(table.querySelectorAll('tbody tr'));
        const weekInput = document.querySelector('.filters input[placeholder="Filtrar WEEK"]');
        const weekValue = (weekInput && weekInput.value) ? weekInput.value.toLowerCase() : '';
        const selectedValues = {};

        this.instances.forEach(inst => {
            const selected = Array.from(inst.optionsContainer.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
            selectedValues[inst.colIndex] = selected;
        });

        let visibleCount = 0;
        rows.forEach(row => {
            const weekCell = row.children[0].textContent.toLowerCase();
            const siteCell = row.children[1].textContent;
            const labelCell = row.children[2].textContent;
            const categoryCell = row.children[3].textContent;
            const reclassCell = row.children[4].textContent;

            const matchWeek = weekCell.includes(weekValue);
            const matchSite = !selectedValues[1]?.length || selectedValues[1].includes(siteCell);
            const matchLabel = !selectedValues[2]?.length || selectedValues[2].includes(labelCell);
            const matchCategory = !selectedValues[3]?.length || selectedValues[3].includes(categoryCell);
            const matchReclass = !selectedValues[4]?.length || selectedValues[4].includes(reclassCell);

            const shouldShow = (matchWeek && matchSite && matchLabel && matchCategory && matchReclass);
            row.style.display = shouldShow ? '' : 'none';
            
            if (shouldShow) visibleCount++;
        });

        console.log(`📊 Filtros de tabla aplicados: ${visibleCount} de ${rows.length} registros visibles`);
        
        // Sincronizar con TableManager
        this.syncWithTableManager();
    }

    syncWithTableManager() {
        if (window.tableManager && !this.isSyncing) {
            this.isSyncing = true;
            
            // Obtener el estado actual de los filtros
            const categoryInstance = this.instances.find(inst => inst.colIndex === 3);
            if (categoryInstance) {
                const selectedCategories = Array.from(
                    categoryInstance.optionsContainer.querySelectorAll('input[type="checkbox"]:checked')
                ).map(cb => cb.value);
                
                console.log('🔄 Sincronizando filtros con TableManager:', selectedCategories);
                
                // Si hay categorías seleccionadas, actualizar TableManager
                if (selectedCategories.length > 0) {
                    // Para simplificar, si hay múltiples categorías seleccionadas, 
                    // consideramos que es un filtro "manual" y limpiamos las tarjetas
                    document.querySelectorAll('.total-card').forEach(card => {
                        card.classList.remove('active');
                    });
                }
            }
            
            setTimeout(() => {
                this.isSyncing = false;
            }, 100);
        }
    }

    clearCardFilters() {
        console.log('🗑️ Limpiando filtros de tarjetas...');
        
        // Disparar evento para limpiar tarjetas
        const event = new CustomEvent('clearCardFilters', {
            bubbles: true
        });
        document.dispatchEvent(event);
    }

    // Método para limpiar todos los filtros (usado por el botón global)
    clearAllFilters() {
        console.log('🧹 Limpiando todos los filtros desde FiltersManager...');
        
        // Limpiar inputs de texto
        document.querySelectorAll('.filters input[type="text"]').forEach(input => {
            input.value = '';
        });
        
        // Limpiar checkboxes y cerrar dropdowns
        this.instances.forEach(instance => {
            const checkboxes = instance.optionsContainer.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach(cb => {
                cb.checked = false;
            });
            // Cerrar el dropdown si está abierto
            instance.optionsDiv.style.display = 'none';
            // Limpiar el input de búsqueda del dropdown
            instance.searchInput.value = '';
        });
        
        // Aplicar filtros
        this.applyFilters();
        
        // Limpiar tarjetas
        this.clearCardFilters();
        
        console.log('✅ Todos los filtros limpiados');
    }
}

// HACER FUNCIÓN GLOBAL PARA REINICIALIZAR FILTROS
window.initFilters = function() {
    if (window.filtersManager) {
        window.filtersManager.initTableFilters();
    }
};

window.FiltersManager = FiltersManager;