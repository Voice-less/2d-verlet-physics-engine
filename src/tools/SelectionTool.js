class SelectionTool extends BaseTool {
    constructor(physicsSystem) {
        super('selection', physicsSystem);
        this.selectionStart = null;
        this.selectionBox = null;
        this.selectedParticles = new Set();
        this.isDragging = false;
        this.dragOffset = { x: 0, y: 0 };
        this.selectionMode = 'replace'; // 'replace', 'add', 'remove', 'toggle'
        this.frozenParticles = new Map(); // Store original positions during drag
    }

    activate() {
        super.activate();
        this.selectionStart = null;
        this.selectionBox = null;
        this.isDragging = false;
        // Don't clear existing selections when activating
    }
    
    deactivate() {
        super.deactivate();
        this.selectionStart = null;
        this.selectionBox = null;
        this.isDragging = false;
        this.unfreezeAllParticles();
        // Keep selections when switching tools
    }
    
    handleMouseDown(x, y) {
        // First, determine selection mode based on modifier keys
        this.updateSelectionMode();
        
        const particle = this.physicsSystem.getParticleAt(x, y);
        
        if (particle) {
            // Check if clicking on an already selected particle
            if (this.selectedParticles.has(particle)) {
                // Start dragging the selection
                this.isDragging = true;
                this.dragOffset = {
                    x: x - particle.pos.x,
                    y: y - particle.pos.y
                };
                // Freeze all selected particles to prevent physics interference
                this.freezeSelectedParticles();
            } else {
                // Select the particle (based on selection mode)
                this.selectParticle(particle, x, y);
            }
        } else {
            // Clear selection if not in additive mode and starting selection box
            if (this.selectionMode === 'replace') {
                this.clearSelection();
            }
            
            // Start selection box
            this.selectionStart = { x, y };
            this.selectionBox = {
                x: x,
                y: y,
                width: 0,
                height: 0
            };
        }
    }
    
    handleMouseMove(x, y) {
        if (this.isDragging && this.selectedParticles.size > 0) {
            // Move all selected particles while keeping them frozen
            this.moveSelection(x, y);
        } else if (this.selectionStart && this.selectionBox) {
            // Update selection box dimensions only - DON'T select particles yet
            this.selectionBox.width = x - this.selectionStart.x;
            this.selectionBox.height = y - this.selectionStart.y;
        }
    }
    
    handleMouseUp(x, y) {
        if (this.isDragging) {
            this.isDragging = false;
            
            // Check if we're dealing with a complex object that might need gentle unfreezing
            const hasMultipleConstraints = this.countConstraintsInSelection() > 5;
            const hasHighStressConstraints = this.checkForHighStressConstraints();
            
            if (hasMultipleConstraints || hasHighStressConstraints) {
                // Use gentle unfreezing for complex objects
                this.alternativeUnfreeze();
            } else {
                // Use normal unfreezing for simple objects
                this.unfreezeSelectedParticles();
            }
        } else if (this.selectionBox) {
            // ONLY NOW finalize selection box selection
            this.updateSelectionFromBox();
            this.selectionBox = null;
            this.selectionStart = null;
        }
    }
    
    updateSelectionMode() {
        // Check modifier keys from input manager
        const inputManager = this.physicsSystem.inputManager;
        if (inputManager.shiftKey) {
            this.selectionMode = 'add';
        } else if (inputManager.ctrlKey || inputManager.metaKey) {
            this.selectionMode = 'remove';
        } else if (inputManager.altKey) {
            this.selectionMode = 'toggle';
        } else {
            this.selectionMode = 'replace';
        }
    }
    
    handleKeyDown(key) {
        // Handle selection mode modifiers - but don't change mode here
        // The mode is updated in handleMouseDown based on current key state
        
        if (key === 'Escape') {
            // Clear selection
            this.clearSelection();
        } else if (key === 'Delete' || key === 'Backspace') {
            // Delete selected particles
            this.deleteSelected();
        } else if (key === 'c' && (this.physicsSystem.inputManager.ctrlKey || this.physicsSystem.inputManager.metaKey)) {
            // Copy selection
            this.copySelection();
        } else if (key === 'x' && (this.physicsSystem.inputManager.ctrlKey || this.physicsSystem.inputManager.metaKey)) {
            // Cut selection
            this.cutSelection();
        } else if (key === 'v' && (this.physicsSystem.inputManager.ctrlKey || this.physicsSystem.inputManager.metaKey)) {
            // Paste selection
            this.pasteSelection();
        }
    }
    
    handleKeyUp(key) {
        // Selection mode is now handled dynamically in handleMouseDown
    }
    
    selectParticle(particle, x, y) {
        // Clear cursor-based selection flag for all particles first
        for (let p of this.physicsSystem.physicsEngine.particles) {
            if (p.selected && !p.manuallySelected) {
                p.selected = false;
            }
        }
        
        particle.manuallySelected = true; // Mark as manually selected
        
        switch (this.selectionMode) {
            case 'add':
                this.selectedParticles.add(particle);
                particle.selected = true;
                break;
            case 'remove':
                this.selectedParticles.delete(particle);
                particle.selected = false;
                particle.manuallySelected = false;
                break;
            case 'toggle':
                if (this.selectedParticles.has(particle)) {
                    this.selectedParticles.delete(particle);
                    particle.selected = false;
                    particle.manuallySelected = false;
                } else {
                    this.selectedParticles.add(particle);
                    particle.selected = true;
                }
                break;
            default: // 'replace'
                // Clear previous selections
                this.clearSelection();
                this.selectedParticles.add(particle);
                particle.selected = true;
                break;
        }
    }
    
    updateSelectionFromBox() {
        if (!this.selectionBox) return;
        
        // Normalize selection box
        const box = {
            x: Math.min(this.selectionStart.x, this.selectionStart.x + this.selectionBox.width),
            y: Math.min(this.selectionStart.y, this.selectionStart.y + this.selectionBox.height),
            width: Math.abs(this.selectionBox.width),
            height: Math.abs(this.selectionBox.height)
        };
        
        // For replace mode, clear selection first (already done in handleMouseDown)
        // No need to clear again here for replace mode
        
        // Check all particles
        for (const particle of this.physicsSystem.physicsEngine.particles) {
            const isInBox = this.isParticleInBox(particle, box);
            
            if (isInBox) {
                particle.manuallySelected = true; // Mark as manually selected
            }
            
            switch (this.selectionMode) {
                case 'replace':
                case 'add':
                    if (isInBox) {
                        this.selectedParticles.add(particle);
                        particle.selected = true;
                    }
                    break;
                case 'remove':
                    if (isInBox) {
                        this.selectedParticles.delete(particle);
                        particle.selected = false;
                        particle.manuallySelected = false;
                    }
                    break;
                case 'toggle':
                    if (isInBox) {
                        if (this.selectedParticles.has(particle)) {
                            this.selectedParticles.delete(particle);
                            particle.selected = false;
                            particle.manuallySelected = false;
                        } else {
                            this.selectedParticles.add(particle);
                            particle.selected = true;
                        }
                    }
                    break;
            }
        }
    }
    
    isParticleInBox(particle, box) {
        return particle.pos.x >= box.x &&
               particle.pos.x <= box.x + box.width &&
               particle.pos.y >= box.y &&
               particle.pos.y <= box.y + box.height;
    }
    
    // Freeze particles during drag to prevent physics interference
    freezeSelectedParticles() {
        this.frozenParticles.clear();
        for (const particle of this.selectedParticles) {
            // Store original state
            this.frozenParticles.set(particle, {
                originalPinned: particle.pinned,
                frozenPos: { x: particle.pos.x, y: particle.pos.y },
                frozenOldPos: { x: particle.oldPos.x, y: particle.oldPos.y }
            });
            // Temporarily pin the particle to prevent physics from affecting it
            particle.pinned = true;
        }
    }
    
    // Unfreeze particles after drag with stability measures
    unfreezeSelectedParticles() {
        for (const [particle, frozenData] of this.frozenParticles) {
            // Restore original pinned state
            particle.pinned = frozenData.originalPinned;
            
            // GENTLE velocity restoration - limit the velocity to prevent explosions
            const deltaX = particle.pos.x - frozenData.frozenPos.x;
            const deltaY = particle.pos.y - frozenData.frozenPos.y;
            
            // Limit velocity magnitude to prevent explosive motion
            const maxVelocity = 5; // Maximum velocity per frame
            const velocityMagnitude = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            
            if (velocityMagnitude > maxVelocity) {
                const scale = maxVelocity / velocityMagnitude;
                const limitedDeltaX = deltaX * scale;
                const limitedDeltaY = deltaY * scale;
                particle.oldPos.x = particle.pos.x - limitedDeltaX;
                particle.oldPos.y = particle.pos.y - limitedDeltaY;
            } else {
                // Apply a damping factor to reduce sudden movements
                const dampingFactor = 0.3; // Reduce velocity to 30% of calculated
                particle.oldPos.x = particle.pos.x - (deltaX * dampingFactor);
                particle.oldPos.y = particle.pos.y - (deltaY * dampingFactor);
            }
        }
        this.frozenParticles.clear();
        
        // STABILIZATION PHASE - run a few constraint updates to settle the system
        this.stabilizeSelection();
    }
    
    // Alternative approach: Gradual unfreezing with constraint pre-check
    alternativeUnfreeze() {
        // First, check if any constraints are overstressed before unfreezing
        const overstressedConstraints = [];
        
        for (const constraint of this.physicsSystem.physicsEngine.constraints) {
            const involvesSelected = this.selectedParticles.has(constraint.p1) || 
                                   this.selectedParticles.has(constraint.p2);
            
            if (involvesSelected) {
                const currentDistance = constraint.getDistance();
                const stressRatio = currentDistance / constraint.length;
                
                // If constraint is stretched more than 80% or compressed more than 20%
                if (stressRatio > 1.8 || stressRatio < 0.2) {
                    overstressedConstraints.push({
                        constraint: constraint,
                        stressRatio: stressRatio,
                        originalStiffness: constraint.stiffness
                    });
                }
            }
        }
        
        // If there are overstressed constraints, temporarily weaken them
        for (const stressed of overstressedConstraints) {
            stressed.constraint.stiffness = 0.1; // Very weak during recovery
        }
        
        // Now do the normal unfreeze process
        for (const [particle, frozenData] of this.frozenParticles) {
            particle.pinned = frozenData.originalPinned;
            
            // Zero out velocity initially to prevent explosive motion
            particle.oldPos.x = particle.pos.x;
            particle.oldPos.y = particle.pos.y;
        }
        this.frozenParticles.clear();
        
        // Gradual recovery process
        setTimeout(() => {
            // After a few frames, gradually restore constraint strength
            for (const stressed of overstressedConstraints) {
                if (stressed.constraint.active) {
                    stressed.constraint.stiffness = stressed.originalStiffness * 0.3;
                }
            }
            
            setTimeout(() => {
                for (const stressed of overstressedConstraints) {
                    if (stressed.constraint.active) {
                        stressed.constraint.stiffness = stressed.originalStiffness * 0.6;
                    }
                }
                
                setTimeout(() => {
                    for (const stressed of overstressedConstraints) {
                        if (stressed.constraint.active) {
                            stressed.constraint.stiffness = stressed.originalStiffness;
                        }
                    }
                }, 50);
            }, 50);
        }, 50);
    }
    
    // Unfreeze all particles (for cleanup)
    unfreezeAllParticles() {
        for (const [particle, frozenData] of this.frozenParticles) {
            particle.pinned = frozenData.originalPinned;
        }
        this.frozenParticles.clear();
    }
    
    moveSelection(x, y) {
        if (this.selectedParticles.size === 0) return;
        
        const targetX = x - this.dragOffset.x;
        const targetY = y - this.dragOffset.y;
        
        // Calculate average position of ALL selected particles
        let totalX = 0, totalY = 0;
        let count = this.selectedParticles.size;
        
        for (const particle of this.selectedParticles) {
            totalX += particle.pos.x;
            totalY += particle.pos.y;
        }
        
        const avgX = totalX / count;
        const avgY = totalY / count;
        const deltaX = targetX - avgX;
        const deltaY = targetY - avgY;
        
        // Move ALL selected particles as a rigid group
        for (const particle of this.selectedParticles) {
            particle.pos.x += deltaX;
            particle.pos.y += deltaY;
            
            // Since particles are frozen (pinned), we don't need to update oldPos
            // The unfreezeSelectedParticles() method will handle velocity correctly
        }
    }
    
    // Helper method to count constraints connected to selected particles
    countConstraintsInSelection() {
        let count = 0;
        for (const constraint of this.physicsSystem.physicsEngine.constraints) {
            if (this.selectedParticles.has(constraint.p1) || this.selectedParticles.has(constraint.p2)) {
                count++;
            }
        }
        return count;
    }
    
    // Helper method to check for high-stress constraints
    checkForHighStressConstraints() {
        for (const constraint of this.physicsSystem.physicsEngine.constraints) {
            const involvesSelected = this.selectedParticles.has(constraint.p1) || 
                                   this.selectedParticles.has(constraint.p2);
            
            if (involvesSelected) {
                const currentDistance = constraint.getDistance();
                const stressRatio = currentDistance / constraint.length;
                
                // If constraint is overstressed
                if (stressRatio > 1.5 || stressRatio < 0.5) {
                    return true;
                }
            }
        }
        return false;
    }
    
    clearSelection() {
        // Clear cursor-based selections for all particles
        for (let particle of this.physicsSystem.physicsEngine.particles) {
            if (particle.selected && !particle.manuallySelected) {
                particle.selected = false;
            }
        }
        
        // Clear manual selections
        for (const particle of this.selectedParticles) {
            particle.selected = false;
            particle.manuallySelected = false;
        }
        this.selectedParticles.clear();
        this.unfreezeAllParticles();
    }
    
    deleteSelected() {
        if (this.selectedParticles.size === 0) return;
        
        // Remove constraints connected to selected particles
        const constraintsToRemove = [];
        for (const constraint of this.physicsSystem.constraints) {
            if (this.selectedParticles.has(constraint.p1) || this.selectedParticles.has(constraint.p2)) {
                constraintsToRemove.push(constraint);
            }
        }
        
        // Remove constraints
        for (const constraint of constraintsToRemove) {
            const index = this.physicsSystem.constraints.indexOf(constraint);
            if (index !== -1) {
                this.physicsSystem.constraints.splice(index, 1);
            }
        }
        
        // Remove particles
        for (const particle of this.selectedParticles) {
            const index = this.physicsSystem.particles.indexOf(particle);
            if (index !== -1) {
                this.physicsSystem.particles.splice(index, 1);
            }
        }
        
        this.clearSelection();
        
        if (this.physicsSystem.undoRedoSystem) {
            this.physicsSystem.undoRedoSystem.registerChange();
        }
    }
    
    copySelection() {
        if (this.selectedParticles.size === 0) return;
        
        // Store selection data for pasting
        const particlesData = [];
        const constraintsData = [];
        const particleMap = new Map();
        
        // Copy particles
        let index = 0;
        for (const particle of this.selectedParticles) {
            particlesData.push({
                x: particle.pos.x,
                y: particle.pos.y,
                mass: particle.mass,
                pinned: particle.pinned
            });
            particleMap.set(particle, index);
            index++;
        }
        
        // Copy constraints between selected particles
        for (const constraint of this.physicsSystem.constraints) {
            if (this.selectedParticles.has(constraint.p1) && this.selectedParticles.has(constraint.p2)) {
                constraintsData.push({
                    p1Index: particleMap.get(constraint.p1),
                    p2Index: particleMap.get(constraint.p2),
                    length: constraint.length,
                    type: constraint.type || 'constraint',
                    stiffness: constraint.stiffness || 0.5,
                    damping: constraint.damping || 0.1
                });
            }
        }
        
        // Store in clipboard
        this.physicsSystem.clipboard = {
            particles: particlesData,
            constraints: constraintsData,
            center: this.getSelectionCenter()
        };
    }
    
    cutSelection() {
        this.copySelection();
        this.deleteSelected();
    }
    
    pasteSelection() {
        if (!this.physicsSystem.clipboard) return;
        
        const clipboard = this.physicsSystem.clipboard;
        const newParticles = [];
        const particleMap = new Map();
        
        // Calculate paste position (mouse position or center of screen)
        const pasteX = this.physicsSystem.mouse.pos.x;
        const pasteY = this.physicsSystem.mouse.pos.y;
        
        // Create particles
        for (let i = 0; i < clipboard.particles.length; i++) {
            const particleData = clipboard.particles[i];
            const offsetX = particleData.x - clipboard.center.x;
            const offsetY = particleData.y - clipboard.center.y;
            
            const particle = this.physicsSystem.addParticle(
                pasteX + offsetX,
                pasteY + offsetY
            );
            
            particle.mass = particleData.mass;
            particle.pinned = particleData.pinned;
            
            newParticles.push(particle);
            particleMap.set(i, particle);
        }
        
        // Create constraints
        for (const constraintData of clipboard.constraints) {
            const p1 = particleMap.get(constraintData.p1Index);
            const p2 = particleMap.get(constraintData.p2Index);
            
            if (p1 && p2) {
                if (constraintData.type === 'spring') {
                    this.physicsSystem.addSpring(
                        p1, p2,
                        constraintData.length,
                        constraintData.stiffness,
                        constraintData.damping
                    );
                } else {
                    this.physicsSystem.addConstraint(p1, p2);
                }
            }
        }
        
        // Select the new particles
        this.clearSelection();
        for (const particle of newParticles) {
            this.selectedParticles.add(particle);
            particle.selected = true;
            particle.manuallySelected = true;
        }
        
        if (this.physicsSystem.undoRedoSystem) {
            this.physicsSystem.undoRedoSystem.registerChange();
        }
    }
    
    getSelectionCenter() {
        if (this.selectedParticles.size === 0) return { x: 0, y: 0 };
        
        let totalX = 0, totalY = 0;
        let count = 0;
        
        for (const particle of this.selectedParticles) {
            totalX += particle.pos.x;
            totalY += particle.pos.y;
            count++;
        }
        
        return {
            x: totalX / count,
            y: totalY / count
        };
    }
    
    render(ctx) {
        // Draw selection box
        if (this.selectionBox) {
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.8)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.strokeRect(
                Math.min(this.selectionStart.x, this.selectionStart.x + this.selectionBox.width),
                Math.min(this.selectionStart.y, this.selectionStart.y + this.selectionBox.height),
                Math.abs(this.selectionBox.width),
                Math.abs(this.selectionBox.height)
            );
            ctx.setLineDash([]);
        }
        
        // Draw selection center indicator
        if (this.selectedParticles.size > 0) {
            const center = this.getSelectionCenter();
            ctx.strokeStyle = 'rgba(52, 152, 219, 0.6)';
            ctx.lineWidth = 1;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(center.x, center.y, 10, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            
            // Draw "FROZEN" indicator while dragging
            if (this.isDragging) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.font = '12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('FROZEN', center.x, center.y - 20);
            }
        }
    }
}