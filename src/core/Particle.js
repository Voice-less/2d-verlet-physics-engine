class Particle {
    constructor(x, y, pinned = false) {
        this.pos = { x, y };
        this.oldPos = { x, y };
        this.pinned = pinned;
        this.radius = 4;
        this.mass = 1; // Default mass
        this.selected = false;
    }
    
    // Verlet integration update
    update(gravity, friction, mouse) {
        if (this.pinned) return;
        
        // Calculate velocity from current and previous position
        const velX = (this.pos.x - this.oldPos.x) * friction;
        const velY = (this.pos.y - this.oldPos.y) * friction;
        
        // Store current position as old position
        this.oldPos.x = this.pos.x;
        this.oldPos.y = this.pos.y;
        
        // Update position with velocity and forces
        this.pos.x += velX + gravity.x;
        this.pos.y += velY + gravity.y;
        
        // Handle mouse interaction - but only for cursor-based selection, NOT manual selection
        if (mouse && mouse.isDown && this.selected && !this.manuallySelected) {
            const dx = mouse.pos.x - mouse.prevPos.x;
            const dy = mouse.pos.y - mouse.prevPos.y;
            
            // Apply mouse movement to particle
            this.pos.x += dx;
            this.pos.y += dy;
            
            // Update old position to create velocity
            this.oldPos.x = this.pos.x - dx;
            this.oldPos.y = this.pos.y - dy;
        }
    }

    // Constrain particle to canvas boundaries
    constrain(width, height) {
        if (this.pinned) return;
        
        // Check boundaries and apply collision response
        if (this.pos.x < this.radius) {
            this.pos.x = this.radius;
            this.oldPos.x = this.pos.x + (this.pos.x - this.oldPos.x) * 0.8;
        }
        if (this.pos.x > width - this.radius) {
            this.pos.x = width - this.radius;
            this.oldPos.x = this.pos.x + (this.pos.x - this.oldPos.x) * 0.8;
        }
        if (this.pos.y < this.radius) {
            this.pos.y = this.radius;
            this.oldPos.y = this.pos.y + (this.pos.y - this.oldPos.y) * 0.8;
        }
        if (this.pos.y > height - this.radius) {
            this.pos.y = height - this.radius;
            this.oldPos.y = this.pos.y + (this.pos.y - this.oldPos.y) * 0.8;
        }
    }
    
    // Check if particle is within range of a point
    isWithinRange(x, y, range) {
        const dx = this.pos.x - x;
        const dy = this.pos.y - y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        return distance <= range;
    }
    
    // Add method to adjust mass
    adjustMass(delta) {
        this.mass = Math.max(0.1, Math.min(10, this.mass + delta));
    }
    
    // Set particle position
    setPosition(x, y) {
        this.pos.x = x;
        this.pos.y = y;
    }
    
    // Get particle position
    getPosition() {
        return { x: this.pos.x, y: this.pos.y };
    }
    
    // Toggle pin state
    togglePin() {
        this.pinned = !this.pinned;
    }
    
    // Pin the particle
    pin() {
        this.pinned = true;
    }
    
    // Unpin the particle
    unpin() {
        this.pinned = false;
    }
    
    // Draw the particle
    draw(ctx, currentTool = null) {
        ctx.beginPath();
        // Scale radius based on mass for visual feedback
        const visualRadius = this.radius * Math.sqrt(this.mass);
        ctx.arc(this.pos.x, this.pos.y, visualRadius, 0, Math.PI * 2);
        
        // Different colors for different states
        if (this.pinned) {
            ctx.fillStyle = '#ff6b6b'; // Red for pinned
        } else if (this.selected && currentTool === 'mass') {
            ctx.fillStyle = '#f39c12'; // Orange for mass tool selection
        } else if (this.selected) {
            ctx.fillStyle = '#3498db'; // Blue for normal selection
        } else {
            ctx.fillStyle = '#4ecdc4'; // Cyan for normal
        }
        
        ctx.fill();
        ctx.closePath();
        
        // Show mass indicator ONLY when mass tool is active and particle is selected
        if (this.selected && currentTool === 'mass') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.mass.toFixed(1), this.pos.x, this.pos.y - visualRadius - 8);
        }
        
        // Draw selection ring if selected (but not with mass tool)
        if (this.selected && currentTool !== 'mass') {
            ctx.beginPath();
            ctx.arc(this.pos.x, this.pos.y, visualRadius + 5, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.6)';
            ctx.lineWidth = 2;
            ctx.setLineDash([3, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.closePath();
        }
    }
    // Check if particle is colliding with another particle
    isColliding(other) {
        const dx = this.pos.x - other.pos.x;
        const dy = this.pos.y - other.pos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const minDistance = (this.radius * Math.sqrt(this.mass)) + (other.radius * Math.sqrt(other.mass));
        return distance < minDistance;
    }
    
    // Resolve collision with another particle
    resolveCollision(other) {
        if (this.pinned && other.pinned) return;
        
        const dx = other.pos.x - this.pos.x;
        const dy = other.pos.y - this.pos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance === 0) return; // Prevent division by zero
        
        const minDistance = (this.radius * Math.sqrt(this.mass)) + (other.radius * Math.sqrt(other.mass));
        
        if (distance < minDistance) {
            // Calculate collision normal
            const nx = dx / distance;
            const ny = dy / distance;
            
            // Calculate relative velocity
            const dvx = (other.pos.x - other.oldPos.x) - (this.pos.x - this.oldPos.x);
            const dvy = (other.pos.y - other.oldPos.y) - (this.pos.y - this.oldPos.y);
            
            // Calculate relative velocity along collision normal
            const dvn = dvx * nx + dvy * ny;
            
            // Don't resolve if velocities are separating
            if (dvn > 0) return;
            
            // Calculate impulse scalar
            const impulse = 2 * dvn / (this.mass + other.mass);
            
            // Apply impulse to particles
            if (!this.pinned) {
                this.oldPos.x += impulse * other.mass * nx;
                this.oldPos.y += impulse * other.mass * ny;
            }
            if (!other.pinned) {
                other.oldPos.x -= impulse * this.mass * nx;
                other.oldPos.y -= impulse * this.mass * ny;
            }
            
            // Separate particles to prevent overlap
            const overlap = minDistance - distance;
            const separationX = nx * overlap * 0.5;
            const separationY = ny * overlap * 0.5;
            
            if (!this.pinned) {
                this.pos.x -= separationX;
                this.pos.y -= separationY;
            }
            if (!other.pinned) {
                this.pos.x += separationX;
                this.pos.y += separationY;
            }
        }
    }
    
    // Apply force to particle (for future use)
    applyForce(force) {
        if (this.pinned) return;
        
        // F = ma, so a = F/m
        const acceleration = {
            x: force.x / this.mass,
            y: force.y / this.mass
        };
        
        // Apply acceleration to position
        this.pos.x += acceleration.x;
        this.pos.y += acceleration.y;
    }
    
    // Get velocity of particle
    getVelocity() {
        return {
            x: this.pos.x - this.oldPos.x,
            y: this.pos.y - this.oldPos.y
        };
    }
    
    // Set velocity of particle
    setVelocity(velocity) {
        this.oldPos.x = this.pos.x - velocity.x;
        this.oldPos.y = this.pos.y - velocity.y;
    }
    
    // Get kinetic energy of particle
    getKineticEnergy() {
        const velocity = this.getVelocity();
        const speedSquared = velocity.x * velocity.x + velocity.y * velocity.y;
        return 0.5 * this.mass * speedSquared;
    }
}