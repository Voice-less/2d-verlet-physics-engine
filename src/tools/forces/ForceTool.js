class ForceTool extends BaseTool {
    constructor(name, physicsSystem) {
        super(name, physicsSystem);
        // Check if forceTools exists, if not, set a placeholder
        this.forceTools = physicsSystem.forceTools || {
            setTool: () => console.warn('ForceTools not initialized yet'),
            handleMouseDown: () => {},
            handleMouseMove: () => {},
            handleMouseUp: () => {}
        };
    }
    
    activate() {
        super.activate();
        this.forceTools.setTool(this.name);
    }
    
    deactivate() {
        super.deactivate();
        this.forceTools.setTool(null);
    }
    
    handleMouseDown(x, y) {
        this.forceTools.handleMouseDown(x, y);
    }
    
    handleMouseMove(x, y) {
        this.forceTools.handleMouseMove(x, y);
    }
    
    handleMouseUp(x, y) {
        this.forceTools.handleMouseUp(x, y);
    }
}