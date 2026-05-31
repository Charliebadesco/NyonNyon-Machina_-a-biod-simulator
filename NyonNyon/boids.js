class Boid {
    constructor(x, y, mode = 'birds') {
        this.position = { x, y };
        this.velocity = {
            x: Math.random() * 4 - 2,
            y: Math.random() * 4 - 2
        };
        this.acceleration = { x: 0, y: 0 };
        this.mode = mode;
        this.angle = Math.atan2(this.velocity.y, this.velocity.x);
        this.size = 7 + Math.random() * 4;
        this.flapOffset = Math.random() * Math.PI * 2;
        this.wanderOffset = Math.random() * Math.PI * 2;
        this.trail = [];
        this.maxTrailLength = 20;
    }

    update(boids, params) {
        const isFish = this.mode === 'fish';
        const perceptionRadius = isFish ? params.perceptionRadius * 0.85 : params.perceptionRadius;
        const alignment = this.align(boids, perceptionRadius);
        const cohesion = this.cohesion(boids, perceptionRadius);
        const separation = this.separate(boids, perceptionRadius);
        const goal = params.goal
            ? this.seek(params.goal.x, params.goal.y, isFish ? 4.2 : 5, 0.05)
            : { x: 0, y: 0 };
        const edgeAvoidance = this.mode === 'birds'
            ? this.avoidEdges(params.width, params.height)
            : { x: 0, y: 0 };
        const wander = {
            x: Math.cos(this.wanderOffset + this.position.y * 0.01) * (isFish ? 0.008 : 0.015),
            y: Math.sin(this.wanderOffset + this.position.x * 0.01) * (isFish ? 0.008 : 0.015)
        };

        alignment.x *= params.alignment;
        alignment.y *= params.alignment;
        cohesion.x *= params.cohesion * (isFish ? 1.35 : 1) * (1 - (params.scatterPulse || 0) * 0.45);
        cohesion.y *= params.cohesion * (isFish ? 1.35 : 1) * (1 - (params.scatterPulse || 0) * 0.45);
        separation.x *= params.separation * (isFish ? 1.15 : 1) * (1 + (params.scatterPulse || 0) * 0.7);
        separation.y *= params.separation * (isFish ? 1.15 : 1) * (1 + (params.scatterPulse || 0) * 0.7);
        alignment.x *= (isFish ? 1.4 : 1) * (1 - (params.scatterPulse || 0) * 0.2);
        alignment.y *= (isFish ? 1.4 : 1) * (1 - (params.scatterPulse || 0) * 0.2);
        goal.x *= 0.02;
        goal.y *= 0.02;
        edgeAvoidance.x *= 1.5;
        edgeAvoidance.y *= 1.5;

        this.acceleration.x = alignment.x + cohesion.x + separation.x + goal.x + edgeAvoidance.x + wander.x;
        this.acceleration.y = alignment.y + cohesion.y + separation.y + goal.y + edgeAvoidance.y + wander.y;

        const maxAccel = isFish ? 0.1 : 0.12;
        const accelMag = Math.sqrt(
            this.acceleration.x ** 2 + this.acceleration.y ** 2
        );
        if (accelMag > maxAccel) {
            this.acceleration.x = (this.acceleration.x / accelMag) * maxAccel;
            this.acceleration.y = (this.acceleration.y / accelMag) * maxAccel;
        }

        this.velocity.x += this.acceleration.x;
        this.velocity.y += this.acceleration.y;

        const speedFactor = params.speed / 100;
        const maxSpeed = (isFish ? 4.1 : 5) * speedFactor;
        const speed = Math.sqrt(this.velocity.x ** 2 + this.velocity.y ** 2);
        if (speed > maxSpeed) {
            this.velocity.x = (this.velocity.x / speed) * maxSpeed;
            this.velocity.y = (this.velocity.y / speed) * maxSpeed;
        }

        this.position.x += this.velocity.x;
        this.position.y += this.velocity.y;

        this.angle = Math.atan2(this.velocity.y, this.velocity.x);

        this.trail.push({ x: this.position.x, y: this.position.y });
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
    }

    isInView(other, perceptionRadius) {
        const dx = other.position.x - this.position.x;
        const dy = other.position.y - this.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance === 0 || distance > perceptionRadius) {
            return null;
        }

        const forwardX = this.velocity.x;
        const forwardY = this.velocity.y;
        const forwardMag = Math.sqrt(forwardX ** 2 + forwardY ** 2) || 1;
        const directionX = dx / distance;
        const directionY = dy / distance;
        const dot = (forwardX / forwardMag) * directionX + (forwardY / forwardMag) * directionY;

        if (this.mode === 'birds' && dot < -0.25) {
            return null;
        }

        if (this.mode === 'fish' && dot < -0.75) {
            return null;
        }

        return { dx, dy, distance };
    }

    steerTowards(targetX, targetY, maxSpeed, maxForce) {
        const desiredMag = Math.sqrt(targetX ** 2 + targetY ** 2);
        if (desiredMag === 0) {
            return { x: 0, y: 0 };
        }

        const desiredX = (targetX / desiredMag) * maxSpeed;
        const desiredY = (targetY / desiredMag) * maxSpeed;
        const steerX = desiredX - this.velocity.x;
        const steerY = desiredY - this.velocity.y;
        const steerMag = Math.sqrt(steerX ** 2 + steerY ** 2);

        if (steerMag > maxForce) {
            return {
                x: (steerX / steerMag) * maxForce,
                y: (steerY / steerMag) * maxForce
            };
        }

        return { x: steerX, y: steerY };
    }

    seek(targetX, targetY, maxSpeed, maxForce) {
        return this.steerTowards(
            targetX - this.position.x,
            targetY - this.position.y,
            maxSpeed,
            maxForce
        );
    }

    avoidEdges(width, height) {
        const margin = 90;
        const maxSpeed = 5;
        const maxForce = 0.08;
        const steer = { x: 0, y: 0 };

        if (this.position.x < margin) {
            steer.x += (margin - this.position.x) / margin;
        } else if (this.position.x > width - margin) {
            steer.x -= (this.position.x - (width - margin)) / margin;
        }

        if (this.position.y < margin) {
            steer.y += (margin - this.position.y) / margin;
        } else if (this.position.y > height - margin) {
            steer.y -= (this.position.y - (height - margin)) / margin;
        }

        return this.steerTowards(steer.x, steer.y, maxSpeed, maxForce);
    }

    separate(boids, perceptionRadius) {
        const steer = { x: 0, y: 0 };
        let count = 0;

        for (let boid of boids) {
            if (boid === this) {
                continue;
            }

            const visible = this.isInView(boid, perceptionRadius * 0.7);
            if (visible) {
                const weight = 1 / Math.max(visible.distance, 1);
                steer.x -= (visible.dx / visible.distance) * weight;
                steer.y -= (visible.dy / visible.distance) * weight;
                count++;
            }
        }

        if (count > 0) {
            steer.x /= count;
            steer.y /= count;
        }

        return steer;
    }

    align(boids, perceptionRadius) {
        const steer = { x: 0, y: 0 };
        let count = 0;

        for (let boid of boids) {
            if (boid === this) {
                continue;
            }

            const visible = this.isInView(boid, perceptionRadius);
            if (visible) {
                steer.x += boid.velocity.x;
                steer.y += boid.velocity.y;
                count++;
            }
        }

        if (count > 0) {
            steer.x /= count;
            steer.y /= count;
            return this.steerTowards(steer.x, steer.y, 5, 0.08);
        }

        return steer;
    }

    cohesion(boids, perceptionRadius) {
        const steer = { x: 0, y: 0 };
        let count = 0;

        for (let boid of boids) {
            if (boid === this) {
                continue;
            }

            const visible = this.isInView(boid, perceptionRadius);
            if (visible) {
                steer.x += boid.position.x;
                steer.y += boid.position.y;
                count++;
            }
        }

        if (count > 0) {
            steer.x /= count;
            steer.y /= count;
            steer.x -= this.position.x;
            steer.y -= this.position.y;
            return this.steerTowards(steer.x, steer.y, 5, 0.06);
        }

        return steer;
    }

    display(ctx, showTrail) {
        // Draw trail
        if (showTrail && this.trail.length > 1) {
            ctx.strokeStyle = this.mode === 'birds'
                ? 'rgba(102, 200, 255, 0.3)'
                : 'rgba(100, 200, 150, 0.3)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) {
                ctx.lineTo(this.trail[i].x, this.trail[i].y);
            }
            ctx.stroke();
        }

        ctx.save();
        ctx.translate(this.position.x, this.position.y);
        ctx.rotate(this.angle);

        if (this.mode === 'birds') {
            this.drawBird(ctx);
        } else {
            this.drawFish(ctx);
        }

        ctx.restore();
    }

    drawBird(ctx) {
        const size = this.size;
        const flap = Math.sin(Date.now() * 0.012 + this.flapOffset) * 0.45;

        const gradient = ctx.createLinearGradient(-size, 0, size, 0);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
        gradient.addColorStop(0.6, 'rgba(210, 230, 255, 0.95)');
        gradient.addColorStop(1, 'rgba(160, 180, 220, 0.9)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(size * 1.2, 0);
        ctx.lineTo(-size * 0.8, -size * (0.35 + flap));
        ctx.lineTo(-size * 0.5, 0);
        ctx.lineTo(-size * 0.8, size * (0.35 + flap));
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-size * 0.2, 0);
        ctx.lineTo(-size * 0.9, -size * (0.25 + flap));
        ctx.moveTo(-size * 0.2, 0);
        ctx.lineTo(-size * 0.9, size * (0.25 + flap));
        ctx.stroke();
    }

    drawFish(ctx) {
        const size = 10;
        
        // Gradient for fish
        const gradient = ctx.createLinearGradient(-size, 0, size, 0);
        gradient.addColorStop(0, '#64D9FF');
        gradient.addColorStop(0.5, '#7FE5F3');
        gradient.addColorStop(1, '#64D9FF');
        
        // Fish body (ellipse)
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Tail
        ctx.fillStyle = 'rgba(127, 229, 243, 0.8)';
        ctx.beginPath();
        ctx.moveTo(-size - 2, -size * 0.4);
        ctx.lineTo(-size - 8, -size * 1.2);
        ctx.lineTo(-size - 8, size * 1.2);
        ctx.closePath();
        ctx.fill();

        // Eye
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(size * 0.4, -size * 0.15, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(size * 0.4, -size * 0.15, 1, 0, Math.PI * 2);
        ctx.fill();

        // Fin top
        ctx.fillStyle = 'rgba(100, 217, 255, 0.6)';
        ctx.beginPath();
        ctx.moveTo(-size * 0.3, -size * 0.5);
        ctx.lineTo(size * 0.3, -size * 0.7);
        ctx.lineTo(0, -size * 1.2);
        ctx.closePath();
        ctx.fill();

        // Bubble effect
        ctx.strokeStyle = 'rgba(127, 229, 243, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(size * 0.2, size * 0.3, 2, 0, Math.PI * 2);
        ctx.stroke();
    }

    keepInside(width, height) {
        const margin = 18;

        if (this.position.x < margin) {
            this.position.x = margin;
            this.velocity.x = Math.abs(this.velocity.x);
        } else if (this.position.x > width - margin) {
            this.position.x = width - margin;
            this.velocity.x = -Math.abs(this.velocity.x);
        }

        if (this.position.y < margin) {
            this.position.y = margin;
            this.velocity.y = Math.abs(this.velocity.y);
        } else if (this.position.y > height - margin) {
            this.position.y = height - margin;
            this.velocity.y = -Math.abs(this.velocity.y);
        }
    }

    wrapAround(width, height) {
        const margin = 50;
        if (this.position.x > width + margin) {
            this.position.x = -margin;
        }
        if (this.position.x < -margin) {
            this.position.x = width + margin;
        }
        if (this.position.y > height + margin) {
            this.position.y = -margin;
        }
        if (this.position.y < -margin) {
            this.position.y = height + margin;
        }
    }
}

class BoidSimulator {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.boids = [];
        this.mode = 'birds';
        this.params = {
            speed: 100,
            cohesion: 1,
            separation: 1,
            alignment: 1,
            perceptionRadius: 100,
            count: 50
        };
        this.showTrail = false;
        this.paused = false;
        this.frameCount = 0;
        this.lastFpsTime = Date.now();
        this.fps = 60;
        this.goal = { x: 0, y: 0 };
        this.goalVelocity = { x: 0.8, y: 0.2 };
        this.scatterPulse = 0;

        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        this.initBoids();
        this.setupControls();
        this.animate();
    }

    resizeCanvas() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        if (this.goal.x === 0 && this.goal.y === 0) {
            this.goal.x = this.canvas.width * 0.5;
            this.goal.y = this.canvas.height * 0.5;
        }
    }

    initBoids() {
        this.boids = [];
        for (let i = 0; i < this.params.count; i++) {
            const spread = Math.min(this.canvas.width, this.canvas.height) * 0.22;
            const x = this.canvas.width * 0.5 + (Math.random() - 0.5) * spread;
            const y = this.canvas.height * 0.5 + (Math.random() - 0.5) * spread;
            this.boids.push(new Boid(x, y, this.mode));
        }
    }

    setupControls() {
        // Mode buttons
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                this.mode = e.target.dataset.mode;
                this.boids.forEach(b => b.mode = this.mode);
            });
        });

        // Speed control
        document.getElementById('speed').addEventListener('input', (e) => {
            this.params.speed = parseInt(e.target.value);
            document.getElementById('speedValue').textContent = e.target.value;
        });

        // Count control
        document.getElementById('count').addEventListener('input', (e) => {
            this.params.count = parseInt(e.target.value);
            document.getElementById('countValue').textContent = e.target.value;
            this.adjustBoidCount();
        });

        // Cohesion control
        document.getElementById('cohesion').addEventListener('input', (e) => {
            this.params.cohesion = parseFloat(e.target.value);
            document.getElementById('cohesionValue').textContent = e.target.value;
        });

        // Separation control
        document.getElementById('separation').addEventListener('input', (e) => {
            this.params.separation = parseFloat(e.target.value);
            document.getElementById('separationValue').textContent = e.target.value;
        });

        // Alignment control
        document.getElementById('alignment').addEventListener('input', (e) => {
            this.params.alignment = parseFloat(e.target.value);
            document.getElementById('alignmentValue').textContent = e.target.value;
        });

        // Perception radius control
        document.getElementById('perceptionRadius').addEventListener('input', (e) => {
            this.params.perceptionRadius = parseInt(e.target.value);
            document.getElementById('perceptionValue').textContent = e.target.value;
        });

        // Trail control
        document.getElementById('trail').addEventListener('change', (e) => {
            this.showTrail = e.target.checked;
            document.getElementById('trailValue').textContent = e.target.checked ? 'on' : 'off';
        });

        // Reset button
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.initBoids();
        });

        // Pause button
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.paused = !this.paused;
            document.getElementById('pauseBtn').textContent = this.paused ? 'Reprendre' : 'Pause';
            document.getElementById('pauseBtn').style.background = this.paused
                ? 'rgba(255, 107, 157, 0.2)'
                : 'transparent';
        });
    }

    adjustBoidCount() {
        if (this.boids.length < this.params.count) {
            while (this.boids.length < this.params.count) {
                const anchor = this.boids.length > 0
                    ? this.boids[Math.floor(Math.random() * this.boids.length)]
                    : { position: { x: this.canvas.width * 0.5, y: this.canvas.height * 0.5 } };
                const spread = Math.min(this.canvas.width, this.canvas.height) * 0.12;
                const x = anchor.position.x + (Math.random() - 0.5) * spread;
                const y = anchor.position.y + (Math.random() - 0.5) * spread;
                this.boids.push(new Boid(x, y, this.mode));
            }
        } else if (this.boids.length > this.params.count) {
            this.boids.length = this.params.count;
        }
    }

    update() {
        if (!this.paused) {
            const centerX = this.canvas.width * 0.5;
            const centerY = this.canvas.height * 0.5;
            const toCenterX = centerX - this.goal.x;
            const toCenterY = centerY - this.goal.y;

            // Organic collective drift: slight random turns + gentle pull toward center.
            this.goalVelocity.x += (Math.random() - 0.5) * 0.08 + toCenterX * 0.0008;
            this.goalVelocity.y += (Math.random() - 0.5) * 0.08 + toCenterY * 0.0008;
            this.goalVelocity.x *= 0.985;
            this.goalVelocity.y *= 0.985;

            const gvMag = Math.sqrt(this.goalVelocity.x ** 2 + this.goalVelocity.y ** 2);
            const gvMax = 1.8;
            if (gvMag > gvMax) {
                this.goalVelocity.x = (this.goalVelocity.x / gvMag) * gvMax;
                this.goalVelocity.y = (this.goalVelocity.y / gvMag) * gvMax;
            }

            this.goal.x += this.goalVelocity.x;
            this.goal.y += this.goalVelocity.y;

            const margin = Math.min(this.canvas.width, this.canvas.height) * 0.15;
            if (this.goal.x < margin || this.goal.x > this.canvas.width - margin) {
                this.goalVelocity.x *= -0.7;
            }
            if (this.goal.y < margin || this.goal.y > this.canvas.height - margin) {
                this.goalVelocity.y *= -0.7;
            }
            this.goal.x = Math.max(margin, Math.min(this.canvas.width - margin, this.goal.x));
            this.goal.y = Math.max(margin, Math.min(this.canvas.height - margin, this.goal.y));

            // Non-periodic bursts: occasional expansion, then smooth relaxation.
            this.scatterPulse *= 0.986;
            if (Math.random() < 0.003) {
                this.scatterPulse = Math.min(1, this.scatterPulse + 0.6);
            }

            for (let boid of this.boids) {
                boid.update(this.boids, {
                    ...this.params,
                    width: this.canvas.width,
                    height: this.canvas.height,
                    goal: this.goal,
                    scatterPulse: this.scatterPulse
                });
                if (boid.mode === 'fish') {
                    boid.wrapAround(this.canvas.width, this.canvas.height);
                }
            }
        }
    }

    display() {
        // Clear canvas with fade effect
        this.ctx.fillStyle = 'rgba(26, 26, 46, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw perception radius visualization (optional - uncomment to show)
        // this.ctx.strokeStyle = 'rgba(102, 126, 234, 0.1)';
        // this.ctx.lineWidth = 1;
        // for (let i = 0; i < 3; i++) {
        //     this.ctx.beginPath();
        //     this.ctx.arc(this.boids[i].position.x, this.boids[i].position.y, this.params.perceptionRadius, 0, Math.PI * 2);
        //     this.ctx.stroke();
        // }

        // Draw boids
        for (let boid of this.boids) {
            boid.display(this.ctx, this.showTrail);
        }
    }

    updateStats() {
        const now = Date.now();
        this.frameCount++;
        if (now - this.lastFpsTime >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsTime = now;
            document.getElementById('fps').textContent = this.fps;
        }
        document.getElementById('activeCount').textContent = this.boids.length;
    }

    animate() {
        this.update();
        this.display();
        this.updateStats();
        requestAnimationFrame(() => this.animate());
    }
}

// Initialize simulator when page loads
window.addEventListener('DOMContentLoaded', () => {
    new BoidSimulator('canvas');
});
