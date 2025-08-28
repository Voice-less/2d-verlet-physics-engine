class ColorSystem {
    constructor() {
        this.colorModes = {
            velocity: this.colorByVelocity,
            mass: this.colorByMass,
            stress: this.colorByStress,
            temperature: this.colorByTemperature,
            custom: this.colorByCustomProperty
        };
        this.currentMode = 'velocity';
        this.customProperty = null;
    }
    
    setColorMode(mode) {
        if (this.colorModes[mode]) {
            this.currentMode = mode;
            return true;
        }
        return false;
    }
    
    getParticleColor(particle) {
        return this.colorModes[this.currentMode](particle);
    }
    
    colorByVelocity(particle) {
        const velocity = particle.getVelocity();
        const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
        const normalizedSpeed = Math.min(1, speed / 10); // Adjust max speed as needed
        
        // Blue (slow) to Red (fast)
        const r = Math.floor(255 * normalizedSpeed);
        const g = 0;
        const b = Math.floor(255 * (1 - normalizedSpeed));
        
        return `rgb(${r}, ${g}, ${b})`;
    }
    
    colorByMass(particle) {
        const normalizedMass = Math.min(1, (particle.mass - 0.1) / 9.9); // Normalize between 0.1 and 10
        
        // Green (light) to Purple (heavy)
        const r = Math.floor(128 * normalizedMass);
        const g = Math.floor(255 * (1 - normalizedMass));
        const b = Math.floor(255 * (0.5 + 0.5 * normalizedMass));
        
        return `rgb(${r}, ${g}, ${b})`;
    }
    
}