class PhysicsControls {
    constructor(physics) {
        this.physics = physics;
        
        // Advanced physics parameters
        this.wind = { x: 0, y: 0 };
        this.airResistance = 0.995;
        this.constraintStiffness = 0.5;
        this.globalDamping = 0.99;
        this.showWindVisualization = true;
    }
    
    // Update physics parameters
    updateSettings(settings) {
        if (settings.windX !== undefined) this.wind.x = parseFloat(settings.windX);
        if (settings.windY !== undefined) this.wind.y = parseFloat(settings.windY);
        if (settings.airResistance !== undefined) this.airResistance = parseFloat(settings.airResistance);
        if (settings.constraintStiffness !== undefined) this.constraintStiffness = parseFloat(settings.constraintStiffness);
        if (settings.globalDamping !== undefined) this.globalDamping = parseFloat(settings.globalDamping);
        if (settings.showWindVisualization !== undefined) this.showWindVisualization = settings.showWindVisualization;
    }
    
    // Apply wind force to a particle
    applyWind(particle) {
        if (this.wind.x === 0 && this.wind.y === 0) return;
        
        // Don't apply wind to pinned particles
        if (particle.pinned) return;
        
        // Wind force is proportional to particle surface area (simplified as mass)
        const windForce = {
            x: this.wind.x * (1.0 / particle.mass) * 0.1,
            y: this.wind.y * (1.0 / particle.mass) * 0.1
        };
        
        particle.pos.x += windForce.x;
        particle.pos.y += windForce.y;
    }
    
    // Apply air resistance to a particle
    applyAirResistance(particle) {
        // Don't apply air resistance to pinned particles
        if (particle.pinned) return;
        
        const velX = particle.pos.x - particle.oldPos.x;
        const velY = particle.pos.y - particle.oldPos.y;
        
        // Apply air resistance (quadratic drag)
        const speed = Math.sqrt(velX * velX + velY * velY);
        if (speed > 0) {
            const dragForce = this.airResistance;
            const dragX = velX * dragForce;
            const dragY = velY * dragForce;
            
            particle.oldPos.x = particle.pos.x - dragX;
            particle.oldPos.y = particle.pos.y - dragY;
        }
    }
    
    // Apply global damping to the entire system
    applyGlobalDamping() {
        for (let particle of this.physics.particles) {
            // Don't apply damping to pinned particles
            if (particle.pinned) continue;
            
            const velX = particle.pos.x - particle.oldPos.x;
            const velY = particle.pos.y - particle.oldPos.y;
            
            particle.oldPos.x = particle.pos.x - velX * this.globalDamping;
            particle.oldPos.y = particle.pos.y - velY * this.globalDamping;
        }
    }
    
    // Draw wind visualization
    drawWindVisualization(ctx, canvas) {
        if (!this.showWindVisualization || (this.wind.x === 0 && this.wind.y === 0)) return;
        
        const windMagnitude = Math.sqrt(this.wind.x * this.wind.x + this.wind.y * this.wind.y);
        if (windMagnitude < 0.01) return;
        
        // Draw wind indicator in top-left corner
        const arrowX = 40;
        const arrowY = 80;
        const arrowScale = Math.min(50, windMagnitude * 20);
        
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(52, 152, 219, 0.7)'; // Blue color for wind
        ctx.lineWidth = 2;
        
        // Draw wind arrow
        ctx.moveTo(arrowX, arrowY);
        ctx.lineTo(
            arrowX + this.wind.x * arrowScale, 
            arrowY + this.wind.y * arrowScale
        );
        ctx.stroke();
        
        // Draw arrowhead
        const angle = Math.atan2(this.wind.y, this.wind.x);
        const headLength = 8;
        
        ctx.beginPath();
        ctx.moveTo(
            arrowX + this.wind.x * arrowScale, 
            arrowY + this.wind.y * arrowScale
        );
        ctx.lineTo(
            arrowX + this.wind.x * arrowScale - headLength * Math.cos(angle - Math.PI/6),
            arrowY + this.wind.y * arrowScale - headLength * Math.sin(angle - Math.PI/6)
        );
        ctx.moveTo(
            arrowX + this.wind.x * arrowScale, 
            arrowY + this.wind.y * arrowScale
        );
        ctx.lineTo(
            arrowX + this.wind.x * arrowScale - headLength * Math.cos(angle + Math.PI/6),
            arrowY + this.wind.y * arrowScale - headLength * Math.sin(angle + Math.PI/6)
        );
        ctx.stroke();
        
        // Label
        ctx.fillStyle = 'rgba(52, 152, 219, 0.7)';
        ctx.font = '10px Arial';
        ctx.fillText('Wind', arrowX - 15, arrowY - 10);
        
        // Draw wind particles for visual effect
        this.drawWindParticles(ctx, canvas);
    }
    
    // Draw wind particles for visual effect
    drawWindParticles(ctx, canvas) {
        const particleCount = 20;
        const time = Date.now() * 0.001;
        
        ctx.fillStyle = 'rgba(52, 152, 219, 0.3)';
        
        for (let i = 0; i < particleCount; i++) {
            // Create a pseudo-random but consistent position based on time and index
            const seed = i * 1000;
            const x = (Math.sin(time + seed) * 0.5 + 0.5) * canvas.width;
            const y = (Math.cos(time * 0.7 + seed) * 0.5 + 0.5) * canvas.height;
            
            // Move particles based on wind
            const offsetX = this.wind.x * 10;
            const offsetY = this.wind.y * 10;
            
            // Draw particle
            ctx.beginPath();
            ctx.arc(x + offsetX, y + offsetY, 1 + Math.abs(this.wind.x + this.wind.y) * 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    // Update constraint stiffness
    updateConstraintStiffness() {
        for (let constraint of this.physics.constraints) {
            if (constraint.stiffness !== undefined) {
                constraint.stiffness = this.constraintStiffness;
            }
        }
    }
}