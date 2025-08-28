class ToolSystem {
    constructor(physicsSystem) {
        this.physicsSystem = physicsSystem;
        this.currentTool = 'particle';
        this.selectedParticle = null;
        this.isMouseDown = false;
        this.currentShapeTool = null;
        
        // Initialize tools map
        this.tools = new Map();
        
        // Initialize tools after a short delay to ensure all systems are ready
        this.initTimeout = setTimeout(() => {
            this.initializeTools();
        }, 0);
    }
    
    initializeTools() {
        // Initialize all tools
        this.tools.set('particle', new ParticleTool(this.physicsSystem));
        this.tools.set('stick', new StickTool(this.physicsSystem));
        this.tools.set('pin', new PinTool(this.physicsSystem));
        this.tools.set('cut', new CutTool(this.physicsSystem));
        this.tools.set('drag', new DragTool(this.physicsSystem));
        this.tools.set('cloth', new ClothTool(this.physicsSystem));
        this.tools.set('shape', new ShapeTool(this.physicsSystem));
        this.tools.set('mass', new MassTool(this.physicsSystem));
        this.tools.set('spring', new SpringTool(this.physicsSystem));
        this.tools.set('selection', new SelectionTool(this.physicsSystem));
        
        // Force tools - only initialize if forceTools exists
        if (this.physicsSystem.forceTools) {
            this.tools.set('wind', new WindTool(this.physicsSystem));
            this.tools.set('attract', new AttractTool(this.physicsSystem));
            this.tools.set('repel', new RepelTool(this.physicsSystem));
            this.tools.set('explosion', new ExplosionTool(this.physicsSystem));
            this.tools.set('vortex', new VortexTool(this.physicsSystem));
        }
        
        // Set the initial tool
        this.setTool(this.currentTool);
    }
    
    setTool(toolName) {
        // Check if tools are initialized
        if (this.tools.size === 0) {
            console.warn('Tools not yet initialized');
            return;
        }
        
        // Deactivate current tool
        if (this.currentTool && this.tools.has(this.currentTool)) {
            const currentToolObj = this.tools.get(this.currentTool);
            if (currentToolObj && currentToolObj.deactivate) {
                currentToolObj.deactivate();
            }
        }
        
        // Set new tool
        this.currentTool = toolName;
        this.selectedParticle = null;
        
        // Activate new tool
        if (this.tools.has(toolName)) {
            const newToolObj = this.tools.get(toolName);
            if (newToolObj && newToolObj.activate) {
                newToolObj.activate();
            }
        } else {
            console.warn(`Tool ${toolName} not found`);
        }
        
        // Update UI
        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const toolButton = document.querySelector(`[data-tool="${toolName}"]`);
        if (toolButton) {
            toolButton.classList.add('active');
        }
        
        // Notify physics system of tool change
        this.physicsSystem.onToolChange(toolName);
    }
    
    handleMouseDown(x, y) {
        this.isMouseDown = true;
        
        const tool = this.tools.get(this.currentTool);
        if (tool && tool.handleMouseDown) {
            // For shape tool, ensure it has access to the current configuration
            if (this.currentTool === 'shape' && !tool.currentShapeConfig && this.currentShapeConfig) {
                tool.currentShapeConfig = this.currentShapeConfig;
            }
            tool.handleMouseDown(x, y);
        }
    }
   
    handleMouseMove(x, y) {
        const tool = this.tools.get(this.currentTool);
        if (tool && tool.handleMouseMove) {
            tool.handleMouseMove(x, y);
        }
    }
    
    handleMouseUp(x, y) {
        this.isMouseDown = false;
        
        const tool = this.tools.get(this.currentTool);
        if (tool && tool.handleMouseUp) {
            tool.handleMouseUp(x, y);
        }
    }
    
    handleRightClick(x, y) {
        const tool = this.tools.get(this.currentTool);
        if (tool && tool.handleRightClick) {
            tool.handleRightClick(x, y);
        }
    }
    
    handleRightDrag(x, y) {
        const tool = this.tools.get(this.currentTool);
        if (tool && tool.handleRightDrag) {
            tool.handleRightDrag(x, y);
        }
    }
    
    render(ctx) {
        // Check if tools are initialized before rendering
        if (this.tools.size === 0) {
            return;
        }
        
        // Render all tools (for preview effects)
        this.tools.forEach(tool => {
            if (tool && tool.render) {
                tool.render(ctx);
            }
        });
    }
    
    getCurrentTool() {
        return this.currentTool;
    }
    
    getTool(toolName) {
        return this.tools.get(toolName);
    }

    setShapeToolConfig(shapeConfig) {
        const shapeTool = this.getTool('shape');
        if (shapeTool) {
            shapeTool.setShapeConfig(shapeConfig);
        }
        this.currentShapeToolConfig = shapeConfig;
    }

}