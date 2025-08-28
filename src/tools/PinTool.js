class PinTool extends BaseTool {
    constructor(physicsSystem) {
        super('pin', physicsSystem);
    }
    
    handleMouseDown(x, y) {
        this.togglePin(x, y);
    }
    
    togglePin(x, y) {
        const particle = this.physicsSystem.getParticleAt(x, y);
        if (particle) {
            particle.pinned = !particle.pinned;
        }
    }
}