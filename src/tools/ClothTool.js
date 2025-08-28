class ClothTool extends BaseTool {
    constructor(physicsSystem) {
        super('cloth', physicsSystem);
    }
    
    handleMouseDown(x, y) {
        this.physicsSystem.addCloth(x, y);
    }
}