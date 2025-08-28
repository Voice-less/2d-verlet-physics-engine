class MassTool extends BaseTool {
    constructor(physicsSystem) {
        super('mass', physicsSystem);
    }
    
    handleMouseDown(x, y) {
        const particle = this.physicsSystem.getParticleAt(x, y);
        if (particle) {
            this.physicsSystem.showMassInput(particle);
        } else {
            // Clicked empty space with mass tool - hide input
            this.physicsSystem.hideMassInput();
        }
    }
}