class HUD {
    constructor(physicsSystem) {
        this.physicsSystem = physicsSystem;
        this.cursorInfo = document.getElementById('cursorInfo');
    }
    
    updateCursorInfo(cursorSize, isPaused) {
        this.cursorInfo.textContent = `Cursor Size: ${Math.round(cursorSize)}${isPaused ? ' (PAUSED)' : ''}`;
    }
}