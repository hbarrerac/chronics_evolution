// js/modules/chart_manager.js
class ChartManager {
    constructor() {
        this.currentChart = null;
        this.initialize();
    }

    initialize() {
        // Escuchar evento de selección de fila
        document.addEventListener('rowSelected', (e) => {
            this.loadChartData(e.detail.site_att);
        });
        
        console.log('✅ ChartManager inicializado');
    }

    async loadChartData(site_att) {
        if (!site_att) return;
        
        try {
            const response = await fetch('utils/get_chart_data.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    site_att: site_att,
                    months: 6
                })
            });
            
            const data = await response.json();
            
            if (data.success) {
                this.renderChart(data.data, site_att);
            } else {
                this.showChartError();
            }
        } catch (error) {
            console.error('❌ Error cargando datos del gráfico:', error);
            this.showChartError();
        }
    }

    renderChart(chartData, site_att) {
        const chartContainer = document.querySelector('.historia-grafico');
        if (!chartContainer) return;
        
        chartContainer.innerHTML = `
            <h3>${site_att} - CQI 4G</h3>
            <div class="chart-container">
                <div class="canvas-container">
                    <canvas id="qualityChart"></canvas>
                </div>
            </div>
        `;
        
        if (!chartData || chartData.length === 0) {
            chartContainer.innerHTML += '<p>No hay datos disponibles para este site</p>';
            return;
        }
        
        const processedData = this.processChartData(chartData);
        this.drawEnhancedChart(processedData);
    }

    processChartData(chartData) {
        const sortedData = [...chartData].sort((a, b) => {
            const dateA = new Date(a.DATE || a.fecha || a.date);
            const dateB = new Date(b.DATE || b.fecha || b.date);
            return dateA - dateB;
        });
        
        const labels = sortedData.map(item => {
            const dateStr = item.DATE || item.fecha || item.date;
            if (!dateStr) return '';
            const date = new Date(dateStr);
            return isNaN(date) ? dateStr : this.formatDateForChart(date);
        });
        
        const values = sortedData.map(item => {
            const quality = item.composite_quality || item['4G Composite Quality'] || 0;
            return parseFloat(quality) || 0;
        });
        
        const minValue = Math.max(0, Math.min(...values) - 5);
        const maxValue = Math.min(100, Math.max(...values) + 5);
        
        const lineSegments = this.calculateLineSegments(values);
        
        const step = Math.max(1, Math.floor(labels.length / 8));
        const displayLabels = labels.map((label, index) => {
            return (index % step === 0 || index === labels.length - 1) ? label : '';
        });
        
        return {
            labels: displayLabels,
            values: values,
            lineSegments: lineSegments,
            yRange: { min: minValue, max: maxValue }
        };
    }

    calculateLineSegments(values) {
        const segments = [];
        let currentSegment = {
            startIndex: 0,
            color: this.getQualityColor(values[0])
        };
        
        for (let i = 1; i < values.length; i++) {
            const currentColor = this.getQualityColor(values[i]);
            
            if (currentColor !== currentSegment.color) {
                currentSegment.endIndex = i - 1;
                segments.push({...currentSegment});
                
                currentSegment = {
                    startIndex: i - 1,
                    color: currentColor
                };
            }
        }
        
        currentSegment.endIndex = values.length - 1;
        segments.push(currentSegment);
        
        return segments;
    }
    
    getQualityColor(value) {
        if (value >= 85) return '#28a745';
        if (value > 75) return '#ffc107';
        return '#dc3545';
    }

    drawEnhancedChart(data) {
        const canvas = document.getElementById('qualityChart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        const container = canvas.parentElement;
        
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        
        const width = canvas.width;
        const height = canvas.height;
        const padding = { top: 20, right: 20, bottom: 40, left: 50 };
        const chartWidth = width - padding.left - padding.right;
        const chartHeight = height - padding.top - padding.bottom;
        
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, width, height);
        
        this.drawAxes(ctx, padding, chartWidth, chartHeight, data.yRange);
        this.drawSegmentedDataLine(ctx, data, padding, chartWidth, chartHeight);
        this.drawDataPoints(ctx, data, padding, chartWidth, chartHeight);
        this.drawReferenceLines(ctx, padding, chartWidth, chartHeight, data.yRange);
    }

    drawAxes(ctx, padding, chartWidth, chartHeight, yRange) {
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.fillStyle = '#333';
        ctx.font = '12px Arial';
        
        // Eje Y
        ctx.beginPath();
        ctx.moveTo(padding.left, padding.top);
        ctx.lineTo(padding.left, padding.top + chartHeight);
        ctx.stroke();
        
        // Eje X
        ctx.beginPath();
        ctx.moveTo(padding.left, padding.top + chartHeight);
        ctx.lineTo(padding.left + chartWidth, padding.top + chartHeight);
        ctx.stroke();
        
        // Marcas del eje Y
        const ySteps = 6;
        for (let i = 0; i <= ySteps; i++) {
            const value = yRange.min + (i * (yRange.max - yRange.min) / ySteps);
            const y = padding.top + chartHeight - (i * chartHeight / ySteps);
            
            ctx.beginPath();
            ctx.moveTo(padding.left - 5, y);
            ctx.lineTo(padding.left, y);
            ctx.stroke();
            
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillText(value.toFixed(0), padding.left - 8, y);
        }
    }

    drawSegmentedDataLine(ctx, data, padding, chartWidth, chartHeight) {
        if (data.values.length === 0) return;
        
        const yScale = chartHeight / (data.yRange.max - data.yRange.min);
        
        data.lineSegments.forEach(segment => {
            ctx.strokeStyle = segment.color;
            ctx.lineWidth = 3;
            ctx.beginPath();
            
            for (let i = segment.startIndex; i <= segment.endIndex; i++) {
                const x = padding.left + (i * chartWidth / (data.values.length - 1));
                const y = padding.top + chartHeight - ((data.values[i] - data.yRange.min) * yScale);
                
                if (i === segment.startIndex) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            
            ctx.stroke();
        });
    }
    
    drawDataPoints(ctx, data, padding, chartWidth, chartHeight) {
        if (data.values.length === 0) return;
        
        const yScale = chartHeight / (data.yRange.max - data.yRange.min);
        
        data.values.forEach((value, index) => {
            const x = padding.left + (index * chartWidth / (data.values.length - 1));
            const y = padding.top + chartHeight - ((value - data.yRange.min) * yScale);
            
            const color = this.getQualityColor(value);
            ctx.fillStyle = color;
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
        });
        
        ctx.fillStyle = '#333';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        
        data.labels.forEach((label, index) => {
            if (label) {
                const x = padding.left + (index * chartWidth / (data.labels.length - 1));
                const y = padding.top + chartHeight + 5;
                ctx.fillText(label, x, y);
            }
        });
    }
    
    drawReferenceLines(ctx, padding, chartWidth, chartHeight, yRange) {
        const yScale = chartHeight / (yRange.max - yRange.min);
        ctx.setLineDash([5, 3]);
        
        if (85 >= yRange.min && 85 <= yRange.max) {
            ctx.strokeStyle = '#28a745';
            ctx.lineWidth = 1;
            ctx.beginPath();
            const y85 = padding.top + chartHeight - ((85 - yRange.min) * yScale);
            ctx.moveTo(padding.left, y85);
            ctx.lineTo(padding.left + chartWidth, y85);
            ctx.stroke();
        }
        
        if (75 >= yRange.min && 75 <= yRange.max) {
            ctx.strokeStyle = '#dc3545';
            ctx.lineWidth = 1;
            ctx.beginPath();
            const y75 = padding.top + chartHeight - ((75 - yRange.min) * yScale);
            ctx.moveTo(padding.left, y75);
            ctx.lineTo(padding.left + chartWidth, y75);
            ctx.stroke();
        }
        
        ctx.setLineDash([]);
    }

    formatDateForChart(date) {
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        return `${day}/${month}`;
    }
    
    showChartError() {
        const chartContainer = document.querySelector('.historia-grafico');
        if (chartContainer) {
            chartContainer.innerHTML = '<p>Error cargando datos del gráfico</p>';
        }
    }
}

window.ChartManager = ChartManager;