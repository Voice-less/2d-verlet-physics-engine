class UndoRedoSystem {
    constructor(physicsSystem, options = {}) {
        this.physicsSystem = physicsSystem;
        
        // Configuration
        this.config = {
            maxStates: options.maxStates || 30,              // Keep last 30 states
            autoSaveInterval: options.autoSaveInterval || 2000, // Auto-save every 2 seconds
            actionBasedSaving: options.actionBasedSaving || true, // Save after significant actions
            maxMemoryMB: options.maxMemoryMB || 25           // Memory limit
        };
        
        // State stacks
        this.undoStack = [];
        this.redoStack = [];
        this.currentStateIndex = -1;
        
        // Timing and interaction tracking
        this.lastSaveTime = 0;
        this.lastActionTime = 0;
        this.autoSaveTimer = null;
        this.significantActionTimer = null;
        
        // Action tracking for intelligent saving
        this.actionsSinceLastSave = 0;
        this.lastTool = null;
        
        // Memory management
        this.memoryUsage = 0;
        
        this.setupAutoSave();
        this.setupActionTracking();
    }
    
    setupAutoSave() {
        // Auto-save at regular intervals if there are changes
        setInterval(() => {
            const now = Date.now();
            if (now - this.lastActionTime > 1000 && // 1 second of inactivity
                this.actionsSinceLastSave > 0) {     // and there are changes
                this.saveState('Auto-save');
            }
        }, this.config.autoSaveInterval);
    }
    
    setupActionTracking() {
        // Track significant actions that should trigger saves
        const originalMethods = {
            addParticle: this.physicsSystem.addParticle.bind(this.physicsSystem),
            addConstraint: this.physicsSystem.addConstraint.bind(this.physicsSystem),
            addCloth: this.physicsSystem.addCloth.bind(this.physicsSystem),
            clear: this.physicsSystem.clear.bind(this.physicsSystem),
            tearAt: this.physicsSystem.tearAt.bind(this.physicsSystem),
            cutConstraint: this.physicsSystem.cutConstraint.bind(this.physicsSystem)
        };
        
        // Wrap methods to track significant actions
        this.physicsSystem.addParticle = (...args) => {
            const result = originalMethods.addParticle(...args);
            this.onSignificantAction('particle');
            return result;
        };
        
        this.physicsSystem.addConstraint = (...args) => {
            const result = originalMethods.addConstraint(...args);
            this.onSignificantAction('constraint');
            return result;
        };
        
        this.physicsSystem.addCloth = (...args) => {
            const result = originalMethods.addCloth(...args);
            this.onSignificantAction('cloth');
            return result;
        };
        
        this.physicsSystem.clear = (...args) => {
            const result = originalMethods.clear(...args);
            this.onSignificantAction('clear');
            return result;
        };
        
        this.physicsSystem.tearAt = (...args) => {
            const result = originalMethods.tearAt(...args);
            this.onSignificantAction('tear');
            return result;
        };
        
        this.physicsSystem.cutConstraint = (...args) => {
            const result = originalMethods.cutConstraint(...args);
            this.onSignificantAction('cut');
            return result;
        };
    }
    
    onSignificantAction(actionType) {
        this.lastActionTime = Date.now();
        this.actionsSinceLastSave++;
        
        // Tool-based intelligent saving
        const currentTool = this.physicsSystem.currentTool;
        
        // Save immediately for these actions
        const immediateSaveActions = ['clear', 'cloth'];
        if (immediateSaveActions.includes(actionType)) {
            this.saveState(`${actionType.charAt(0).toUpperCase() + actionType.slice(1)} Action`);
            return;
        }
        
        // For creative actions (particle, constraint), use debounced saving
        if (['particle', 'constraint', 'tear', 'cut'].includes(actionType)) {
            this.scheduleDelayedSave(actionType);
        }
        
        this.lastTool = currentTool;
    }
    
    scheduleDelayedSave(actionType) {
        // Cancel previous timer
        if (this.significantActionTimer) {
            clearTimeout(this.significantActionTimer);
        }
        
        // Schedule save after 1.5 seconds of inactivity
        this.significantActionTimer = setTimeout(() => {
            if (this.actionsSinceLastSave > 0) {
                this.saveState(`${actionType.charAt(0).toUpperCase() + actionType.slice(1)} Session`);
            }
        }, 1500);
    }
    
    saveState(description = 'State') {
        const now = Date.now();
        
        // Prevent saving too frequently
        if (now - this.lastSaveTime < 500) {
            return false;
        }
        
        // Clear redo stack when new state is saved
        this.redoStack = [];
        
        // Serialize current state
        const state = this.serializeState();
        const stateData = {
            state: state,
            timestamp: now,
            description: description,
            particleCount: this.physicsSystem.particles.length,
            constraintCount: this.physicsSystem.constraints.length,
            memorySize: this.estimateMemorySize(state)
        };
        
        // Add to undo stack
        this.undoStack.push(stateData);
        this.memoryUsage += stateData.memorySize;
        
        // Manage stack size and memory
        this.cleanupStacks();
        
        // Reset counters
        this.lastSaveTime = now;
        this.actionsSinceLastSave = 0;
        
        // Update UI
        this.updateUI();
        
        return true;
    }
    
    serializeState() {
        // Simple, efficient state serialization
        return {
            particles: this.physicsSystem.particles.map(p => {
                // Calculate velocity for proper Verlet restoration
                const velX = p.pos.x - p.oldPos.x;
                const velY = p.pos.y - p.oldPos.y;
                
                return {
                    x: p.pos.x,
                    y: p.pos.y,
                    velX: velX,
                    velY: velY,
                    pinned: p.pinned,
                    mass: p.mass,
                    radius: p.radius
                };
            }),
            constraints: this.physicsSystem.constraints.map(c => {
                const p1Index = this.physicsSystem.particles.indexOf(c.p1);
                const p2Index = this.physicsSystem.particles.indexOf(c.p2);
                
                return {
                    p1Index: p1Index,
                    p2Index: p2Index,
                    length: c.length,
                    active: c.active,
                    type: c.type || 'constraint',
                    stiffness: c.stiffness,
                    damping: c.damping,
                    restLength: c.restLength
                };
            }),
            settings: {
                gravity: { ...this.physicsSystem.physicsEngine.gravity },
                friction: this.physicsSystem.physicsEngine.friction,
                clothSettings: { ...this.physicsSystem.clothSettings },
                springSettings: { ...this.physicsSystem.springSettings }
            },
            // Store force fields if they exist
            forceFields: this.physicsSystem.forceTools?.forceFields ? 
                this.physicsSystem.forceTools.forceFields.map(f => ({
                    type: f.type,
                    x: f.x,
                    y: f.y,
                    strength: f.strength,
                    radius: f.radius
                })) : []
        };
    }
    
    deserializeState(stateData) {
        const state = stateData.state;
        
        // Pause simulation during restoration
        const wasPaused = this.physicsSystem.isPaused;
        this.physicsSystem.isPaused = true;
        
        try {
            // Clear current simulation
            this.physicsSystem.physicsEngine.particles = [];
            this.physicsSystem.physicsEngine.constraints = [];
            this.physicsSystem.physicsEngine.cloths = [];
            
            // Clear visual effects
            if (this.physicsSystem.visualEffects?.particleTrails) {
                this.physicsSystem.visualEffects.particleTrails.clear();
            }
            
            // Clear force fields
            if (this.physicsSystem.forceTools) {
                this.physicsSystem.forceTools.clearForceFields();
            }
            
            // Hide UI elements
            this.physicsSystem.hideMassInput();
            
            // Restore settings
            if (state.settings) {
                this.physicsSystem.physicsEngine.gravity = { ...state.settings.gravity };
                this.physicsSystem.physicsEngine.friction = state.settings.friction;
                this.physicsSystem.clothSettings = { ...state.settings.clothSettings };
                this.physicsSystem.springSettings = { ...state.settings.springSettings };
                this.updateSettingsUI(state.settings);
            }
            
            // Restore particles with proper Verlet state
            if (state.particles) {
                state.particles.forEach(pData => {
                    const particle = new Particle(pData.x, pData.y);
                    
                    // Restore velocity properly
                    particle.oldPos.x = pData.x - (pData.velX || 0);
                    particle.oldPos.y = pData.y - (pData.velY || 0);
                    
                    particle.pinned = pData.pinned;
                    particle.mass = pData.mass || 1;
                    particle.radius = pData.radius || 4;
                    
                    this.physicsSystem.physicsEngine.particles.push(particle);
                });
            }
            
            // Restore constraints
            if (state.constraints) {
                state.constraints.forEach(cData => {
                    const particles = this.physicsSystem.physicsEngine.particles;
                    if (cData.p1Index >= 0 && cData.p1Index < particles.length &&
                        cData.p2Index >= 0 && cData.p2Index < particles.length) {
                        
                        const p1 = particles[cData.p1Index];
                        const p2 = particles[cData.p2Index];
                        
                        let constraint;
                        if (cData.type === 'spring' && window.Spring) {
                            constraint = new Spring(p1, p2, cData.restLength, cData.stiffness, cData.damping);
                        } else {
                            constraint = new Constraint(p1, p2, cData.length);
                        }
                        
                        constraint.active = cData.active !== false;
                        this.physicsSystem.physicsEngine.constraints.push(constraint);
                    }
                });
            }
            
            // Restore force fields
            if (state.forceFields && this.physicsSystem.forceTools) {
                state.forceFields.forEach(fieldData => {
                    this.physicsSystem.forceTools.forceFields.push({ ...fieldData });
                });
            }
            
        } catch (error) {
            console.error('Error deserializing state:', error);
        } finally {
            // Always restore pause state
            this.physicsSystem.isPaused = wasPaused;
        }
    }
    
    updateSettingsUI(settings) {
        // Update UI sliders to match restored settings
        const updates = [
            { id: 'gravitySlider', valueId: 'gravityValue', value: settings.gravity?.y },
            { id: 'frictionSlider', valueId: 'frictionValue', value: settings.friction },
        ];
        
        updates.forEach(({ id, valueId, value }) => {
            if (value !== undefined) {
                const slider = document.getElementById(id);
                const display = document.getElementById(valueId);
                if (slider) slider.value = value;
                if (display) display.textContent = value.toFixed(2);
            }
        });
    }
    
    estimateMemorySize(state) {
        // Simple memory estimation
        return JSON.stringify(state).length;
    }
    
    cleanupStacks() {
        // Remove old states if stack is too large
        while (this.undoStack.length > this.config.maxStates) {
            const removed = this.undoStack.shift();
            this.memoryUsage -= removed.memorySize;
        }
        
        // Memory-based cleanup
        const maxMemoryBytes = this.config.maxMemoryMB * 1024 * 1024;
        while (this.memoryUsage > maxMemoryBytes && this.undoStack.length > 5) {
            const removed = this.undoStack.shift();
            this.memoryUsage -= removed.memorySize;
        }
    }
    
    undo() {
        if (this.undoStack.length === 0) return false;
        
        // Save current state to redo stack first
        const currentState = {
            state: this.serializeState(),
            timestamp: Date.now(),
            description: 'Current State',
            particleCount: this.physicsSystem.particles.length,
            constraintCount: this.physicsSystem.constraints.length,
            memorySize: 0
        };
        currentState.memorySize = this.estimateMemorySize(currentState.state);
        
        this.redoStack.push(currentState);
        
        // Get and apply previous state
        const previousState = this.undoStack.pop();
        this.deserializeState(previousState);
        
        this.updateUI();
        return true;
    }
    
    redo() {
        if (this.redoStack.length === 0) return false;
        
        // Save current state back to undo stack
        const currentState = {
            state: this.serializeState(),
            timestamp: Date.now(),
            description: 'Restored State',
            particleCount: this.physicsSystem.particles.length,
            constraintCount: this.physicsSystem.constraints.length,
            memorySize: 0
        };
        currentState.memorySize = this.estimateMemorySize(currentState.state);
        
        this.undoStack.push(currentState);
        
        // Get and apply next state
        const nextState = this.redoStack.pop();
        this.deserializeState(nextState);
        
        this.updateUI();
        return true;
    }
    
    updateUI() {
        const undoBtn = document.getElementById('undoBtn');
        const redoBtn = document.getElementById('redoBtn');
        
        if (undoBtn) {
            const canUndo = this.undoStack.length > 0;
            undoBtn.disabled = !canUndo;
            undoBtn.classList.toggle('disabled', !canUndo);
            
            if (canUndo) {
                const lastState = this.undoStack[this.undoStack.length - 1];
                undoBtn.title = `Undo: ${lastState.description} (${lastState.particleCount} particles) - Ctrl+Z`;
            } else {
                undoBtn.title = 'Nothing to undo - Ctrl+Z';
            }
        }
        
        if (redoBtn) {
            const canRedo = this.redoStack.length > 0;
            redoBtn.disabled = !canRedo;
            redoBtn.classList.toggle('disabled', !canRedo);
            
            if (canRedo) {
                const nextState = this.redoStack[this.redoStack.length - 1];
                redoBtn.title = `Redo: ${nextState.description} (${nextState.particleCount} particles) - Ctrl+Y`;
            } else {
                redoBtn.title = 'Nothing to redo - Ctrl+Y';
            }
        }
        
        // Update debug info if available
        const debugInfo = document.getElementById('undoDebugInfo');
        if (debugInfo) {
            debugInfo.textContent = `Undo: ${this.undoStack.length} | Redo: ${this.redoStack.length} | Mem: ${(this.memoryUsage/1024).toFixed(1)}KB`;
        }
    }
    
    // Legacy compatibility methods
    registerChange() {
        this.lastActionTime = Date.now();
        this.actionsSinceLastSave++;
    }
    
    manualSave() {
        return this.saveState('Manual Save');
    }
    
    updateUndoRedoButtons() {
        this.updateUI();
    }
    
    clearHistory() {
        this.undoStack = [];
        this.redoStack = [];
        this.memoryUsage = 0;
        this.actionsSinceLastSave = 0;
        this.updateUI();
    }
    
    getStats() {
        return {
            undoStates: this.undoStack.length,
            redoStates: this.redoStack.length,
            memoryUsageKB: this.memoryUsage / 1024,
            actionsSinceLastSave: this.actionsSinceLastSave,
            lastSaveTime: new Date(this.lastSaveTime).toLocaleTimeString()
        };
    }
    
    // Configuration methods
    setAutoSaveInterval(ms) {
        this.config.autoSaveInterval = ms;
    }
    
    setMaxStates(count) {
        this.config.maxStates = count;
        this.cleanupStacks();
    }
}