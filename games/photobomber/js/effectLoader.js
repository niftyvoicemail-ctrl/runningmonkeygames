// =====================================================
// EFFECT FILE LOADER
// =====================================================

const EFFECT_FILE_PATH = "500-effects_file.txt";

let dustParticles = [];
let smokeParticles = [];
let flashExplosions = [];
let activeFires = [];

let effectTypes = {};
let effectTypesReady = false;

// Image assets
const imgFlashFrames = [];
const imgFireFrames = [];

fetch(EFFECT_FILE_PATH)
    .then(res => res.text())
    .then(text => {
        if (typeof parseEffectFile === "function") effectTypes = parseEffectFile(text);
        effectTypesReady = true;
        initWindSystem();
    })
    .catch(err => console.error("effects load failed", err));

function loadEffectImages() {
    for (let i = 1; i <= 3; i++) {
        const flash = new Image();
        flash.src = `assets/504-flash-frame-0${i}.png`;
        imgFlashFrames.push(flash);

        const fire = new Image();
        fire.src = `assets/502-fire-frame-0${i}.png`;
        imgFireFrames.push(fire);
    }
}
loadEffectImages();

// =====================================================
// CREATE EFFECTS
// =====================================================

const dustSpriteCache = {};

function getDustSprite(r, g, b) {
    r = Math.round(r * 0.7 / 32) * 32;
    g = Math.round(g * 0.65 / 32) * 32;
    b = Math.round(b * 0.6 / 32) * 32;

    const key = r + "," + g + "," + b;
    if (dustSpriteCache[key]) return dustSpriteCache[key];

    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g2 = c.getContext("2d");
    const gr = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${r},${g},${b},0.9)`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    g2.fillStyle = gr;
    g2.fillRect(0, 0, 64, 64);

    return (dustSpriteCache[key] = c);
}

const MAX_SMOKE = 120;
const MAX_DUST = 500;
const SMOKE_WIND_MULT = 10; 

function createDust(x, y, radius, color, lifeFrames) {
    if (dustParticles.length >= MAX_DUST) return;
    const count = Math.min(40, Math.max(8, Math.floor(radius * 0.6)));
    const life = lifeFrames || 300;

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * radius * 0.6;
        const px = x + Math.cos(angle) * dist;
        const py = y + Math.sin(angle) * dist;

        const c = (typeof getColorAt === "function" && getColorAt(px, py)) || { r: 150, g: 140, b: 120 };

        dustParticles.push({
            x: px,
            y: py,
            vx: Math.cos(angle) * Math.random() * 1.2,
            vy: Math.sin(angle) * Math.random() * 1.2,
            life: life,
            maxLife: life,
            size: radius * (0.25 + Math.random() * 0.25),
            sprite: getDustSprite(c.r, c.g, c.b)
        });
    }
}

let smokeSprite = null;

function getSmokeSprite() {
    if (smokeSprite) return smokeSprite;
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(200,200,200,0.8)");
    gr.addColorStop(1, "rgba(200,200,200,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return (smokeSprite = c);
}

function createSmoke(x, y, size) {
    if (smokeParticles.length >= MAX_SMOKE) return;

    const particleCount = Math.max(3, Math.min(8, Math.floor(size * 0.12)));
    for (let i = 0; i < particleCount; i++) {
        const life = 240 + Math.floor(Math.random() * 180); 
        smokeParticles.push({
            x: x + (Math.random() - 0.5) * size,
            y: y + (Math.random() - 0.5) * size,
            vx: (Math.random() - 0.5) * 1.2,
            vy: (Math.random() - 0.5) * 1.2 - 0.3,
            life: life,
            maxLife: life,
            size: Math.random() * 10 + 10,
            r: 200, g: 200, b: 200
        });
    }
}

function createFlash(x, y, size, timeSeconds) {
    flashExplosions.push({
        x: x, y: y,
        size: size * 2,
        frame: 0,
        timer: 0,
        maxTime: Math.max(2, (timeSeconds || 0.1) * 60)
    });
}

function createFire(x, y, burnFactor) {
    const grid = screenToGrid(x, y);

    const alreadyBurning = activeFires.some(af => af.gridX === grid.gridX && af.gridY === grid.gridY);
    if (alreadyBurning) return;

    activeFires.push({
        gridX: grid.gridX,
        gridY: grid.gridY,
        life: 600,
        maxLife: 600,
        frame: 0,
        timer: 0,
        spreadTimer: 0
    });
}

// =====================================================
// FIRE DAMAGE
// =====================================================

const FIRE_DAMAGE_RADIUS = 12;   
const FIRE_DAMAGE_PER_SEC = 1;

function damageCreepsAtFire(f) {
    if (typeof creeps === "undefined" || typeof gridToScreen !== "function") return;

    const pos = gridToScreen(f.gridX, f.gridY);

    for (const c of creeps) {
        if (Math.hypot(c.x - pos.x, c.y - pos.y) <= FIRE_DAMAGE_RADIUS) {
            c.hp -= FIRE_DAMAGE_PER_SEC;
        }
    }
}

function isFireNear(x, y, radius) {
    if (typeof gridToScreen !== "function") return false;

    const r = (radius || 0) + FIRE_DAMAGE_RADIUS;

    for (const f of activeFires) {
        const pos = gridToScreen(f.gridX, f.gridY);
        if (Math.hypot(x - pos.x, y - pos.y) <= r) return true;
    }

    return false;
}

// =====================================================
// UPDATE EFFECTS
// =====================================================

function updateEffects() {
    if (typeof updateWind === "function") updateWind();

    const windRad = typeof windDirection !== "undefined" ? (windDirection * Math.PI) / 180 : 0;
    const wSpeed = typeof windSpeed !== "undefined" ? windSpeed / 60 : 0;
    const windX = Math.cos(windRad) * wSpeed;
    const windY = Math.sin(windRad) * wSpeed;

    // --- GRID FIRE SPREAD ---
    for (let i = activeFires.length - 1; i >= 0; i--) {
        const f = activeFires[i];
        f.timer++;
        if (f.timer % 4 === 0) f.frame = (f.frame + 1) % 3;
        f.life--;
        f.spreadTimer++;

        f.damageTimer = (f.damageTimer || 0) + 1;
        if (f.damageTimer >= 60) {
            f.damageTimer = 0;
            damageCreepsAtFire(f);
        }

        if (typeof brightnessMap !== "undefined" && brightnessMap[f.gridY] && brightnessMap[f.gridY][f.gridX] !== undefined) {
            brightnessMap[f.gridY][f.gridX] = Math.max(20, brightnessMap[f.gridY][f.gridX] - 0.2);
        }

        if (f.spreadTimer >= 60) {
            f.spreadTimer = 0;

            if (activeFires.length < 150 && Math.random() < 0.5) {
                const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
                const dir = dirs[Math.floor(Math.random() * 4)];
                const nx = f.gridX + dir[0];
                const ny = f.gridY + dir[1];

                if (materialMap && materialMap[ny] && materialMap[ny][nx] !== undefined &&
                    !activeFires.some(af => af.gridX === nx && af.gridY === ny)) {

                    if (Math.random() < getMaterialBurnChance(materialMap[ny][nx])) {
                        activeFires.push({
                            gridX: nx, gridY: ny,
                            life: 600, maxLife: 600,
                            frame: 0, timer: 0, spreadTimer: 0
                        });
                    }
                }
            }
        }

        if (f.life <= 0) activeFires.splice(i, 1);
    }

    // --- BURNING VEHICLES (CREEP FIRE) ---
    if (typeof creeps !== "undefined") {
        for (let i = creeps.length - 1; i >= 0; i--) {
            const c = creeps[i];
            if (c.isBurning) {
                c.fireTimer = (c.fireTimer || 0) + 1;
                c.fireDamageTimer = (c.fireDamageTimer || 0) + 1;

                // Vehicle takes 1 damage per second
                if (c.fireDamageTimer >= 60) {
                    c.fireDamageTimer = 0;
                    c.hp -= 1;
                    createSmoke(c.x, c.y, 15); // Ominous smoke plume
                }

                // Stop burning after 5 seconds (300 frames)
                if (c.fireTimer > 300) {
                    c.isBurning = false;
                }
            }
        }
    }

    // Flash frames
    for (let i = flashExplosions.length - 1; i >= 0; i--) {
        const f = flashExplosions[i];
        f.timer++;
        if (f.timer % 3 === 0) f.frame++;
        if (f.timer >= f.maxTime || f.frame >= 3) flashExplosions.splice(i, 1);
    }

    // Dust
    for (let i = dustParticles.length - 1; i >= 0; i--) {
        const p = dustParticles[i];
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.x += p.vx + windX;
        p.y += p.vy + windY;
        p.life--;
        if (p.life <= 0) dustParticles.splice(i, 1);
    }

    // Smoke
    for (let i = smokeParticles.length - 1; i >= 0; i--) {
        const p = smokeParticles[i];
        p.vx *= 0.95;
        p.vy *= 0.95;
        p.x += p.vx + windX * SMOKE_WIND_MULT;
        p.y += p.vy + windY * SMOKE_WIND_MULT;
        p.life--;
        if (p.life <= 0) smokeParticles.splice(i, 1);
    }
}

// Helper
function getMaterialBurnChance(mat) {
    if (mat === "sky") return 0;
    if (mat === "water") return 0;
    if (mat === "metal") return 0.05;
    if (mat === "foliage") return 0.8;
    return 0.4;
}

// =====================================================
// DRAW EFFECTS
// =====================================================

function drawEffects() {
    // Flashes
    for (const f of flashExplosions) {
        const img = imgFlashFrames[f.frame];
        if (img && img.complete) {
            ctx.save();
            ctx.globalAlpha = 1.0 - (f.timer / f.maxTime);
            ctx.drawImage(img, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
            ctx.restore();
        }
    }

    // Grid Fires
    for (const f of activeFires) {
        const img = imgFireFrames[f.frame];
        if (img && img.complete) {
            const pos = gridToScreen(f.gridX, f.gridY);
            const size = 24;
            ctx.save();
            ctx.globalAlpha = Math.min(1, f.life / (f.maxLife * 0.2));
            ctx.drawImage(img, pos.x - size / 2, pos.y - size / 2, size, size);
            ctx.restore();
        }
    }

    // BURNING VEHICLES (Scaled to 75% of sprite size)
    if (typeof creeps !== "undefined") {
        for (const c of creeps) {
            if (c.isBurning) {
                const frame = Math.floor(performance.now() / 80) % 3;
                const img = imgFireFrames[frame];
                
                if (img && img.complete) {
                    // Calculate sprite size from the matrix
                    let matrixW = 4, matrixH = 4;
                    if (c.spriteMatrix && c.spriteMatrix.length > 0) {
                        matrixW = c.spriteMatrix[0].length;
                        matrixH = c.spriteMatrix.length;
                    }
                    
                    // 75% of the largest dimension, with a minimum size of 6px
                    const size = Math.max(6, Math.max(matrixW, matrixH) * 0.75);
                    
                    // Jitter slightly
                    const jitterX = (Math.random() - 0.5) * 2;
                    const jitterY = (Math.random() - 0.5) * 2;

                    ctx.save();
                    ctx.globalAlpha = 0.85;
                    ctx.drawImage(img, c.x - size / 2 + jitterX, c.y - size / 2 + jitterY, size, size);
                    ctx.restore();
                }
            }
        }
    }

    // Dust
    ctx.save();
    for (const p of dustParticles) {
        const t = p.life / p.maxLife;
        const s = p.size * (1 + (1 - t) * 0.8);
        ctx.globalAlpha = Math.min(0.35, t * 0.5);
        ctx.drawImage(p.sprite, p.x - s, p.y - s, s * 2, s * 2);
    }
    ctx.restore();

    // Smoke
    const sSprite = getSmokeSprite();
    ctx.save();
    for (const p of smokeParticles) {
        const t = p.life / p.maxLife;
        const s = p.size * (1 + (1 - t) * 1.2);
        ctx.globalAlpha = Math.min(0.18, t * 0.3);
        ctx.drawImage(sSprite, p.x - s, p.y - s, s * 2, s * 2);
    }
    ctx.restore();
}

// Wind functions
let windDirection = 0;
let windSpeed = 0;
let nextWindChange = performance.now();
function initWindSystem() { randomizeWind(); }
function randomizeWind() {
    windDirection = Math.random() * 360;
    windSpeed = Math.random() * 5;
    nextWindChange = performance.now() + Math.random() * 20000;
}
function updateWind() {
    if (performance.now() > nextWindChange) randomizeWind();
}