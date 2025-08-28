class UIManager {
    constructor(physicsSystem) {
        this.physicsSystem = physicsSystem;
        this.menuSystem = new MenuSystem();
        this.controlPanel = new ControlPanel(physicsSystem);
        this.hud = new HUD(physicsSystem);
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        // Setup accordion functionality
        this.setupAccordionMenu();
        
        // Setup tool buttons
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tool = btn.getAttribute('data-tool');
                this.physicsSystem.setTool(tool);
                
                // Clear shape tool if not using shape tool
                if (tool !== 'shape') {
                    this.physicsSystem.toolSystem.currentShapeTool = null;
                }
            });
        });
        
        // Setup action buttons
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.physicsSystem.clear();
        });
        
        document.getElementById('demoBtn').addEventListener('click', () => {
            this.physicsSystem.createDemo();
        });
        
        // Setup pause button
        const pauseBtn = document.getElementById('pauseBtn');
        pauseBtn.addEventListener('click', () => {
            const isPaused = this.physicsSystem.togglePause();
            
            // Update button appearance
            pauseBtn.textContent = isPaused ? 'Resume' : 'Pause';
            pauseBtn.style.background = isPaused ? '#27ae60' : '#333';
            
            // Update cursor info
            document.getElementById('cursorInfo').textContent = 
                `Cursor Size: ${Math.round(this.physicsSystem.mouse.cursorSize)}${isPaused ? ' (PAUSED)' : ''}`;
        });
        
        // Setup advanced menu
        document.getElementById('advancedBtn').addEventListener('click', () => {
            this.menuSystem.toggleAdvancedMenu();
        });


        const generateShapeBtn = document.getElementById('generateShape');
        if (generateShapeBtn) {
            generateShapeBtn.addEventListener('click', () => {
                const shapeType = document.getElementById('shapeType').value.toLowerCase();
                // Fix: Use correct ID for pin mode
                const pinMode = document.getElementById('pinMode').value.toLowerCase();
                const shapeConfig = { type: shapeType, pinMode };
                
                // Add shape-specific parameters
                if (shapeType === 'rope') {
                    shapeConfig.length = parseInt(document.getElementById('ropeLength').value) || 15;
                } else if (shapeType === 'box') {
                    shapeConfig.width = parseInt(document.getElementById('boxWidth').value) || 100;
                    shapeConfig.height = parseInt(document.getElementById('boxHeight').value) || 100;
                } else if (shapeType === 'circle') {
                    shapeConfig.radius = parseInt(document.getElementById('circleRadius').value) || 60;
                } else if (shapeType === 'bridge') {
                    shapeConfig.width = parseInt(document.getElementById('bridgeWidth').value) || 200;
                } else if (shapeType === 'grid') {
                    shapeConfig.width = parseInt(document.getElementById('gridWidth').value) || 10;
                    shapeConfig.height = parseInt(document.getElementById('gridHeight').value) || 8;
                    shapeConfig.spacing = parseInt(document.getElementById('gridSpacing').value) || 15;
                }
                
                // Fix: Directly set the shape configuration on the tool system
                this.physicsSystem.toolSystem.setShapeToolConfig(shapeConfig);
                this.physicsSystem.setTool('shape');
            });
        }
        
    }
    
    setupAccordionMenu() {
        const sectionHeaders = document.querySelectorAll('.section-header');
        
        sectionHeaders.forEach(header => {
            header.addEventListener('click', () => {
                const sectionName = header.getAttribute('data-section');
                const content = document.getElementById(sectionName + '-content');
                
                // Close all other sections
                sectionHeaders.forEach(otherHeader => {
                    if (otherHeader !== header) {
                        const otherSectionName = otherHeader.getAttribute('data-section');
                        const otherContent = document.getElementById(otherSectionName + '-content');
                        
                        otherHeader.classList.remove('active');
                        otherContent.classList.remove('active');
                    }
                });
                
                // Toggle current section
                header.classList.toggle('active');
                content.classList.toggle('active');
            });
        });
        
        // Open first section by default
        const firstHeader = sectionHeaders[0];
        if (firstHeader) {
            const firstSectionName = firstHeader.getAttribute('data-section');
            const firstContent = document.getElementById(firstSectionName + '-content');
            
            firstHeader.classList.add('active');
            firstContent.classList.add('active');
        }
    }
    
    updateCursorInfo(cursorSize, isPaused) {
        this.hud.updateCursorInfo(cursorSize, isPaused);
    }
}