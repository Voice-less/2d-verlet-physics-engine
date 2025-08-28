class ParticleTool extends BaseTool {
    constructor(physicsSystem) {
        super('particle', physicsSystem);
    }
    
    handleMouseDown(x, y) {
        this.physicsSystem.addParticle(x, y);
    }
}