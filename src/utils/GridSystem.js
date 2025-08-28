class GridSystem {
    constructor(size = 20, enabled = false) {
        this.size = size;
        this.enabled = enabled;
    }
    
    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }
    
    setGridSize(size) {
        this.size = size;
    }
    
    snapToGrid(x, y) {
        if (!this.enabled) return { x, y };
        
        return {
            x: Math.round(x / this.size) * this.size,
            y: Math.round(y / this.size) * this.size
        };
    }
    
    render(ctx, canvasWidth, canvasHeight) {
        if (!this.enabled) return;
        
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        
        // Vertical lines
        for (let x = 0; x <= canvasWidth; x += this.size) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, canvasHeight);
            ctx.stroke();
        }
        
        // Horizontal lines
        for (let y = 0; y <= canvasHeight; y += this.size) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(canvasWidth, y);
            ctx.stroke();
        }
    }
}