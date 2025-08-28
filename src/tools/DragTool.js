class DragTool extends BaseTool {
    constructor(physicsSystem) {
        super('drag', physicsSystem);
    }
    
    handleRightClick(x, y) {
        this.tearCloth(x, y);
    }

    handleRightDrag(x, y) {
        this.tearCloth(x, y);
    }

    tearCloth(x, y) {
        const radius = this.physicsSystem.mouse.cursorSize;
        for (let cloth of this.physicsSystem.cloths) {
            cloth.tearAt(x, y, radius);
        }
    }
}