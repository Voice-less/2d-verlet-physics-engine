class InputManager {
    constructor(canvas, physicsSystem) {
        this.canvas = canvas;
        this.physicsSystem = physicsSystem;
        
        // Mouse state
        this.mouse = {
            pos: { x: 0, y: 0 },
            prevPos: { x: 0, y: 0 },
            isDown: false,
            isRightDown: false,
            cursorSize: 30,
            minCursorSize: 10,
            maxCursorSize: 100,
            isOverCanvas: false
        };
        
        // Modifier key state
        this.shiftKey = false;
        this.ctrlKey = false;
        this.metaKey = false;
        this.altKey = false;
        
        this.setupEventListeners();
    }
        
    
    setupEventListeners() {
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('wheel', (e) => this.handleWheel(e));
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
        
        // Track when mouse enters/leaves canvas
        this.canvas.addEventListener('mouseenter', () => {
            this.mouse.isOverCanvas = true;
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            this.mouse.isOverCanvas = false;
        });
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    }
        
    handleMouseDown(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.prevPos = { ...this.mouse.pos };
        this.mouse.pos = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
        
        // Track which mouse button is pressed
        if (e.button === 0) { // Left click
            this.mouse.isDown = true;
            this.physicsSystem.handleMouseDown(this.mouse.pos.x, this.mouse.pos.y);
        } else if (e.button === 2) { // Right click
            this.mouse.isRightDown = true;
            this.physicsSystem.handleRightClick(this.mouse.pos.x, this.mouse.pos.y);
        }
    }
    
    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        this.mouse.prevPos = { ...this.mouse.pos };
        this.mouse.pos = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
        
        // Handle right-click dragging for tearing
        if (this.mouse.isRightDown) {
            this.physicsSystem.handleRightDrag(this.mouse.pos.x, this.mouse.pos.y);
        }
        
        this.physicsSystem.handleMouseMove(this.mouse.pos.x, this.mouse.pos.y);
    }
    
    handleMouseUp(e) {
        if (e.button === 0) { // Left click release
            this.mouse.isDown = false;
            this.physicsSystem.handleMouseUp(this.mouse.pos.x, this.mouse.pos.y);
        } else if (e.button === 2) { // Right click release
            this.mouse.isRightDown = false;
        }
    }
    
    handleWheel(e) {
        e.preventDefault();
        const increment = e.deltaY > 0 ? -5 : 5;
        this.mouse.cursorSize += increment;
        
        // Clamp cursor size
        if (this.mouse.cursorSize < this.mouse.minCursorSize) {
            this.mouse.cursorSize = this.mouse.minCursorSize;
        }
        if (this.mouse.cursorSize > this.mouse.maxCursorSize) {
            this.mouse.cursorSize = this.mouse.maxCursorSize;
        }
    }
    
    handleKeyDown(e) {
        // Track modifier keys
        this.shiftKey = e.shiftKey;
        this.ctrlKey = e.ctrlKey;
        this.metaKey = e.metaKey;
        this.altKey = e.altKey;
        
        // Handle undo/redo shortcuts
        if (e.ctrlKey || e.metaKey) {
            if (e.key === 'z' && !e.shiftKey) {
                // Ctrl+Z or Cmd+Z for undo
                e.preventDefault();
                this.physicsSystem.undo();
                return;
            } else if ((e.key === 'y') || (e.key === 'z' && e.shiftKey)) {
                // Ctrl+Y or Cmd+Shift+Z for redo
                e.preventDefault();
                this.physicsSystem.redo();
                return;
            }
        }
        
        // Forward key events to current tool
        const currentTool = this.physicsSystem.toolSystem.getCurrentTool();
        const tool = this.physicsSystem.toolSystem.getTool(currentTool);
        if (tool && tool.handleKeyDown) {
            tool.handleKeyDown(e.key);
        }
        
        // Tool shortcuts
        switch(e.key) {
            case '1': this.physicsSystem.setTool('particle'); break;
            case '2': this.physicsSystem.setTool('stick'); break;
            case '3': this.physicsSystem.setTool('pin'); break;
            case '4': this.physicsSystem.setTool('cut'); break;
            case '5': this.physicsSystem.setTool('drag'); break;
            case '6': this.physicsSystem.setTool('cloth'); break;
            case '7': this.physicsSystem.setTool('shape'); break;
            case '8': this.physicsSystem.setTool('wind'); break;
            case '9': this.physicsSystem.setTool('attract'); break;
            case '0': this.physicsSystem.setTool('repel'); break;
            case '-': this.physicsSystem.setTool('explosion'); break;
            case '=': this.physicsSystem.setTool('vortex'); break;
            case 'm':
            case 'M': this.physicsSystem.setTool('mass'); break;
            case 's':
            case 'S': this.physicsSystem.setTool('spring'); break;
            case 'g':
            case 'G': this.physicsSystem.setTool('selection'); break;
        }
    }
    
    handleKeyUp(e) {
        // Update modifier key state
        this.shiftKey = e.shiftKey;
        this.ctrlKey = e.ctrlKey;
        this.metaKey = e.metaKey;
        this.altKey = e.altKey;
        
        // Forward key events to current tool
        const currentTool = this.physicsSystem.toolSystem.getCurrentTool();
        const tool = this.physicsSystem.toolSystem.getTool(currentTool);
        if (tool && tool.handleKeyUp) {
            tool.handleKeyUp(e.key);
        }
    }
        
    getMouseState() {
        return this.mouse;
    }
}