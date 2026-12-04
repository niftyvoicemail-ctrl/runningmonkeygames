/*
==============================================================================
HUD
==============================================================================
*/

// --------------------------------------------------------------------------
// TUNING
// --------------------------------------------------------------------------

const PLAY_W = 1280;
const PLAY_H = 960;

const PANEL_W = 230;

const FORCE_FIRE_BUTTON = false;

const SHOW_FIRE_BUTTON =
    FORCE_FIRE_BUTTON ||
    (
        window.Capacitor &&
        typeof window.Capacitor.getPlatform === "function" &&
        window.Capacitor.getPlatform() === "android"
    ) ||
    /android/i.test(navigator.userAgent || "");

const SHOW_HUD_DEBUG = false;

const FILL_SCREEN = true;

const ANTI_SCORE_RULE = false;

// Colors matching the loadout screen
const AMMO_COLORS =
{
    AP:      "#d8b46a",
    HE:      "#d8b46a",
    FRAG:    "#5078d8",
    CLUSTER: "#5078d8",
    INC:     "#d85050",
    FIRE:    "#d85050",
    THERMO:  "#d85050"
};

// Tiny vector shapes to match the loadout screen
const AMMO_SVGS = {
    bullet: `<svg width="10" height="14" viewBox="0 0 12 16" style="display:block;"><polygon points="6,0 12,6 12,16 0,16 0,6" fill="currentColor"/></svg>`,
    shell: `<svg width="10" height="16" viewBox="0 0 12 20" style="display:block;"><polygon points="6,0 12,6 12,20 0,20 0,6" fill="currentColor"/><line x1="0" y1="14" x2="12" y2="14" stroke="#000" stroke-width="2"/><line x1="0" y1="17" x2="12" y2="17" stroke="#000" stroke-width="2"/></svg>`,
    bomb: `<svg width="12" height="16" viewBox="0 0 16 20" style="display:block;"><ellipse cx="8" cy="12" rx="6" ry="8" fill="currentColor"/><rect x="6" y="0" width="4" height="4" fill="currentColor"/><polygon points="0,4 8,8 16,4 16,7 8,11 0,7" fill="currentColor"/></svg>`
};

function getAmmoIconSVG(ammoId) {
    if (!ammoId) return "--";
    if (ammoId.startsWith("bullet")) return AMMO_SVGS.bullet;
    if (ammoId.startsWith("shell")) return AMMO_SVGS.shell;
    if (ammoId.startsWith("bomb")) return AMMO_SVGS.bomb;
    return ammoId;
}

// --------------------------------------------------------------------------
// STATE
// --------------------------------------------------------------------------

let gamePaused = false;
let pauseStartedAt = 0;
let hudSignature = "";
let hudRows = {};

// --------------------------------------------------------------------------
// CANVAS POINT
// --------------------------------------------------------------------------

function canvasPoint(e)
{
    const r = canvas.getBoundingClientRect();
    const sx = r.width ? canvas.width / r.width : 1;
    const sy = r.height ? canvas.height / r.height : 1;
    return {
        x: (e.clientX - r.left) * sx,
        y: (e.clientY - r.top) * sy
    };
}

// --------------------------------------------------------------------------
// STYLE
// --------------------------------------------------------------------------

const hudStyle = document.createElement("style");

hudStyle.textContent = `
.hudPanel{position:absolute;z-index:20;box-sizing:border-box;padding:12px;background:rgba(26,15,8,0.92);border:2px solid #d8b46a;color:#d8c090;font:14px Georgia, serif;overflow-y:auto;overflow-x:hidden;box-shadow: inset 0 0 10px rgba(0,0,0,0.8);}
.hudTitle{color:#d8b46a;letter-spacing:1px;margin:12px 0 6px;font-size:14px;font-weight:bold;text-align:center;border-bottom:1px solid #5a4020;padding-bottom:4px;}
#weaponSelector button{display:block;width:100%;margin-bottom:6px;padding:8px;background:#2a1d10;color:#d8c090;border:1px solid #8b6a2b;cursor:pointer;text-align:left;font:14px Georgia, serif;transition:background 0.1s;}
#weaponSelector button.active{border-color:#d8b46a;color:#fff0c0;background:#5a4020;}
.mountGroup{margin-top:8px;padding:8px;border:1px solid #5a4020;opacity:.55;background:rgba(0,0,0,0.2);}
.mountGroup.selected{opacity:1;border-color:#d8b46a;background:rgba(42,29,16,0.6);}
.mountGroupTitle{font-size:12px;color:#d8b46a;margin-bottom:6px;font-weight:bold;}
.mountRow{margin-bottom:6px;}
.mountRow .top{display:none;justify-content:space-between;align-items:center;margin-bottom:4px;}
.mountGroup.selected .mountRow .top{display:flex;}
.mountRow .barLine{display:flex;align-items:center;gap:6px;}
.mountRow .sl{width:48px;display:inline-block;font-size:12px;color:#b99d67;}
.mountGroup.selected .mountRow .sl{display:none;}
.mountRow .bar{flex:1;height:6px;background:#111;border:1px solid #5a4020;}
.mountGroup.selected .mountRow .bar{height:12px;}
.mountRow .fill{display:block;height:100%;width:100%;background:#d8b46a;}
.mountRow.reloading .fill{background:#d85050;}
.mountRow.cooling .fill{background:#d8863a;}
.chip{display:inline-flex;justify-content:center;align-items:center;min-width:14px;height:18px;margin-right:4px;}
.chip.next{opacity:.4;}
.hudRow2{display:flex;justify-content:space-between;align-items:center;margin:4px 0;font-size:14px;}
.bigNum{font-size:20px;color:#fff0c0;font-weight:bold;}
#windArrow{display:inline-block;transition:transform .3s;font-size:22px;color:#d8b46a;}
.hudBtn{display:block;width:100%;padding:10px;margin:6px 0;background:#2a1d10;color:#d8c090;border:2px solid #d8b46a;cursor:pointer;font:16px Georgia, serif;font-weight:bold;text-align:center;transition:background 0.1s;}
.hudBtn:active {background:#5a4020;}
.hudBtnRow{display:flex;gap:6px;}
.hudBtnRow .hudBtn{margin:6px 0;padding:6px;font-size:14px;}
#fireBtn{display:none;position:absolute;z-index:22;width:150px;height:100px;margin:0;background:rgba(26,15,8,0.85);font-size:24px;font-weight:bold;border-color:#d85050;color:#d85050;touch-action:none;user-select:none;}
#fireBtn:active {background:#8a2020;color:#fff;}
#gameOverOverlay{position:absolute;z-index:26;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(0,0,0,.82);color:#d85050;font:bold 56px Georgia, serif;text-shadow:2px 2px 4px #000;}
#gameOverOverlay .goScore{font-size:22px;color:#d8b46a;}
#gameOverOverlay .hudBtn{width:240px;}
#pauseOverlay{position:absolute;z-index:25;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.75);color:#d8b46a;font:bold 48px Georgia, serif;text-shadow:2px 2px 4px #000;}
#weaponBtn,#quitBtn,#gameModeBtn,#upgrade01Btn,#upgrade02Btn,#ammoBtn{display:none !important;}
#mapPickerBtn{display:none !important;}
body.menu-mode .hudPanel,body.menu-mode #pauseOverlay,body.menu-mode #gameOverOverlay,body.menu-mode #fireBtn{display:none !important;}
`;

document.head.appendChild(hudStyle);

// --------------------------------------------------------------------------
// BUILD PANELS
// --------------------------------------------------------------------------

const hudLeft = document.createElement("div");
hudLeft.id = "hudLeft";
hudLeft.className = "hudPanel";
hudLeft.innerHTML =
    '<div class="hudTitle">STATUS</div>' +
    '<div class="hudRow2"><span>SCORE</span><span class="bigNum" id="hudScore">0</span></div>' +
    '<div class="hudRow2"><span>ANTI</span><span class="bigNum" id="hudAnti">0</span></div>' +
    '<div class="hudRow2"><span>WIND <span id="hudWindSpeed">0.0</span></span><span id="windArrow">&#10148;</span></div>' +
    '<div class="hudBtnRow">' +
      '<button class="hudBtn" id="pauseBtn">PAUSE</button>' +
      '<button class="hudBtn" id="hudQuitBtn">QUIT</button>' +
    '</div>' +
    '<div class="hudTitle">WEAPONS</div>' +
    '<div id="weaponSelector"></div>' +
    '<div id="mountGroups"></div>' +
    (SHOW_HUD_DEBUG ? '<div id="hudDebug"></div>' : '');

const hudFire = document.createElement("button");
hudFire.id = "fireBtn";
hudFire.className = "hudBtn";
hudFire.textContent = "FIRE";

const pauseOverlay = document.createElement("div");
pauseOverlay.id = "pauseOverlay";
pauseOverlay.textContent = "PAUSED";

const gameOverOverlay = document.createElement("div");
gameOverOverlay.id = "gameOverOverlay";
gameOverOverlay.innerHTML =
    '<div>GAME OVER</div>' +
    '<div class="goScore" id="goScore"></div>' +
    '<button class="hudBtn" id="goQuitBtn">BACK TO HUB</button>';

let hudGameOverLocked = false;

document.body.appendChild(hudLeft);
document.body.appendChild(hudFire);
document.body.appendChild(pauseOverlay);
document.body.appendChild(gameOverOverlay);

document.getElementById("goQuitBtn").addEventListener("click", () => {
    if (typeof quitToHub === "function") quitToHub();
});

// --------------------------------------------------------------------------
// LAYOUT FOLLOWS STATE
// --------------------------------------------------------------------------

let hudLayoutMode = "menu";

function showPanels(on) {
    hudLeft.style.display = on ? "" : "none";
    hudFire.style.display = (on && SHOW_FIRE_BUTTON) ? "block" : "none";
}

showPanels(false);

function syncLayoutToState() {
    const inGame = typeof gameState !== "undefined" && gameState === "game";
    if (inGame && hudLayoutMode !== "game") {
        applyGameLayout();
    } else if (!inGame && hudLayoutMode !== "menu") {
        applyMenuLayout();
    }
}

// --------------------------------------------------------------------------
// ERRORS
// --------------------------------------------------------------------------

let hudLastError = null;

function noteHudError(where, err) {
    const message = err && err.message ? err.message : String(err);
    if (hudLastError && hudLastError.where === where && hudLastError.message === message) {
        hudLastError.count++;
        return;
    }
    hudLastError = { where: where, message: message, count: 1 };
    console.error("hud.js caught an error in " + where + ":", err);
}

window.addEventListener("error", (ev) => noteHudError("page", ev.error || ev.message));
window.addEventListener("unhandledrejection", (ev) => noteHudError("promise", ev.reason));

function guarded(name) {
    return original => function () {
        try { return original.apply(this, arguments); }
        catch (e) { noteHudError(name, e); }
    };
}

let hudDebugLast = "";

function updateHudDebug() {
    const el = document.getElementById("hudDebug");
    if (!el) return;

    const photo = typeof mapImage !== "undefined" && mapImage.complete && mapImage.naturalWidth > 0;
    const text =
        "state " + gameState + " / layout " + hudLayoutMode +
        "\nphoto " + (photo ? "yes" : "NO") +
        " / creeps " + (typeof creeps !== "undefined" ? creeps.length : "?") +
        "\ncanvas " + canvas.width + "x" + canvas.height +
        (gamePaused ? " / paused" : "") +
        (hudLastError ? "\nERROR in " + hudLastError.where + " x" + hudLastError.count + ": " + hudLastError.message : "");

    if (text !== hudDebugLast) {
        hudDebugLast = text;
        el.textContent = text;
        el.classList.toggle("err", !!hudLastError);
    }
}

function applyGameLayout() {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const availW = Math.max(200, W - PANEL_W);

    let logicalW = PLAY_W;
    const logicalH = PLAY_H;

    if (FILL_SCREEN) {
        logicalW = Math.max(960, Math.min(2560, Math.round(PLAY_H * availW / H)));
    }

    const s = Math.max(0.3, Math.min(availW / logicalW, H / logicalH));
    const fw = Math.floor(logicalW * s);
    const fh = Math.floor(logicalH * s);
    const fieldLeft = PANEL_W + Math.max(0, Math.floor((availW - fw) / 2));
    const top = Math.max(0, Math.floor((H - fh) / 2));

    if (canvas.width !== logicalW) canvas.width = logicalW;
    if (canvas.height !== logicalH) canvas.height = logicalH;

    canvas.style.position = "absolute";
    canvas.style.left = fieldLeft + "px";
    canvas.style.top = top + "px";
    canvas.style.width = fw + "px";
    canvas.style.height = fh + "px";

    hudLeft.style.left = "0px";
    hudLeft.style.top = "0px";
    hudLeft.style.width = PANEL_W + "px";
    hudLeft.style.height = H + "px";

    hudFire.style.left = (fieldLeft + fw - 150 - 16) + "px";
    hudFire.style.top = (top + fh - 100 - 16) + "px";

    pauseOverlay.style.left = fieldLeft + "px";
    pauseOverlay.style.top = top + "px";
    pauseOverlay.style.width = fw + "px";
    pauseOverlay.style.height = fh + "px";

    gameOverOverlay.style.left = fieldLeft + "px";
    gameOverOverlay.style.top = top + "px";
    gameOverOverlay.style.width = fw + "px";
    gameOverOverlay.style.height = fh + "px";

    hudLayoutMode = "game";
    showPanels(true);
    document.body.classList.remove("menu-mode");
}

function applyMenuLayout() {
    setPaused(false);
    canvas.style.position = "";
    canvas.style.left = "";
    canvas.style.top = "";
    canvas.style.width = "";
    canvas.style.height = "";
    if (typeof resize === "function") resize();

    hudLayoutMode = "menu";
    showPanels(false);
    document.body.classList.add("menu-mode");
}

window.addEventListener("resize", () => {
    if (typeof gameState !== "undefined" && gameState === "game") {
        applyGameLayout();
    }
});

// --------------------------------------------------------------------------
// PAUSE
// --------------------------------------------------------------------------

function setPaused(paused) {
    if (paused === gamePaused) return;
    if (!paused && hudGameOverLocked) return;

    gamePaused = paused;
    if (paused) {
        pauseStartedAt = performance.now();
        mouseDown = false;
    } else if (typeof nextWindChange !== "undefined" && pauseStartedAt > 0) {
        nextWindChange += performance.now() - pauseStartedAt;
    }
    pauseOverlay.style.display = paused ? "flex" : "none";
    document.getElementById("pauseBtn").textContent = paused ? "RESUME" : "PAUSE";
}

function togglePause() {
    setPaused(!gamePaused);
}

// --------------------------------------------------------------------------
// WEAPON SELECT
// --------------------------------------------------------------------------

function selectWeaponById(id) {
    const weapons = getWeaponsForCurrentMode();
    const idx = weapons.findIndex(w => w.id === id);
    if (idx < 0) return;

    currentWeaponIndex = idx;
    currentWeaponId = id;
    currentAmmoIndex = 0;
    currentAmmoId = weapons[idx].ammoTypes[0];

    if (typeof syncUpgradeGlobals === "function") syncUpgradeGlobals();
    updateWeaponButton();
    updateAmmoButton();
    updateUpgradeButtons();
}

function weaponDisplayName(w) {
    return w.name.split(" - ")[0].replace(/_/g, " ").toUpperCase();
}

// --------------------------------------------------------------------------
// CONTROLS
// --------------------------------------------------------------------------

document.getElementById("pauseBtn").addEventListener("click", togglePause);

document.getElementById("hudQuitBtn").addEventListener("click", () => {
    if (typeof quitToHub === "function") quitToHub();
});

const fireBtn = hudFire;

fireBtn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    try { fireBtn.setPointerCapture(e.pointerId); } catch (err) {}
    mouseDown = true;
    triggerEdge = true;
});

["pointerup", "pointercancel"].forEach(ev => {
    fireBtn.addEventListener(ev, () => { mouseDown = false; });
});

window.addEventListener("keydown", (e) => {
    if (typeof gameState === "undefined" || gameState !== "game") return;

    if (e.key === "p" || e.key === "P" || e.key === "Escape") {
        togglePause();
        return;
    }

    if (e.key >= "1" && e.key <= "9" && !gamePaused) {
        const w = getWeaponsForCurrentMode()[Number(e.key) - 1];
        if (w) selectWeaponById(w.id);
    }
});

// --------------------------------------------------------------------------
// REBUILD STRUCTURE
// --------------------------------------------------------------------------

function rebuildHud(modeWeapons, mountList) {
    const selector = document.getElementById("weaponSelector");
    const groups = document.getElementById("mountGroups");
    selector.innerHTML = "";
    groups.innerHTML = "";
    hudRows = {};

    modeWeapons.forEach((w, i) => {
        const b = document.createElement("button");
        b.dataset.weapon = w.id;
        b.textContent = (i + 1) + "  " + weaponDisplayName(w);
        b.addEventListener("click", () => selectWeaponById(w.id));
        selector.appendChild(b);

        const g = document.createElement("div");
        g.className = "mountGroup";
        g.dataset.weapon = w.id;
        g.innerHTML = '<div class="mountGroupTitle">' + weaponDisplayName(w) + "</div>";

        mountList.filter(m => m.weaponId === w.id).forEach(m => {
            const row = document.createElement("div");
            row.className = "mountRow";
            row.innerHTML =
                '<div class="top">' +
                  '<span class="lbl">' + m.label + "</span>" +
                  "<span>" +
                    '<span class="chip cur"></span>' +
                    '<span class="chip next"></span>' +
                  "</span>" +
                  '<span class="cnt"></span>' +
                "</div>" +
                '<div class="barLine">' +
                  '<span class="sl">' + m.label + "</span>" +
                  '<span class="bar"><span class="fill"></span></span>' +
                "</div>";
            g.appendChild(row);

            hudRows[m.id] = {
                row: row,
                cur: row.querySelector(".cur"),
                next: row.querySelector(".next"),
                count: row.querySelector(".cnt"),
                fill: row.querySelector(".fill"),
                last: {}
            };
        });
        groups.appendChild(g);
    });
}

// --------------------------------------------------------------------------
// UPDATE (every frame while playing)
// --------------------------------------------------------------------------

function setIfChanged(obj, key, value, apply) {
    if (obj.last[key] !== value) {
        obj.last[key] = value;
        apply(value);
    }
}

function mountProgress(s) {
    if (typeof s.cycleFrac === "number") return { busy: s.cycleFrac < 1, frac: s.cycleFrac };
    if (s.reloading) return { busy: true, frac: s.reloadFrac };
    if (typeof s.cooldownFrac === "number" && s.cooldownFrac < 1) return { busy: true, frac: s.cooldownFrac };
    return { busy: false, frac: 1 };
}

function updateHud() {
    if (typeof getMountsForHud !== "function" || typeof getWeaponsForCurrentMode !== "function") return;

    const modeWeapons = getWeaponsForCurrentMode();
    const mountList = getMountsForHud();

    const sig = modeWeapons.map(w => w.id).join(",") + "|" + mountList.map(m => m.id).join(",");
    if (sig !== hudSignature) {
        hudSignature = sig;
        rebuildHud(modeWeapons, mountList);
    }

    document.querySelectorAll("#weaponSelector button, .mountGroup").forEach(el => {
        const on = el.dataset.weapon === currentWeaponId;
        el.classList.toggle(el.tagName === "BUTTON" ? "active" : "selected", on);
    });

    for (const m of mountList) {
        const r = hudRows[m.id];
        if (!r) continue;
        const s = getMountHudState(m);

        setIfChanged(r, "cur", s.ammoId, v => {
            r.cur.innerHTML = getAmmoIconSVG(v);
            r.cur.style.color = AMMO_COLORS[s.ammo] || "#888";
        });

        setIfChanged(r, "next", s.nextAmmoId, v => {
            r.next.innerHTML = getAmmoIconSVG(v);
            r.next.style.color = AMMO_COLORS[s.next] || "#888";
        });

        const prog = mountProgress(s);
        const countText = prog.busy ? Math.round(prog.frac * 100) + "%" : (s.infinite ? "inf" : s.rounds + "/" + s.clipSize);
        setIfChanged(r, "count", countText, v => { r.count.textContent = v; });

        const pct = Math.round((prog.busy ? prog.frac : s.roundsFrac) * 100);
        setIfChanged(r, "pct", pct, v => { r.fill.style.width = v + "%"; });

        setIfChanged(r, "reloading", !!s.reloading, v => { r.row.classList.toggle("reloading", v); });
        setIfChanged(r, "cooling", prog.busy && !s.reloading, v => { r.row.classList.toggle("cooling", v); });
    }

    const antiRow = document.getElementById("hudAnti").parentElement;

    if (ANTI_SCORE_RULE && typeof score !== "undefined" && typeof antiScore !== "undefined") {
        const net = score - antiScore;
        document.getElementById("hudScore").textContent = net;
        antiRow.style.display = "none";
        if (net < 0 && !gameOver && !waitingForBasePlacement) gameOver = true;
    } else {
        antiRow.style.display = "";
        if (typeof score !== "undefined") document.getElementById("hudScore").textContent = score;
        if (typeof antiScore !== "undefined") document.getElementById("hudAnti").textContent = antiScore;
    }

    if (typeof windSpeed !== "undefined" && typeof windDirection !== "undefined") {
        document.getElementById("hudWindSpeed").textContent = windSpeed.toFixed(1) + " px/s";
        document.getElementById("windArrow").style.transform = "rotate(" + Math.round(windDirection) + "deg)";
    }
}

function updateGameOverScreen() {
    const inGame = typeof gameState !== "undefined" && gameState === "game";
    const over = inGame && typeof gameOver !== "undefined" && gameOver;

    if (over && !hudGameOverLocked) {
        hudGameOverLocked = true;
        setPaused(true);
        document.getElementById("goScore").textContent = "Final score: " + (score - antiScore);
        gameOverOverlay.style.display = "flex";
    } else if (!over && hudGameOverLocked) {
        hudGameOverLocked = false;
        gameOverOverlay.style.display = "none";
        setPaused(false);
    }
}

function hudTick() {
    syncLayoutToState();
    updateGameOverScreen();
    if (typeof gameState !== "undefined" && gameState === "game") {
        updateHud();
        updateHudDebug();
    }
    requestAnimationFrame(hudTick);
}

requestAnimationFrame(hudTick);

// --------------------------------------------------------------------------
// WRAPS
// --------------------------------------------------------------------------

function wrapGlobal(name, make) {
    if (typeof window[name] !== "function") {
        console.warn("hud.js: " + name + " not found, not wrapped");
        return;
    }
    const original = window[name];
    window[name] = make(original);
}

function installHudWraps() {
    wrapGlobal("startGameplay", original => function (mode) {
        original(mode);
        if (typeof applySaveToGame === "function") {
            applySaveToGame(typeof currentSave !== "undefined" ? currentSave : null);
        }
        setPaused(false);
        applyGameLayout();
    });

    wrapGlobal("quitToHub", original => function () {
        original();
        applyMenuLayout();
    });

    for (const name of ["update", "updateEffects"]) {
        wrapGlobal(name, original => function () {
            if (gamePaused) return;
            if (gamePaused) return;
            try { return original.apply(this, arguments); } 
            catch (e) { noteHudError(name, e); }
        });
    }

    for (const name of ["draw", "drawTrenches", "drawEffects"]) {
        wrapGlobal(name, guarded(name));
    }
}

if (document.readyState === "complete") {
    installHudWraps();
} else {
    window.addEventListener("load", installHudWraps);
}

if (typeof showMountsDebug !== "undefined") {
    showMountsDebug = false;
}