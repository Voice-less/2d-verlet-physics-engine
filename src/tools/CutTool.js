class CutTool extends BaseTool {
    constructor(physicsSystem) {
        super('cut', physicsSystem);
    }
    
    handleMouseDown(x, y) {
        this.cutConstraint(x, y);
    }
    
    cutConstraint(x, y) {
        for (let i = this.physicsSystem.constraints.length - 1; i >= 0; i--) {
            const constraint = this.physicsSystem.constraints[i];
            if (!constraint.active) continue;
            
            // Check if mouse is near the constraint line
            const dist = this.physicsSystem.pointToLineDistance(
                x, y,
                constraint.p1.pos.x, constraint.p1.pos.y,
                constraint.p2.pos.x, constraint.p2.pos.y
            );
            
            if (dist < 10) {
                constraint.active = false;
            }
        }
    }
}