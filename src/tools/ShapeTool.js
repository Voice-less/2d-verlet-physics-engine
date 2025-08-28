class ShapeTool extends BaseTool {
    constructor(physicsSystem) {
        super('shape', physicsSystem);
        this.currentShapeConfig = null;
    }
    
    setShapeConfig(shapeConfig) {
        this.currentShapeConfig = shapeConfig;
    }
    
    handleMouseDown(x, y) {
        if (this.currentShapeConfig) {
            this.physicsSystem.generateShapeAtPosition(x, y);
        }
    }
}