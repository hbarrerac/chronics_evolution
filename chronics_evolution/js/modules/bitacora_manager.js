// js/modules/bitacora_manager.js
class BitacoraManager {
    constructor() {
        this.currentSiteAtt = null;
        this.initialize();
    }

    initialize() {
        // Escuchar evento de selección de fila
        document.addEventListener('rowSelected', (e) => {
            this.loadBitacoraData(e.detail.site_att);
        });
        
        console.log('✅ BitacoraManager inicializado');
    }

    async loadBitacoraData(site_att) {
        if (!site_att) return;
        
        this.currentSiteAtt = site_att;
        
        try {
            const response = await fetch('utils/get_bitacora_data.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ site_att })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.renderBitacora(data.data, site_att);
            } else {
                this.showBitacoraError();
            }
        } catch (error) {
            console.error('❌ Error cargando datos de bitácora:', error);
            this.showBitacoraError();
        }
    }
    
    renderBitacora(bitacoraData, site_att) {
        const bitacoraContainer = document.querySelector('.historia-bitacora');
        if (!bitacoraContainer) return;
        
        bitacoraContainer.innerHTML = `
            <h3>Bitácora de ${site_att}</h3>
            <div class="bitacora-container">
                <div class="bitacora-header">
                    <h4>REGISTRO DE ACTIVIDADES</h4>
                    <button class="add-bitacora-btn" title="Agregar nuevo comentario a la bitácora">
                        <span class="plus-icon">+</span>
                    </button>
                </div>
            </div>
        `;
        
        const container = bitacoraContainer.querySelector('.bitacora-container');
        
        if (!bitacoraData || bitacoraData.length === 0) {
            container.innerHTML += `
                <div class="bitacora-empty">
                    No hay registros en la bitácora para este site
                </div>
            `;
        } else {
            const bitacoraList = document.createElement('ul');
            bitacoraList.className = 'bitacora-list';
            
            bitacoraData.forEach(item => {
                const bitacoraItem = document.createElement('li');
                bitacoraItem.className = 'bitacora-item';
                
                const fecha = item.date_update;
                const usuario = item.user || 'Sistema';
                const evidencia = item.evidencia || '';
                const comentarios = item.comentarios || '';
                
                bitacoraItem.innerHTML = `
                    <div class="bitacora-date">${fecha}</div>
                    <div class="bitacora-content">
                        <div class="bitacora-user">${this.escapeHtml(usuario)}</div>
                        ${comentarios ? `<div class="bitacora-comments">${this.escapeHtml(comentarios)}</div>` : ''}
                        ${evidencia ? this.createEvidenceLink(evidencia) : ''}
                    </div>
                `;
                
                bitacoraList.appendChild(bitacoraItem);
            });
            
            container.appendChild(bitacoraList);
        }
        
        // Agregar event listener al botón
        this.bindAddButtonEvent();
    }

    bindAddButtonEvent() {
        const addButton = document.querySelector('.add-bitacora-btn');
        if (addButton) {
            addButton.addEventListener('click', () => {
                this.showAddBitacoraModal();
            });
        }
    }

    showAddBitacoraModal() {
        if (!this.currentSiteAtt) {
            alert('Por favor selecciona un site primero');
            return;
        }
        
        // Mostrar el modal existente de bitácora
        const popup = document.getElementById('bitacoraCommentPopup');
        if (popup) {
            popup.classList.add('active');
            
            // Resetear formulario
            document.getElementById('bitacoraComments').value = '';
            document.getElementById('bitacoraFile').value = '';
            document.getElementById('bitacoraFileName').textContent = 'No se ha seleccionado ningún archivo';
            document.getElementById('bitacoraCharCount').textContent = '0';
            
            // Enfocar el textarea
            setTimeout(() => {
                const textarea = document.getElementById('bitacoraComments');
                if (textarea) {
                    textarea.focus();
                }
            }, 100);
        }
    }

    createEvidenceLink(evidencia) {
        if (!evidencia) return '';
        
        const filePath = `evidence/${this.escapeHtml(evidencia)}`;
        const fileExtension = evidencia.split('.').pop().toLowerCase();
        const icon = this.getFileIcon(fileExtension);
        
        return `
            <div class="bitacora-evidence">
                <a href="${filePath}" target="_blank" download class="evidence-link" title="Descargar evidencia">
                    ${icon} ${this.escapeHtml(evidencia)}
                </a>
            </div>
        `;
    }
    
    getFileIcon(fileExtension) {
        const iconMap = {
            'jpg': '🖼️', 'jpeg': '🖼️', 'png': '🖼️', 'gif': '🖼️', 'bmp': '🖼️',
            'pdf': '📄', 'doc': '📝', 'docx': '📝', 'xls': '📊', 'xlsx': '📊',
            'txt': '📄', 'zip': '📦', 'rar': '📦'
        };
        
        return iconMap[fileExtension] || '📎';
    }

    formatBitacoraDate(dateString) {
        if (!dateString) return 'Fecha no disponible';
        
        try {
            const date = new Date(dateString);
            if (isNaN(date)) return dateString;
            
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            
            return `${year}-${month}-${day}`;
        } catch (e) {
            return dateString;
        }
    }
    
    showBitacoraError() {
        const bitacoraContainer = document.querySelector('.historia-bitacora');
        if (bitacoraContainer) {
            bitacoraContainer.innerHTML = '<p>Error cargando datos de la bitácora</p>';
        }
    }

    escapeHtml(text) {
        if (text === null || text === undefined) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

window.BitacoraManager = BitacoraManager;