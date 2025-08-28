class PhysicsSystem {
    constructor(canvas, physicsEngine) {
        this.canvas = canvas;
        this.physicsEngine = physicsEngine;
        
        // Set canvas size to match its display size
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Store cloth settings with defaults
        this.clothSettings = {
            width: 15,
            height: 10,
            spacing: 15,
            pinning: 'top'
        };
        
        // Initialize spring settings
        this.springSettings = {
            stiffness: 0.5,
            damping: 0.1,
            restLengthMultiplier: 1.0
        };
        
        // Simulation state
        this.isPaused = false;
        
        // Initialize systems that tools might depend on FIRST
        this.visualEffects = new VisualEffects(canvas, canvas.getContext('2d'));
        this.saveLoadSystem = new SaveLoadSystem(this);
        this.physicsControls = new PhysicsControls(this);
        this.forceTools = new ForceTools(this);
        
        // Initialize undo/redo system
        this.undoRedoSystem = new UndoRedoSystem(this);
        
        // Initialize clipboard for copy/paste functionality
        this.clipboard = null;
        
        // Mass input functionality
        this.massInput = null;
        this.massInputActive = false;
        this.massInputParticle = null;
        this.setupMassInput();
        
        // Initialize collision settings
        this.collisionEnabled = true;
        
        // Initialize systems that depend on the above
        this.inputManager = new InputManager(canvas, this);
        this.toolSystem = new ToolSystem(this);
        this.shapeGenerator = new ShapeGenerator(this);
        this.renderSystem = new RenderSystem(canvas, canvas.getContext('2d'), this);
        
        // Set mouse reference after inputManager is created
        this.mouse = this.inputManager.getMouseState();
        
        // Setup controls after all systems are initialized
        this.setupCollisionControls();
        this.setupSpringControls();
        this.setupUndoRedoControls();
        
        // Save initial state after a short delay
        setTimeout(() => {
            this.undoRedoSystem.manualSave();
        }, 500);
    }
    
    setupUndoRedoControls() {
        // Create undo and redo buttons if they don't exist
        let undoBtn = document.getElementById('undoBtn');
        let redoBtn = document.getElementById('redoBtn');
        
        if (!undoBtn) {
            undoBtn = document.createElement('button');
            undoBtn.id = 'undoBtn';
            undoBtn.className = 'action-btn';
            undoBtn.title = 'Undo (Ctrl+Z)';
            undoBtn.innerHTML = '↶ Undo';
            undoBtn.disabled = true;
            
            // Add to action buttons
            const actionButtons = document.querySelector('.action-buttons');
            if (actionButtons) {
                actionButtons.insertBefore(undoBtn, actionButtons.firstChild);
            }
        }
        
        if (!redoBtn) {
            redoBtn = document.createElement('button');
            redoBtn.id = 'redoBtn';
            redoBtn.className = 'action-btn';
            redoBtn.title = 'Redo (Ctrl+Y)';
            redoBtn.innerHTML = '↷ Redo';
            redoBtn.disabled = true;
            
            // Add to action buttons
            const actionButtons = document.querySelector('.action-buttons');
            if (actionButtons) {
                actionButtons.insertBefore(redoBtn, actionButtons.children[1]);
            }
        }
        
        // Setup event listeners
        undoBtn.addEventListener('click', () => {
            this.undo();
        });
        
        redoBtn.addEventListener('click', () => {
            this.redo();
        });
        
        // Initialize button states
        this.undoRedoSystem.updateUndoRedoButtons();
    }
        
    undo() {
        const success = this.undoRedoSystem.undo();
        if (success) {
            // Visual feedback
            const undoBtn = document.getElementById('undoBtn');
            if (undoBtn) {
                undoBtn.textContent = '↶ Undone!';
                undoBtn.style.background = '#27ae60';
                
                setTimeout(() => {
                    undoBtn.textContent = '↶ Undo';
                    undoBtn.style.background = '';
                }, 1000);
            }
        }
        return success;
    }
    
    redo() {
        const success = this.undoRedoSystem.redo();
        if (success) {
            // Visual feedback
            const redoBtn = document.getElementById('redoBtn');
            if (redoBtn) {
                redoBtn.textContent = '↷ Redone!';
                redoBtn.style.background = '#27ae60';
                
                setTimeout(() => {
                    redoBtn.textContent = '↷ Redo';
                    redoBtn.style.background = '';
                }, 1000);
            }
        }
        return success;
    }
    
    setupCollisionControls() {
        // Get existing elements from the DOM
        const enableCollision = document.getElementById('enableCollision');
        const restitutionSlider = document.getElementById('restitutionSlider');
        const restitutionValue = document.getElementById('restitutionValue');
        
        // Setup event listeners if elements exist
        if (enableCollision) {
            enableCollision.addEventListener('change', () => {
                this.collisionEnabled = enableCollision.checked;
                if (this.physicsEngine.collisionSystem) {
                    this.physicsEngine.collisionSystem.setEnabled(this.collisionEnabled);
                }
            });
        }
        
        if (restitutionSlider && restitutionValue) {
            // Set initial value
            restitutionValue.textContent = '0.80';
            
            restitutionSlider.addEventListener('input', () => {
                const value = parseFloat(restitutionSlider.value);
                restitutionValue.textContent = value.toFixed(2);
                if (this.physicsEngine.collisionSystem) {
                    this.physicsEngine.collisionSystem.setRestitution(value);
                }
            });
        }
    }
    
    setupSpringControls() {
        const springStiffnessSlider = document.getElementById('springStiffnessSlider');
        const springStiffnessValue = document.getElementById('springStiffnessValue');
        const springDampingSlider = document.getElementById('springDampingSlider');
        const springDampingValue = document.getElementById('springDampingValue');
        
        // Add warning element for high stiffness if it doesn't exist
        let stiffnessWarning = document.getElementById('stiffness-warning');
        if (!stiffnessWarning && springStiffnessSlider && springStiffnessSlider.parentNode) {
            stiffnessWarning = document.createElement('div');
            stiffnessWarning.id = 'stiffness-warning';
            stiffnessWarning.style.color = '#e74c3c';
            stiffnessWarning.style.fontSize = '12px';
            stiffnessWarning.style.marginTop = '5px';
            stiffnessWarning.style.display = 'none';
            stiffnessWarning.textContent = 'Warning: High stiffness values may cause instability';
            springStiffnessSlider.parentNode.appendChild(stiffnessWarning);
        }
        
        // Initialize sliders with default values
        if (springStiffnessSlider && springStiffnessValue) {
            // Set the value attribute to ensure it's properly initialized
            springStiffnessSlider.setAttribute('value', this.springSettings.stiffness);
            springStiffnessSlider.value = this.springSettings.stiffness;
            springStiffnessValue.textContent = this.springSettings.stiffness.toFixed(2);
            
            // Add input event listener
            springStiffnessSlider.addEventListener('input', () => {
                const value = parseFloat(springStiffnessSlider.value);
                springStiffnessValue.textContent = value.toFixed(2);
                this.springSettings.stiffness = value;
                
                // Show warning for high stiffness values
                if (stiffnessWarning) {
                    if (value > 1.0) {
                        stiffnessWarning.style.display = 'block';
                    } else {
                        stiffnessWarning.style.display = 'none';
                    }
                }
                
                // Update spring tool if active
                const springTool = this.toolSystem.getTool('spring');
                if (springTool) {
                    springTool.setStiffness(value);
                }
            });
        }
        
        if (springDampingSlider && springDampingValue) {
            // Set the value attribute to ensure it's properly initialized
            springDampingSlider.setAttribute('value', this.springSettings.damping);
            springDampingSlider.value = this.springSettings.damping;
            springDampingValue.textContent = this.springSettings.damping.toFixed(2);
            
            springDampingSlider.addEventListener('input', () => {
                const value = parseFloat(springDampingSlider.value);
                springDampingValue.textContent = value.toFixed(2);
                this.springSettings.damping = value;
                
                // Update spring tool if active
                const springTool = this.toolSystem.getTool('spring');
                if (springTool) {
                    springTool.setDamping(value);
                }
            });
        }
    }
    
    resetSpringControls() {
        // Reset to default values
        this.springSettings = {
            stiffness: 0.5,
            damping: 0.1,
            restLengthMultiplier: 1.0
        };
        
        // Update UI elements
        const springStiffnessSlider = document.getElementById('springStiffnessSlider');
        const springStiffnessValue = document.getElementById('springStiffnessValue');
        const springDampingSlider = document.getElementById('springDampingSlider');
        const springDampingValue = document.getElementById('springDampingValue');
        const stiffnessWarning = document.getElementById('stiffness-warning');
        
        if (springStiffnessSlider && springStiffnessValue) {
            // Set both the value attribute and the value property
            springStiffnessSlider.setAttribute('value', this.springSettings.stiffness);
            springStiffnessSlider.value = this.springSettings.stiffness;
            springStiffnessValue.textContent = this.springSettings.stiffness.toFixed(2);
        }
        
        if (springDampingSlider && springDampingValue) {
            // Set both the value attribute and the value property
            springDampingSlider.setAttribute('value', this.springSettings.damping);
            springDampingSlider.value = this.springSettings.damping;
            springDampingValue.textContent = this.springSettings.damping.toFixed(2);
        }
        
        // Hide warning
        if (stiffnessWarning) {
            stiffnessWarning.style.display = 'none';
        }
    }
    
    resizeCanvas() {
        // Set canvas resolution to match its display size
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }
    
    setupMassInput() {
        // Create mass input element
        this.massInput = document.createElement('input');
        this.massInput.type = 'number';
        this.massInput.min = '0.1';
        this.massInput.max = '10';
        this.massInput.step = '0.1';
        this.massInput.style.position = 'absolute';
        this.massInput.style.display = 'none';
        this.massInput.style.padding = '4px 8px';
        this.massInput.style.borderRadius = '4px';
        this.massInput.style.border = '1px solid #4ecdc4';
        this.massInput.style.background = '#2a2a2a';
        this.massInput.style.color = '#fff';
        this.massInput.style.fontSize = '12px';
        this.massInput.style.zIndex = '1000';
        this.massInput.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
        this.massInput.style.width = '60px';
        document.body.appendChild(this.massInput);
        
        // Add event listeners for the input
        this.massInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.applyMassInput();
            } else if (e.key === 'Escape') {
                this.hideMassInput();
            }
            // Always prevent event propagation for input events
            e.stopPropagation();
        });
        
        this.massInput.addEventListener('keyup', (e) => {
            e.stopPropagation();
        });
        
        this.massInput.addEventListener('keypress', (e) => {
            e.stopPropagation();
        });
        
        // Prevent all mouse events on input from propagating to canvas
        this.massInput.addEventListener('mousedown', (e) => {
            e.stopPropagation();
        });
        
        this.massInput.addEventListener('mouseup', (e) => {
            e.stopPropagation();
        });
        
        this.massInput.addEventListener('click', (e) => {
            e.stopPropagation();
        });
        
        // Handle blur (when input loses focus)
        this.massInput.addEventListener('blur', (e) => {
            // Small delay to allow for clicks on the input itself
            setTimeout(() => {
                if (document.activeElement !== this.massInput) {
                    this.hideMassInput();
                }
            }, 100);
        });
        
        // Add click outside detection to document, but be more careful about it
        document.addEventListener('mousedown', (e) => {
            if (this.massInputActive && 
                e.target !== this.massInput && 
                !this.massInput.contains(e.target) &&
                e.target !== this.canvas) {
                this.hideMassInput();
            }
        });
        
        // Also handle canvas clicks more carefully
        this.canvas.addEventListener('mousedown', (e) => {
            if (this.massInputActive && this.toolSystem.getCurrentTool() !== 'mass') {
                this.hideMassInput();
            }
        });
    }
    
    showMassInput(particle) {
        if (!particle) return;
        
        // If clicking on the same particle again, just focus the input
        if (this.massInputActive && this.massInputParticle === particle) {
            setTimeout(() => {
                this.massInput.focus();
                this.massInput.select();
            }, 10);
            return;
        }
        
        // Hide any existing input first
        this.hideMassInput();
        
        this.massInputActive = true;
        this.massInputParticle = particle;
        
        // Position input near particle
        const rect = this.canvas.getBoundingClientRect();
        this.massInput.style.left = (rect.left + particle.pos.x - 30) + 'px';
        this.massInput.style.top = (rect.top + particle.pos.y - 40) + 'px';
        this.massInput.style.display = 'block';
        this.massInput.value = particle.mass.toFixed(1);
        
        // Focus and select text after a small delay to ensure it's properly shown
        setTimeout(() => {
            this.massInput.focus();
            this.massInput.select();
        }, 50);
    }
    
    hideMassInput() {
        if (this.massInputActive) {
            this.massInput.style.display = 'none';
            this.massInputActive = false;
            this.massInputParticle = null;
        }
    }
    
    applyMassInput() {
        if (this.massInputParticle) {
            const newMass = parseFloat(this.massInput.value);
            if (!isNaN(newMass) && newMass >= 0.1 && newMass <= 10) {
                this.massInputParticle.mass = newMass;
            }
        }
        this.hideMassInput();
    }
      
update() {
        // Skip physics update if paused
        if (this.isPaused) return;
        
        // Only enable cursor selection for tools that specifically need it
        const toolsNeedingCursorSelection = ['drag', 'cursor']; 
        if (toolsNeedingCursorSelection.includes(this.toolSystem.getCurrentTool())) {
            for (let particle of this.physicsEngine.particles) {
                particle.selected = particle.isWithinRange(
                    this.mouse.pos.x, 
                    this.mouse.pos.y, 
                    this.mouse.cursorSize
                );
            }
        } else if (this.toolSystem.getCurrentTool() === 'selection') {
            // For selection tool, don't interfere with cursor selection
            // The selection tool manages its own particle selection
            // Only clear cursor-based selections for particles that aren't manually selected
            for (let particle of this.physicsEngine.particles) {
                if (!particle.manuallySelected) {
                    particle.selected = false;
                }
            }
        } else {
            // Clear cursor-based selections for other tools
            for (let particle of this.physicsEngine.particles) {
                if (!particle.manuallySelected) {
                    particle.selected = false;
                }
            }
        }        
        
        // Update constraint selection
        for (let constraint of this.physicsEngine.constraints) {
            constraint.updateSelection();
        }
        
        // Update particles with physics
        for (let particle of this.physicsEngine.particles) {
            // Apply wind force
            this.physicsControls.applyWind(particle);
            
            // Apply air resistance
            this.physicsControls.applyAirResistance(particle);
            
            // Update particle with physics
            particle.update(this.physicsEngine.gravity, this.physicsEngine.friction, this.mouse);
            particle.constrain(this.canvas.width, this.canvas.height);
        }
        
        // Apply global damping
        this.physicsControls.applyGlobalDamping();
        
        // Apply forces from force tools
        this.forceTools.applyForces();
        
        // Update constraints multiple times for stability
        for (let i = 0; i < this.physicsEngine.iterations; i++) {
            for (let j = this.physicsEngine.constraints.length - 1; j >= 0; j--) {
                if (!this.physicsEngine.constraints[j].update()) {
                    this.physicsEngine.constraints.splice(j, 1);
                }
            }
        }
        
        // Call collision system
        if (this.physicsEngine.collisionSystem && this.physicsEngine.collisionSystem.isEnabled()) {
            this.physicsEngine.collisionSystem.update();
        }
        
        // Update trails after physics
        this.visualEffects.updateTrails(this.physicsEngine.particles);
    }

    render() {
        this.renderSystem.render();
    }
    
    onToolChange(tool) {
        // Handle force tools
        if (tool === 'wind' || tool === 'attract' || tool === 'repel' || 
            tool === 'explosion' || tool === 'vortex') {
            this.forceTools.setTool(tool);
        } else {
            // Clear force tool when switching to non-force tools
            this.forceTools.setTool(null);
        }
        
        // Hide mass input if switching away from mass tool
        if (tool !== 'mass') {
            this.hideMassInput();
        }
    }
    
    // Add spring method
    addSpring(p1, p2, restLength = null, stiffness = null, damping = null) {
        // Use current settings if not provided
        stiffness = stiffness !== null ? stiffness : this.springSettings.stiffness;
        damping = damping !== null ? damping : this.springSettings.damping;
        
        // Create spring
        const spring = new Spring(p1, p2, restLength, stiffness, damping);
        this.physicsEngine.constraints.push(spring);
        
        // Register change for undo/redo
        this.undoRedoSystem.registerChange();
        
        return spring;
    }
    
    // Delegate methods to physics engine
    addParticle(x, y) {
        const particle = this.physicsEngine.addParticle(x, y);
        this.undoRedoSystem.registerChange();
        return particle;
    }
    
    addConstraint(p1, p2) {
        const constraint = this.physicsEngine.addConstraint(p1, p2);
        this.undoRedoSystem.registerChange();
        return constraint;
    }
    
    addCloth(centerX, centerY) {
        // Use stored cloth settings
        const width = this.clothSettings.width;
        const height = this.clothSettings.height;
        const spacing = this.clothSettings.spacing;
        const pinning = this.clothSettings.pinning;
        
        // Calculate total cloth dimensions
        const totalWidth = width * spacing;
        const totalHeight = height * spacing;
        
        // Adjust center position if cloth would go outside canvas boundaries
        let adjustedCenterX = centerX;
        let adjustedCenterY = centerY;
        
        // Check horizontal boundaries
        if (centerX - totalWidth/2 < 0) {
            adjustedCenterX = totalWidth/2 + 10; // 10px margin from left edge
        } else if (centerX + totalWidth/2 > this.canvas.width) {
            adjustedCenterX = this.canvas.width - totalWidth/2 - 10; // 10px margin from right edge
        }
        
        // Check vertical boundaries
        if (centerY - totalHeight/2 < 0) {
            adjustedCenterY = totalHeight/2 + 10; // 10px margin from top edge
        } else if (centerY + totalHeight/2 > this.canvas.height) {
            adjustedCenterY = this.canvas.height - totalHeight/2 - 10; // 10px margin from bottom edge
        }
        
        const startX = adjustedCenterX - totalWidth/2;
        const startY = adjustedCenterY - totalHeight/2;
        
        const cloth = this.physicsEngine.addCloth(width, height, spacing, startX, startY, pinning);
        this.undoRedoSystem.registerChange();
        return cloth;
    }
    
    getParticleAt(x, y) {
        return this.physicsEngine.getParticleAt(x, y);
    }
    
    togglePin(x, y) {
        const particle = this.getParticleAt(x, y);
        if (particle) {
            particle.pinned = !particle.pinned;
            this.undoRedoSystem.registerChange();
        }
    }
    
    cutConstraint(x, y) {
        let cutAny = false;
        for (let i = this.physicsEngine.constraints.length - 1; i >= 0; i--) {
            const constraint = this.physicsEngine.constraints[i];
            if (!constraint.active) continue;
            
            // Check if mouse is near the constraint line
            const dist = this.physicsEngine.pointToLineDistance(
                x, y,
                constraint.p1.pos.x, constraint.p1.pos.y,
                constraint.p2.pos.x, constraint.p2.pos.y
            );
            
            if (dist < 10) {
                constraint.active = false;
                cutAny = true;
            }
        }
        
        if (cutAny) {
            this.undoRedoSystem.registerChange();
        }
    }
    
    tearAt(x, y, radius) {
        let toreAny = false;
        
        // Tear individual constraints
        for (let i = this.physicsEngine.constraints.length - 1; i >= 0; i--) {
            const constraint = this.physicsEngine.constraints[i];
            if (!constraint.active) continue;
            
            const dist = this.physicsEngine.pointToLineDistance(
                x, y,
                constraint.p1.pos.x, constraint.p1.pos.y,
                constraint.p2.pos.x, constraint.p2.pos.y
            );
            
            if (dist < radius) {
                constraint.tear();
                toreAny = true;
            }
        }
        
        // Tear constraints in cloths
        for (let cloth of this.physicsEngine.cloths) {
            cloth.tearAt(x, y, radius);
            toreAny = true;
        }
        
        // Also remove nearby force fields when tearing
        this.forceTools.removeForceFieldAt(x, y, radius);
        
        if (toreAny) {
            this.undoRedoSystem.registerChange();
        }
    }
    
    handleRightClick(x, y) {
        this.toolSystem.handleRightClick(x, y);
    }
    
    handleRightDrag(x, y) {
        this.toolSystem.handleRightDrag(x, y);
    }
    
    handleMouseDown(x, y) {
        // Handle force tools
        if (this.toolSystem.getCurrentTool() === 'wind' || this.toolSystem.getCurrentTool() === 'attract' || 
            this.toolSystem.getCurrentTool() === 'repel' || this.toolSystem.getCurrentTool() === 'explosion' || 
            this.toolSystem.getCurrentTool() === 'vortex') {
            this.forceTools.handleMouseDown(x, y);
            return;
        }
        
        this.toolSystem.handleMouseDown(x, y);
    }
    
    handleMouseMove(x, y) {
        // Handle force tools
        if (this.toolSystem.getCurrentTool() === 'wind' || this.toolSystem.getCurrentTool() === 'attract' || 
            this.toolSystem.getCurrentTool() === 'repel' || this.toolSystem.getCurrentTool() === 'vortex') {
            this.forceTools.handleMouseMove(x, y);
            return;
        }
        
        this.toolSystem.handleMouseMove(x, y);
    }
    
    handleMouseUp(x, y) {
        // Handle force tools BEFORE setting mouse state
        if (this.toolSystem.getCurrentTool() === 'wind' || this.toolSystem.getCurrentTool() === 'attract' || 
            this.toolSystem.getCurrentTool() === 'repel' || this.toolSystem.getCurrentTool() === 'explosion' || 
            this.toolSystem.getCurrentTool() === 'vortex') {
            this.forceTools.handleMouseUp(x, y);
        }
        
        this.toolSystem.handleMouseUp(x, y);
    }
    
    setTool(tool) {
        this.toolSystem.setTool(tool);
    }
    

    
    generateShapeAtPosition(x, y, shapeConfig) {
        // Use the provided config or get it from the tool system
        const config = shapeConfig || this.toolSystem.currentShapeConfig;
        
        if (!config) {
            console.warn('PhysicsSystem: No shape tool configuration set');
            return;
        }
        
        this.shapeGenerator.generateShapeAtPosition(x, y, config);
    }

    setShapeTool(shapeConfig) {
        this.toolSystem.setShapeToolConfig(shapeConfig);
    }

    // Pause/Resume methods
    pause() {
        this.isPaused = true;
    }
    
    resume() {
        this.isPaused = false;
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        return this.isPaused;
    }
    
    // Method to update cloth settings
    updateClothSettings(newSettings) {
        this.clothSettings = { ...this.clothSettings, ...newSettings };
    }
    
    // Method to update visual effects settings
    updateVisualEffects(newSettings) {
        this.visualEffects.updateSettings(newSettings);
    }
    
    // Method to save to local storage
    saveToLocalStorage(slot) {
        return this.saveLoadSystem.saveToLocalStorage(slot);
    }
    
    // Method to load from local storage
    loadFromLocalStorage(slot) {
        return this.saveLoadSystem.loadFromLocalStorage(slot);
    }
    
    // Method to get preset
    getPreset(presetName) {
        return this.saveLoadSystem.getPreset(presetName);
    }
    
    // Add methods to update physics parameters
    setGravity(value) {
        this.physicsEngine.setGravity(value);
    }
    
    setFriction(value) {
        this.physicsEngine.setFriction(value);
    }
    
    clear() {
        this.physicsEngine.clear();
        this.visualEffects.particleTrails.clear();
        this.toolSystem.currentShapeTool = null;
        this.forceTools.clearForceFields();
        this.hideMassInput();
        this.undoRedoSystem.registerChange();
    }
    
    createDemo() {
        this.clear();
        
        // Calculate center positions
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        
        // Create a cloth in the center
        this.addCloth(centerX, centerY - 100);
        
        // Manually pin some points in the cloth to ensure it hangs
        const clothParticles = this.physicsEngine.cloths[0].getParticles();
        const clothWidth = 15; // Same as in addCloth method
        
        for (let i = 0; i < clothWidth; i += 2) {
            if (clothParticles[i]) {
                clothParticles[i].pinned = true;
            }
        }
        
        // Create a box to the left of center
        const boxX = centerX - 250;
        const boxY = centerY;
        
        const p1 = this.addParticle(boxX, boxY);
        const p2 = this.addParticle(boxX + 100, boxY);
        const p3 = this.addParticle(boxX + 100, boxY + 100);
        const p4 = this.addParticle(boxX, boxY + 100);
        
        this.addConstraint(p1, p2);
        this.addConstraint(p2, p3);
        this.addConstraint(p3, p4);
        this.addConstraint(p4, p1);
        this.addConstraint(p1, p3);
        
        p1.pinned = true;
        
        // Create a rope to the right of center
        const ropeX = centerX + 150;
        const ropeY = centerY - 50;
        
        let prevParticle = null;
        for (let i = 0; i < 10; i++) {
            const particle = this.addParticle(ropeX, ropeY + i * 20);
            if (prevParticle) {
                this.addConstraint(prevParticle, particle);
            }
            prevParticle = particle;
        }
        // Pin the top of the rope
        this.physicsEngine.particles[this.physicsEngine.particles.length - 10].pinned = true;
        
        // Create a spring demo
        const springX = centerX;
        const springY = centerY + 150;
        
        const sp1 = this.addParticle(springX - 50, springY);
        const sp2 = this.addParticle(springX + 50, springY);
        
        sp1.pinned = true;
        
        // Add spring with default settings
        this.addSpring(sp1, sp2);
    }
    
    // Getter methods for accessing internal state
    get particles() {
        return this.physicsEngine.particles;
    }
    
    get constraints() {
        return this.physicsEngine.constraints;
    }
    
    get cloths() {
        return this.physicsEngine.cloths;
    }
    
    get gravity() {
        return this.physicsEngine.gravity;
    }
    
    get friction() {
        return this.physicsEngine.friction;
    }
    
    get currentTool() {
        return this.toolSystem.getCurrentTool();
    }
}