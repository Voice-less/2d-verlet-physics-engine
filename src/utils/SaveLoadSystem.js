class SaveLoadSystem {
    constructor(physics) {
        this.physics = physics;
    }
    
    // Serialize the current simulation state
    serialize() {
        const data = {
            particles: [],
            constraints: [],
            cloths: [],
            settings: {
                gravity: this.physics.gravity,
                friction: this.physics.friction,
                clothSettings: this.physics.clothSettings
            }
        };
        
        // Serialize particles
        data.particles = this.physics.particles.map(p => ({
            x: p.pos.x,
            y: p.pos.y,
            pinned: p.pinned
        }));
        
        // Serialize constraints
        data.constraints = this.physics.constraints.map(c => {
            // Find indices of connected particles
            const p1Index = this.physics.particles.indexOf(c.p1);
            const p2Index = this.physics.particles.indexOf(c.p2);
            
            return {
                p1Index: p1Index,
                p2Index: p2Index,
                length: c.length,
                active: c.active
            };
        });
        
        // Serialize cloths
        data.cloths = this.physics.cloths.map(cloth => {
            // Find indices of cloth particles
            const particleIndices = cloth.getParticles().map(p => this.physics.particles.indexOf(p));
            
            return {
                width: cloth.width,
                height: cloth.height,
                spacing: cloth.spacing,
                startX: cloth.startX,
                startY: cloth.startY,
                particleIndices: particleIndices
            };
        });
        
        return data;
    }
    
    // Deserialize and load a simulation state
    deserialize(data) {
        // Clear current simulation
        this.physics.clear();
        
        // Load settings
        if (data.settings) {
            this.physics.gravity = data.settings.gravity || this.physics.gravity;
            this.physics.friction = data.settings.friction || this.physics.friction;
            this.physics.clothSettings = data.settings.clothSettings || this.physics.clothSettings;
        }
        
        // Load particles
        if (data.particles) {
            data.particles.forEach(pData => {
                const particle = new Particle(pData.x, pData.y);
                particle.pinned = pData.pinned;
                this.physics.particles.push(particle);
            });
        }
        
        // Load constraints
        if (data.constraints) {
            data.constraints.forEach(cData => {
                if (cData.p1Index >= 0 && cData.p1Index < this.physics.particles.length &&
                    cData.p2Index >= 0 && cData.p2Index < this.physics.particles.length) {
                    
                    const constraint = new Constraint(
                        this.physics.particles[cData.p1Index], 
                        this.physics.particles[cData.p2Index], 
                        cData.length
                    );
                    constraint.active = cData.active;
                    this.physics.constraints.push(constraint);
                }
            });
        }
        
        // Rebuild cloths array for compatibility
        this.rebuildClothsArray();
    }
    
    // Rebuild cloths array based on current particles and constraints
    rebuildClothsArray() {
        this.physics.cloths = [];
        // This is a simplified approach, future considerations, maybe we should store more cloth information in serialization 
            }
    
    // Save simulation to localStorage
    saveToLocalStorage(slot) {
        const data = this.serialize();
        localStorage.setItem(`verletPhysicsSave_${slot}`, JSON.stringify(data));
        return true;
    }
    
    // Load simulation from localStorage
    loadFromLocalStorage(slot) {
        const savedData = localStorage.getItem(`verletPhysicsSave_${slot}`);
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                this.deserialize(data);
                return true;
            } catch (e) {
                console.error('Error loading saved data:', e);
                return false;
            }
        }
        return false;
    }
    
    // Get preset simulation data
    getPreset(presetName) {
        const presets = {
            flag: {
                particles: [],
                constraints: [],
                settings: {
                    gravity: { x: 0, y: 0.5 },
                    friction: 0.99,
                    clothSettings: { width: 20, height: 15, spacing: 15, pinning: 'top' }
                }
            },
            curtain: {
                particles: [],
                constraints: [],
                settings: {
                    gravity: { x: 0, y: 0.3 },
                    friction: 0.99,
                    clothSettings: { width: 25, height: 20, spacing: 12, pinning: 'top' }
                }
            },
            bridge: {
                particles: [],
                constraints: [],
                settings: {
                    gravity: { x: 0, y: 0.8 },
                    friction: 0.99,
                    clothSettings: { width: 30, height: 8, spacing: 15, pinning: 'corners' }
                }
            }
        };
        
        return presets[presetName] || null;
    }
}