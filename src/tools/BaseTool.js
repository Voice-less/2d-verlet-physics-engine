class BaseTool {
    constructor(name, physicsSystem) {
        this.name = name;
        this.physicsSystem = physicsSystem;
        this.isActive = false;
    }
    
    activate() {
        this.isActive = true;
        this.onActivate();
    }
    
    deactivate() {
        this.isActive = false;
        this.onDeactivate();
    }
    
    // Methods to be overridden by subclasses
    onActivate() {
        // Default implementation does nothing
    }
    
    onDeactivate() {
        // Default implementation does nothing
    }
    
    handleMouseDown(x, y) {
        // Default implementation does nothing
    }
    
    handleMouseMove(x, y) {
        // Default implementation does nothing
    }
    
    handleMouseUp(x, y) {
        // Default implementation does nothing
    }
    
    handleRightClick(x, y) {
        // Default implementation does nothing
    }
    
    handleRightDrag(x, y) {
        // Default implementation does nothing
    }
    
    handleKeyDown(key) {
        // Default implementation does nothing
    }
    
    render(ctx) {
        // Default implementation does nothing
    }
}