class ForceTools {
    constructor(physics) {
        this.physics = physics;
        
        // Force tool types
        this.currentTool = null;
        
        // Force fields (persistent forces)
        this.forceFields = [];
        
        // Temporary forces (active while mouse is down)
        this.tempForce = null;
        
        // Force visualization
        this.showForceVisualization = true;
    }
    
    // Set the current force tool
    setTool(toolType) {
        this.currentTool = toolType;
        this.tempForce = null;
    }
    
    // Handle mouse down for force tools
    handleMouseDown(x, y) {
        if (!this.currentTool) return;
        
        switch(this.currentTool) {
            case 'wind':
                this.tempForce = {
                    type: 'wind',
                    x: x,
                    y: y,
                    startX: x,
                    startY: y,
                    strength: 0
                };
                break;
                
            case 'attract':
            case 'repel':
                this.tempForce = {
                    type: this.currentTool,
                    x: x,
                    y: y,
                    strength: 50,
                    radius: 100
                };
                break;
                
            case 'explosion':
                // Explosion is immediate, no temp force needed
                this.createExplosion(x, y, 100, 20);
                break;
                
            case 'vortex':
                this.tempForce = {
                    type: 'vortex',
                    x: x,
                    y: y,
                    strength: 30,
                    radius: 150
                };
                break;
        }
    }
    
    // Handle mouse move for force tools
    handleMouseMove(x, y) {
        if (!this.currentTool || !this.tempForce) return;
        
        switch(this.currentTool) {
            case 'wind':
                // Update wind force based on drag direction and distance
                const dx = x - this.tempForce.startX;
                const dy = y - this.tempForce.startY;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                this.tempForce.x = x;
                this.tempForce.y = y;
                this.tempForce.strength = Math.min(2, distance / 50);
                this.tempForce.direction = Math.atan2(dy, dx);
                break;
                
            case 'attract':
            case 'repel':
            case 'vortex':
                // Update position for attract/repel/vortex
                this.tempForce.x = x;
                this.tempForce.y = y;
                break;
        }
    }
    
    // Handle mouse up for force tools
    handleMouseUp(x, y) {
        if (!this.currentTool || !this.tempForce) return;
        
        // Convert temporary force to persistent force field for certain tools
        switch(this.currentTool) {
            case 'attract':
            case 'repel':
            case 'vortex':
                // Create persistent force field from temporary force
                const persistentForce = {
                    type: this.tempForce.type,
                    x: this.tempForce.x,
                    y: this.tempForce.y,
                    strength: this.tempForce.strength,
                    radius: this.tempForce.radius
                };
                this.forceFields.push(persistentForce);
                break;
                
            case 'wind':
                // Wind can also be made persistent if desired
                if (this.tempForce.strength > 0) {
                    const persistentWind = {
                        type: 'wind',
                        x: this.tempForce.x,
                        y: this.tempForce.y,
                        startX: this.tempForce.startX,
                        startY: this.tempForce.startY,
                        strength: this.tempForce.strength,
                        direction: this.tempForce.direction
                    };
                    this.forceFields.push(persistentWind);
                }
                break;
                
            case 'explosion':
                // Explosion is always immediate, no persistent effect needed
                break;
        }
        
        // Always clear temp force after mouse up
        this.tempForce = null;
    }
    
    // Create explosion effect
    createExplosion(x, y, strength, radius) {
        // Apply explosion force to all particles within radius
        for (let particle of this.physics.particles) {
            if (particle.pinned) continue;
            
            const dx = particle.pos.x - x;
            const dy = particle.pos.y - y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < radius && distance > 0) {
                // Calculate explosion force (inverse square law)
                const force = strength / (distance * distance) * 100;
                const fx = (dx / distance) * force;
                const fy = (dy / distance) * force;
                
                // Apply force to particle
                particle.pos.x += fx / particle.mass;
                particle.pos.y += fy / particle.mass;
            }
        }
    }
    
    // Apply all forces to particles
    applyForces() {
        // Apply temporary force only if mouse is down AND we have a temp force
        if (this.tempForce && this.physics.mouse.isDown) {
            this.applyForce(this.tempForce);
        }
        
        // Always apply persistent force fields
        for (let field of this.forceFields) {
            this.applyForce(field);
        }
    }
    
    // Apply a single force to particles
    applyForce(force) {
        for (let particle of this.physics.particles) {
            if (particle.pinned) continue;
            
            const dx = particle.pos.x - force.x;
            const dy = particle.pos.y - force.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            switch(force.type) {
                case 'wind':
                    // Wind affects all particles in the direction of the wind
                    if (force.strength > 0) {
                        particle.pos.x += Math.cos(force.direction) * force.strength / particle.mass;
                        particle.pos.y += Math.sin(force.direction) * force.strength / particle.mass;
                    }
                    break;
                    
                case 'attract':
                    // Attraction force (inverse square law)
                    if (distance < force.radius && distance > 0) {
                        const forceStrength = force.strength / (distance * distance) * 10;
                        const fx = -(dx / distance) * forceStrength;
                        const fy = -(dy / distance) * forceStrength;
                        
                        particle.pos.x += fx / particle.mass;
                        particle.pos.y += fy / particle.mass;
                    }
                    break;
                    
                case 'repel':
                    // Repulsion force (inverse square law)
                    if (distance < force.radius && distance > 0) {
                        const forceStrength = force.strength / (distance * distance) * 10;
                        const fx = (dx / distance) * forceStrength;
                        const fy = (dy / distance) * forceStrength;
                        
                        particle.pos.x += fx / particle.mass;
                        particle.pos.y += fy / particle.mass;
                    }
                    break;
                    
                case 'vortex':
                    // Vortex force (perpendicular to radius)
                    if (distance < force.radius && distance > 0) {
                        const forceStrength = force.strength / distance;
                        const fx = -dy / distance * forceStrength;
                        const fy = dx / distance * forceStrength;
                        
                        particle.pos.x += fx / particle.mass;
                        particle.pos.y += fy / particle.mass;
                    }
                    break;
            }
        }
    }
    
    // Draw force visualization
    drawForceVisualization(ctx) {
        if (!this.showForceVisualization) return;
        
        // Draw temporary force
        if (this.tempForce) {
            this.drawForce(ctx, this.tempForce, true);
        }
        
        // Draw persistent force fields
        for (let field of this.forceFields) {
            this.drawForce(ctx, field, false);
        }
    }
    
    // Draw a single force
    drawForce(ctx, force, isTemp) {
        ctx.save();
        
        switch(force.type) {
            case 'wind':
                if (force.strength > 0) {
                    // Draw wind arrow
                    ctx.beginPath();
                    ctx.strokeStyle = isTemp ? 'rgba(52, 152, 219, 0.8)' : 'rgba(52, 152, 219, 0.4)';
                    ctx.lineWidth = 2;
                    
                    const arrowLength = force.strength * 50;
                    ctx.moveTo(force.startX, force.startY);
                    ctx.lineTo(
                        force.startX + Math.cos(force.direction) * arrowLength,
                        force.startY + Math.sin(force.direction) * arrowLength
                    );
                    ctx.stroke();
                    
                    // Draw arrowhead
                    const headLength = 8;
                    ctx.beginPath();
                    ctx.moveTo(
                        force.startX + Math.cos(force.direction) * arrowLength,
                        force.startY + Math.sin(force.direction) * arrowLength
                    );
                    ctx.lineTo(
                        force.startX + Math.cos(force.direction) * arrowLength - headLength * Math.cos(force.direction - Math.PI/6),
                        force.startY + Math.sin(force.direction) * arrowLength - headLength * Math.sin(force.direction - Math.PI/6)
                    );
                    ctx.moveTo(
                        force.startX + Math.cos(force.direction) * arrowLength,
                        force.startY + Math.sin(force.direction) * arrowLength
                    );
                    ctx.lineTo(
                        force.startX + Math.cos(force.direction) * arrowLength - headLength * Math.cos(force.direction + Math.PI/6),
                        force.startY + Math.sin(force.direction) * arrowLength - headLength * Math.sin(force.direction + Math.PI/6)
                    );
                    ctx.stroke();
                }
                break;
                
            case 'attract':
                // Draw attraction field
                ctx.beginPath();
                ctx.arc(force.x, force.y, force.radius, 0, Math.PI * 2);
                ctx.strokeStyle = isTemp ? 'rgba(46, 204, 113, 0.6)' : 'rgba(46, 204, 113, 0.3)';
                ctx.lineWidth = 1;
                ctx.setLineDash([5, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
                
                // Draw center point
                ctx.beginPath();
                ctx.arc(force.x, force.y, 5, 0, Math.PI * 2);
                ctx.fillStyle = isTemp ? 'rgba(46, 204, 113, 0.8)' : 'rgba(46, 204, 113, 0.5)';
                ctx.fill();
                break;
                
            case 'repel':
                // Draw repulsion field
                ctx.beginPath();
                ctx.arc(force.x, force.y, force.radius, 0, Math.PI * 2);
                ctx.strokeStyle = isTemp ? 'rgba(231, 76, 60, 0.6)' : 'rgba(231, 76, 60, 0.3)';
                ctx.lineWidth = 1;
                ctx.setLineDash([5, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
                
                // Draw center point
                ctx.beginPath();
                ctx.arc(force.x, force.y, 5, 0, Math.PI * 2);
                ctx.fillStyle = isTemp ? 'rgba(231, 76, 60, 0.8)' : 'rgba(231, 76, 60, 0.5)';
                ctx.fill();
                break;
                
            case 'vortex':
                // Draw vortex field
                ctx.beginPath();
                ctx.arc(force.x, force.y, force.radius, 0, Math.PI * 2);
                ctx.strokeStyle = isTemp ? 'rgba(155, 89, 182, 0.6)' : 'rgba(155, 89, 182, 0.3)';
                ctx.lineWidth = 1;
                ctx.setLineDash([5, 5]);
                ctx.stroke();
                ctx.setLineDash([]);
                
                // Draw vortex spiral
                ctx.beginPath();
                ctx.strokeStyle = isTemp ? 'rgba(155, 89, 182, 0.4)' : 'rgba(155, 89, 182, 0.2)';
                ctx.lineWidth = 1;
                
                for (let i = 0; i < 3; i++) {
                    const startAngle = (Date.now() / 1000 + i * Math.PI * 2 / 3) % (Math.PI * 2);
                    const startRadius = force.radius * 0.2;
                    const endRadius = force.radius * 0.8;
                    
                    ctx.moveTo(
                        force.x + Math.cos(startAngle) * startRadius,
                        force.y + Math.sin(startAngle) * startRadius
                    );
                    
                    for (let t = 0; t <= 1; t += 0.1) {
                        const angle = startAngle + t * Math.PI * 1.5;
                        const radius = startRadius + (endRadius - startRadius) * t;
                        ctx.lineTo(
                            force.x + Math.cos(angle) * radius,
                            force.y + Math.sin(angle) * radius
                        );
                    }
                }
                ctx.stroke();
                break;
        }
        
        ctx.restore();
    }
    removeForceFieldAt(x, y, radius = 50) {
        for (let i = this.forceFields.length - 1; i >= 0; i--) {
            const field = this.forceFields[i];
            const dx = field.x - x;
            const dy = field.y - y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < radius) {
                this.forceFields.splice(i, 1);
            }
        }
    }
    
    // Clear all force fields
    clearForceFields() {
        this.forceFields = [];
    }
    
    // Update force visualization setting
    setShowForceVisualization(show) {
        this.showForceVisualization = show;
    }
}