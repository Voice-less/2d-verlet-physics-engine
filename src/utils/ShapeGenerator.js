class ShapeGenerator {
    constructor(physicsSystem) {
        this.physicsSystem = physicsSystem;
    }

    generateShapeAtPosition(x, y, shapeConfig) {
        if (!shapeConfig) {
            console.warn('ShapeGenerator: No shape configuration provided');
            return;
        }

        switch (shapeConfig.type) {
            case 'rope':
                this.generateRope(x, y, shapeConfig.length, 20, shapeConfig.pinMode);
                break;
            case 'box':
                this.generateBox(x, y, shapeConfig.width, shapeConfig.height, shapeConfig.pinMode);
                break;
            case 'circle':
                this.generateCircle(x, y, shapeConfig.radius, 12, shapeConfig.pinMode);
                break;
            case 'bridge':
                this.generateBridge(x, y, shapeConfig.width, 8, shapeConfig.pinMode);
                break;
            case 'ragdoll':
                this.generateRagdoll(x, y, shapeConfig.pinMode);
                break;
            case 'grid':
                this.generateGrid(x, y, shapeConfig.width, shapeConfig.height, shapeConfig.spacing, shapeConfig.pinMode);
                break;
            default:
                console.warn('ShapeGenerator: Unknown shape type:', shapeConfig.type);
        }
        // Register change for undo/redo
        this.physicsSystem.undoRedoSystem.registerChange();
    }

    generateRope(startX, startY, length = 15, segmentLength = 20, pinMode = 'none') {
        const particles = [];
        let prevParticle = null;

        for (let i = 0; i < length; i++) {
            const particle = this.physicsSystem.addParticle(startX, startY + i * segmentLength);
            particles.push(particle);
            if (prevParticle) {
                this.physicsSystem.addConstraint(prevParticle, particle);
            }
            prevParticle = particle;
        }

        if (pinMode === 'top' && particles.length > 0) {
            particles[0].pinned = true;
        } else if (pinMode === 'corners' && particles.length > 1) {
            particles[0].pinned = true;
            particles[particles.length - 1].pinned = true;
        } else if (pinMode === 'every-other') {
            for (let i = 0; i < particles.length; i += 2) {
                particles[i].pinned = true;
            }
        }
    }

    generateBox(centerX, centerY, width = 100, height = 100, pinMode = 'none') {
        const halfWidth = width / 2;
        const halfHeight = height / 2;
        const particles = [
            this.physicsSystem.addParticle(centerX - halfWidth, centerY - halfHeight),
            this.physicsSystem.addParticle(centerX + halfWidth, centerY - halfHeight),
            this.physicsSystem.addParticle(centerX + halfWidth, centerY + halfHeight),
            this.physicsSystem.addParticle(centerX - halfWidth, centerY + halfHeight)
        ];

        this.physicsSystem.addConstraint(particles[0], particles[1]);
        this.physicsSystem.addConstraint(particles[1], particles[2]);
        this.physicsSystem.addConstraint(particles[2], particles[3]);
        this.physicsSystem.addConstraint(particles[3], particles[0]);
        this.physicsSystem.addConstraint(particles[0], particles[2]);
        this.physicsSystem.addConstraint(particles[1], particles[3]);

        if (pinMode === 'top') {
            particles[0].pinned = true;
            particles[1].pinned = true;
        } else if (pinMode === 'corners') {
            particles[0].pinned = true;
            particles[2].pinned = true;
        } else if (pinMode === 'every-other') {
            particles[0].pinned = true;
            particles[2].pinned = true;
        }
    }

    generateCircle(centerX, centerY, radius = 60, segments = 12, pinMode = 'none') {
        const particles = [];
        for (let i = 0; i < segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const x = centerX + Math.cos(angle) * radius;
            const y = centerY + Math.sin(angle) * radius;
            particles.push(this.physicsSystem.addParticle(x, y));
        }

        for (let i = 0; i < segments; i++) {
            this.physicsSystem.addConstraint(particles[i], particles[(i + 1) % segments]);
        }
        for (let i = 0; i < segments / 2; i++) {
            this.physicsSystem.addConstraint(particles[i], particles[i + Math.floor(segments / 2)]);
        }

        if (pinMode === 'top') {
            let topParticle = particles[0];
            for (let particle of particles) {
                if (particle.pos.y < topParticle.pos.y) {
                    topParticle = particle;
                }
            }
            topParticle.pinned = true;
        } else if (pinMode === 'corners') {
            const cornerIndices = [0, Math.floor(segments / 4), Math.floor(segments / 2), Math.floor(3 * segments / 4)];
            cornerIndices.forEach(index => {
                if (index < particles.length) particles[index].pinned = true;
            });
        } else if (pinMode === 'every-other') {
            for (let i = 0; i < particles.length; i += 2) {
                particles[i].pinned = true;
            }
        }
    }

    generateBridge(centerX, centerY, width = 200, segments = 10, pinMode = 'corners') {
        const segmentWidth = width / segments;
        const topParticles = [];
        const bottomParticles = [];

        for (let i = 0; i <= segments; i++) {
            const x = centerX - width / 2 + i * segmentWidth;
            topParticles.push(this.physicsSystem.addParticle(x, centerY));
            bottomParticles.push(this.physicsSystem.addParticle(x, centerY + 30));
        }

        for (let i = 0; i < segments; i++) {
            this.physicsSystem.addConstraint(topParticles[i], topParticles[i + 1]);
            this.physicsSystem.addConstraint(bottomParticles[i], bottomParticles[i + 1]);
        }
        for (let i = 0; i <= segments; i++) {
            this.physicsSystem.addConstraint(topParticles[i], bottomParticles[i]);
            if (i < segments) {
                this.physicsSystem.addConstraint(topParticles[i], bottomParticles[i + 1]);
                this.physicsSystem.addConstraint(bottomParticles[i], topParticles[i + 1]);
            }
        }

        if (pinMode === 'top') {
            topParticles[0].pinned = true;
            topParticles[segments].pinned = true;
        } else if (pinMode === 'corners') {
            topParticles[0].pinned = true;
            bottomParticles[0].pinned = true;
            topParticles[segments].pinned = true;
            bottomParticles[segments].pinned = true;
        } else if (pinMode === 'every-other') {
            for (let i = 0; i <= segments; i += 2) {
                topParticles[i].pinned = true;
                bottomParticles[i].pinned = true;
            }
        }
    }

    generateRagdoll(centerX, centerY, pinMode = 'none') {
        const head = this.physicsSystem.addParticle(centerX, centerY - 80);
        const neck = this.physicsSystem.addParticle(centerX, centerY - 60);
        const chest = this.physicsSystem.addParticle(centerX, centerY - 40);
        const waist = this.physicsSystem.addParticle(centerX, centerY);
        const leftShoulder = this.physicsSystem.addParticle(centerX - 20, centerY - 50);
        const leftElbow = this.physicsSystem.addParticle(centerX - 40, centerY - 30);
        const leftHand = this.physicsSystem.addParticle(centerX - 60, centerY - 10);
        const rightShoulder = this.physicsSystem.addParticle(centerX + 20, centerY - 50);
        const rightElbow = this.physicsSystem.addParticle(centerX + 40, centerY - 30);
        const rightHand = this.physicsSystem.addParticle(centerX + 60, centerY - 10);
        const leftHip = this.physicsSystem.addParticle(centerX - 20, centerY + 10);
        const leftKnee = this.physicsSystem.addParticle(centerX - 30, centerY + 50);
        const leftFoot = this.physicsSystem.addParticle(centerX - 40, centerY + 90);
        const rightHip = this.physicsSystem.addParticle(centerX + 20, centerY + 10);
        const rightKnee = this.physicsSystem.addParticle(centerX + 30, centerY + 50);
        const rightFoot = this.physicsSystem.addParticle(centerX + 40, centerY + 90);

        const constraints = [
            this.physicsSystem.addConstraint(head, neck),
            this.physicsSystem.addConstraint(neck, chest),
            this.physicsSystem.addConstraint(chest, waist),
            this.physicsSystem.addConstraint(chest, leftShoulder),
            this.physicsSystem.addConstraint(chest, rightShoulder),
            this.physicsSystem.addConstraint(waist, leftHip),
            this.physicsSystem.addConstraint(waist, rightHip),
            this.physicsSystem.addConstraint(leftShoulder, leftElbow),
            this.physicsSystem.addConstraint(leftElbow, leftHand),
            this.physicsSystem.addConstraint(rightShoulder, rightElbow),
            this.physicsSystem.addConstraint(rightElbow, rightHand),
            this.physicsSystem.addConstraint(leftHip, leftKnee),
            this.physicsSystem.addConstraint(leftKnee, leftFoot),
            this.physicsSystem.addConstraint(rightHip, rightKnee),
            this.physicsSystem.addConstraint(rightKnee, rightFoot),
            this.physicsSystem.addConstraint(leftShoulder, rightShoulder),
            this.physicsSystem.addConstraint(leftHip, rightHip)
        ];

        if (pinMode === 'top') {
            head.pinned = true;
        } else if (pinMode === 'corners') {
            head.pinned = true;
            leftFoot.pinned = true;
            rightFoot.pinned = true;
        } else if (pinMode === 'every-other') {
            head.pinned = true;
            leftHand.pinned = true;
            rightFoot.pinned = true;
        }
    }

    generateGrid(centerX, centerY, width = 10, height = 8, spacing = 15, pinMode = 'none') {
        const particles = [];
        const startX = centerX - (width * spacing) / 2;
        const startY = centerY - (height * spacing) / 2;

        for (let y = 0; y <= height; y++) {
            for (let x = 0; x <= width; x++) {
                const particle = this.physicsSystem.addParticle(startX + x * spacing, startY + y * spacing);
                particles.push(particle);

                if (pinMode === 'top' && y === 0) {
                    particle.pinned = true;
                } else if (pinMode === 'corners' && ((x === 0 || x === width) && (y === 0 || y === height))) {
                    particle.pinned = true;
                } else if (pinMode === 'every-other' && y === 0 && x % 2 === 0) {
                    particle.pinned = true;
                }
            }
        }

        for (let y = 0; y <= height; y++) {
            for (let x = 0; x < width; x++) {
                const p1 = particles[y * (width + 1) + x];
                const p2 = particles[y * (width + 1) + x + 1];
                this.physicsSystem.addConstraint(p1, p2);
            }
        }

        for (let x = 0; x <= width; x++) {
            for (let y = 0; y < height; y++) {
                const p1 = particles[y * (width + 1) + x];
                const p2 = particles[(y + 1) * (width + 1) + x];
                this.physicsSystem.addConstraint(p1, p2);
            }
        }
    }
}