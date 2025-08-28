class PhysicsEngine {
    constructor() {
        this.particles = [];
        this.constraints = [];
        this.cloths = [];
        this.gravity = { x: 0, y: 0.5 };
        this.friction = 0.99;
        this.iterations = 5;
      
        // Initialize collision system
        this.collisionSystem = new CollisionSystem(this);
    }

    update() {
        // Update particles with physics
        for (let particle of this.particles) {
            particle.update(this.gravity, this.friction, null);
            particle.constrain(800, 600); // Default canvas size
        }

        // Update constraints multiple times for stability
        for (let i = 0; i < this.iterations; i++) {
            for (let j = this.constraints.length - 1; j >= 0; j--) {
                if (!this.constraints[j].update()) {
                    this.constraints.splice(j, 1);
                }
            }
        }

        // Update collision detection and response
        if (this.collisionSystem && this.collisionSystem.isEnabled()) {
            this.collisionSystem.update();
        }
    }

    // Add method to get collision system
    getCollisionSystem() {
        return this.collisionSystem;
    }
    
    addParticle(x, y) {
        const particle = new Particle(x, y);
        this.particles.push(particle);
        return particle;
    }

    addConstraint(p1, p2) {
        const constraint = new Constraint(p1, p2);
        this.constraints.push(constraint);
        return constraint;
    }

    addCloth(width, height, spacing, startX, startY, pinningMode = 'top') {
        const cloth = new Cloth(width, height, spacing, startX, startY, pinningMode);
        this.cloths.push(cloth);
        
        // Add cloth particles and constraints to main arrays for compatibility
        this.particles.push(...cloth.getParticles());
        this.constraints.push(...cloth.getConstraints());
        
        return cloth;
    }

    clear() {
        this.particles = [];
        this.constraints = [];
        this.cloths = [];
    }

    setGravity(value) {
        this.gravity.y = parseFloat(value);
    }

    setFriction(value) {
        this.friction = parseFloat(value);
    }

    getParticleAt(x, y) {
        for (let particle of this.particles) {
            const dx = particle.pos.x - x;
            const dy = particle.pos.y - y;
            if (Math.sqrt(dx * dx + dy * dy) < particle.radius + 5) {
                return particle;
            }
        }
        return null;
    }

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
}