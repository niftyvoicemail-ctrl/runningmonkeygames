// =====================================================
// CREEP DRAWING
// =====================================================

// --------------------------------
// CREEP01 SOLDIER
// --------------------------------

const SHOW_CREEP_MAP = false;

// hit point and crew readouts over each creep. debug only

const SHOW_CREEP_DEBUG = false;

// --------------------------------
// BASE SPRITES
// --------------------------------
// drawn centred on the player's base, BASE_DRAW_HEIGHT logical px tall
// (width follows each image's own shape). put the PNGs in assets/.

const BASE_SPRITE_DIR = "assets/";

const BASE_DRAW_HEIGHT = 64;

const BASE_SPRITES =
{
    balloon: "Balloon_base.png",
    crate: "Crate_base.png"
};

const baseImages = {};

for(const key in BASE_SPRITES)
{
    const img = new Image();

    img.src = BASE_SPRITE_DIR + BASE_SPRITES[key];

    baseImages[key] = img;
}

// end

// --------------------------------
// SPRITES
// --------------------------------
// every creep is a colour matrix, c.spriteMatrix: rows top to bottom,
// one palette index per cell, 0 = transparent. it is the same format
// the creep editor saves, so a creep drawn there looks the same here.

const SPRITE_FRONT_OFFSET = 0;

const spriteCanvasCache = new WeakMap();

function spriteSize(matrix)
{
    let w = 0;

    for(const row of matrix)
    {
        w = Math.max(w, row.length);
    }

    return { w: w, h: matrix.length };
}

function getSpriteCanvas(matrix)
{
    if(spriteCanvasCache.has(matrix))
    {
        return spriteCanvasCache.get(matrix);
    }

    const size = spriteSize(matrix);

    let made = null;

    if(
        size.w > 0 &&
        size.h > 0 &&
        typeof document !== "undefined"
    )
    {
        const off = document.createElement("canvas");

        off.width = size.w;

        off.height = size.h;

        const octx =
            off.getContext
                ? off.getContext("2d")
                : null;

        if(octx)
        {
            for(let y = 0; y < size.h; y++)
            {
                for(let x = 0; x < matrix[y].length; x++)
                {
                    const idx = matrix[y][x];

                    if(idx > 0 && SPRITE_PALETTE[idx])
                    {
                        octx.fillStyle = SPRITE_PALETTE[idx];

                        octx.fillRect(x, y, 1, 1);
                    }
                }
            }

            made = off;
        }
    }

    spriteCanvasCache.set(matrix, made);

    return made;
}

function drawCreepMatrix(c)
{
    const matrix = c.spriteMatrix;

    const size = spriteSize(matrix);

    ctx.save();

    ctx.translate(c.x, c.y);

    if(!c.noRotate)
    {
        ctx.rotate(c.angle + SPRITE_FRONT_OFFSET);
    }

    // the matrix is centred on the creep's position

    const ox = -size.w / 2;

    const oy = -size.h / 2;

    const cached = getSpriteCanvas(matrix);

    if(cached)
    {
        ctx.drawImage(cached, ox, oy);
    }
    else
    {
        for(let y = 0; y < size.h; y++)
        {
            for(let x = 0; x < matrix[y].length; x++)
            {
                const idx = matrix[y][x];

                if(idx > 0 && SPRITE_PALETTE[idx])
                {
                    ctx.fillStyle = SPRITE_PALETTE[idx];

                    ctx.fillRect(ox + x, oy + y, 1, 1);
                }
            }
        }
    }

    ctx.restore();
}

// no sprite (a missing sprite file, or a damaged custom creep):
// a small dot in the creep's own colour so it is still visible

function drawCreepDot(c)
{
    ctx.save();

    ctx.fillStyle = c.color || "white";

    ctx.fillRect(c.x - 1, c.y - 1, 2, 2);

    ctx.restore();
}

function drawCreep(c)
{
    if(c.spriteMatrix && c.spriteMatrix.length > 0)
    {
        drawCreepMatrix(c);
    }
    else
    {
        drawCreepDot(c);
    }
}

// end

// =====================================================
// MAIN DRAW
// =====================================================

function draw()
{
    ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
    );

// --------------------------------
// MAP
// --------------------------------

if(
    mapImage.complete &&
    mapImage.naturalWidth > 0
)
{
    if(!SHOW_CREEP_MAP)
    {
        const cover =
            getCoverMapping();

        ctx.drawImage(
            mapImage,
            cover.srcX,
            cover.srcY,
            cover.srcW,
            cover.srcH,
            0,
            0,
            canvas.width,
            canvas.height
        );
    }
    else
    {
        const rows =
            brightnessMap.length;

        const cols =
            brightnessMap[0].length;

        const cellWidth =
            canvas.width / cols;

        const cellHeight =
            canvas.height / rows;

        for(
            let gy = 0;
            gy < rows;
            gy++
        )
        {
            for(
                let gx = 0;
                gx < cols;
                gx++
            )
            {
                const screenX =
    gx * cellWidth;

const screenY =
    gy * cellHeight;

const brightness =
    Math.min(
        255,
        getBrightnessAt(
            screenX,
            screenY
        )
    );

                ctx.fillStyle =
                    "rgb(" +
                    brightness + "," +
                    brightness + "," +
                    brightness + ")";

                ctx.fillRect(
                    gx * cellWidth,
                    gy * cellHeight,
                    cellWidth + 1,
                    cellHeight + 1
                );
            }
        }
    }
}

// end

// --------------------------------
// PLAYER BASE
// --------------------------------

if(playerBase)
{
    // NEW: Force the balloon in Anti-Aircraft mode (GM03)
    let key = "crate";
    
    if (typeof ACTIVE_GAME_MODE !== "undefined" && ACTIVE_GAME_MODE === "gm03") {
        key = "balloon";
    } else if (playerBase.type && baseImages[playerBase.type]) {
        key = playerBase.type;
    }

    const img = baseImages[key];

    if(
        img &&
        img.complete &&
        img.naturalWidth > 0
    )
    {
        const h = BASE_DRAW_HEIGHT;

        const w =
            h * img.naturalWidth / img.naturalHeight;

        ctx.drawImage(
            img,
            playerBase.x - w / 2,
            playerBase.y - h / 2,
            w,
            h
        );
    }
    else
    {
        // image missing or still loading

        ctx.fillStyle = "gold";

        ctx.fillRect(
            playerBase.x - 6,
            playerBase.y - 6,
            12,
            12
        );
    }
}

// end

// end

    // --------------------------------
// DANGER MARKER
// --------------------------------

// visual marker removed

// end


    // --------------------------------
    // DRAW CREEPS
    // --------------------------------

    const counts = {};

    for(const c of creeps)
    {
        counts[c.name] =
            (counts[c.name] || 0) + 1;

        drawCreep(c);

        // ----------------------------
        // HP READOUT (debug)
        // ----------------------------
        // only for things that take more than
        // one hit - 1hp units die instantly so
        // there's nothing to track.

        if(SHOW_CREEP_DEBUG && c.maxHp > 1)
        {
            ctx.fillStyle = "white";

            ctx.font = "10px Arial";

            ctx.fillText(
                c.hp +
                "/" +
                c.maxHp,
                c.x + 6,
                c.y - 6
            );
        }

        // ----------------------------
        // CREW READOUT
        // ----------------------------
        // vehicles with an "ability: can spawn N
        // solders when damaged" line carry a crew
        // count (spawnOnDeath) that AP rounds
        // (bullet01) chip away at directly - see
        // ammoEffects.js's AP CREW KILL block. this
        // just makes that visible instead of only
        // showing up in console logs.

        if(SHOW_CREEP_DEBUG && c.maxSpawnOnDeath > 0)
        {
            ctx.fillStyle =
                c.spawnOnDeath > 0
                    ? "orange"
                    : "red";

            ctx.font = "10px Arial";

            const crewLabel =
                c.spawnOnDeath > 0
                    ? "Crew: " +
                      c.spawnOnDeath +
                      "/" +
                      c.maxSpawnOnDeath
                    : "DISABLED";

            ctx.fillText(
                crewLabel,
                c.x + 6,
                c.y + 14
            );
        }
    }
	
	if(waitingForBasePlacement)
{
    ctx.fillStyle =
        "white";

    ctx.font =
        "24px Arial";

    ctx.fillText(
        "Click to place your base",
        canvas.width / 2 - 120,
        40
    );
}

// end

    // --------------------------------
    // HUD
    // --------------------------------

// --------------------------------
// CROSSHAIR
// --------------------------------

if(
    typeof drawCrosshair ===
    "function"
)
{
    drawCrosshair();
}
}