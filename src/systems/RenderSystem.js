class RenderSystem {
    constructor(canvas, ctx, physicsSystem) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.physicsSystem = physicsSystem;
    }
    
    render() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw background grid first (behind everything)
        this.physicsSystem.visualEffects.drawGrid();
        
        // Draw particle trails
        this.physicsSystem.visualEffects.drawTrails();
        
        // Draw wind visualization
        this.physicsSystem.physicsControls.drawWindVisualization(this.ctx, this.canvas);
        
        // Draw constraints (including springs)
        for (let constraint of this.physicsSystem.constraints) {
            constraint.draw(this.ctx, this.physicsSystem.visualEffects.settings.showStress);
        }
        
        // Draw particles with current tool
        for (let particle of this.physicsSystem.particles) {
            particle.draw(this.ctx, this.physicsSystem.currentTool);
        }
        
        // Draw force indicators
        this.physicsSystem.visualEffects.drawForces(this.physicsSystem.gravity, this.physicsSystem.mouse, this.physicsSystem.particles);
        
        // Draw force visualization
        this.physicsSystem.forceTools.drawForceVisualization(this.ctx);
        
        // Draw tool previews
        this.physicsSystem.toolSystem.render(this.ctx);
        
        // Draw UI elements
        this.drawCursor();
        this.drawTearPreview();
        
        // Draw pause indicator if paused
        if (this.physicsSystem.isPaused) {
            this.drawPauseIndicator();
        }
    }
    
    drawPauseIndicator() {
        this.ctx.fillStyle = 'rgba(231, 76, 60, 0.8)';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('PAUSED', this.canvas.width / 2, 40);
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        this.ctx.font = '14px Arial';
        this.ctx.fillText('Click Resume to continue simulation', this.canvas.width / 2, 70);
    }
    
    drawCursor() {
        // Draw cursor when mouse is over canvas
        if (this.physicsSystem.mouse.isOverCanvas) {
            // Draw cursor circle
            this.ctx.beginPath();
            this.ctx.arc(this.physicsSystem.mouse.pos.x, this.physicsSystem.mouse.pos.y, this.physicsSystem.mouse.cursorSize, 0, Math.PI * 2);
            
            // Different cursor styles for different tools
            if (this.physicsSystem.mouse.isRightDown) {
                this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.8)'; // Red for tearing
                this.ctx.lineWidth = 3;
            } else {
                this.ctx.strokeStyle = 'rgba(78, 205, 196, 0.5)';
                this.ctx.lineWidth = 2;
            }
            
            this.ctx.setLineDash([5, 5]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
            this.ctx.closePath();
            
            // Draw cursor center
            this.ctx.beginPath();
            this.ctx.arc(this.physicsSystem.mouse.pos.x, this.physicsSystem.mouse.pos.y, 3, 0, Math.PI * 2);
            this.ctx.fillStyle = this.physicsSystem.mouse.isRightDown ? 'rgba(231, 76, 60, 0.9)' : 'rgba(78, 205, 196, 0.8)';
            this.ctx.fill();
            this.ctx.closePath();
        }
    }
    
    drawTearPreview() {
        if (this.physicsSystem.mouse.isRightDown) {
            // Draw tearing indicator
            this.ctx.beginPath();
            this.ctx.arc(this.physicsSystem.mouse.pos.x, this.physicsSystem.mouse.pos.y, this.physicsSystem.mouse.cursorSize * 0.7, 0, Math.PI * 2);
            this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.6)';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([3, 3]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
            this.ctx.closePath();
        }
    }
    
    drawStickPreview() {
        if (this.physicsSystem.toolSystem.isMouseDown && 
            this.physicsSystem.toolSystem.getCurrentTool() === 'stick' && 
            this.physicsSystem.toolSystem.getSelectedParticle()) {
            this.ctx.beginPath();
            this.ctx.moveTo(this.physicsSystem.toolSystem.getSelectedParticle().pos.x, 
                           this.physicsSystem.toolSystem.getSelectedParticle().pos.y);
            this.ctx.lineTo(this.physicsSystem.mouse.pos.x, this.physicsSystem.mouse.pos.y);
            this.ctx.strokeStyle = '#e74c3c';
            this.ctx.setLineDash([5, 5]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
    }
}