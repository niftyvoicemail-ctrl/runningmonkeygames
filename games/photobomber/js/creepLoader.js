// =====================================================
// CREEP FILE LOADER
// =====================================================

const CREEP_FILE_PATH =
    "200-creep_file.txt";

let creepTypes = [];
let creepTypesReady = false;

// custom creeps from the active save (built by gameLink.js at the start
// of a run). kept SEPARATE from creepTypes on purpose: creepTypes is the
// ten defaults and is what the creep editor builds its list from, so
// mixing customs into it would list every custom creep twice there and
// show the copies as read-only defaults.

let customCreepTypes = [];

// every type that can spawn in a run: the defaults plus the save's customs

function gameCreepTypes()
{
    return creepTypes.concat(customCreepTypes);
}

const CUSTOM_CREEP_FILE_PATH =
    "201-custom_creep_file.txt";

// --------------------------------
// SPRITE PALETTE
// --------------------------------
// colour index -> css colour for sprite matrices.
// 0 is transparent, 1-14 are colours. the creep editor paints with the
// same list (its own copy, colorPalette) - keep the two identical

const SPRITE_PALETTE =
[
    "#00000000", // 0: transparent
    "#00ff00",   // 1: lime
    "#ff0000",   // 2: red
    "#00ffff",   // 3: cyan
    "#0000ff",   // 4: blue
    "#ffa500",   // 5: orange
    "#8b4513",   // 6: saddle brown
    "#ffff00",   // 7: yellow
    "#ffd700",   // 8: gold
    "#cd853f",   // 9: peru
    "#add8e6",   // 10: light blue
    "#c0c0c0",   // 11: silver
    "#808080",   // 12: gray
    "#ffffff",   // 13: white
    "#000000"    // 14: black
];

// sprites that stay upright instead of turning to face their heading.
// the paratrooper is drawn canopy-up: turning it would swing the canopy
// round to the side

const SPRITE_NO_ROTATE =
[
    "creep07"
];

// --------------------------------
// GAME MODES
// --------------------------------
// GM2 retired - bomber (GM1) and
// anti-aircraft (GM3) only, so
// gravity always lines up with the
// viewing direction.

const GAME_MODES =
[
    "gm01",
    "gm03"
];

let gameModeIndex = 0;

let ACTIVE_GAME_MODE =
    GAME_MODES[0];

// --------------------------------
// MODE BUTTON
// --------------------------------

const gameModeBtn =
    document.getElementById(
        "gameModeBtn"
    );

gameModeBtn.addEventListener(
    "click",
    () =>
    {
        gameModeIndex =
            (gameModeIndex + 1) %
            GAME_MODES.length;

        ACTIVE_GAME_MODE =
            GAME_MODES[gameModeIndex];

        if(
            typeof refreshWeaponsForMode ===
            "function"
        )
        {
            refreshWeaponsForMode();
        }

        gameModeBtn.textContent =
            "Mode: " +
            ACTIVE_GAME_MODE.toUpperCase();

        creeps.length = 0;

        if(creepTypesReady)
        {
            for(const type of gameCreepTypes())
            {
                type.spawnCounter = 0;
            }
        }
    }
);

// --------------------------------
// LOAD FILE
// --------------------------------

// the sprites live in the custom creep file, so both files are read
// before the types are marked ready. a missing or broken sprite file
// isn't fatal - those creeps just draw as a dot

Promise.all(
[
    fetch(CREEP_FILE_PATH)
        .then(res => res.text()),

    fetch(CUSTOM_CREEP_FILE_PATH)
        .then(res => res.ok ? res.text() : "")
        .catch(() => "")
])
.then(([text, spriteText]) =>
{
    creepTypes =
        parseCreepFile(text);

    const sprites =
        parseDefaultSprites(spriteText);

    for(const type of creepTypes)
    {
        if(sprites[type.rawId])
        {
            type.spriteMatrix =
                sprites[type.rawId];
        }

        type.noRotate =
            SPRITE_NO_ROTATE.includes(type.rawId);
    }

    creepTypesReady = true;

    console.log(
        "loaded creep types:",
        creepTypes.length,
        creepTypes
    );
})
.catch(err =>
{
    console.error(
        "failed to load " +
        CREEP_FILE_PATH,
        err
    );
});

// --------------------------------
// DEFAULT SPRITE PARSER
// --------------------------------
// reads the "default creep sprites" section of 201-custom_creep_file.txt:
//
//     creep03: sprite
//     5;5
//     6;6
//
// one row per line, cells separated by ";", a blank line ends a sprite.
// returns { creep03: [[5,5],[6,6]], ... } with every row padded to the
// widest so the matrix is always rectangular

function parseDefaultSprites(text)
{
    const sprites = {};

    if(!text)
    {
        return sprites;
    }

    let inSection = false;
    let current = null;
    let rows = [];

    function flush()
    {
        if(current && rows.length > 0)
        {
            let width = 0;

            for(const row of rows)
            {
                width = Math.max(width, row.length);
            }

            sprites[current] =
                rows.map(
                    row =>
                    {
                        const out = [];

                        for(let x = 0; x < width; x++)
                        {
                            const v = row[x];

                            // out-of-range cells become transparent
                            out.push(
                                Number.isInteger(v) &&
                                v > 0 &&
                                v < SPRITE_PALETTE.length
                                    ? v
                                    : 0
                            );
                        }

                        return out;
                    }
                );
        }

        current = null;
        rows = [];
    }

    for(const raw of text.split(/\r?\n/))
    {
        const line = raw.trim();

        if(!inSection)
        {
            if(/^default creep sprites/i.test(line))
            {
                inSection = true;
            }

            continue;
        }

        const header =
            line.match(/^(creep\d+)\s*:\s*sprite\s*$/i);

        if(header)
        {
            flush();

            current = header[1].toLowerCase();

            continue;
        }

        if(/^-?\d+(\s*;\s*-?\d+)*$/.test(line))
        {
            if(current)
            {
                rows.push(
                    line.split(";").map(s => parseInt(s, 10))
                );
            }

            continue;
        }

        if(line === "")
        {
            flush();

            continue;
        }

        if(/^=+$/.test(line))
        {
            // the rule right after the section title is just
            // decoration; one after sprites have started ends it

            if(Object.keys(sprites).length === 0 && !current)
            {
                continue;
            }

            flush();

            break;
        }

        // any other text is the next section (abilities...)

        flush();

        break;
    }

    flush();

    return sprites;
}

// --------------------------------
// FIRST NUMBER
// --------------------------------

function firstNumber(
    str,
    fallback
)
{
    if(!str)
    {
        return fallback;
    }

    const match =
        str.match(
            /-?\d+(\.\d+)?/
        );

    return match
        ? parseFloat(match[0])
        : fallback;
}

// --------------------------------
// SIZE PARSER
// --------------------------------

function parseSize(
    str,
    fallbackW,
    fallbackH
)
{
    if(!str)
    {
        return {
            w: fallbackW,
            h: fallbackH
        };
    }

    const match =
        str.match(
            /(\d+(\.\d+)?)\s*x\s*(\d+(\.\d+)?)/i
        );

    if(!match)
    {
        return {
            w: fallbackW,
            h: fallbackH
        };
    }

    return {
        w: parseFloat(match[1]),
        h: parseFloat(match[3])
    };
}

// --------------------------------
// SHARED SPAWN POINTS PARSER
// --------------------------------

function parseSpawnWith(str)
{
    if(!str)
    {
        return null;
    }

    const match =
        str.match(
            /spawns?\s+(?:with|same\s+as)\s+(creep\d+)/i
        );

    return match
        ? match[1].toLowerCase()
        : null;
}

// --------------------------------
// COLORS
// --------------------------------

const COLOR_PALETTE =
[
    "red",
    "cyan",
    "lime",
    "yellow",
    "magenta",
    "orange",
    "dodgerblue",
    "white",
    "hotpink",
    "lightgreen"
];

// --------------------------------
// CREEP FILE PARSER
// --------------------------------

function parseCreepFile(text)
{
    const lines =
        text.split(/\r?\n/);

    const types = [];

    let current = null;

    let inCreepSection = false;

    for(const rawLine of lines)
    {
        const line = rawLine.trim();

        if(line === "")
        {
            continue;
        }

        if(/^=+$/.test(line))
        {
            continue;
        }

        if(/^CREEP_TYPES/i.test(line))
        {
            inCreepSection = true;
            continue;
        }

        if(/^GAME MODES/i.test(line))
        {
            inCreepSection = false;
            continue;
        }

        if(!inCreepSection)
        {
            continue;
        }

        const header =
            line.match(
                /^creep(\d+)\s*:\s*(.+)$/i
            );

        if(header)
        {
            if(current)
            {
                types.push(current);
            }

            current =
            {
                index: types.length,

                rawId:
                    "creep" + header[1],

                name:
                    header[2].trim(),

                fields: {}
            };

            continue;
        }

        if(current)
        {
            const kv =
                line.match(
                    /^([A-Za-z0-9_-]+(?:\s+[A-Za-z0-9_-]+)*?)\s*:\s*(.+)$/
                );

            if(kv)
            {
                const key =
                    kv[1].trim().toLowerCase();

                const value =
                    kv[2].trim();

                // Handle multiple ability lines (like the airships)
                if (key === "ability" && current.fields[key]) {
                    current.fields[key] += " | " + value;
                } else {
                    current.fields[key] = value;
                }
            }
        }
    }

    if(current)
    {
        types.push(current);
    }

    return types.map(
        (t, i) =>
        {
            const f = t.fields;

            const size =
                parseSize(f["size"], 2, 1);

            const maxSpeed =
                firstNumber(f["max speed"], 3);

            const energyMax =
                f["energy"] !== undefined
                    ? firstNumber(f["energy"], 8)
                    : Infinity;

            const gm01Flag =
                /^yes/i.test(f["gm01"] || "");

            const gm03Flag =
                /^yes/i.test(f["gm03"] || "");

            // Extract the new standardized fields
            const abilityStr = f["ability"] || "";
            const isVehicle = /vehicle/i.test(f["creep-type"] || "");
            const crewStr = f["vehicle"] || "0";
            const crewNum = parseInt(crewStr, 10) || 0;

            return {
                key: "t" + i,
                rawId: t.rawId,
                name: t.name,
                
                // New standard fields for the engine & editor
                creepType: isVehicle ? "vehicle" : "troop",
                crew: crewNum,
                ability: abilityStr,
                requiresProximity: /soft-target|proximity fuse can damage/i.test(abilityStr),
                isSoftTarget: !isVehicle,

                hp:
                    firstNumber(f["hp"], 1),

                points:
                    firstNumber(f["points"], 1),

                maxSpeed:
                    maxSpeed / 60,

                FOW:
                    firstNumber(
                        f["fog of war"],
                        150
                    ),

                energyMax: energyMax,

                recovery:
                    firstNumber(f["recovery"], 1),

                spawnRateSeconds:
                    firstNumber(f["spawn rate"], 5),

                spawnPoints:
                    firstNumber(f["spawn points"], 1),

                sizeW: size.w,

                sizeH: size.h,

                CR1:
                    firstNumber(f["cr1"], 2),

                CR2:
                    firstNumber(f["cr2"], 2),

                CR3:
                    firstNumber(f["cr3"], 2),

                CR4:
                    firstNumber(f["cr4"], 2),

                CR5:
                    firstNumber(f["cr5"], 2),

                gm01: gm01Flag,

                gm03: gm03Flag,

                windAffected:
                    gm03Flag && !gm01Flag,

                // Use the crew count for the spawn on death logic
                spawnOnDeath: crewNum,

                spawnWithId:
                    parseSpawnWith(abilityStr),

                color:
                    COLOR_PALETTE[i % COLOR_PALETTE.length],

                spawnCounter: 0
            };
        }
    );
}