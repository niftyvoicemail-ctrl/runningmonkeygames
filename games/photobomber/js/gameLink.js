/*
==============================================================================
GAME LINK
==============================================================================

Connects the menu side (currentSave) to the gameplay side (mounts.js).
Runs once at the start of every run, from the startGameplay wrap in hud.js.

    save.upgrades      -> upgrade levels, per weapon and per ammo
    save.loadout       -> the clip queue on every barrel and bay
    save.customCreeps  -> the creeps made in the creep editor

LEVEL SCALE
------------------------------------------------------------------------------

The upgrade screen counts 1..5 with 1 = nothing bought. Gameplay counts
from 0, so game level = screen level - 1. Where an upgrade has fewer
real steps than the screen's five (machine gun barrels only go 1 -> 4,
for instance) the extra screen levels are simply capped.

    MG barrels      screen level = number of barrels
    bomb bays       screen level = number of bays

LOADOUT CODES
------------------------------------------------------------------------------

The loadout screen saves short codes. Bullets and shells share codes, so
the weapon decides which ammo a code means:

    AP     bullet01   shell01
    FRAG   bullet02   shell02
    FIRE   bullet03   shell03

    HE      bomb01
    THERMO  bomb02
    CLUSTER bomb03

A save with no loadout yet uses the loadout screen's own defaults
(all AP, all HE), not the mixed test loadout. The mixed test loadout
only appears when there is no save at all.

==============================================================================
*/

const LOADOUT_CODES =
{
    weapon01: { AP: "bullet01", FRAG: "bullet02", FIRE: "bullet03" },

    weapon02: { AP: "shell01", FRAG: "shell02", FIRE: "shell03" },

    weapon03: { HE: "bomb01", THERMO: "bomb02", CLUSTER: "bomb03" }
};

// what the loadout screen starts every slot as

const LOADOUT_DEFAULT_CODE =
{
    weapon01: "AP",
    weapon02: "AP",
    weapon03: "HE"
};

// [save key, weapon, upgrade slot]

const WEAPON_UPGRADE_KEYS =
[
    ["machineGunBarrels",   "weapon01", 1],
    ["machineGunMagazine",  "weapon01", 2],

    ["cannonBarrel",        "weapon02", 1],
    ["cannonMagazine",      "weapon02", 2],

    ["gravityBombSize",     "weapon03", 1],
    ["gravityBombBays",     "weapon03", 2]
];

const AMMO_UPGRADE_KEYS =
{
    armorPiercingBullets: "bullet01",
    fragmentationBullets: "bullet02",
    incendiaryBullets:    "bullet03",

    armorPiercingShells:  "shell01",
    fragmentationShells:  "shell02",
    incendiaryShells:     "shell03",

    highExplosiveBomb:    "bomb01",
    thermobaricBomb:      "bomb02",
    clusterBomb:          "bomb03"
};

// --------------------------------------------------------------------------
// HELPERS
// --------------------------------------------------------------------------

// screen level (1..5, may be missing on a fresh save) -> game level

function screenLevelToGame(value)
{
    const v =
        Number.isFinite(value)
            ? value
            : 1;

    return Math.max(0, v - 1);
}

// loadout codes -> ammo ids for one weapon. an unknown or empty code
// falls back to that weapon's default rather than leaving a dead slot

function loadoutCodesToIds(weaponId, codes)
{
    const table = LOADOUT_CODES[weaponId];

    const fallback = LOADOUT_DEFAULT_CODE[weaponId];

    const out = [];

    for (let i = 0; i < CLIP_SLOTS; i++)
    {
        const code =
            codes && codes[i]
                ? codes[i]
                : fallback;

        if (!table[code])
        {
            console.warn(
                "gameLink: unknown ammo code",
                code,
                "for",
                weaponId,
                "- using",
                fallback
            );
        }

        out.push(
            table[code] || table[fallback]
        );
    }

    return out;
}

// --------------------------------------------------------------------------
// CUSTOM CREEPS
// --------------------------------------------------------------------------
// the creep editor saves each creep as
//
//     { id, name, sprite, ability,
//       stats: { hp, energy, recovery, speed, fog, points,
//                spawnRate, spawnCount, width, height },
//       rules: { social, light, danger, navigation, energyUse } }
//
// and this turns one into the same shape creepLoader.js produces for a
// default creep, so the spawner, ai and drawing treat it like any other.
// the list goes in customCreepTypes, NOT creepTypes - the editor builds
// its own dropdown from creepTypes and would list every custom twice.
//
// not saved by the editor yet, so defaulted here:
//
//     gm01 / gm03    ground only (gm01). set creep.gm03 = true to
//                    make an air creep
//     spawn points   2

// abilities with an effect in the game today. the others are choosable
// in the editor but do nothing yet

const IMPLEMENTED_CREEP_ABILITIES =
[
    "NONE",
    "DIGGER (DEF)",
    "CREW INSIDE (DEF)"
];

// a positive number, or the fallback (the editor stores 0 for
// "not set")

function positiveOr(value, fallback)
{
    const n = Number(value);

    return Number.isFinite(n) && n > 0
        ? n
        : fallback;
}

// a rectangular matrix of valid palette indexes, or null if the saved
// sprite is missing or damaged (the creep then draws as a dot)

function normalizeSprite(matrix)
{
    if (!Array.isArray(matrix) || matrix.length === 0)
    {
        return null;
    }

    let width = 0;

    for (const row of matrix)
    {
        if (!Array.isArray(row))
        {
            return null;
        }

        width = Math.max(width, row.length);
    }

    if (width === 0)
    {
        return null;
    }

    return matrix.map(
        row =>
        {
            const out = [];

            for (let x = 0; x < width; x++)
            {
                const v = parseInt(row[x], 10);

                out.push(
                    Number.isFinite(v) &&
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

function buildCustomCreepType(creep, index)
{
    if (!creep || creep.id === undefined)
    {
        return null;
    }

    const s = creep.stats || {};

    const r = creep.rules || {};

    const sprite = normalizeSprite(creep.sprite);

    const gm01 = creep.gm01 !== undefined ? !!creep.gm01 : true;

    const gm03 = creep.gm03 !== undefined ? !!creep.gm03 : false;

    const airOnly = gm03 && !gm01;

    const ability = String(creep.ability || "NONE").toUpperCase();

    if (!IMPLEMENTED_CREEP_ABILITIES.includes(ability))
    {
        console.warn(
            "gameLink: custom creep",
            creep.name,
            "uses ability",
            ability,
            "- not implemented yet, it will do nothing"
        );
    }

    // the crew field. the editor stores 0 for a troop

    const crew = Math.max(0, parseInt(s.spawnCount, 10) || 0);

    return {
        key: "c_" + creep.id,

        // unique, and never one of creep01-10 (several systems key off
        // those)
        rawId: "custom_" + creep.id,

        name: creep.name || "CUSTOM",

        isCustom: true,

        hp: positiveOr(s.hp, 1),

        points: Math.max(0, Number(s.points) || 0),

        // pixels per second -> per frame, like the file parser does
        maxSpeed: Math.max(0, Number(s.speed) || 0) / 60,

        // the editor doesn't save this unless it was patched to;
        // 150 is the soldier's sight range
        FOW: positiveOr(s.fog, 150),

        // 0 means no limit, like a vehicle in the creep file
        energyMax: positiveOr(s.energy, Infinity),

        recovery: positiveOr(s.recovery, 1),

        // a rate of 0 would spawn one every frame
        spawnRateSeconds: positiveOr(s.spawnRate, 5),

        spawnPoints: positiveOr(s.spawnPoints, 2),

        // the matrix is the truth about size
        sizeW: sprite ? sprite[0].length : positiveOr(s.width, 1),

        sizeH: sprite ? sprite.length : positiveOr(s.height, 1),

        // 5 = neutral, used when a rule is missing
        CR1: positiveOr(r.social, 5),
        CR2: positiveOr(r.light, 5),
        CR3: positiveOr(r.danger, 5),
        CR4: positiveOr(r.navigation, 5),
        CR5: positiveOr(r.energyUse, 5),

        gm01: gm01,

        gm03: gm03,

        windAffected: airOnly,

        // crew inside: how many drop out when it is destroyed, and what
        // kind. no creep to share spawn points with
        spawnOnDeath: crew,

        spawnWithId: null,

        crewTypeId: airOnly ? "creep07" : "creep01",

        digger: ability === "DIGGER (DEF)",

        ability: ability,

        // the HUD list colours, picked from the end of the palette so they
        // rarely match a default creep's

        color:
            COLOR_PALETTE[
                (COLOR_PALETTE.length - 1 - (index % COLOR_PALETTE.length))
            ],

        spawnCounter: 0,

        spriteMatrix: sprite,

        noRotate: false
    };
}

// rebuilt at the start of every run, so a creep edited or added in the
// editor between runs is picked up without reloading the page

function buildCustomCreepTypes(save)
{
    if (typeof customCreepTypes === "undefined")
    {
        return 0;
    }

    const list =
        save && Array.isArray(save.customCreeps)
            ? save.customCreeps
            : [];

    customCreepTypes =
        list
            .map((c, i) => buildCustomCreepType(c, i))
            .filter(Boolean);

    return customCreepTypes.length;
}

// --------------------------------------------------------------------------
// APPLY
// --------------------------------------------------------------------------

function applyUpgradesFromSave(save)
{
    const up = (save && save.upgrades) || {};

    for (const [key, weaponId, slot] of WEAPON_UPGRADE_KEYS)
    {
        setUpgradeLevel(
            weaponId,
            slot,
            screenLevelToGame(up[key])
        );
    }

    for (const key in AMMO_UPGRADE_KEYS)
    {
        setAmmoUpgradeLevel(
            AMMO_UPGRADE_KEYS[key],
            screenLevelToGame(up[key])
        );
    }
}

function applyLoadoutFromSave(save)
{
    const lo = (save && save.loadout) || {};

    const mg = Array.isArray(lo.machineGun) ? lo.machineGun : [];

    const bombs = Array.isArray(lo.gravityBomb) ? lo.gravityBomb : [];

    for (let i = 0; i < 4; i++)
    {
        setMountClips(
            "MG-B" + (i + 1),
            loadoutCodesToIds("weapon01", mg[i])
        );

        setMountClips(
            "GB-B" + (i + 1),
            loadoutCodesToIds("weapon03", bombs[i])
        );
    }

    // the cannon is one barrel with four clip slots

    setMountClips(
        "CN-B1",
        loadoutCodesToIds("weapon02", lo.cannon)
    );
}

// returns true if a save was applied

function applySaveToGame(save)
{
    // custom creeps don't depend on the weapon data, so they go first

    const customCount = buildCustomCreepTypes(save);

    if (!save)
    {
        console.log(
            "gameLink: no save loaded - leaving the test loadout and upgrades as they are"
        );

        return false;
    }

    if (
        typeof ensureMounts !== "function" ||
        !ensureMounts()
    )
    {
        console.warn(
            "gameLink: weapon/ammo data not loaded yet - save not applied"
        );

        return false;
    }

    // the test buttons override ammo and levels for the session;
    // a real run starts from the save

    resetTestAmmo();

    applyUpgradesFromSave(save);

    applyLoadoutFromSave(save);

    refillAllMounts();

    console.log(
        "gameLink: applied save",
        save.playerName || "",
        {
            upgrades: save.upgrades,
            loadout: save.loadout,
            customCreeps: customCount
        }
    );

    return true;
}
