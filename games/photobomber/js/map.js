// =====================================================
// MAP SYSTEM
// =====================================================

console.log("map.js loaded");

// -----------------------------------------------------
// NEW TERRAIN DATA
// -----------------------------------------------------

let brightnessMap = [];

let materialMap = [];

let colorMap = [];

// grid resolution, in original-photo pixels per cell.
const BRIGHTNESS_STEP = 2;

// -----------------------------------------------------
// MAP LOADED
// -----------------------------------------------------

mapImage.onload = () =>
{
    console.log(
        "MAP LOADED",
        mapImage.naturalWidth,
        mapImage.naturalHeight
    );

    findDarkSpots();
};

// -----------------------------------------------------
// MAP FAILED
// -----------------------------------------------------

mapImage.onerror = () =>
{
    console.error(
        "MAP FAILED:",
        mapImage.src
    );
};

// -----------------------------------------------------
// MAP PICKER
// -----------------------------------------------------

const mapPickerBtn =
    document.getElementById(
        "mapPickerBtn"
    );

const mapPickerInput =
    document.getElementById(
        "mapPickerInput"
    );

mapPickerBtn.addEventListener(
    "click",
    () =>
    {
        mapPickerInput.click();
    }
);

mapPickerInput.addEventListener(
    "change",
    (e) =>
    {
        const file =
            e.target.files[0];

        if(!file)
        {
            return;
        }

        console.log(
            "custom map:",
            file.name
        );

        const objectUrl =
            URL.createObjectURL(
                file
            );

        mapImage.src =
            objectUrl;
    }
);

// -----------------------------------------------------
// BUILD BRIGHTNESS MAP
// -----------------------------------------------------

function findDarkSpots()
{
    if(
        mapImage.naturalWidth <= 0 ||
        mapImage.naturalHeight <= 0
    )
    {
        console.log(
            "dark spot scan skipped"
        );

        return;
    }

    const tempCanvas =
        document.createElement(
            "canvas"
        );

    const tempCtx =
        tempCanvas.getContext(
            "2d"
        );

    tempCanvas.width =
        mapImage.naturalWidth;

    tempCanvas.height =
        mapImage.naturalHeight;

    tempCtx.drawImage(
        mapImage,
        0,
        0
    );

    const pixels =
        tempCtx.getImageData(
            0,
            0,
            tempCanvas.width,
            tempCanvas.height
        ).data;

    darkSpots = [];

    brightnessMap = [];

    materialMap = [];

    colorMap = [];

    if (
        typeof resetTrenches ===
        "function"
    )
    {
        resetTrenches();
    }

    for(
        let y = 0;
        y < tempCanvas.height;
        y += BRIGHTNESS_STEP
    )
    {
        brightnessMap.push([]);

        materialMap.push([]);

        colorMap.push([]);

        for(
            let x = 0;
            x < tempCanvas.width;
            x += BRIGHTNESS_STEP
        )
        {
            const i =
                (
                    y *
                    tempCanvas.width +
                    x
                ) * 4;

 let brightness =
    (
        pixels[i] +
        pixels[i + 1] +
        pixels[i + 2]
    ) / 3;

const material =
    classifyMaterial(
        pixels[i],
        pixels[i + 1],
        pixels[i + 2]
    );

materialMap[
    materialMap.length - 1
].push(material);

colorMap[
    colorMap.length - 1
].push(
{
    r: pixels[i],
    g: pixels[i + 1],
    b: pixels[i + 2]
});

const edgeDistance =
    Math.min(
        x,
        y,
        tempCanvas.width - 1 - x,
        tempCanvas.height - 1 - y
    );

const imageSize =
    Math.min(
        tempCanvas.width,
        tempCanvas.height
    );

const wallSize =
    imageSize * 0.05;

const fadeSize =
    imageSize * 0.10;

if(edgeDistance < wallSize)
{
    brightness = 255;
}
else if(
    edgeDistance <
    wallSize + fadeSize
)
{
    const t =
        (
            edgeDistance -
            wallSize
        ) /
        fadeSize;

    brightness =
        255 +
        (
            brightness -
            255
        ) * t;
}

if(
    y >
    tempCanvas.height - 50
)
{
    brightness = 255;
}

brightness =
    Math.max(
        0,
        Math.min(
            255,
            brightness
        )
    );

            brightnessMap[
                brightnessMap.length - 1
            ].push(
                brightness
            );

            if(brightness < 80)
            {
                darkSpots.push({
                    x: x,
                    y: y
                });
            }
        }
    }

    console.log(
        "dark spots:",
        darkSpots.length
    );

    console.log(
        "brightness cells:",
        brightnessMap.length
    );
}

// -----------------------------------------------------
// COVER MAPPING
// -----------------------------------------------------

function getCoverMapping()
{
    const canvasRatio =
        canvas.width /
        canvas.height;

    const imgRatio =
        mapImage.naturalWidth /
        mapImage.naturalHeight;

    let srcX;
    let srcY;
    let srcW;
    let srcH;

    if(imgRatio > canvasRatio)
    {
        srcH =
            mapImage.naturalHeight;

        srcW =
            srcH * canvasRatio;

        srcX =
            (
                mapImage.naturalWidth -
                srcW
            ) / 2;

        srcY = 0;
    }
    else
    {
        srcW =
            mapImage.naturalWidth;

        srcH =
            srcW / canvasRatio;

        srcX = 0;

        srcY =
            (
                mapImage.naturalHeight -
                srcH
            ) / 2;
    }

    return {
        srcX: srcX,
        srcY: srcY,
        srcW: srcW,
        srcH: srcH,
        scale:
            canvas.width /
            srcW
    };
}

// -----------------------------------------------------
// SCREEN TO GRID
// -----------------------------------------------------

function screenToGrid(
    screenX,
    screenY
)
{
    const cover =
        getCoverMapping();

    const imageX =
        Math.floor(
            screenX /
            cover.scale +
            cover.srcX
        );

    const imageY =
        Math.floor(
            screenY /
            cover.scale +
            cover.srcY
        );

    return {
        gridX:
            Math.floor(
                imageX /
                BRIGHTNESS_STEP
            ),

        gridY:
            Math.floor(
                imageY /
                BRIGHTNESS_STEP
            )
    };
}

// -----------------------------------------------------
// GRID TO SCREEN
// -----------------------------------------------------

function gridToScreen(
    gridX,
    gridY
)
{
    const cover =
        getCoverMapping();

    const imageX =
        (gridX + 0.5) *
        BRIGHTNESS_STEP;

    const imageY =
        (gridY + 0.5) *
        BRIGHTNESS_STEP;

    return {
        x:
            (imageX - cover.srcX) *
            cover.scale,

        y:
            (imageY - cover.srcY) *
            cover.scale
    };
}

// -----------------------------------------------------
// MATERIAL CLASSIFICATION
// -----------------------------------------------------
// simple color-rule classifier - no ML, just the same
// kind of RGB heuristics as a skin-tone check, tuned for
// what matters for burning.

function classifyMaterial(
    r,
    g,
    b
)
{
    // NEW: In Anti-Aircraft mode (GM03), the entire map is "sky" and cannot burn
    if (typeof ACTIVE_GAME_MODE !== "undefined" && ACTIVE_GAME_MODE === "gm03") {
        return "sky";
    }

    const brightness =
        (r + g + b) / 3;

    const max =
        Math.max(r, g, b);

    const min =
        Math.min(r, g, b);

    const saturation =
        max - min;

    // water - blue clearly dominant
    if(
        b > r &&
        b > g &&
        (b - r) > 15
    )
    {
        return "water";
    }

    // metal / reflective - very
    // bright with little color
    // variation (grey, not tinted)
    if(
        brightness > 190 &&
        saturation < 25
    )
    {
        return "metal";
    }

    // foliage - green clearly
    // dominant
    if(
        g > r &&
        g > b &&
        (g - r) > 10
    )
    {
        return "foliage";
    }

    return "generic";
}

// -----------------------------------------------------
// GET MATERIAL AT SCREEN POSITION
// -----------------------------------------------------

function getMaterialAt(
    screenX,
    screenY
)
{
    if(
        !materialMap ||
        materialMap.length === 0
    )
    {
        return "generic";
    }

    const grid =
        screenToGrid(
            screenX,
            screenY
        );

    if(
        grid.gridY < 0 ||
        grid.gridY >= materialMap.length
    )
    {
        return "generic";
    }

    if(
        grid.gridX < 0 ||
        grid.gridX >= materialMap[grid.gridY].length
    )
    {
        return "generic";
    }

    return materialMap[grid.gridY][grid.gridX];
}

// -----------------------------------------------------
// GET RAW COLOR AT SCREEN POSITION
// -----------------------------------------------------

function getColorAt(
    screenX,
    screenY
)
{
    const fallback =
    {
        r: 180,
        g: 180,
        b: 180
    };

    if(
        !colorMap ||
        colorMap.length === 0
    )
    {
        return fallback;
    }

    const grid =
        screenToGrid(
            screenX,
            screenY
        );

    if(
        grid.gridY < 0 ||
        grid.gridY >= colorMap.length
    )
    {
        return fallback;
    }

    if(
        grid.gridX < 0 ||
        grid.gridX >= colorMap[grid.gridY].length
    )
    {
        return fallback;
    }

    return colorMap[grid.gridY][grid.gridX];
}

// -----------------------------------------------------
// GET BURN FACTOR AT SCREEN POSITION
// -----------------------------------------------------

function getBurnFactor(
    screenX,
    screenY
)
{
    const material =
        getMaterialAt(
            screenX,
            screenY
        );

    // NEW: Sky never burns
    if(material === "sky")
    {
        return 0;
    }

    if(material === "water")
    {
        return 0;
    }

    if(material === "metal")
    {
        return 0.05;
    }

    if(material === "foliage")
    {
        return 0.6;
    }

    const brightness =
        getBrightnessAt(
            screenX,
            screenY
        );

    return Math.max(
        0.1,
        1 -
        (brightness / 255) *
        0.9
    );
}

// -----------------------------------------------------
// GET BRIGHTNESS AT SCREEN POSITION
// -----------------------------------------------------

function getBrightnessAt(
    screenX,
    screenY
)
{
    if(
        !brightnessMap ||
        brightnessMap.length === 0
    )
    {
        return 255;
    }

    const grid =
        screenToGrid(
            screenX,
            screenY
        );

    if(
        grid.gridY < 0 ||
        grid.gridY >= brightnessMap.length
    )
    {
        return 9999;
    }

    if(
        grid.gridX < 0 ||
        grid.gridX >= brightnessMap[grid.gridY].length
    )
    {
        return 9999;
    }

    let brightness =
    brightnessMap
        [grid.gridY]
        [grid.gridX];

if (
    typeof getTrenchDarknessAtGrid ===
    "function"
)
{
    brightness *=
        getTrenchDarknessAtGrid(
            grid.gridX,
            grid.gridY
        );
}

if(playerBase)
{
    const dx =
        screenX -
        playerBase.x;

    const dy =
        screenY -
        playerBase.y;

    const dist =
        Math.hypot(
            dx,
            dy
        );

    const coreRadius =
        25;

    const fadeRadius =
        150;

    if(dist <= coreRadius)
    {
        brightness = 0;
    }

    else if(
        dist < fadeRadius
    )
    {
        const t =
            (
                dist -
                coreRadius
            ) /
            (
                fadeRadius -
                coreRadius
            );

        brightness *=
    0.25 +
    (0.75 * t);
    }
}

brightness =
    Math.max(
        0,
        Math.min(
            255,
            brightness
        )
    );

return brightness;
}