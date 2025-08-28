document.addEventListener('DOMContentLoaded', function() {
    const canvas = document.getElementById('physicsCanvas');
    
    // Initialize core physics engine
    const physicsEngine = new PhysicsEngine();
    
    // Initialize physics system
    const physicsSystem = new PhysicsSystem(canvas, physicsEngine);
    
    // Reset spring controls to ensure proper initialization
    physicsSystem.resetSpringControls();
    
    // Setup spring controls
    physicsSystem.setupSpringControls();
    
    // Initialize UI manager
    const uiManager = new UIManager(physicsSystem);
    
    // Save initial state after a short delay to ensure everything is initialized
    setTimeout(() => {
        physicsSystem.undoRedoSystem.manualSave();
    }, 500);
    
    // Animation loop
    function animate() {
        // Update physics only if not paused
        if (!physicsSystem.isPaused) {
            physicsSystem.update();
        }
        
        // Always draw (even when paused)
        physicsSystem.render();
        
        // Update cursor info display
        uiManager.updateCursorInfo(physicsSystem.mouse.cursorSize, physicsSystem.isPaused);
        
        requestAnimationFrame(animate);
    }
    
    // Start with demo objects
    physicsSystem.createDemo();
    
    // Begin animation
    animate();
});