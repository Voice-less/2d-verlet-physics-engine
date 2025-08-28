class Constraint {
    constructor(p1, p2, length = null) {
        this.p1 = p1;
        this.p2 = p2;
        this.length = length || this.getDistance();
        this.active = true;
        this.tearDistance = this.length * 2.5; // Tear when stretched 150%
        this.stiffness = 0.5; // Default stiffness (0-1)
        this.color = '#95a5a6';
        this.colorWhenSelected = '#e74c3c';
        this.selected = false;
    }
    
    getDistance() {
        const dx = this.p2.pos.x - this.p1.pos.x;
        const dy = this.p2.pos.y - this.p1.pos.y;
        return Math.sqrt(dx * dx + dy * dy);
    }
    
    // Update the update method to use stiffness
    update() {
        if (!this.active) return false;
        
        const dx = this.p2.pos.x - this.p1.pos.x;
        const dy = this.p2.pos.y - this.p1.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Check for tearing
        if (dist > this.tearDistance) {
            this.active = false;
            return false;
        }
        
        // Calculate correction with stiffness
        const diff = (this.length - dist) / dist * this.stiffness;
        const offsetX = dx * diff * 0.5;
        const offsetY = dy * diff * 0.5;
        
        // Calculate mass
        const m1 = this.p1.mass + this.p2.mass;
        const mass1 = this.p1.mass / m1;
        const mass2 = this.p2.mass / m1;
        
        // Apply correction based on mass and stiffness
        if (!this.p1.pinned) {
            this.p1.pos.x -= offsetX * mass1;
            this.p1.pos.y -= offsetY * mass1;
        }
        if (!this.p2.pinned) {
            this.p2.pos.x += offsetX * mass2;
            this.p2.pos.y += offsetY * mass2;
        }
        
        return true;
    }
    
    // Method to manually tear the constraint
    tear() {
        this.active = false;
    }
    
    draw(ctx, showStress = true) {
        if (!this.active) return;
        
        ctx.beginPath();
        ctx.moveTo(this.p1.pos.x, this.p1.pos.y);
        ctx.lineTo(this.p2.pos.x, this.p2.pos.y);
        
        // Color based on state and stress
        if (this.selected) {
            ctx.strokeStyle = '#e74c3c'; // Red for selected
            ctx.lineWidth = 3;
        } else if (showStress) {
            // Calculate stress level (0 to 1)
            const currentDistance = this.getDistance();
            const stressLevel = Math.min(1, Math.max(0, (currentDistance - this.length) / this.length));
            
            // Color gradient from green (no stress) to red (high stress)
            const r = Math.floor(255 * stressLevel);
            const g = Math.floor(255 * (1 - stressLevel));
            const b = 0;
            
            ctx.strokeStyle = `rgb(${r}, ${g}, ${b})`;
            ctx.lineWidth = 2;
        } else {
            ctx.strokeStyle = '#95a5a6'; // Gray for normal
            ctx.lineWidth = 2;
        }
        
        ctx.stroke();
        ctx.closePath();
    }
    
    // Check if constraint is stretched (close to tearing)
    isStretched() {
        const currentDistance = this.getDistance();
        return currentDistance > this.length * 1.2; // Warning threshold
    }
    
    updateSelection() {
        this.selected = this.p1.selected || this.p2.selected;
    }
}