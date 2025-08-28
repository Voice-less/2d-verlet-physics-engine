class VisualEffects {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        
        // Visual effects settings
        this.settings = {
            showTrails: true,
            showStress: true,
            showGrid: false,
            showForces: false,
            trailLength: 20
        };
        
        // Trail storage
        this.particleTrails = new Map(); // Map particles to their trail positions
    }
    
    // Update visual effects settings
    updateSettings(newSettings) {
        this.settings = { ...this.settings, ...newSettings };
        
        // Clear trails if being disabled
        if (newSettings.showTrails === false) {
            this.particleTrails.clear();
        }
    }
    
    // Update particle trails
    updateTrails(particles) {
        if (!this.settings.showTrails) return;
        
        for (let particle of particles) {
            // Initialize trail array if it doesn't exist
            if (!this.particleTrails.has(particle)) {
                this.particleTrails.set(particle, []);
            }
            
            // Get the trail for this particle
            const trail = this.particleTrails.get(particle);
            
            // Add current position to trail
            trail.push({ x: particle.pos.x, y: particle.pos.y });
            
            // Limit trail length
            if (trail.length > this.settings.trailLength) {
                trail.shift();
            }
        }
    }
    
    // Draw background grid
    drawGrid() {
        if (!this.settings.showGrid) return;
        
        const gridSize = 50;
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        this.ctx.lineWidth = 1;
        
        // Vertical lines
        for (let x = 0; x <= this.canvas.width; x += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }
        
        // Horizontal lines
        for (let y = 0; y <= this.canvas.height; y += gridSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }
    
    // Draw particle trails
    drawTrails() {
        if (!this.settings.showTrails) return;
        
        for (let [particle, trail] of this.particleTrails) {
            if (trail.length < 2) continue;
            
            this.ctx.beginPath();
            this.ctx.moveTo(trail[0].x, trail[0].y);
            
            // Draw trail with fading opacity
            for (let i = 1; i < trail.length; i++) {
                const opacity = i / trail.length * 0.5; // Max 50% opacity
                this.ctx.strokeStyle = `rgba(78, 205, 196, ${opacity})`;
                this.ctx.lineWidth = 1;
                this.ctx.lineTo(trail[i].x, trail[i].y);
                this.ctx.stroke();
                
                // Move to next point
                this.ctx.beginPath();
                this.ctx.moveTo(trail[i].x, trail[i].y);
            }
            
            this.ctx.closePath();
        }
    }
    
    // Draw force indicators
    drawForces(gravity, mouse, particles) {
        if (!this.settings.showForces) return;
        
        // Draw gravity indicator
        const gravityMagnitude = Math.sqrt(gravity.x * gravity.x + gravity.y * gravity.y);
        if (gravityMagnitude > 0) {
            const gravityScale = 20 / gravityMagnitude; // Scale for visibility
            
            this.ctx.beginPath();
            this.ctx.strokeStyle = 'rgba(241, 196, 15, 0.7)';
            this.ctx.lineWidth = 2;
            
            // Draw gravity arrow in top-right corner
            const arrowX = this.canvas.width - 40;
            const arrowY = 80;
            
            this.ctx.moveTo(arrowX, arrowY);
            this.ctx.lineTo(
                arrowX + gravity.x * gravityScale, 
                arrowY + gravity.y * gravityScale
            );
            this.ctx.stroke();
            
            // Draw arrowhead
            const angle = Math.atan2(gravity.y, gravity.x);
            const headLength = 8;
            
            this.ctx.beginPath();
            this.ctx.moveTo(
                arrowX + gravity.x * gravityScale, 
                arrowY + gravity.y * gravityScale
            );
            this.ctx.lineTo(
                arrowX + gravity.x * gravityScale - headLength * Math.cos(angle - Math.PI/6),
                arrowY + gravity.y * gravityScale - headLength * Math.sin(angle - Math.PI/6)
            );
            this.ctx.moveTo(
                arrowX + gravity.x * gravityScale, 
                arrowY + gravity.y * gravityScale
            );
            this.ctx.lineTo(
                arrowX + gravity.x * gravityScale - headLength * Math.cos(angle + Math.PI/6),
                arrowY + gravity.y * gravityScale - headLength * Math.sin(angle + Math.PI/6)
            );
            this.ctx.stroke();
            
            // Label
            this.ctx.fillStyle = 'rgba(241, 196, 15, 0.7)';
            this.ctx.font = '10px Arial';
            this.ctx.fillText('Gravity', arrowX - 20, arrowY - 10);
        }
        
        // Draw mouse force indicator if dragging
        if (mouse.isDown && mouse.isOverCanvas) {
            const selectedParticles = particles.filter(p => p.selected);
            if (selectedParticles.length > 0) {
                this.ctx.beginPath();
                this.ctx.strokeStyle = 'rgba(231, 76, 60, 0.7)';
                this.ctx.lineWidth = 2;
                
                // Draw force lines from selected particles to mouse
                for (let particle of selectedParticles) {
                    this.ctx.moveTo(particle.pos.x, particle.pos.y);
                    this.ctx.lineTo(mouse.pos.x, mouse.pos.y);
                }
                this.ctx.stroke();
            }
        }
    }
}