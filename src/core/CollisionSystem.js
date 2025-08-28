class CollisionSystem {
    constructor(physicsEngine) {
        this.physicsEngine = physicsEngine;
        this.collisionPairs = new Set();
        this.restitution = 0.1;
        this.enabled = true;
    }

    // Main update method called by physics engine
    update() {
        this.detectCollisions();
        this.resolveCollisions();
    }

    // Detect all collisions between particles
    detectCollisions() {
        const particles = this.physicsEngine.particles;
        this.collisionPairs.clear();

        // Simple O(n²) collision detection
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const p1 = particles[i];
                const p2 = particles[j];

                // Skip if both particles are pinned
                if (p1.pinned && p2.pinned) continue;

                // Calculate distance between particles
                const dx = p2.pos.x - p1.pos.x;
                const dy = p2.pos.y - p1.pos.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                // Calculate minimum distance based on particle radii and masses
                const p1Radius = p1.radius * Math.sqrt(p1.mass);
                const p2Radius = p2.radius * Math.sqrt(p2.mass);
                const minDistance = p1Radius + p2Radius;

                // Check if collision occurred
                if (distance < minDistance) {
                    this.collisionPairs.add({
                        p1: p1,
                        p2: p2,
                        distance: distance,
                        minDistance: minDistance,
                        dx: dx,
                        dy: dy
                    });
                }
            }
        }
    }

    // Resolve all detected collisions
    resolveCollisions() {
        for (const collision of this.collisionPairs) {
            this.resolveCollision(collision);
        }
    }

    // Resolve a single collision between two particles
    resolveCollision(collision) {
        const { p1, p2, distance, minDistance, dx, dy } = collision;

        // Normalize collision vector
        const nx = dx / distance;
        const ny = dy / distance;

        // Calculate relative velocity
        const p1VelX = p1.pos.x - p1.oldPos.x;
        const p1VelY = p1.pos.y - p1.oldPos.y;
        const p2VelX = p2.pos.x - p2.oldPos.x;
        const p2VelY = p2.pos.y - p2.oldPos.y;

        const relVelX = p2VelX - p1VelX;
        const relVelY = p2VelY - p1VelY;

        // Calculate relative velocity along collision normal
        const velAlongNormal = relVelX * nx + relVelY * ny;

        // Don't resolve if velocities are separating
        if (velAlongNormal > 0) return;

        // Calculate impulse scalar
        const e = this.restitution;
        const j = -(1 + e) * velAlongNormal;
        const jn = j / (1/p1.mass + 1/p2.mass);

        // Apply impulse to particles
        const impulseX = jn * nx;
        const impulseY = jn * ny;

        if (!p1.pinned) {
            p1.oldPos.x -= impulseX / p1.mass;
            p1.oldPos.y -= impulseY / p1.mass;
        }
        if (!p2.pinned) {
            p2.oldPos.x += impulseX / p2.mass;
            p2.oldPos.y += impulseY / p2.mass;
        }

        // Separate particles to prevent overlap
        const overlap = minDistance - distance;
        const separationX = nx * overlap * 0.5;
        const separationY = ny * overlap * 0.5;

        if (!p1.pinned) {
            p1.pos.x -= separationX;
            p1.pos.y -= separationY;
        }
        if (!p2.pinned) {
            p2.pos.x += separationX;
            p2.pos.y += separationY;
        }
    }

    // Set restitution (bounciness) value
    setRestitution(value) {
        this.restitution = Math.max(0, Math.min(1, value));
        return this.restitution;
    }

    // Get current restitution value
    getRestitution() {
        return this.restitution;
    }

    // Enable/disable collision detection
    setEnabled(enabled) {
        this.enabled = enabled;
    }

    // Check if collision detection is enabled
    isEnabled() {
        return this.enabled !== false;
    }
}