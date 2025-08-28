class PresetManager {
    constructor() {
        this.presets = {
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
    }
    
    getPreset(presetName) {
        return this.presets[presetName] || null;
    }
    
    getAllPresets() {
        return this.presets;
    }
    
    addPreset(name, presetData) {
        this.presets[name] = presetData;
    }
    
    removePreset(name) {
        if (this.presets[name]) {
            delete this.presets[name];
            return true;
        }
        return false;
    }
}