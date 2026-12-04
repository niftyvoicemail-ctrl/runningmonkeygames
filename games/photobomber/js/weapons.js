// =====================================================
// WEAPONS
// =====================================================
// firing itself (barrels, bays, clips, reloads, rates) now lives
// in mounts.js. this file is the input side: mouse state, base
// placement, and the sound helper the mounts call.

const DANGER_MARKER_FRAMES = 60;

// =====================================================
// PENDING ATTACK
// =====================================================

let pendingHitAmmoId = null;

// =====================================================
// TRIGGER STATE
// =====================================================
// mouseDown   - held, for automatic fire
// triggerEdge - true for one frame after a fresh press, for
//               semi-automatic weapons. mounts.js consumes it.

let mouseDown = false;

let triggerEdge = false;

// =====================================================
// AUDIO
// =====================================================

const weaponSounds = {};

// =====================================================
// HELPERS
// =====================================================

function getCurrentAmmo()
{
    if(
        typeof getAmmoType !==
        "function"
    )
    {
        return null;
    }

    return getAmmoType(
        currentAmmoId
    );
}

// =====================================================
// FIRE SOUND
// =====================================================
// takes the weapon to play so each mount can sound as its
// own weapon type, falling back to the selected weapon

function playWeaponSound(weapon)
{
    const w =
        weapon ||
        getCurrentWeapon();

    if(!w)
    {
        return;
    }

    if(!w.bang)
    {
        return;
    }

    console.log(
        "BANG!",
        w.bang
    );

    const sound =
        new Audio(
            "assets/" +
            w.bang
        );

    sound.volume =
        w.bangVolume;

    sound.play().catch(
        err =>
        {
            console.error(
                "sound error",
                err
            );
        }
    );
}

// =====================================================
// AUTOMATIC FIRE UPDATE
// =====================================================
// update.js already calls this every frame

function updateWeaponFire()
{
    if(
        typeof updateMounts ===
        "function"
    )
    {
        updateMounts();
    }
}

// =====================================================
// MOUSE STATE
// =====================================================

canvas.addEventListener(
    "mousedown",
    () =>
    {
        mouseDown = true;

        triggerEdge = true;
    }
);

canvas.addEventListener(
    "mouseup",
    () =>
    {
        mouseDown = false;
    }
);

canvas.addEventListener(
    "mouseleave",
    () =>
    {
        mouseDown = false;
    }
);

// =====================================================
// CLICK - BASE PLACEMENT
// =====================================================
// firing no longer happens on click. the first click of a run
// places the base; shots come from the press itself

canvas.addEventListener(
    "click",
    (e) =>
    {
        const rect =
            canvas.getBoundingClientRect();

        const x =
            e.clientX -
            rect.left;

        const y =
            e.clientY -
            rect.top;

        if(
            waitingForBasePlacement
        )
        {
            playerBase =
            {
                x: x,
                y: y,
                hp: 100
            };

            waitingForBasePlacement =
                false;
        }
    }
);

// =====================================================
// DISPLAY HELPERS
// =====================================================

function getSelectedWeaponName()
{
    const weapon =
        getCurrentWeapon();

    if(!weapon)
    {
        return "None";
    }

    return weapon.name;
}

function getSelectedAmmoName()
{
    const ammo =
        getCurrentAmmo();

    if(!ammo)
    {
        return "None";
    }

    return ammo.name;
}

// =====================================================
// FUTURE EFFECT HOOKS
// =====================================================

function ammoStartsFire()
{
    if(
        pendingHitAmmoId ===
        "bullet03"
    )
    {
        return (
            Math.random() <
            0.50
        );
    }

    return false;
}

function ammoCreatesSmoke()
{
    return (
        pendingHitAmmoId ===
        "bomb01" ||
        pendingHitAmmoId ===
        "bomb02" ||
        pendingHitAmmoId ===
        "shell01"
    );
}