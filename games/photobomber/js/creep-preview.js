/*
==============================================================================
CREEP PREVIEW SYSTEM
==============================================================================
*/

const CreepPreview = {
    mapImage: new Image(),
    mapIndex: 0,
    mapFiles: [
        "sample images/map01.jpg",
        "sample images/map02.jpg",
        "sample images/map03.jpg"
    ],
    
    creep: null,
    
    init: function() {
        this.mapImage.src = this.mapFiles[this.mapIndex];
    },

    cycleMap: function() {
        this.mapIndex = (this.mapIndex + 1) % this.mapFiles.length;
        this.mapImage.src = this.mapFiles[this.mapIndex];
        if (this.creep) {
            // Reset creep to center when map changes
            this.creep.x = 1920 / 2;
            this.creep.y = 1080 / 2;
        }
    },

    // Takes the data from the editor and builds a mock creep
    setCreep: function(editorData) {
        this.creep = {
            x: 1920 / 2, // Start in the middle of a 1080p screen
            y: 1080 / 2,
            dx: 0,
            dy: 0,
            angle: 0,
            
            hp: parseInt(editorData.stats.hp) || 1,
            maxSpeed: (parseInt(editorData.stats.speed) || 3) / 60,
            FOW: parseInt(editorData.stats.fog) || 150,
            energyMax: editorData.stats.energy === "0" ? Infinity : parseInt(editorData.stats.energy) || 4,
            energyCurrent: editorData.stats.energy === "0" ? Infinity : parseInt(editorData.stats.energy) || 4,
            recovery: parseInt(editorData.stats.recovery) || 1,
            
            CR1: parseFloat(editorData.rules.social),
            CR2: parseFloat(editorData.rules.light),
            CR3: parseFloat(editorData.rules.danger),
            CR4: parseFloat(editorData.rules.navigation),
            CR5: parseFloat(editorData.rules.energyUse),
            
            dead: false,
            
            // Visuals
            spriteMatrix: editorData.sprite,
            width: editorData.stats.width,
            height: editorData.stats.height,
            color: "cyan"
        };
    },

    // Simplified movement logic based on update.js
    update: function() {
        if (!this.creep || !this.mapImage.complete) return;

        const c = this.creep;
        
        // Base Attraction (pull to center of map)
        const centerX = 1920 / 2;
        const centerY = 1080 / 2;
        const dx = centerX - c.x;
        const dy = centerY - c.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 0) {
            c.dx += (dx / dist) * 0.04;
            c.dy += (dy / dist) * 0.04;
        }

        // CR1 Social (We only have 1 creep, so just wander if social is high)
        const social = (c.CR1 - 5) / 4;
        if (social > 0) {
             c.dx += (Math.random() - 0.5) * social * 0.05;
             c.dy += (Math.random() - 0.5) * social * 0.05;
        }

        // CR2 Fear of Light
        // (Simplified: pull towards the top-left if afraid of light, bottom-right if seeking)
        const lightFear = (c.CR2 - 5) / 4;
        c.dx += lightFear * 0.02;
        c.dy += lightFear * 0.02;

        // CR4 Wander
        const wander = (c.CR4 - 1) / 8;
        c.dx += (Math.random() - 0.5) * wander * 0.08;
        c.dy += (Math.random() - 0.5) * wander * 0.08;

        // CR5 Energy Drive
        const energyDrive = (c.CR5 - 5) / 4;
        const movementMultiplier = 1 + (energyDrive * 0.15);
        c.dx *= movementMultiplier;
        c.dy *= movementMultiplier;

        // Speed limit
        const energyPercent = c.energyMax === Infinity ? 1 : c.energyCurrent / c.energyMax;
        const allowedSpeed = Math.max(0.2, c.maxSpeed * energyPercent);
        const speed = Math.hypot(c.dx, c.dy);

        if (speed > allowedSpeed) {
            c.dx = (c.dx / speed) * allowedSpeed;
            c.dy = (c.dy / speed) * allowedSpeed;
        }

        // Energy Use
        const actualSpeed = Math.hypot(c.dx, c.dy);
        if (c.energyMax !== Infinity) {
            c.energyCurrent -= (actualSpeed / c.maxSpeed) / 60;
            if (actualSpeed < 0.25) c.energyCurrent += c.recovery / 60;
            c.energyCurrent = Math.max(0, Math.min(c.energyMax, c.energyCurrent));
        }

        // Move
        c.x += c.dx;
        c.y += c.dy;

        // Rotation
        if (Math.hypot(c.dx, c.dy) > 0.05) {
            c.angle = Math.atan2(c.dy, c.dx);
        }

        // Edge Avoidance
        const edgeBuffer = 30;
        if (c.x < edgeBuffer) c.dx += (edgeBuffer - c.x) * 0.02;
        if (c.x > 1920 - edgeBuffer) c.dx -= (c.x - (1920 - edgeBuffer)) * 0.02;
        if (c.y < edgeBuffer) c.dy += (edgeBuffer - c.y) * 0.02;
        if (c.y > 1080 - edgeBuffer) c.dy -= (c.y - (1080 - edgeBuffer)) * 0.02;
        
        // Clamp
        c.x = Math.max(0, Math.min(1920, c.x));
        c.y = Math.max(0, Math.min(1080, c.y));
    },

    draw: function(ctx, px, py, pw, ph) {
        if (!this.mapImage.complete) return;

        // Save and clip to the preview box
        ctx.save();
        ctx.beginPath();
        ctx.rect(px, py, pw, ph);
        ctx.clip();

        // Draw dark background
        ctx.fillStyle = "#111";
        ctx.fillRect(px, py, pw, ph);

        if (this.creep) {
            // Camera math: center the creep in the preview box
            const camX = this.creep.x - (pw / 2);
            const camY = this.creep.y - (ph / 2);

            // 1. Draw Map (1:1 scale)
            ctx.drawImage(
                this.mapImage,
                0, 0, this.mapImage.width, this.mapImage.height, // Source
                px - camX, py - camY, this.mapImage.width, this.mapImage.height // Dest
            );

            // 2. Draw Creep
            const screenX = px + (pw / 2);
            const screenY = py + (ph / 2);

            if (this.creep.spriteMatrix && this.creep.spriteMatrix.length > 0) {
                ctx.save();
                ctx.translate(screenX, screenY);
                ctx.rotate(this.creep.angle + Math.PI / 2);

                const cols = this.creep.spriteMatrix[0].length;
                const rows = this.creep.spriteMatrix.length;

                const GAME_COLOR_PALETTE = [
                    "#00000000", "#00ff00", "#ff0000", "#00ffff", "#0000ff",
                    "#ffa500", "#8b4513", "#ffff00", "#ffd700", "#cd853f",
                    "#add8e6", "#c0c0c0", "#808080", "#ffffff", "#000000"
                ];

                for (let y = 0; y < rows; y++) {
                    for (let x = 0; x < cols; x++) {
                        const colorId = this.creep.spriteMatrix[y][x];
                        if (colorId > 0) {
                            ctx.fillStyle = GAME_COLOR_PALETTE[colorId];
                            // Scale up x4 so it's visible in the small preview
                            ctx.fillRect(
                                (x - (cols / 2)) * 4, 
                                (y - (rows / 2)) * 4, 
                                4, 4
                            );
                        }
                    }
                }
                ctx.restore();
            } else {
                // Fallback circle if no sprite
                ctx.fillStyle = "magenta";
                ctx.beginPath();
                ctx.arc(screenX, screenY, 4, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // 3. Swap Map Button Overlay
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(px + pw - 90, py + 10, 80, 30);
        ctx.strokeStyle = "#d8b46a";
        ctx.strokeRect(px + pw - 90, py + 10, 80, 30);
        
        ctx.fillStyle = "#d8c090";
        ctx.font = "14px Georgia";
        ctx.textAlign = "center";
        ctx.fillText("SWAP MAP", px + pw - 50, py + 30);

        ctx.restore();
    }
};

// Initialize the image loading
CreepPreview.init();