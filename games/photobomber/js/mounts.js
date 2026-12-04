/*
==============================================================================
MOUNTS
==============================================================================

Every gun barrel and bomb bay is a "mount" with its own state.

    MG barrel 1-4      weapon01
    Cannon             weapon02   (one barrel)
    Bomb bay 1-4       weapon03

That is the 9 the HUD has to show.

EACH MOUNT TRACKS
------------------------------------------------------------------------------

    clips[4]       ammo id per clip slot (what the loadout screen edits)
    clipIndex      which clip is loaded right now
    rounds         rounds left in the loaded clip
    cooldown       frames until the next shot is allowed
    reloadTimer    frames left in a reload (0 = not reloading)

CLIPS
------------------------------------------------------------------------------

A slot is a FULL CLIP of one ammo type, not a single round.
When a clip empties the mount reloads, then loads the next slot.
After slot 4 it wraps to slot 1.

INFINITE MAGAZINES
------------------------------------------------------------------------------

A clip that never empties never reloads, so the queue would never
advance. Instead: stop firing for half a second, fire again, and
the mount rolls to its next clip's ammo. No swap key.

BOMB BAYS
------------------------------------------------------------------------------

A bay holds one bomb. Its "reload" IS the 30 second wait, so the
HUD bar needs no special case.

UPGRADES USED HERE
------------------------------------------------------------------------------

    machine gun   upgrade01 = barrels 1-4     upgrade02 = magazine
    cannon        upgrade01 = barrel size     upgrade02 = magazine
    bomb          upgrade01 = bomb size       upgrade02 = bay count

Barrels, bays and magazine size are applied. Cannon barrel size
and bomb size are stored but NOT applied to damage yet.

==============================================================================
*/

// --------------------------------------------------------------------------
// TUNING / DATA
// --------------------------------------------------------------------------

const CLIP_SLOTS = 4;

// half a second without firing before an infinite-magazine mount
// rolls to its next clip

const AMMO_CYCLE_GAP_FRAMES = 30;

const MOUNT_DEFS =
[
    { weaponId: "weapon01", prefix: "MG", name: "MG",     count: 4 },
    { weaponId: "weapon02", prefix: "CN", name: "CANNON", count: 1 },
    { weaponId: "weapon03", prefix: "GB", name: "BAY",    count: 4 }
];

// from the upgrade02 lines in 300-weapon_file.txt
// (those lines are free text, so the numbers live here)

const MAGAZINE_SIZES =
{
    weapon01: [50, 100, 150, Infinity],
    weapon02: [5, 10, 15, Infinity]
};

// highest level per upgrade slot, [upgrade01, upgrade02]

const UPGRADE_MAX =
{
    weapon01: [3, 3],
    weapon02: [4, 3],
    weapon03: [4, 3]
};

// until the loadout screen is linked, each mount starts with a
// mixed queue so cycling and the next-ammo display can be tested.
// bomb03 (cluster) is left out - its release-100-shells ability
// isn't built, so it would just be a dud

const DEFAULT_CLIPS =
{
    weapon01:
    [
        ["bullet01", "bullet02", "bullet03", "bullet02"],
        ["bullet02", "bullet01", "bullet02", "bullet03"],
        ["bullet03", "bullet02", "bullet01", "bullet02"],
        ["bullet02", "bullet03", "bullet02", "bullet01"]
    ],

    weapon02:
    [
        ["shell01", "shell02", "shell03", "shell01"]
    ],

    weapon03:
    [
        ["bomb01", "bomb02", "bomb01", "bomb02"],
        ["bomb02", "bomb01", "bomb02", "bomb01"],
        ["bomb01", "bomb02", "bomb01", "bomb02"],
        ["bomb02", "bomb01", "bomb02", "bomb01"]
    ]
};

// short labels for the readout until icons exist

const AMMO_SHORT_NAMES =
{
    bullet01: "AP",
    bullet02: "FRAG",
    bullet03: "INC",
    shell01:  "AP",
    shell02:  "FRAG",
    shell03:  "INC",
    bomb01:   "HE",
    bomb02:   "THERMO",
    bomb03:   "CLUSTER"
};

// --------------------------------------------------------------------------
// STATE
// --------------------------------------------------------------------------

// per-weapon upgrade levels, [upgrade01, upgrade02].
// stored per weapon on purpose: the old test buttons reset the
// levels whenever you switched weapons, which would have dropped
// the machine gun back to one barrel while the cannon was selected

const upgradeLevels =
{
    weapon01: [0, 0],
    weapon02: [0, 0],
    weapon03: [0, 0]
};

let mounts = [];

let mountsReady = false;

// the temporary canvas readout. hud.js turns this off because the
// side panels replace it

let showMountsDebug = true;

// true once the mounts have been refilled for the current
// base-placement phase, so the refill only happens once per run

let mountsFresh = false;

// 0 = mixed default loadout, 1..n = every clip set to that ammo

const testAmmoIndex =
{
    weapon01: 0,
    weapon02: 0,
    weapon03: 0
};

// --------------------------------------------------------------------------
// UPGRADE LEVELS
// --------------------------------------------------------------------------

function getUpgradeLevel(weaponId, slot)
{
    const a = upgradeLevels[weaponId];

    return a ? a[slot - 1] : 0;
}

function getUpgradeMax(weaponId, slot)
{
    const a = UPGRADE_MAX[weaponId];

    return a ? a[slot - 1] : 0;
}

function setUpgradeLevel(weaponId, slot, level)
{
    const a = upgradeLevels[weaponId];

    if (!a)
    {
        return 0;
    }

    a[slot - 1] =
        Math.max(
            0,
            Math.min(
                getUpgradeMax(weaponId, slot),
                level
            )
        );

    if (mountsReady)
    {
        refreshMounts();
    }

    return a[slot - 1];
}

// next level, wrapping back to 0 past the max.
// this is what the test buttons call

function bumpUpgrade(weaponId, slot)
{
    const max = getUpgradeMax(weaponId, slot);

    const next =
        (getUpgradeLevel(weaponId, slot) + 1) %
        (max + 1);

    return setUpgradeLevel(weaponId, slot, next);
}

// weaponLoader.js's weaponUpgrade01/02 globals mirror
// whichever weapon is selected

function syncUpgradeGlobals()
{
    if (typeof currentWeaponId === "undefined" || !currentWeaponId)
    {
        return;
    }

    weaponUpgrade01 = getUpgradeLevel(currentWeaponId, 1);
    weaponUpgrade02 = getUpgradeLevel(currentWeaponId, 2);
}

// --------------------------------------------------------------------------
// DATA-FILE TIMING
// --------------------------------------------------------------------------
// "10 rounds/second per barrel" and "1 round every 2 seconds per
// barrel" are free text, so they're parsed here rather than
// hardcoded - editing 300-weapon_file.txt changes the cadence

function parseIntervalFrames(text, fallback)
{
    if (!text)
    {
        return fallback;
    }

    let m = text.match(/every\s+(\d+(?:\.\d+)?)\s*second/i);

    if (m)
    {
        return Math.max(1, Math.round(parseFloat(m[1]) * 60));
    }

    m = text.match(/(\d+(?:\.\d+)?)\s*rounds?\s*\/\s*second/i);

    if (m && parseFloat(m[1]) > 0)
    {
        return Math.max(1, Math.round(60 / parseFloat(m[1])));
    }

    return fallback;
}

function mountWeapon(m)
{
    return typeof getWeaponType === "function"
        ? getWeaponType(m.weaponId)
        : null;
}

// frames between shots

function shotIntervalFrames(m)
{
    // a bay's wait is its reload, not a shot interval

    if (m.weaponId === "weapon03")
    {
        return 0;
    }

    const w = mountWeapon(m);

    return parseIntervalFrames(
        w ? w.fireRateText : "",
        m.weaponId === "weapon01" ? 6 : 120
    );
}

// frames spent reloading

function reloadFrames(m)
{
    const w = mountWeapon(m);

    if (m.weaponId === "weapon03")
    {
        return parseIntervalFrames(
            w ? w.fireRateText : "",
            1800
        );
    }

    const seconds =
        w && w.reload > 0
            ? w.reload
            : 0.5;

    return Math.max(1, Math.round(seconds * 60));
}

// --------------------------------------------------------------------------
// MOUNT CAPACITY
// --------------------------------------------------------------------------

function mountActive(m)
{
    if (m.weaponId === "weapon01")
    {
        return m.index < getUpgradeLevel("weapon01", 1) + 1;
    }

    if (m.weaponId === "weapon03")
    {
        return m.index < getUpgradeLevel("weapon03", 2) + 1;
    }

    return m.index === 0;
}

function mountClipSize(m)
{
    const table = MAGAZINE_SIZES[m.weaponId];

    if (!table)
    {
        return 1;
    }

    const lvl =
        Math.min(
            getUpgradeLevel(m.weaponId, 2),
            table.length - 1
        );

    return table[lvl];
}

function defaultClips(weaponId, index)
{
    const rows = DEFAULT_CLIPS[weaponId] || [[]];

    return rows[index % rows.length].slice();
}

// --------------------------------------------------------------------------
// CLIP QUEUE
// --------------------------------------------------------------------------

// next non-empty slot after `from`, wrapping.
// returns `from` if nothing else is loaded

function nextClipIndex(m, from)
{
    const start = from === undefined ? m.clipIndex : from;

    for (let step = 1; step <= CLIP_SLOTS; step++)
    {
        const idx = (start + step) % CLIP_SLOTS;

        if (m.clips[idx])
        {
            return idx;
        }
    }

    return start;
}

function firstClipIndex(m)
{
    for (let i = 0; i < CLIP_SLOTS; i++)
    {
        if (m.clips[i])
        {
            return i;
        }
    }

    return 0;
}

// --------------------------------------------------------------------------
// BUILD / REFRESH
// --------------------------------------------------------------------------

function buildMounts()
{
    mounts = [];

    for (const def of MOUNT_DEFS)
    {
        for (let i = 0; i < def.count; i++)
        {
            mounts.push(
            {
                id: def.prefix + "-B" + (i + 1),

                label:
                    def.count > 1
                        ? def.name + " " + (i + 1)
                        : def.name,

                weaponId: def.weaponId,

                index: i,

                clips: defaultClips(def.weaponId, i),

                clipIndex: 0,

                rounds: 0,

                clipSize: 0,

                cooldown: 0,

                reloadTimer: 0,

                reloadTotal: 0,

                // frames since this mount last fired

                idleFrames: 0,

                // an infinite clip only rolls to its next
                // ammo after a pause that FOLLOWS a shot,
                // never before the first shot of a run

                hasFired: false,

                active: false,

                warned: false
            });
        }
    }

    refreshMounts();

    refillAllMounts();

    mountsReady = true;
}

// re-reads upgrade levels. a mount that just unlocked, or whose
// magazine size changed, starts full

function refreshMounts()
{
    for (const m of mounts)
    {
        const wasActive = m.active;

        m.active = mountActive(m);

        const size = mountClipSize(m);

        if (size !== m.clipSize || (m.active && !wasActive))
        {
            m.clipSize = size;

            m.rounds = size;

            m.reloadTimer = 0;

            m.cooldown = 0;
        }
    }
}

// everything full, first clip loaded, timers cleared

function refillAllMounts()
{
    for (const m of mounts)
    {
        m.clipIndex = firstClipIndex(m);

        m.rounds = m.clipSize;

        m.cooldown = 0;

        m.reloadTimer = 0;

        m.reloadTotal = 0;

        m.idleFrames = 0;

        m.hasFired = false;
    }
}

// --------------------------------------------------------------------------
// LOADOUT API
// --------------------------------------------------------------------------
// this is what screen-loadout.js will call once it's linked.
// clips = up to CLIP_SLOTS ammo ids, "" or null for an empty slot

function setMountClips(mountId, clips)
{
    const m = mounts.find(x => x.id === mountId);

    if (!m)
    {
        return false;
    }

    m.clips = [];

    for (let i = 0; i < CLIP_SLOTS; i++)
    {
        m.clips.push(
            clips && clips[i]
                ? clips[i]
                : ""
        );
    }

    m.clipIndex = firstClipIndex(m);

    return true;
}

// --------------------------------------------------------------------------
// TEST AMMO (the Ammo button)
// --------------------------------------------------------------------------
// the loadout screen will own ammo choice. until it's linked, the
// Ammo button cycles: mixed default -> every clip = ammo A -> B ...

function cycleTestAmmo(weaponId)
{
    const w =
        typeof getWeaponType === "function"
            ? getWeaponType(weaponId)
            : null;

    if (!w || !testAmmoIndex.hasOwnProperty(weaponId))
    {
        return;
    }

    testAmmoIndex[weaponId] =
        (testAmmoIndex[weaponId] + 1) %
        (w.ammoTypes.length + 1);

    applyTestAmmo(weaponId);
}

function applyTestAmmo(weaponId)
{
    const w = getWeaponType(weaponId);

    const idx = testAmmoIndex[weaponId];

    for (const m of mounts)
    {
        if (m.weaponId !== weaponId)
        {
            continue;
        }

        if (idx === 0)
        {
            m.clips = defaultClips(weaponId, m.index);
        }
        else
        {
            const id = w.ammoTypes[idx - 1];

            m.clips = [];

            for (let i = 0; i < CLIP_SLOTS; i++)
            {
                m.clips.push(id);
            }
        }

        m.clipIndex = 0;

        m.rounds = m.clipSize;

        m.reloadTimer = 0;

        m.hasFired = false;
    }
}

function getTestAmmoLabel(weaponId)
{
    const idx = testAmmoIndex[weaponId];

    if (!idx)
    {
        return "mixed loadout";
    }

    const w = getWeaponType(weaponId);

    const ammo =
        w && typeof getAmmoType === "function"
            ? getAmmoType(w.ammoTypes[idx - 1])
            : null;

    return "all " + (ammo ? ammo.name : "?");
}

// --------------------------------------------------------------------------
// FIRING
// --------------------------------------------------------------------------

function mountReady(m)
{
    return (
        m.active &&
        m.reloadTimer <= 0 &&
        m.cooldown <= 0 &&
        m.rounds > 0
    );
}

function activeMountsOf(weaponId)
{
    return mounts.filter(
        m => m.weaponId === weaponId && m.active
    );
}

function startReload(m)
{
    const frames = reloadFrames(m);

    m.reloadTimer = frames;

    m.reloadTotal = frames;

    playMountReloadSound(m);
}

function finishReload(m)
{
    m.clipIndex = nextClipIndex(m);

    m.rounds = m.clipSize;

    m.reloadTimer = 0;
}

function playMountReloadSound(m)
{
    const w = mountWeapon(m);

    if (!w || !w.reloadSound)
    {
        return;
    }

    // a small stagger so four barrels reloading on the same
    // frame don't stack into one loud sound

    setTimeout(
        () =>
        {
            const sound =
                new Audio(
                    "assets/" + w.reloadSound
                );

            sound.volume =
                Math.max(0, Math.min(1, w.reloadVolume));

            sound.play().catch(
                err =>
                {
                    console.error("reload sound error", err);
                }
            );
        },

        m.index * 120
    );
}

function fireMount(m, x, y)
{
    // infinite clip: a pause since the last shot rolls to the
    // next clip's ammo

    if (
        m.clipSize === Infinity &&
        m.hasFired &&
        m.idleFrames >= AMMO_CYCLE_GAP_FRAMES
    )
    {
        m.clipIndex = nextClipIndex(m);
    }

    const ammoId = m.clips[m.clipIndex];

    const ammo =
        ammoId && typeof getAmmoType === "function"
            ? getAmmoType(ammoId)
            : null;

    if (!ammo)
    {
        if (!m.warned)
        {
            console.warn(
                "mount",
                m.id,
                "has no usable ammo in slot",
                m.clipIndex,
                ammoId
            );

            m.warned = true;
        }

        return false;
    }

    // the ammo as upgraded by the save: ammo level, plus barrel or
    // bomb size for the cannon and bombs

    scheduleAmmoImpact(
        buildUpgradedAmmo(ammo, m.weaponId),
        x,
        y
    );

    if (typeof playWeaponSound === "function")
    {
        playWeaponSound(mountWeapon(m));
    }

    if (typeof pendingHitAmmoId !== "undefined")
    {
        pendingHitAmmoId = ammo.id;
    }

    m.hasFired = true;

    m.idleFrames = 0;

    m.cooldown = shotIntervalFrames(m);

    m.rounds--;

    if (m.rounds <= 0)
    {
        startReload(m);
    }

    // length of this shot's busy period for the HUD bar. reload and
    // cooldown run side by side, so the mount is ready again when the
    // longer of the two is done. with no reload (infinite magazine)
    // that is just the cooldown

    m.busyTotal = Math.max(m.cooldown, m.reloadTimer);

    return true;
}

// --------------------------------------------------------------------------
// ENSURE / RESET
// --------------------------------------------------------------------------

// builds the mounts as soon as the weapon and ammo files have loaded.
// gameLink.js calls this at the start of a run, which can come before
// the first frame has run updateMounts

function ensureMounts()
{
    if (
        !mountsReady &&
        typeof weaponTypesReady !== "undefined" &&
        weaponTypesReady &&
        typeof ammoTypesReady !== "undefined" &&
        ammoTypesReady
    )
    {
        buildMounts();
    }

    return mountsReady;
}

// the Ammo test button's override. cleared when a real save is applied

function resetTestAmmo()
{
    for (const id in testAmmoIndex)
    {
        testAmmoIndex[id] = 0;
    }
}

// --------------------------------------------------------------------------
// UPGRADED AMMO
// --------------------------------------------------------------------------
// two sources of upgrade, both applied to a copy of the ammo entry at
// the moment of firing:
//
//   ammo upgrade   per ammo type, level 0..3  ->  x1, x2, x3, x4
//                  (the "2(X) 3(X) 4(X)" in 400-ammo_file.txt)
//   size upgrade   cannon barrel / bomb size, level 0..4 -> +0 +10 +20 +30 +50%
//
// WHAT EACH AMMO'S UPGRADE TOUCHES comes from its upgrade01 text.
// retuning is a matter of editing the two tables below.

const AMMO_UPGRADE_MAX = 3;

const WEAPON_SIZE_PCT = [0, 0.10, 0.20, 0.30, 0.50];

const AMMO_UPGRADE_EFFECTS =
{
    // "more damage and crew killed"
    bullet01: ["damage", "crew"],
    shell01:  ["damage", "crew"],

    // "bigger splash and bigger hole" (the hole itself isn't built yet)
    bullet02: ["splash"],
    shell02:  ["splash"],

    // "bigger splash and higher % chance to start fire"
    bullet03: ["splash", "fire"],
    shell03:  ["splash", "fire"],

    // "more damage and higher chance to kill crew"
    bomb01:   ["damage", "crewChance"],

    // "bigger splash and higher chance to kill solders in shelter"
    bomb02:   ["splash", "shelter"],

    // "bigger splash and more shells"
    bomb03:   ["splash", "shells"]
};

// ammo id -> level 0..3

const ammoUpgradeLevels = {};

const upgradedAmmoCache = new Map();

function getAmmoUpgradeLevel(ammoId)
{
    return ammoUpgradeLevels[ammoId] || 0;
}

function setAmmoUpgradeLevel(ammoId, level)
{
    ammoUpgradeLevels[ammoId] =
        Math.max(0, Math.min(AMMO_UPGRADE_MAX, level));
}

function scaleSplash(a, m)
{
    a.damageSize *= m;

    a.splashRadius *= m;

    // the dust and flash grow with the blast they belong to

    a.dustSize *= m;

    a.flashSize *= m;
}

// weaponId is the weapon the shot came from. pass null for something
// that isn't fired by a weapon at all - shells released by a cluster
// bomb get their ammo upgrades but not the cannon's barrel size

function buildUpgradedAmmo(ammo, weaponId)
{
    const aLvl = getAmmoUpgradeLevel(ammo.id);

    let sizePct = 0;

    if (weaponId === "weapon02" || weaponId === "weapon03")
    {
        sizePct =
            WEAPON_SIZE_PCT[
                Math.min(
                    getUpgradeLevel(weaponId, 1),
                    WEAPON_SIZE_PCT.length - 1
                )
            ];
    }

    if (aLvl === 0 && sizePct === 0)
    {
        return ammo;
    }

    const key =
        ammo.id + "|" + weaponId + "|" + aLvl + "|" + sizePct;

    if (upgradedAmmoCache.has(key))
    {
        return upgradedAmmoCache.get(key);
    }

    const a = Object.assign({}, ammo);

    const fx = AMMO_UPGRADE_EFFECTS[ammo.id] || [];

    const mult = 1 + aLvl;

    // barrel / bomb size

    if (sizePct > 0)
    {
        a.damageHit *= 1 + sizePct;

        // "faster ammo" - the shell lands sooner
        if (weaponId === "weapon02")
        {
            a.damageDelay /= 1 + sizePct;
        }

        // "more damage & splash size"
        if (weaponId === "weapon03")
        {
            scaleSplash(a, 1 + sizePct);
        }
    }

    // ammo level

    if (fx.includes("damage"))
    {
        a.damageHit *= mult;
    }

    if (fx.includes("crew"))
    {
        a.crewKillCount *= mult;
    }

    if (fx.includes("splash"))
    {
        scaleSplash(a, mult);
    }

    if (fx.includes("fire"))
    {
        a.fireStartChance = Math.min(1, a.fireStartChance * mult);
    }

    if (fx.includes("crewChance"))
    {
        a.crewKillChance = Math.min(1, a.crewKillChance * mult);
    }

    if (fx.includes("shelter"))
    {
        a.shelterBypassChance = Math.min(1, a.shelterBypassChance * mult);
    }

    if (fx.includes("shells"))
    {
        a.releaseShells = Math.round(a.releaseShells * mult);
    }

    upgradedAmmoCache.set(key, a);

    return a;
}

// --------------------------------------------------------------------------
// UPDATE (called every frame from weapons.js updateWeaponFire)
// --------------------------------------------------------------------------

function updateMounts()
{
    if (!ensureMounts())
    {
        triggerEdge = false;

        return;
    }

    // menus, base placement and (later) pause don't fire or tick

    if (
        (typeof gameState !== "undefined" && gameState !== "game") ||
        (typeof gamePaused !== "undefined" && gamePaused)
    )
    {
        triggerEdge = false;

        return;
    }

    // a new run always starts with full, freshly loaded mounts

    if (
        typeof waitingForBasePlacement !== "undefined" &&
        waitingForBasePlacement
    )
    {
        if (!mountsFresh)
        {
            refillAllMounts();

            mountsFresh = true;
        }

        triggerEdge = false;

        return;
    }

    mountsFresh = false;

    // ----------------------------
    // TIMERS - every mount, even
    // when its weapon isn't selected
    // ----------------------------

    for (const m of mounts)
    {
        if (!m.active)
        {
            continue;
        }

        if (m.cooldown > 0)
        {
            m.cooldown--;
        }

        if (m.idleFrames < 1000000)
        {
            m.idleFrames++;
        }

        if (m.reloadTimer > 0)
        {
            m.reloadTimer--;

            if (m.reloadTimer <= 0)
            {
                finishReload(m);
            }
        }
    }

    // ----------------------------
    // FIRE - selected weapon only
    // ----------------------------

    if (typeof currentWeaponId !== "undefined" && currentWeaponId)
    {
        const group = activeMountsOf(currentWeaponId);

        // machine gun: hold to fire, every ready barrel fires

        if (currentWeaponId === "weapon01" && mouseDown)
        {
            for (const m of group)
            {
                if (mountReady(m))
                {
                    fireMount(
                        m,
                        mouseX + (Math.random() - 0.5) * 6,
                        mouseY + (Math.random() - 0.5) * 6
                    );
                }
            }
        }

        // cannon: one shot per press, or hold to fire once the
        // magazine is infinite (the weapon file's "& automatic")

        if (currentWeaponId === "weapon02")
        {
            for (const m of group)
            {
                const automatic = m.clipSize === Infinity;

                if (
                    (triggerEdge || (automatic && mouseDown)) &&
                    mountReady(m)
                )
                {
                    fireMount(m, mouseX, mouseY);
                }
            }
        }

        // bombs: each press drops from the first ready bay

        if (currentWeaponId === "weapon03" && triggerEdge)
        {
            const bay = group.find(mountReady);

            if (bay)
            {
                fireMount(bay, mouseX, mouseY);
            }
        }
    }

    triggerEdge = false;

    // keep the old HUD line ("Ammo: ...") pointing at what the
    // first mount of the selected weapon currently has loaded

    if (typeof currentWeaponId !== "undefined" && currentWeaponId)
    {
        const first =
            mounts.find(
                m => m.weaponId === currentWeaponId && m.active
            );

        if (first && first.clips[first.clipIndex])
        {
            currentAmmoId = first.clips[first.clipIndex];
        }
    }
}

// --------------------------------------------------------------------------
// HUD ACCESSORS
// --------------------------------------------------------------------------
// everything a HUD needs, so the side panels can read this
// directly without knowing how mounts work inside

function getMountsForHud()
{
    const modeWeapons =
        typeof getWeaponsForCurrentMode === "function"
            ? getWeaponsForCurrentMode().map(w => w.id)
            : null;

    return mounts.filter(
        m =>
            m.active &&
            (!modeWeapons || modeWeapons.includes(m.weaponId))
    );
}

function ammoShortName(ammoId)
{
    if (!ammoId)
    {
        return "--";
    }

    if (AMMO_SHORT_NAMES[ammoId])
    {
        return AMMO_SHORT_NAMES[ammoId];
    }

    const a =
        typeof getAmmoType === "function"
            ? getAmmoType(ammoId)
            : null;

    return a ? a.name.toUpperCase().slice(0, 6) : ammoId;
}

function getMountHudState(m)
{
    const ammoId = m.clips[m.clipIndex];

    const nextId = m.clips[nextClipIndex(m)];

    const reloading = m.reloadTimer > 0;

    return {
        id: m.id,

        label: m.label,

        weaponId: m.weaponId,

        ammoId: ammoId,

        ammo: ammoShortName(ammoId),

        nextAmmoId: nextId,

        next: ammoShortName(nextId),

        rounds: m.rounds,

        clipSize: m.clipSize,

        infinite: m.clipSize === Infinity,

        reloading: reloading,

        // 0 -> 1 while reloading
        reloadFrac:
            reloading && m.reloadTotal > 0
                ? 1 - m.reloadTimer / m.reloadTotal
                : 1,

        // 0 -> 1 across reload + cooldown together, 1 = ready to fire.
        // the machine gun's few-frame shot interval is left out so its
        // bar doesn't flicker on every round
        cycleFrac: (() =>
        {
            const left =
                m.weaponId === "weapon01"
                    ? Math.max(0, m.reloadTimer)
                    : Math.max(0, m.reloadTimer, m.cooldown);

            return left > 0 && m.busyTotal > 0
                ? Math.max(0, 1 - left / m.busyTotal)
                : 1;
        })(),

        // 1 -> 0 as the clip drains
        roundsFrac:
            m.clipSize === Infinity
                ? 1
                : m.rounds / m.clipSize
    };
}

// --------------------------------------------------------------------------
// DEBUG READOUT
// --------------------------------------------------------------------------
// stand-in until the side panels exist. one bar per mount that does
// two jobs: it drains as the clip empties, then refills as it reloads

function drawMountsDebug()
{
    if (!mountsReady || !showMountsDebug)
    {
        return;
    }

    if (typeof gameState !== "undefined" && gameState !== "game")
    {
        return;
    }

    if (
        typeof waitingForBasePlacement !== "undefined" &&
        waitingForBasePlacement
    )
    {
        return;
    }

    const list = getMountsForHud();

    if (list.length === 0)
    {
        return;
    }

    const rowH = 18;
    const boxW = 262;
    const pad = 8;

    const x = canvas.width - boxW - 10;

    const y =
        canvas.height - 10 -
        list.length * rowH -
        pad * 2;

    ctx.save();

    ctx.fillStyle = "rgba(0,0,0,0.55)";

    ctx.fillRect(
        x,
        y,
        boxW,
        list.length * rowH + pad * 2
    );

    ctx.font = "12px monospace";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";

    for (let i = 0; i < list.length; i++)
    {
        const s = getMountHudState(list[i]);

        const rowY = y + pad + i * rowH + rowH / 2;

        ctx.globalAlpha =
            s.weaponId === currentWeaponId
                ? 1
                : 0.45;

        ctx.fillStyle = "#ffffff";

        ctx.fillText(s.label, x + pad, rowY);

        ctx.fillText(
            s.ammo + ">" + s.next,
            x + pad + 62,
            rowY
        );

        // bar

        const barX = x + pad + 150;
        const barW = 60;

        ctx.fillStyle = "#333333";

        ctx.fillRect(barX, rowY - 5, barW, 10);

        ctx.fillStyle =
            s.reloading
                ? "#ff9a2e"
                : "#6fcf6f";

        ctx.fillRect(
            barX,
            rowY - 5,
            barW *
            (s.reloading ? s.reloadFrac : s.roundsFrac),
            10
        );

        // count / percent

        ctx.fillStyle = "#ffffff";

        ctx.fillText(
            s.reloading
                ? Math.round(s.reloadFrac * 100) + "%"
                : (s.infinite
                    ? "inf"
                    : s.rounds + "/" + s.clipSize),
            x + pad + 214,
            rowY
        );
    }

    ctx.restore();
}