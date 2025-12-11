// js/modules/graph_ppt_manager.js
class GraphPptManager {
    constructor() {
        this.chart = null;
        this.modal = null;
        this.pluginRegistered = false;
        this.init();
    }

    init() {
        this.createModal();
        this.bindEvents();
        this.registerPlugin();
    }

    registerPlugin() {
        if (this.pluginRegistered) return;
        
        // Plugin personalizado para mostrar labels en las barras
        const barValuePlugin = {
            id: 'barValueLabels',
            afterDatasetsDraw(chart, args, options) {
                const { ctx, data } = chart;
                
                ctx.font = 'bold 11px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                
                // Calcular totales por semana
                const weeklyTotals = [];
                if (data.datasets.length > 0) {
                    for (let i = 0; i < data.labels.length; i++) {
                        let total = 0;
                        data.datasets.forEach(dataset => {
                            total += dataset.data[i] || 0;
                        });
                        weeklyTotals.push(total);
                    }
                }
                
                // Primero: Mostrar valores individuales dentro de cada segmento
                chart.data.datasets.forEach((dataset, datasetIndex) => {
                    const meta = chart.getDatasetMeta(datasetIndex);
                    
                    meta.data.forEach((bar, index) => {
                        const value = dataset.data[index];
                        
                        // Solo mostrar valor si es mayor a 0
                        if (value > 0 && bar) {
                            const xPos = bar.x;
                            
                            // Para stacked bars, calcular posición correcta dentro del segmento
                            const segmentBase = bar.base;
                            const segmentTop = bar.y;
                            const segmentHeight = Math.abs(segmentBase - segmentTop);
                            
                            // Solo mostrar si el segmento tiene suficiente altura
                            if (segmentHeight > 12) {
                                const yPos = segmentTop + (segmentHeight / 2);
                                
                                ctx.fillStyle = 'white';
                                ctx.fillText(value.toString(), xPos, yPos);
                            }
                        }
                    });
                });

                // Segundo: Mostrar totales encima de cada barra individual
                if (weeklyTotals.length > 0 && chart.data.datasets.length > 0) {
                    ctx.font = 'bold 13px Arial';
                    ctx.fillStyle = '#333';
                    
                    // Usar el primer dataset como referencia para las posiciones X
                    const firstDatasetMeta = chart.getDatasetMeta(0);
                    
                    firstDatasetMeta.data.forEach((bar, index) => {
                        if (bar && weeklyTotals[index] > 0) {
                            const xPos = bar.x;
                            // Encontrar la posición Y de la barra superior (la que está más arriba)
                            let topBarY = bar.y;
                            
                            // Buscar en todos los datasets la barra con la Y más pequeña (más arriba)
                            chart.data.datasets.forEach((dataset, datasetIndex) => {
                                const meta = chart.getDatasetMeta(datasetIndex);
                                const currentBar = meta.data[index];
                                if (currentBar && currentBar.y < topBarY) {
                                    topBarY = currentBar.y;
                                }
                            });
                            
                            // Posicionar el total 8px arriba de la barra superior
                            const yPos = topBarY - 8;
                            
                            ctx.fillText(weeklyTotals[index].toString(), xPos, yPos);
                        }
                    });
                }
            }
        };

        // Registrar el plugin solo una vez
        Chart.register(barValuePlugin);
        this.pluginRegistered = true;
    }

    createModal() {
        const modalHTML = `
        <div id="graphPptModal" class="graph-ppt-modal">
            <div class="popup-content">
                <div class="popup-header">
                    <h3>Chronic Evolution</h3>
                    <button class="close-btn" onclick="graphPptManager.close()">&times;</button>
                </div>
                <div class="popup-body">
                    <div class="graph-container">
                        <canvas id="pptChartCanvas" width="800" height="400"></canvas>
                    </div>
                    <div class="graph-legends" id="pptChartLegends"></div>
                </div>
                <div class="popup-footer">
                    <button type="button" class="popup-btn export-btn" onclick="graphPptManager.exportChartWithLegends()">Exportar PNG</button>
                    <button type="button" class="popup-btn export-btn" onclick="graphPptManager.exportToExcel()">Exportar a Excel</button>
                    <button type="button" class="popup-btn cancel-btn" onclick="graphPptManager.close()">Cerrar</button>
                </div>
            </div>
        </div>
        `;
        
        // Solo crear el modal si no existe
        if (!document.getElementById('graphPptModal')) {
            document.body.insertAdjacentHTML('beforeend', modalHTML);
        }
        this.modal = document.getElementById('graphPptModal');
    }

    bindEvents() {
        // Cerrar modal haciendo clic fuera del contenido
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.close();
            }
        });

        // Cerrar con tecla Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.modal.style.display === 'flex') {
                this.close();
            }
        });
    }

    open() {
        this.modal.style.display = 'flex';
        this.loadChartData();
    }

    close() {
        this.modal.style.display = 'none';
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
    }

    async loadChartData() {
        try {
            this.showLoading();
            
            const response = await fetch('utils/get_graph_ppt_data.php');
            const data = await response.json();
            
            if (data.success) {
                this.renderChart(data.data);
            } else {
                this.showError('Error al cargar datos: ' + data.message);
            }
        } catch (error) {
            console.error('Error loading chart data:', error);
            this.showError('Error al cargar los datos de la gráfica');
        }
    }

    renderChart(chartData) {
        const ctx = document.getElementById('pptChartCanvas').getContext('2d');
        
        // Colores para las categorías
        const colors = {
            'Eng. Definition': '#0E4A65',
            'Execution': '#135979', 
            'Operational': '#6B879C',
            'Others': '#AEB9C4'
        };
        
        const datasets = chartData.categories.map(category => ({
            label: category,
            data: chartData.datasets[category],
            backgroundColor: colors[category],
            borderColor: colors[category],
            borderWidth: 1,
            borderRadius: 2
        }));

        // Calcular totales por semana para mostrar arriba
        const weeklyTotals = [];
        for (let i = 0; i < chartData.weeks.length; i++) {
            let total = 0;
            chartData.categories.forEach(category => {
                total += chartData.datasets[category][i] || 0;
            });
            weeklyTotals.push(total);
        }
        
        // Destruir chart anterior si existe
        if (this.chart) {
            this.chart.destroy();
        }
        
        this.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: chartData.weeks,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        stacked: true,
                        grid: {
                            display: false,
                            drawBorder: false
                        },
                        ticks: {
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        }
                    },
                    y: {
                        stacked: true,
                        display: false,
                        grid: {
                            display: false
                        },
                        ticks: {
                            display: false
                        }
                    }
                },
                plugins: {
                    title: {
                        display: false,
                        text: '',
                        font: {
                            size: 16,
                            weight: 'bold'
                        },
                        padding: 20
                    },
                    legend: {
                        display: false
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${context.raw}`;
                            },
                            afterBody: function(context) {
                                // Mostrar total en el tooltip también
                                const dataIndex = context[0].dataIndex;
                                const total = weeklyTotals[dataIndex];
                                return [`Total: ${total}`];
                            }
                        }
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                },
                barPercentage: 0.7,
                categoryPercentage: 0.8
            }
        });
        
        this.createLegends(colors, weeklyTotals);
        this.currentChartData = chartData; // Guardar datos para exportar a Excel
    }

    createLegends(colors, weeklyTotals) {
        const legendsContainer = document.getElementById('pptChartLegends');
        legendsContainer.innerHTML = '';
        
        // Agregar separador
        const separator = document.createElement('div');
        separator.style.width = '100%';
        separator.style.height = '1px';
        separator.style.background = '#ddd';
        separator.style.margin = '10px 0';
        legendsContainer.appendChild(separator);
        
        // Leyendas de categorías - misma separación que en la plataforma
        Object.keys(colors).forEach(category => {
            const legendItem = document.createElement('div');
            legendItem.className = 'legend-item';
            legendItem.style.margin = '5px 15px'; // Misma separación que en plataforma
            legendItem.innerHTML = `
                <div class="legend-color" style="background-color: ${colors[category]}"></div>
                <span style="font-weight: bold;">${category}</span>
            `;
            legendsContainer.appendChild(legendItem);
        });
    }

    exportChartWithBackground() {
        if (this.chart) {
            const link = document.createElement('a');
            link.download = `Chronic_Evolution_${new Date().toISOString().split('T')[0]}.png`;
            link.href = this.chart.toBase64Image();
            link.click();
        } else {
            this.showError('No hay gráfica para exportar');
        }
    }

    exportChartWithoutBackground() {
        if (this.chart) {
            // Crear un canvas temporal para exportar sin fondo
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            const originalCanvas = this.chart.canvas;
            
            // Configurar el canvas temporal con el mismo tamaño
            tempCanvas.width = originalCanvas.width;
            tempCanvas.height = originalCanvas.height;
            
            // Hacer el fondo transparente
            tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
            
            // Dibujar el chart en el canvas temporal
            tempCtx.drawImage(originalCanvas, 0, 0);
            
            // Crear enlace de descarga
            const link = document.createElement('a');
            link.download = `Chronic_Evolution_NoBackground_${new Date().toISOString().split('T')[0]}.png`;
            link.href = tempCanvas.toDataURL('image/png');
            link.click();
        } else {
            this.showError('No hay gráfica para exportar');
        }
    }

    exportChartWithLegends() {
        if (this.chart) {
            // Crear un canvas temporal que incluya el gráfico y las leyendas
            const chartCanvas = this.chart.canvas;
            
            // Crear canvas temporal
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            
            // Dimensiones - gráfico + espacio para leyendas compactas
            const legendHeight = 60; // Espacio mínimo para leyendas
            tempCanvas.width = chartCanvas.width;
            tempCanvas.height = chartCanvas.height + legendHeight;
            
            // Fondo transparente
            tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
            
            // Dibujar el gráfico (sin fondo)
            tempCtx.drawImage(chartCanvas, 0, 0);
            
            // Colores y categorías
            const colors = {
                'Eng. Definition': '#0E4A65',
                'Execution': '#135979', 
                'Operational': '#6B879C',
                'Others': '#AEB9C4'
            };
            
            const categories = Object.keys(colors);
            
            // Configuración de estilo IDÉNTICA a la plataforma
            tempCtx.font = 'bold 14px Arial'; // Texto más grande y legible
            tempCtx.textAlign = 'left';
            tempCtx.textBaseline = 'middle';
            
            // Calcular posiciones - más compactas
            const totalTextWidth = categories.reduce((total, category) => {
                return total + tempCtx.measureText(category).width + 50; // 50px por item (cuadro + espacio)
            }, 0);
            
            const startX = (tempCanvas.width - totalTextWidth) / 2; // Centrar horizontalmente
            const yPos = chartCanvas.height + 30; // Posición fija desde abajo
            
            let currentX = startX;
            
            // Dibujar cada leyenda
            categories.forEach((category) => {
                // Dibujar cuadro de color (20x20 como en plataforma)
                tempCtx.fillStyle = colors[category];
                tempCtx.fillRect(currentX, yPos - 10, 20, 20);
                
                // Dibujar texto
                tempCtx.fillStyle = '#333';
                tempCtx.fillText(category, currentX + 28, yPos); // Texto alineado al centro
                
                // Mover posición para siguiente item
                const textWidth = tempCtx.measureText(category).width;
                currentX += textWidth + 50; // Espacio compacto entre items
            });
            
            // Crear enlace de descarga
            const link = document.createElement('a');
            link.download = `Chronic_Evolution_WithLegends_${new Date().toISOString().split('T')[0]}.png`;
            link.href = tempCanvas.toDataURL('image/png');
            link.click();
        } else {
            this.showError('No hay gráfica para exportar');
        }
    }

    exportToExcel() {
        if (!this.currentChartData) {
            this.showError('No hay datos para exportar');
            return;
        }

        try {
            const weeks = this.currentChartData.weeks;
            const categories = this.currentChartData.categories;
            const datasets = this.currentChartData.datasets;
            const othersDetail = this.currentChartData.others_detail || {};
            
            // Calcular totales
            const totals = [];
            for (let i = 0; i < weeks.length; i++) {
                let total = 0;
                categories.forEach(category => {
                    total += datasets[category][i] || 0;
                });
                totals.push(total);
            }

            // Crear contenido CSV
            let csvContent = "Chronic Evolution - Datos Semanales\n\n";
            
            // Sección 1: Resumen por categorías principales
            csvContent += "RESUMEN POR CATEGORÍAS PRINCIPALES\n";
            csvContent += "Semana,Total," + categories.join(',') + "\n";
            
            weeks.forEach((week, index) => {
                const row = [week, totals[index]];
                categories.forEach(category => {
                    row.push(datasets[category][index] || 0);
                });
                csvContent += row.join(',') + "\n";
            });

            // Sección 2: Detalle de Others
            csvContent += "\nDETALLE DE OTHERS\n";
            const othersCategories = Object.keys(othersDetail);
            if (othersCategories.length > 0) {
                csvContent += "Semana," + othersCategories.join(',') + ",Total Others\n";
                
                weeks.forEach((week, index) => {
                    const row = [week];
                    let othersTotal = 0;
                    
                    othersCategories.forEach(category => {
                        const value = othersDetail[category][index] || 0;
                        row.push(value);
                        othersTotal += value;
                    });
                    
                    row.push(othersTotal);
                    csvContent += row.join(',') + "\n";
                });
            }

            // Crear blob y descargar
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            
            link.setAttribute('href', url);
            link.setAttribute('download', `Chronic_Evolution_Data_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
        } catch (error) {
            console.error('Error exporting to Excel:', error);
            this.showError('Error al exportar a Excel');
        }
    }

    showLoading() {
        const canvas = document.getElementById('pptChartCanvas');
        const ctx = canvas.getContext('2d');
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#666';
        ctx.font = '16px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('Cargando datos...', canvas.width / 2, canvas.height / 2);
    }

    showError(message) {
        const canvas = document.getElementById('pptChartCanvas');
        const ctx = canvas.getContext('2d');
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#f8f9fa';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = '#dc3545';
        ctx.font = '14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(message, canvas.width / 2, canvas.height / 2);
    }
}

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', function() {
    window.graphPptManager = new GraphPptManager();
});