class ControlPanel {
    constructor(physicsSystem) {
        this.physicsSystem = physicsSystem;
        this.setupPhysicsControls();
        this.setupAdvancedPhysicsControls();
        this.setupClothControls();
        this.setupVisualEffectsControls();
        this.setupSaveLoadControls();
        this.setupShapeControls();
    }
    
    setupPhysicsControls() {
        // Physics controls
        const gravitySlider = document.getElementById('gravitySlider');
        const gravityValue = document.getElementById('gravityValue');
        const frictionSlider = document.getElementById('frictionSlider');
        const frictionValue = document.getElementById('frictionValue');
        
        gravitySlider.addEventListener('input', () => {
            const value = gravitySlider.value;
            gravityValue.textContent = value;
            this.physicsSystem.setGravity(value);
        });
        
        frictionSlider.addEventListener('input', () => {
            const value = frictionSlider.value;
            frictionValue.textContent = value;
            this.physicsSystem.setFriction(value);
        });
    }
    
    setupAdvancedPhysicsControls() {
        // Advanced physics controls
        const windXSlider = document.getElementById('windXSlider');
        const windXValue = document.getElementById('windXValue');
        const windYSlider = document.getElementById('windYSlider');
        const windYValue = document.getElementById('windYValue');
        const airResistanceSlider = document.getElementById('airResistanceSlider');
        const airResistanceValue = document.getElementById('airResistanceValue');
        const stiffnessSlider = document.getElementById('stiffnessSlider');
        const stiffnessValue = document.getElementById('stiffnessValue');
        const dampingSlider = document.getElementById('dampingSlider');
        const dampingValue = document.getElementById('dampingValue');
        const showWind = document.getElementById('showWind');
        
        windXSlider.addEventListener('input', () => {
            const value = windXSlider.value;
            windXValue.textContent = value;
            this.physicsSystem.physicsControls.updateSettings({ windX: value });
        });
        
        windYSlider.addEventListener('input', () => {
            const value = windYSlider.value;
            windYValue.textContent = value;
            this.physicsSystem.physicsControls.updateSettings({ windY: value });
        });
        
        airResistanceSlider.addEventListener('input', () => {
            const value = airResistanceSlider.value;
            airResistanceValue.textContent = value;
            this.physicsSystem.physicsControls.updateSettings({ airResistance: value });
        });
        
        stiffnessSlider.addEventListener('input', () => {
            const value = stiffnessSlider.value;
            stiffnessValue.textContent = value;
            this.physicsSystem.physicsControls.updateSettings({ constraintStiffness: value });
            this.physicsSystem.physicsControls.updateConstraintStiffness();
        });
        
        dampingSlider.addEventListener('input', () => {
            const value = dampingSlider.value;
            dampingValue.textContent = value;
            this.physicsSystem.physicsControls.updateSettings({ globalDamping: value });
        });
        
        showWind.addEventListener('change', () => {
            this.physicsSystem.physicsControls.updateSettings({ showWindVisualization: showWind.checked });
        });
    }
    
    setupClothControls() {
        // Cloth generator controls
        const clothWidth = document.getElementById('clothWidth');
        const clothWidthValue = document.getElementById('clothWidthValue');
        const clothHeight = document.getElementById('clothHeight');
        const clothHeightValue = document.getElementById('clothHeightValue');
        const clothSpacing = document.getElementById('clothSpacing');
        const clothSpacingValue = document.getElementById('clothSpacingValue');
        const pinningMode = document.getElementById('pinningMode');
        const applyClothSettings = document.getElementById('applyClothSettings');
        
        // Update value displays when cloth sliders change
        clothWidth.addEventListener('input', () => {
            clothWidthValue.textContent = clothWidth.value;
        });
        
        clothHeight.addEventListener('input', () => {
            clothHeightValue.textContent = clothHeight.value;
        });
        
        clothSpacing.addEventListener('input', () => {
            clothSpacingValue.textContent = clothSpacing.value;
        });
        
        // Apply cloth settings when button is clicked
        applyClothSettings.addEventListener('click', () => {
            const clothSettings = {
                width: parseInt(clothWidth.value),
                height: parseInt(clothHeight.value),
                spacing: parseInt(clothSpacing.value),
                pinning: pinningMode.value
            };
            
            // Update physics engine with new cloth settings
            this.physicsSystem.updateClothSettings(clothSettings);
            
            // Visual feedback
            applyClothSettings.textContent = 'Applied!';
            applyClothSettings.style.background = '#27ae60';
            
            setTimeout(() => {
                applyClothSettings.textContent = 'Apply Settings';
                applyClothSettings.style.background = '#4ecdc4';
            }, 1000);
        });
    }
    
    setupVisualEffectsControls() {
        // Visual effects controls
        const showTrails = document.getElementById('showTrails');
        const showStress = document.getElementById('showStress');
        const showGrid = document.getElementById('showGrid');
        const showForces = document.getElementById('showForces');
        const trailLength = document.getElementById('trailLength');
        const trailLengthValue = document.getElementById('trailLengthValue');
        const trailLengthGroup = document.getElementById('trailLengthGroup');
        
        // Setup visual effects toggles
        showTrails.addEventListener('change', () => {
            this.physicsSystem.updateVisualEffects({ showTrails: showTrails.checked });
            
            // Enable/disable trail length control
            if (showTrails.checked) {
                trailLengthGroup.classList.add('enabled');
            } else {
                trailLengthGroup.classList.remove('enabled');
            }
        });
        
        showStress.addEventListener('change', () => {
            this.physicsSystem.updateVisualEffects({ showStress: showStress.checked });
        });
        
        showGrid.addEventListener('change', () => {
            this.physicsSystem.updateVisualEffects({ showGrid: showGrid.checked });
        });
        
        showForces.addEventListener('change', () => {
            this.physicsSystem.updateVisualEffects({ showForces: showForces.checked });
        });
        
        trailLength.addEventListener('input', () => {
            const value = parseInt(trailLength.value);
            trailLengthValue.textContent = value;
            this.physicsSystem.updateVisualEffects({ trailLength: value });
        });
    }
    
    setupSaveLoadControls() {
        // Save/Load controls
        const exportBtn = document.getElementById('exportBtn');
        const importBtn = document.getElementById('importBtn');
        const fileInput = document.getElementById('fileInput');
        
        // Save slots
        document.querySelectorAll('.slot-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const slot = btn.getAttribute('data-slot');
                const success = this.physicsSystem.saveToLocalStorage(slot);
                
                // Visual feedback
                btn.textContent = 'Saved!';
                btn.style.background = '#27ae60';
                
                setTimeout(() => {
                    btn.textContent = `Slot ${slot}`;
                    btn.style.background = '#444';
                }, 1000);
            });
        });
        
        // Load slots
        document.querySelectorAll('.load-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const slot = btn.getAttribute('data-slot');
                const success = this.physicsSystem.loadFromLocalStorage(slot);
                
                // Visual feedback
                if (success) {
                    btn.textContent = 'Loaded!';
                    btn.style.background = '#27ae60';
                } else {
                    btn.textContent = 'Empty!';
                    btn.style.background = '#e74c3c';
                }
                
                setTimeout(() => {
                    btn.textContent = 'Load';
                    btn.style.background = '#4ecdc4';
                }, 1000);
            });
        });
        
        // Export functionality
        exportBtn.addEventListener('click', () => {
            const data = this.physicsSystem.saveLoadSystem.serialize();
            const dataStr = JSON.stringify(data, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = 'verlet-physics-simulation.json';
            link.click();
            
            // Visual feedback
            exportBtn.textContent = 'Exported!';
            exportBtn.style.background = '#27ae60';
            
            setTimeout(() => {
                exportBtn.textContent = 'Export JSON';
                exportBtn.style.background = '#27ae60';
            }, 1000);
        });
        
        // Import functionality
        importBtn.addEventListener('click', () => {
            fileInput.click();
        });
        
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    try {
                        const data = JSON.parse(event.target.result);
                        this.physicsSystem.saveLoadSystem.deserialize(data);
                        
                        // Visual feedback
                        importBtn.textContent = 'Imported!';
                        importBtn.style.background = '#27ae60';
                        
                        setTimeout(() => {
                            importBtn.textContent = 'Import JSON';
                            importBtn.style.background = '#27ae60';
                        }, 1000);
                    } catch (error) {
                        console.error('Error parsing JSON:', error);
                        
                        // Visual feedback
                        importBtn.textContent = 'Error!';
                        importBtn.style.background = '#e74c3c';
                        
                        setTimeout(() => {
                            importBtn.textContent = 'Import JSON';
                            importBtn.style.background = '#27ae60';
                        }, 1000);
                    }
                };
                reader.readAsText(file);
            }
            
            // Reset file input
            fileInput.value = '';
        });
        
        // Preset buttons
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const presetName = btn.getAttribute('data-preset');
                const presetData = this.physicsSystem.getPreset(presetName);
                
                if (presetData) {
                    this.physicsSystem.clear();
                    
                    // Apply preset settings
                    this.physicsSystem.gravity = presetData.settings.gravity;
                    this.physicsSystem.friction = presetData.settings.friction;
                    this.physicsSystem.clothSettings = presetData.settings.clothSettings;
                    
                    // Update UI to reflect new settings
                    document.getElementById('gravitySlider').value = this.physicsSystem.gravity.y;
                    document.getElementById('gravityValue').textContent = this.physicsSystem.gravity.y;
                    document.getElementById('frictionSlider').value = this.physicsSystem.friction;
                    document.getElementById('frictionValue').textContent = this.physicsSystem.friction;
                    
                    // Create a cloth with preset settings
                    this.physicsSystem.addCloth(
                        this.physicsSystem.canvas.width / 2, 
                        this.physicsSystem.canvas.height / 3
                    );
                    
                    // Visual feedback
                    btn.textContent = 'Loaded!';
                    btn.style.background = '#27ae60';
                    
                    setTimeout(() => {
                        // Reset button text based on preset
                        switch(presetName) {
                            case 'flag': btn.textContent = 'Hanging Flag'; break;
                            case 'curtain': btn.textContent = 'Torn Curtain'; break;
                            case 'bridge': btn.textContent = 'Cloth Bridge'; break;
                        }
                        btn.style.background = '#9b59b6';
                    }, 1000);
                }
            });
        });
    }
    
    setupShapeControls() {
        // Shape generator controls
        const shapeType = document.getElementById('shapeType');
        const ropeLength = document.getElementById('ropeLength');
        const ropeLengthValue = document.getElementById('ropeLengthValue');
        const boxWidth = document.getElementById('boxWidth');
        const boxWidthValue = document.getElementById('boxWidthValue');
        const boxHeight = document.getElementById('boxHeight');
        const boxHeightValue = document.getElementById('boxHeightValue');
        const circleRadius = document.getElementById('circleRadius');
        const circleRadiusValue = document.getElementById('circleRadiusValue');
        const bridgeWidth = document.getElementById('bridgeWidth');
        const bridgeWidthValue = document.getElementById('bridgeWidthValue');
        const gridWidth = document.getElementById('gridWidth');
        const gridWidthValue = document.getElementById('gridWidthValue');
        const gridHeight = document.getElementById('gridHeight');
        const gridHeightValue = document.getElementById('gridHeightValue');
        const gridSpacing = document.getElementById('gridSpacing');
        const gridSpacingValue = document.getElementById('gridSpacingValue');
        const shapePinMode = document.getElementById('pinMode');
        const generateShape = document.getElementById('generateShape');
        
        // Shape control elements
        const ropeControls = document.getElementById('ropeControls');
        const boxControls = document.getElementById('boxControls');
        const boxHeightControls = document.getElementById('boxHeightControls');
        const circleControls = document.getElementById('circleControls');
        const bridgeControls = document.getElementById('bridgeControls');
        const gridControls = document.getElementById('gridControls');
        const gridHeightControls = document.getElementById('gridHeightControls');
        const gridSpacingControls = document.getElementById('gridSpacingControls');
        
        // Function to show/hide shape-specific controls
        const updateShapeControls = () => {
            // Hide all controls first
            ropeControls.classList.remove('active');
            boxControls.classList.remove('active');
            boxHeightControls.classList.remove('active');
            circleControls.classList.remove('active');
            bridgeControls.classList.remove('active');
            gridControls.classList.remove('active');
            gridHeightControls.classList.remove('active');
            gridSpacingControls.classList.remove('active');
            
            // Show relevant controls based on selected shape
            switch(shapeType.value) {
                case 'rope':
                    ropeControls.classList.add('active');
                    break;
                case 'box':
                    boxControls.classList.add('active');
                    boxHeightControls.classList.add('active');
                    break;
                case 'circle':
                    circleControls.classList.add('active');
                    break;
                case 'bridge':
                    bridgeControls.classList.add('active');
                    break;
                case 'grid':
                    gridControls.classList.add('active');
                    gridHeightControls.classList.add('active');
                    gridSpacingControls.classList.add('active');
                    break;
            }
        };
        
        // Setup shape type change handler
        shapeType.addEventListener('change', updateShapeControls);
        
        // Setup value display updates
        ropeLength.addEventListener('input', () => {
            ropeLengthValue.textContent = ropeLength.value;
        });
        
        boxWidth.addEventListener('input', () => {
            boxWidthValue.textContent = boxWidth.value;
        });
        
        boxHeight.addEventListener('input', () => {
            boxHeightValue.textContent = boxHeight.value;
        });
        
        circleRadius.addEventListener('input', () => {
            circleRadiusValue.textContent = circleRadius.value;
        });
        
        bridgeWidth.addEventListener('input', () => {
            bridgeWidthValue.textContent = bridgeWidth.value;
        });
        
        gridWidth.addEventListener('input', () => {
            gridWidthValue.textContent = gridWidth.value;
        });
        
        gridHeight.addEventListener('input', () => {
            gridHeightValue.textContent = gridHeight.value;
        });
        
        gridSpacing.addEventListener('input', () => {
            gridSpacingValue.textContent = gridSpacing.value;
        });
        
        // Setup generate shape button - now sets up a tool
        generateShape.addEventListener('click', () => {
            // Create shape tool configuration
            const shapeConfig = {
                type: shapeType.value,
                settings: {
                    length: parseInt(ropeLength.value),
                    width: parseInt(boxWidth.value),
                    height: parseInt(boxHeight.value),
                    radius: parseInt(circleRadius.value),
                    bridgeWidth: parseInt(bridgeWidth.value),
                    gridWidth: parseInt(gridWidth.value),
                    gridHeight: parseInt(gridHeight.value),
                    spacing: parseInt(gridSpacing.value),
                    pinMode: shapePinMode.value
                }
            };
            
            // Set the shape tool
            this.physicsSystem.setShapeTool(shapeConfig);
            
            // Switch to shape tool mode
            this.physicsSystem.setTool('shape');
            
            // Update UI to show active shape tool
            document.querySelectorAll('.tool-btn').forEach(btn => {
                btn.classList.remove('active');
            });
            
            // Find and highlight the shape tool button
            const shapeToolBtn = document.querySelector('[data-tool="shape"]');
            if (shapeToolBtn) {
                shapeToolBtn.classList.add('active');
            }
            
            // Visual feedback
            generateShape.textContent = 'Tool Ready!';
            generateShape.style.background = '#27ae60';
            
            setTimeout(() => {
                generateShape.textContent = 'Set as Tool';
                generateShape.style.background = '#4ecdc4';
            }, 1000);
        });
        
        // Initialize shape controls on load
        updateShapeControls();
    }
}