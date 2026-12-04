// =====================================================
// AMMO EFFECTS
// =====================================================

const impactEvents = [];

function scheduleAmmoImpact(ammo, x, y, delayFrames)
{
    if(!ammo)
    {
        return;
    }

    impactEvents.push(
    {
        ammo: ammo,
        x: x,
        y: y,
        timer: delayFrames !== undefined ? delayFrames : ammo.damageDelay * 60
    });
}
// end

// =====================================================
// CLUSTER BOMB
// =====================================================

const CLUSTER_SHELL_IDS = ["shell01", "shell02", "shell03"];
const CLUSTER_SPREAD_FRAMES = 120;

function releaseClusterShells(impact)
{
    const radius = Math.max(impact.ammo.splashRadius, impact.ammo.damageSize, 10);

    for(let i = 0; i < impact.ammo.releaseShells; i++)
    {
        const base = getAmmoType(CLUSTER_SHELL_IDS[Math.floor(Math.random() * CLUSTER_SHELL_IDS.length)]);
        if(!base) continue;

        const shell = typeof buildUpgradedAmmo === "function" ? buildUpgradedAmmo(base, null) : base;
        const angle = Math.random() * Math.PI * 2;
        const r = Math.sqrt(Math.random()) * radius;

        scheduleAmmoImpact(
            shell,
            impact.x + Math.cos(angle) * r,
            impact.y + Math.sin(angle) * r,
            Math.floor(Math.random() * CLUSTER_SPREAD_FRAMES)
        );
    }
}

// =====================================================
// DETONATE IMPACT
// =====================================================

function detonateImpact(impact) {
    dangerX = impact.x;
    dangerY = impact.y;
    dangerTimer = DANGER_MARKER_FRAMES;

    if(impact.ammo.releaseShells > 0) releaseClusterShells(impact);

    if(impact.ammo.dustDamage && typeof createDust === "function")
    {
        const hitColor = typeof getColorAt === "function" ? getColorAt(impact.x, impact.y) : null;
        createDust(impact.x, impact.y, impact.ammo.dustSize, hitColor, impact.ammo.dustTime * 60);
    }

    if(impact.ammo.flashDamage && typeof createFlash === "function")
    {
        createFlash(impact.x, impact.y, impact.ammo.flashSize, impact.ammo.flashTime);
    }

    if(impact.ammo.fireStartChance > 0)
    {
        const burnFactor = typeof getBurnFactor === "function" ? getBurnFactor(impact.x, impact.y) : 0.3;
        const igniteChance = impact.ammo.fireStartChance * burnFactor;
        if(Math.random() < igniteChance && typeof createFire === "function")
        {
            createFire(impact.x, impact.y, burnFactor);
        }
    }

    // ----------------------------
    // TARGET TYPE LOGIC
    // ----------------------------
    const isAP = (impact.ammo.id === "bullet01" || impact.ammo.id === "shell01");
    const isProximity = (impact.ammo.id === "bullet02" || impact.ammo.id === "shell02");

    // DAMAGE AT IMPACT
    for(const c of creeps)
    {
        const dist = Math.hypot(c.x - impact.x, c.y - impact.y);

        if(dist > Math.max(3, impact.ammo.damageSize)) continue;

        // RULE 1: Airships require proximity fuse
        if (c.requiresProximity && !isProximity) {
            console.log("BLOCKED", c.name, "- requires proximity fuse");
            continue;
        }

        // RULE 2: AP passes through soft targets (troops)
        if (isAP && c.isSoftTarget) {
            console.log("BLOCKED", c.name, "- AP passed through soft target");
            continue;
        }

        // FOXHOLE PROTECTION
        if((c.rawId === "creep01" || c.digger) && typeof isInTrench === "function" && isInTrench(c.x, c.y))
        {
            const bypassed = impact.ammo.shelterBypassChance > 0 && Math.random() < impact.ammo.shelterBypassChance;
            if(!bypassed)
            {
                console.log(c.name, "sheltered - survived");
                continue;
            }
        }

        c.hp -= impact.ammo.damageHit;

        // VEHICLES CATCH FIRE
        if (impact.ammo.fireStartChance > 0 && !c.isBurning && Math.random() < 0.20) 
        {
            c.isBurning = true;
            c.fireTimer = 0;
            c.fireDamageTimer = 0;
            console.log(c.name, "CAUGHT ON FIRE!");
        }

        // GUARANTEED CREW KILL
        if(impact.ammo.crewKillCount > 0 && c.spawnOnDeath > 0)
        {
            c.spawnOnDeath = Math.max(0, c.spawnOnDeath - impact.ammo.crewKillCount);
            if(c.spawnOnDeath <= 0) c.maxSpeed = 0;
        }

        // PROBABILISTIC CREW WIPE
        if(impact.ammo.crewKillChance > 0 && c.spawnOnDeath > 0 && Math.random() < impact.ammo.crewKillChance)
        {
            c.spawnOnDeath = 0;
            c.maxSpeed = 0;
        }
    }
}

// =====================================================
// UPDATE AMMO EFFECTS
// =====================================================

function updateAmmoEffects()
{
    for(let i = impactEvents.length - 1; i >= 0; i--)
    {
        const impact = impactEvents[i];
        impact.timer--;

        if (impact.timer <= 0) {
            console.log("IMPACT", impact.x, impact.y);
            detonateImpact(impact);
            impactEvents.splice(i, 1);
        }
    }
}
// end