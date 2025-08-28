class Cloth {
    constructor(width, height, spacing, startX, startY, pinningMode = 'top') {
        this.width = width;
        this.height = height;
        this.spacing = spacing;
        this.startX = startX;
        this.startY = startY;
        this.particles = [];
        this.constraints = [];
        
        this.createCloth(pinningMode);
    }
    createCloth(pinningMode) {
        // Create grid of particles
        for (let y = 0; y <= this.height; y++) {
            for (let x = 0; x <= this.width; x++) {
                const particleX = this.startX + x * this.spacing;
                const particleY = this.startY + y * this.spacing;
                
                const particle = new Particle(particleX, particleY);
                
                // Apply pinning based on selected mode
                this.applyPinning(particle, x, y, pinningMode);
                
                this.particles.push(particle);
                
                // Create horizontal constraint (connect to left neighbor)
                if (x > 0) {
                    const leftParticle = this.particles[this.particles.length - 2];
                    const constraint = new Constraint(particle, leftParticle, this.spacing);
                    this.constraints.push(constraint);
                }
                
                // Create vertical constraint (connect to top neighbor)
                if (y > 0) {
                    const topParticle = this.particles[x + (y - 1) * (this.width + 1)];
                    const constraint = new Constraint(particle, topParticle, this.spacing);
                    this.constraints.push(constraint);
                }
            }
        }
    }
    applyPinning(particle, x, y, pinningMode) {
        switch(pinningMode) {
            case 'top':
                if (y === 0) particle.pinned = true;
                break;
            case 'corners':
                if ((x === 0 || x === this.width) && y === 0) particle.pinned = true;
                break;
            case 'every-other':
                if (y === 0 && x % 2 === 0) particle.pinned = true;
                break;
            case 'none':
                // No pinning
                break;
        }
    }
    // Method to tear cloth at specific position
    tearAt(x, y, radius = 20) {
        // Remove constraints within the tear radius
        for (let i = this.constraints.length - 1; i >= 0; i--) {
            const constraint = this.constraints[i];
            if (!constraint.active) continue;
            
            // Check if constraint is near the tear position
            const distToP1 = this.getDistance(x, y, constraint.p1.pos.x, constraint.p1.pos.y);
            const distToP2 = this.getDistance(x, y, constraint.p2.pos.x, constraint.p2.pos.y);
            const distToLine = this.pointToLineDistance(
                x, y,
                constraint.p1.pos.x, constraint.p1.pos.y,
                constraint.p2.pos.x, constraint.p2.pos.y
            );
            
            if (distToLine < radius || distToP1 < radius || distToP2 < radius) {
                constraint.tear();
            }
        }
    }
    // Helper method for distance calculation
    getDistance(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return Math.sqrt(dx * dx + dy * dy);
    }
    // Helper method for point-to-line distance
    pointToLineDistance(px, py, x1, y1, x2, y2) {
        const A = px - x1;
        const B = py - y1;
        const C = x2 - x1;
        const D = y2 - y1;
        
        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;
        
        if (lenSq !== 0) param = dot / lenSq;
        
        let xx, yy;
        
        if (param < 0) {
            xx = x1;
            yy = y1;
        } else if (param > 1) {
            xx = x2;
            yy = y2;
        } else {
            xx = x1 + param * C;
            yy = y1 + param * D;
        }
        
        const dx = px - xx;
        const dy = py - yy;
        
        return Math.sqrt(dx * dx + dy * dy);
    }
    // Get all particles and constraints for integration with main physics engine
    getParticles() {
        return this.particles;
    }
    getConstraints() {
        return this.constraints;
    }
}