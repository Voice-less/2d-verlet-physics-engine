class StickTool extends BaseTool {
    constructor(physicsSystem) {
        super('stick', physicsSystem);
        this.selectedParticle = null;
    }
    
    handleMouseDown(x, y) {
        this.selectedParticle = this.physicsSystem.getParticleAt(x, y);
    }
    
    handleMouseUp(x, y) {
        if (this.selectedParticle) {
            const targetParticle = this.physicsSystem.getParticleAt(x, y);
            if (targetParticle && targetParticle !== this.selectedParticle) {
                this.physicsSystem.addConstraint(this.selectedParticle, targetParticle);
            }
            this.selectedParticle = null;
        }
    }
    
    render(ctx) {
        if (this.selectedParticle && this.physicsSystem.mouse.isDown) {
            ctx.beginPath();
            ctx.moveTo(this.selectedParticle.pos.x, this.selectedParticle.pos.y);
            ctx.lineTo(this.physicsSystem.mouse.pos.x, this.physicsSystem.mouse.pos.y);
            ctx.strokeStyle = '#e74c3c';
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    }
}