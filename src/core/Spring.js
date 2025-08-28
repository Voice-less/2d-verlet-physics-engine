class Spring extends Constraint {
    constructor(p1, p2, restLength = null, stiffness = 0.5, damping = 0.1) {
        // Call parent constructor
        super(p1, p2, restLength);
        
        // Spring-specific properties
        this.stiffness = Math.min(1.5, Math.max(0.0, stiffness)); // Reduced max stiffness
        this.damping = Math.min(1.0, Math.max(0.0, damping));
        this.restLength = restLength || this.getDistance();
        this.type = 'spring';
        
        // Safety limits to prevent instability
        this.maxStiffness = 1.5; // Reduced from 2.0
        this.maxExtension = this.restLength * 1.5; // Reduced maximum extension
        this.maxCompression = this.restLength * 0.5; // Reduced maximum compression
    }
    
    update() {
        if (!this.active) return false;
        
        // Calculate current distance and direction
        const dx = this.p2.pos.x - this.p1.pos.x;
        const dy = this.p2.pos.y - this.p1.pos.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Prevent division by zero
        if (distance === 0) return true;
        
        // Check if spring should break due to excessive extension/compression
        if (distance > this.maxExtension || distance < this.maxCompression) {
            this.active = false;
            return false;
        }
        
        // Normalize direction vector
        const nx = dx / distance;
        const ny = dy / distance;
        
        // Calculate spring force using Hooke's Law: F = -k * x
        const extension = distance - this.restLength;
        
        // Limit the extension to prevent instability
        const limitedExtension = Math.min(Math.max(extension, -this.restLength * 0.5), this.restLength * 0.5);
        const springForce = this.stiffness * limitedExtension;
        
        // Calculate relative velocity for damping
        const p1VelX = this.p1.pos.x - this.p1.oldPos.x;
        const p1VelY = this.p1.pos.y - this.p1.oldPos.y;
        const p2VelX = this.p2.pos.x - this.p2.oldPos.x;
        const p2VelY = this.p2.pos.y - this.p2.oldPos.y;
        
        const relVelX = p2VelX - p1VelX;
        const relVelY = p2VelY - p1VelY;
        
        // Calculate damping force: F = -c * v
        const relVelAlongNormal = relVelX * nx + relVelY * ny;
        const dampingForce = this.damping * relVelAlongNormal;
        
        // Total force
        const totalForce = springForce + dampingForce;
        
        // Limit the force to prevent instability
        const maxForce = 5.0; // Reduced from 10.0
        const limitedForce = Math.min(Math.max(totalForce, -maxForce), maxForce);
        
        const forceX = limitedForce * nx;
        const forceY = limitedForce * ny;
        
        // Apply forces to particles (F = ma, so a = F/m)
        const m1 = this.p1.mass;
        const m2 = this.p2.mass;
        
        if (!this.p1.pinned) {
            // Apply force to p1 (opposite direction)
            this.p1.pos.x += forceX / m1 * 0.5; // Reduced force application
            this.p1.pos.y += forceY / m1 * 0.5;
        }
        
        if (!this.p2.pinned) {
            // Apply force to p2
            this.p2.pos.x -= forceX / m2 * 0.5; // Reduced force application
            this.p2.pos.y -= forceY / m2 * 0.5;
        }
        
        return true;
    }
    
    // Override draw method for spring visualization
    draw(ctx, showStress = true) {
        if (!this.active) return;
        
        // Draw spring coils for visual effect
        this.drawSpringCoils(ctx);
        
        // Draw spring line
        ctx.beginPath();
        ctx.moveTo(this.p1.pos.x, this.p1.pos.y);
        ctx.lineTo(this.p2.pos.x, this.p2.pos.y);
        
        // Color based on state and stress
        if (this.selected) {
            ctx.strokeStyle = '#e74c3c'; // Red for selected
            ctx.lineWidth = 3;
        } else if (showStress) {
            // Calculate stress level based on extension/compression
            const currentDistance = this.getDistance();
            const extension = Math.abs(currentDistance - this.restLength);
            const maxExtension = this.restLength * 0.5; // 50% extension for max stress
            const stressLevel = Math.min(1, extension / maxExtension);
            
            // Color gradient: blue (compressed) -> green (rest) -> red (extended)
            let r, g, b;
            if (currentDistance < this.restLength) {
                // Compressed - blue to green
                r = 0;
                g = Math.floor(255 * stressLevel);
                b = Math.floor(255 * (1 - stressLevel));
            } else {
                // Extended - green to red
                r = Math.floor(255 * stressLevel);
                g = Math.floor(255 * (1 - stressLevel));
                b = 0;
            }
            
            ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
            ctx.lineWidth = 2;
        } else {
            // Default spring color
            ctx.strokeStyle = '#9b59b6'; // Purple for springs
            ctx.lineWidth = 2;
        }
        
        ctx.stroke();
        ctx.closePath();
    }
    
    drawSpringCoils(ctx) {
        const dx = this.p2.pos.x - this.p1.pos.x;
        const dy = this.p2.pos.y - this.p1.pos.y;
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
            const x = this.p1.pos.x + dx * t;
            const y = this.p1.pos.y + dy * t;
            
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
    
    // Draw spring coils for better visualization
    drawSpringCoils(ctx) {
        const dx = this.p2.pos.x - this.p1.pos.x;
        const dy = this.p2.pos.y - this.p1.pos.y;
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
            const x = this.p1.pos.x + dx * t;
            const y = this.p1.pos.y + dy * t;
            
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
    
    // Set spring stiffness
    setStiffness(stiffness) {
        this.stiffness = Math.min(this.maxStiffness, Math.max(0, stiffness));
        return this.stiffness;
    }

    // Set spring damping
    setDamping(damping) {
        this.damping = Math.min(1.0, Math.max(0, damping));
        return this.damping;
    }
    
    // Set rest length
    setRestLength(length) {
        this.restLength = Math.max(0, length);
        return this.restLength;
    }
    
    // Get spring properties
    getProperties() {
        return {
            stiffness: this.stiffness,
            damping: this.damping,
            restLength: this.restLength,
            currentLength: this.getDistance(),
            extension: this.getDistance() - this.restLength
        };
    }
}