class ShapeTool extends BaseTool {
    constructor(physicsSystem) {
        super('shape', physicsSystem);
        this.currentShapeConfig = null;
    }

    setShapeConfig(shapeConfig) {
        this.currentShapeConfig = shapeConfig;
        if (shapeConfig) {
            console.log('ShapeTool: Shape configuration set:', shapeConfig);
        } else {
            console.warn('ShapeTool: Attempted to set null shape configuration');
        }
    }

    handleMouseDown(x, y) {
        // Check both the tool's own config and the tool system's config
        const config = this.currentShapeConfig || this.physicsSystem.toolSystem.currentShapeToolConfig;
        
        if (config) {
            console.log('ShapeTool: Generating shape at', x, y, 'with config:', config);
            // Use the config we found
            this.physicsSystem.generateShapeAtPosition(x, y, config);
        } else {
            console.warn('ShapeTool: Cannot generate shape, no configuration set');
        }
}
}