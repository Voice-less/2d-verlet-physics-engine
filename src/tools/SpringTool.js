class SpringTool extends BaseTool {
    constructor(physicsSystem) {
        super('spring', physicsSystem);
        this.selectedParticle = null;
        this.springStiffness = 0.5;
        this.springDamping = 0.1;
        this.previewActive = false;
    }
    
    activate() {
        super.activate();
        this.selectedParticle = null;
        this.previewActive = false;
    }
    
    deactivate() {
        super.deactivate();
        this.selectedParticle = null;
        this.previewActive = false;
    }
    
    handleMouseDown(x, y) {
        const particle = this.physicsSystem.getParticleAt(x, y);
        
        if (particle) {
            if (!this.selectedParticle) {
                // First particle selected
                this.selectedParticle = particle;
                particle.selected = true;
            } else if (particle !== this.selectedParticle) {
                // Second particle selected - create spring
                this.createSpring(this.selectedParticle, particle);
                
                // Reset selection
                this.selectedParticle.selected = false;
                this.selectedParticle = null;
            }
        } else {
            // Clicked empty space - reset selection
            if (this.selectedParticle) {
                this.selectedParticle.selected = false;
                this.selectedParticle = null;
            }
        }
    }
    
    handleMouseMove(x, y) {
        this.previewActive = this.selectedParticle !== null;
    }
    
    handleMouseUp(x, y) {
        // Preview handled in render method
    }
    
    createSpring(p1, p2) {
        // Calculate initial rest length as current distance
        const dx = p2.pos.x - p1.pos.x;
        const dy = p2.pos.y - p1.pos.y;
        const restLength = Math.sqrt(dx * dx + dy * dy);
        
        // Create spring (not a constraint)
        const spring = new Spring(p1, p2, restLength, this.springStiffness, this.springDamping);
        this.physicsSystem.constraints.push(spring);
        
        return spring;
    }
        
    setStiffness(stiffness) {
        this.springStiffness = Math.max(0, Math.min(2, stiffness));
        return this.springStiffness;
    }
    
    setDamping(damping) {
        this.springDamping = Math.max(0, Math.min(1, damping));
        return this.springDamping;
    }
    
    render(ctx) {
        // Draw preview line
        if (this.previewActive && this.selectedParticle && this.physicsSystem.mouse.isOverCanvas) {
            ctx.beginPath();
            ctx.moveTo(this.selectedParticle.pos.x, this.selectedParticle.pos.y);
            ctx.lineTo(this.physicsSystem.mouse.pos.x, this.physicsSystem.mouse.pos.y);
            ctx.strokeStyle = 'rgba(155, 89, 182, 0.5)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // Draw preview spring coils
            this.drawPreviewSpring(ctx);
        }
    }
    
    drawPreviewSpring(ctx) {
        const dx = this.physicsSystem.mouse.pos.x - this.selectedParticle.pos.x;
        const dy = this.physicsSystem.mouse.pos.y - this.selectedParticle.pos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return;
        
        // Number of coils based on distance
        const coilCount = Math.max(3, Math.floor(distance / 10));
        const coilAmplitude = 3;
        
        // Unit vector along spring
        const ux = dx / distance;
        const uy = dy / distance;
        
        // Perpendicular vector
        const px = -uy;
        const py = ux;
        
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(155, 89, 182, 0.3)';
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= coilCount; i++) {
            const t = i / coilCount;
            const x = this.selectedParticle.pos.x + dx * t;
            const y = this.selectedParticle.pos.y + dy * t;
            
            // Add perpendicular offset for coil effect
            const offset = Math.sin(t * Math.PI * 2 * coilCount) * coilAmplitude;
            const coilX = x + px * offset;
            const coilY = y + py * offset;
            
            if (i === 0) {
                ctx.moveTo(coilX, coilY);
            } else {
                ctx.lineTo(coilX, coilY);
            }
        }
        
        ctx.stroke();
    }
}