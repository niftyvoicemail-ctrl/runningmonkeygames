/*
==============================================================================
SCREEN CREEP EDITOR
==============================================================================
*/

class ScreenCreepEditor
{
    constructor()
    {
        //--------------------------------------------------
        // background
        //--------------------------------------------------

        this.background = new Image();

        // filename preserved exactly (typo and all) so the
        // asset link doesn't break.

        this.background.src =
            "assets/108-menu_creepEditer.png";

        //--------------------------------------------------
        // identity
        //--------------------------------------------------

        this.creepId = this.generateId();

        //--------------------------------------------------
        // layout constants
        //--------------------------------------------------

        this.gridMaxSize = 20;

        this.spriteEditorX = 470;
        this.spriteEditorY = 220;
        this.spriteEditorSize = 320;
		
		//save as new
        canvas.addEventListener("wheel", (e) => {
            if (screenManager.currentScreen !== this) return;

            // Scroll the text box
            if (input.mouseX >= 1480 && input.mouseX <= 1860 && input.mouseY >= 560 && input.mouseY <= 880) {
                this.exportScroll += e.deltaY * 0.5;
                if (this.exportScroll < 0) this.exportScroll = 0;
                e.preventDefault();
            }
            
            // Scroll the dropdown if it's open
            if (this.showDefaultDropdown && input.mouseX >= 1480 && input.mouseX <= 1860 && input.mouseY >= 350 && input.mouseY <= 800) {
                this.dropdownScroll += e.deltaY * 0.5;
                if (this.dropdownScroll < 0) this.dropdownScroll = 0;
                
                const customCreeps = (typeof currentSave !== "undefined" && currentSave && currentSave.customCreeps) ? currentSave.customCreeps : [];
                const totalItems = creepTypes.length + customCreeps.length;
                const maxScroll = Math.max(0, (totalItems * 30) - 400); 
                
                if (this.dropdownScroll > maxScroll) this.dropdownScroll = maxScroll;
                e.preventDefault();
            }
        });
		//end

        //--------------------------------------------------
        // sprite data (color matrix system)
        //--------------------------------------------------

        this.sprite = [];

        this.spriteWidth = 2;
        this.spriteHeight = 1;

        this.spriteTool = "PENCIL"; 
        
        // 0 is transparent. 1-14 are colors.

        this.spriteColor = 1; 

        this.colorPalette =
        [
            "#00000000", // 0: Transparent
            "#00ff00",   // 1: Lime
            "#ff0000",   // 2: Red
            "#00ffff",   // 3: Cyan
            "#0000ff",   // 4: Blue
            "#ffa500",   // 5: Orange
            "#8b4513",   // 6: SaddleBrown
            "#ffff00",   // 7: Yellow
            "#ffd700",   // 8: Gold
            "#cd853f",   // 9: Peru
            "#add8e6",   // 10: LightBlue
            "#c0c0c0",   // 11: Silver
            "#808080",   // 12: Gray
            "#ffffff",   // 13: White
            "#000000"    // 14: Black
        ];

        this.isReadOnly = false;
        this.showDefaultDropdown = false;

        //--------------------------------------------------
        // text cursor blink
        //--------------------------------------------------

        this.cursorTimer = 0;
        this.cursorVisible = true;

        // prevent NaN scroll on first wheel event
        this.dropdownScroll = 0;
        this.exportScroll = 0;

        //--------------------------------------------------
        // active field
        //--------------------------------------------------

        this.activeField = null;

        //--------------------------------------------------
        // stat fields
        //--------------------------------------------------

        this.fields =
        [
            {
                name      : "NAME",
                value     : "NEW CREEP",
                x         : 200,
                y         : 230,
                w         : 200,
                h         : 30,
                numeric   : false,
                maxLength : 24,
                editing   : false,
                isName    : true
            },
            {
                name      : "SIZE_W",
                value     : "2",
                x         : 260,
                y         : 350,
                w         : 45,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false,
                isSizeW   : true
            },
            {
                name      : "SIZE_H",
                value     : "1",
                x         : 315,
                y         : 350,
                w         : 45,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false,
                isSizeH   : true
            },
            {
                name      : "HP",
                value     : "1",
                x         : 260,
                y         : 450,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false
            },
            {
                name      : "MAX_SPEED",
                value     : "3",
                x         : 260,
                y         : 500,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false
            },
            {
                name      : "FOG",
                value     : "150",
                x         : 260,
                y         : 550,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 3,
                editing   : false
            },
            {
                name      : "POINTS",
                value     : "1",
                x         : 260,
                y         : 600,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false
            },
            {
                name      : "SPAWN_RATE",
                value     : "5",
                x         : 260,
                y         : 650,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false
            },
            {
                name      : "ENERGY",
                value     : "4",
                x         : 260,
                y         : 700,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false,
                troopOnly : true
            },
            {
                name      : "RECOVERY",
                value     : "1",
                x         : 260,
                y         : 750,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false,
                troopOnly : true
            },
            {
                name      : "SPAWN_POINTS",
                value     : "4",
                x         : 260,
                y         : 800,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 1,
                editing   : false
            },
            {
                name      : "CREW",
                value     : "0",
                x         : 1080,
                y         : 740,
                w         : 100,
                h         : 30,
                numeric   : true,
                maxLength : 2,
                editing   : false,
                isCrew    : true
            }
        ];

        //--------------------------------------------------
        // dropdowns
        //--------------------------------------------------

        this.creepTypeOptions =
        [
            "TROOP",
            "VEHICLE"
        ];

        this.creepTypeIndex = 0;

        //--------------------------------------------------
        // game modes
        //--------------------------------------------------

        this.gameModeOptions =
        [
            "AIR ASSAULT",
            "AIR DEFENSE",
            "BOTH"
        ];

        this.gameModeIndex = 0;

        //--------------------------------------------------
        // abilities
        //--------------------------------------------------

        this.abilityOptions =
        [
            { name : "NONE", desc : "No special ability." },
            { name : "TECHNICIAN", desc : "Can repair vehicles and take over driving if the crew is dead." },
            { name : "STIMULATOR", desc : "Boosts the speed and recovery of nearby troops." },
            { name : "FIRE FIGHTER", desc : "Puts out fires near the creep." },
            { name : "SPOTTER", desc : "Extends the fog of war for nearby troops." },
            { name : "FOGGER", desc : "Drops smoke canisters that obscure an area." },
            { name : "ENGINEER", desc : "Builds shelters that protect against thermobaric bombs." },
            { name : "LINEMAN", desc : "Shares a combined fog of war map with nearby troops." },
            { name : "RANGER", desc : "Can move unseen and hide from enemies." },
            { name : "SMUGGLER", desc : "Can spawn a random creep every 20 seconds." },
            { name : "CHAFF", desc : "Makes proximity-fuse rounds detonate early." },
            { name : "DIGGER (DEF)", desc : "Dig holes for shelter." },
            { name : "INSPIRATION (DEF)", desc : "Can give their stats to nearby soldiers." },
            { name : "CREW INSIDE (DEF)", desc : "Can spawn soldier/paratrooper when destroyed." },
            { name : "SOFT-TARGET (DEF)", desc : "Only proximity fuse can damage." }
        ];
        
        this.abilityIndex = 0;

        //--------------------------------------------------
        // behavior rules
        //--------------------------------------------------

        this.rules =
        [
            {
                key   : "CR1",
                label : "SOCIAL BEHAVIOR",
                low   : "1 = seeks groups",
                high  : "9 = avoids groups",
                value : 5
            },
            {
                key   : "CR2",
                label : "FEAR OF LIGHT",
                low   : "1 = seeks bright areas",
                high  : "9 = seeks dark areas",
                value : 5
            },
            {
                key   : "CR3",
                label : "DANGER RESPONSE",
                low   : "1 = approaches danger",
                high  : "9 = flees danger",
                value : 5
            },
            {
                key   : "CR4",
                label : "NAVIGATION STYLE",
                low   : "1 = predictable",
                high  : "9 = erratic",
                value : 5
            },
            {
                key   : "CR5",
                label : "ENERGY EXPENDITURE",
                low   : "1 = conserves energy",
                high  : "9 = burns energy",
                value : 5
            }
        ];

        //--------------------------------------------------
        // keyboard
        //--------------------------------------------------

        window.addEventListener(
            "keydown",
            (event) =>
            {
                if (this.activeField === null || this.isReadOnly)
                {
                    return;
                }
                
                this.handleKeyDown(event);
            }
        );

        // Handle click-and-drag painting for the sprite grid
        
        this.isPainting = false;

        canvas.addEventListener("mousedown", (e) => {
            if (screenManager.currentScreen !== this) return;

            const rect = canvas.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const my = e.clientY - rect.top;

            const cellSize = Math.floor(this.spriteEditorSize / Math.max(this.spriteWidth, this.spriteHeight));
            const gridW = this.spriteWidth * cellSize;
            const gridH = this.spriteHeight * cellSize;
            
            const gridX = 470 + Math.floor((420 - gridW) / 2);
            const gridY = this.spriteEditorY + Math.floor((this.spriteEditorSize - gridH) / 2);

            if (mx >= gridX && mx <= gridX + gridW && my >= gridY && my <= gridY + gridH) {
                this.isPainting = true;
                this.paintCell(mx, my);
            }
        });

        canvas.addEventListener("mousemove", (e) => {
            if (!this.isPainting) return;
            const rect = canvas.getBoundingClientRect();
            this.paintCell(e.clientX - rect.left, e.clientY - rect.top);
        });

        canvas.addEventListener("mouseup", () => {
            this.isPainting = false;
        });
        
        canvas.addEventListener("mouseleave", () => {
            this.isPainting = false;
        });

        //--------------------------------------------------
        // initial sprite allocation
        //--------------------------------------------------

        this.resizeSprite(
            this.spriteWidth,
            this.spriteHeight
        );
    }

    //==================================================================
    // ID GENERATION
    //==================================================================

    generateId()
    {
        const chars =
            "ABCDEFGHJKLMNPQRSTUVWXYZ123456789";

        let id = "";

        for (
            let i = 0;
            i < 10;
            i++
        )
        {
            id += chars[
                Math.floor(
                    Math.random() *
                    chars.length
                )
            ];
        }

        return id;
    }

    //==================================================================
    // LOAD DEFAULT / NEW CREEP
    //==================================================================

    loadDefaultCreep(index)
    {
        if (typeof creepTypes === "undefined" || !creepTypes[index]) return;

        const type = creepTypes[index];
        this.isReadOnly = true;
        this.creepId = type.rawId ? type.rawId.toUpperCase() : "UNKNOWN";
        
        // 1. Clean the Name (Remove everything after "+" and remove "VEHICLE")
        let cleanName = type.name.split("+")[0].replace(/vehicle/gi, "").trim().toUpperCase();
        this.fields[0].value = cleanName;

        // 2. Read Type & Crew directly from the new parser fields
        this.creepTypeIndex = (type.creepType === "vehicle") ? 1 : 0;
        const crewField = this.fields.find(f => f.isCrew);
        if (crewField) crewField.value = String(type.crew || 0);
        
        // Fill Stats safely
        this.fields[1].value = String(type.sizeW || 1);
        this.fields[2].value = String(type.sizeH || 1);
        this.fields[3].value = String(type.hp || 1);
        this.fields[4].value = String(Math.round((type.maxSpeed || 0) * 60));
        this.fields[5].value = String(type.FOW || 0);
        this.fields[6].value = String(type.points || 0);
        this.fields[7].value = String(type.spawnRateSeconds || 0);
        this.fields[8].value = type.energyMax === Infinity ? "0" : String(type.energyMax || 0);
        this.fields[9].value = String(type.recovery || 0);
        this.fields[10].value = String(type.spawnPoints || 0);

        // Fill Rules safely
        this.rules[0].value = type.CR1 || 5;
        this.rules[1].value = type.CR2 || 5;
        this.rules[2].value = type.CR3 || 5;
        this.rules[3].value = type.CR4 || 5;
        this.rules[4].value = type.CR5 || 5;

        // Game Mode
        if (type.gm01 && type.gm03) this.gameModeIndex = 2;
        else if (type.gm01) this.gameModeIndex = 0;
        else this.gameModeIndex = 1;

        // 3. Parse Ability from the full text string
        const abilityStr = (type.ability || "").toLowerCase();
        this.abilityIndex = 0; 
        
        if (abilityStr.includes("soft-target") || abilityStr.includes("default-04")) {
            this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("SOFT-TARGET"));
        } else if (abilityStr.includes("crew inside") || abilityStr.includes("default-03")) {
            this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("CREW INSIDE"));
        } else if (abilityStr.includes("digger") || abilityStr.includes("default-01")) {
            this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("DIGGER"));
        } else if (abilityStr.includes("insperation") || abilityStr.includes("default-02")) {
            this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("INSPIRATION"));
        } else if (abilityStr.includes("technition") || abilityStr.includes("repair")) {
            this.abilityIndex = this.abilityOptions.findIndex(a => a.name === "TECHNICIAN");
        }
        
        if (this.abilityIndex < 0) this.abilityIndex = 0;

        // Sprite (Force size to match the matrix)
        if (type.spriteMatrix && type.spriteMatrix.length > 0) {
            this.sprite = JSON.parse(JSON.stringify(type.spriteMatrix));
            this.spriteHeight = this.sprite.length;
            this.spriteWidth = this.sprite[0].length;
            this.fields[1].value = String(this.spriteWidth);
            this.fields[2].value = String(this.spriteHeight);
        } else {
            this.spriteWidth = type.sizeW || 1;
            this.spriteHeight = type.sizeH || 1;
            this.resizeSprite(this.spriteWidth, this.spriteHeight); 
        }

        this.activeField = null;

        // push the freshly loaded creep to the animated preview
        CreepPreview.setCreep({
            stats: {
                hp: this.fields[3].value,
                energy: this.fields[8].value,
                recovery: this.fields[9].value,
                speed: this.fields[4].value,
                width: this.spriteWidth,
                height: this.spriteHeight
            },
            rules: {
                social: this.rules[0].value,
                light: this.rules[1].value,
                danger: this.rules[2].value,
                navigation: this.rules[3].value,
                energyUse: this.rules[4].value
            },
            sprite: this.sprite
        });
    }

    loadCustomCreep(creep)
    {
        this.isReadOnly = false; // Custom creeps are always editable
        this.creepId = creep.id;
        
        this.fields[0].value = creep.name || "UNKNOWN";
        this.fields[1].value = String(creep.stats.width || 1);
        this.fields[2].value = String(creep.stats.height || 1);
        this.fields[3].value = String(creep.stats.hp || 1);
        this.fields[4].value = String(creep.stats.speed || 0);
        this.fields[5].value = String(creep.stats.fog || 0); // Not saved in object yet, fallback 0
        this.fields[6].value = String(creep.stats.points || 0);
        this.fields[7].value = String(creep.stats.spawnRate || 0);
        this.fields[8].value = String(creep.stats.energy || 0);
        this.fields[9].value = String(creep.stats.recovery || 0);
        this.fields[10].value = String(creep.stats.spawnCount || 0);

        this.rules[0].value = creep.rules.social || 5;
        this.rules[1].value = creep.rules.light || 5;
        this.rules[2].value = creep.rules.danger || 5;
        this.rules[3].value = creep.rules.navigation || 5;
        this.rules[4].value = creep.rules.energyUse || 5;

        // Type
        this.creepTypeIndex = creep.stats.spawnCount > 0 ? 1 : 0; // Crude check for vehicle

        // Ability
        const abilName = creep.ability || "NONE";
        this.abilityIndex = this.abilityOptions.findIndex(a => a.name === abilName);
        if (this.abilityIndex < 0) this.abilityIndex = 0;

        // Crew
        const crewField = this.fields.find(f => f.isCrew);
        if (crewField) crewField.value = String(creep.stats.spawnCount || 0);

        // Sprite
        if (creep.sprite && creep.sprite.length > 0) {
            this.sprite = JSON.parse(JSON.stringify(creep.sprite));
            this.spriteHeight = this.sprite.length;
            this.spriteWidth = this.sprite[0].length;
            this.fields[1].value = String(this.spriteWidth);
            this.fields[2].value = String(this.spriteHeight);
        }

        this.activeField = null;

        // push the freshly loaded creep to the animated preview
        CreepPreview.setCreep({
            stats: {
                hp: this.fields[3].value,
                energy: this.fields[8].value,
                recovery: this.fields[9].value,
                speed: this.fields[4].value,
                width: this.spriteWidth,
                height: this.spriteHeight
            },
            rules: {
                social: this.rules[0].value,
                light: this.rules[1].value,
                danger: this.rules[2].value,
                navigation: this.rules[3].value,
                energyUse: this.rules[4].value
            },
            sprite: this.sprite
        });
    }

    parseText(text)
    {
        const lines = text.split(/\r?\n/);
        let currentSprite = [];
        let inSprite = false;

        for (let line of lines) {
            line = line.trim();
            if (line === "") continue;

            if (line.startsWith("custom-creep:")) {
                this.fields[0].value = line.split(":")[1].trim();
            } else if (line.startsWith("creep-type:")) {
                const type = line.split(":")[1].trim().toUpperCase();
                this.creepTypeIndex = this.creepTypeOptions.indexOf(type) !== -1 ? this.creepTypeOptions.indexOf(type) : 0;
            } else if (line.startsWith("hp:")) {
                this.fields[3].value = line.split(":")[1].trim();
            } else if (line.startsWith("max speed:")) {
                this.fields[4].value = parseInt(line.split(":")[1]);
            } else if (line.startsWith("recovery:")) {
                this.fields[9].value = parseInt(line.split(":")[1]);
            } else if (line.startsWith("fog of war:")) {
                this.fields[5].value = parseInt(line.split(":")[1]);
            } else if (line.startsWith("points:")) {
                this.fields[6].value = parseInt(line.split(":")[1]);
            } else if (line.startsWith("spawn rate:")) {
                this.fields[7].value = parseInt(line.split(":")[1]);
            } else if (line.startsWith("spawn points:")) {
                this.fields[10].value = parseInt(line.split(":")[1]);
            } else if (line.startsWith("size:")) {
                const parts = line.split(":")[1].replace("pixles","").replace("pixels","").trim().split("x");
                this.fields[1].value = parts[0].trim();
                this.fields[2].value = parts[1].trim();
            } else if (line.startsWith("CR1:")) {
                this.rules[0].value = parseFloat(line.split(":")[1]);
            } else if (line.startsWith("CR2:")) {
                this.rules[1].value = parseFloat(line.split(":")[1]);
            } else if (line.startsWith("CR3:")) {
                this.rules[2].value = parseFloat(line.split(":")[1]);
            } else if (line.startsWith("CR4:")) {
                this.rules[3].value = parseFloat(line.split(":")[1]);
            } else if (line.startsWith("CR5:")) {
                this.rules[4].value = parseFloat(line.split(":")[1]);
            } else if (line.startsWith("GM01:")) {
                if (line.includes("yes")) this.gameModeIndex = 0; 
            } else if (line.startsWith("GM03:")) {
                if (line.includes("yes")) this.gameModeIndex = 1;
            } else if (line.startsWith("vehicle:")) {
                const crewField = this.fields.find(f => f.isCrew);
                if (crewField) crewField.value = parseInt(line.split(":")[1]);
            } else if (line.startsWith("ability:")) {
                const abilStr = line.split(":")[1].toLowerCase();
                if (abilStr.includes("soft-target") || abilStr.includes("default-04")) {
                    this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("SOFT-TARGET"));
                } else if (abilStr.includes("crew inside") || abilStr.includes("default-03")) {
                    this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("CREW INSIDE"));
                } else if (abilStr.includes("digger") || abilStr.includes("default-01")) {
                    this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("DIGGER"));
                } else if (abilStr.includes("insperation") || abilStr.includes("default-02")) {
                    this.abilityIndex = this.abilityOptions.findIndex(a => a.name.includes("INSPIRATION"));
                } else if (abilStr.includes("technition") || abilStr.includes("repair")) {
                    this.abilityIndex = this.abilityOptions.findIndex(a => a.name === "TECHNICIAN");
                }
            } else if (line.startsWith("sprite")) {
                inSprite = true;
                currentSprite = [];
            } else if (line.startsWith("endsprite")) {
                inSprite = false;
            } else if (inSprite) {
                currentSprite.push(line.split(";").map(Number));
            }
        }

        // Apply sprite
        if (currentSprite.length > 0) {
            this.sprite = currentSprite;
            this.spriteHeight = this.sprite.length;
            this.spriteWidth = this.sprite[0].length;
            this.fields[1].value = String(this.spriteWidth);
            this.fields[2].value = String(this.spriteHeight);
            this.exportScroll = 0;
        }
    }

    newCreep()
    {
        this.isReadOnly = false;
        this.creepId = this.generateId();
        
        const defaults = ["NEW CREEP","2","1","1","3","150","1","5","4","1","4","0"];
        for(let i=0; i<this.fields.length; i++) this.fields[i].value = defaults[i];
        for(let i=0; i<this.rules.length; i++) this.rules[i].value = 5.0;
        
        this.gameModeIndex = 0;
        this.abilityIndex = 0;

        // Hard reset the sprite — do NOT use resizeSprite, it preserves stale pixels
        this.spriteWidth = 2;
        this.spriteHeight = 1;
        this.sprite = [[0, 0]];

        this.activeField = null;

        // Refresh the animated preview to a blank 2x1 creep
        CreepPreview.setCreep({
            stats: {
                hp: this.fields[3].value,
                energy: this.fields[8].value,
                recovery: this.fields[9].value,
                speed: this.fields[4].value,
                width: this.spriteWidth,
                height: this.spriteHeight
            },
            rules: {
                social: this.rules[0].value,
                light: this.rules[1].value,
                danger: this.rules[2].value,
                navigation: this.rules[3].value,
                energyUse: this.rules[4].value
            },
            sprite: this.sprite
        });
    }

    //==================================================================
    // SPRITE RESIZE
    //==================================================================

    resizeSprite(newW, newH)
    {
        if (newW < 1) { newW = 1; }
        if (newH < 1) { newH = 1; }

        if (newW > this.gridMaxSize) { newW = this.gridMaxSize; }
        if (newH > this.gridMaxSize) { newH = this.gridMaxSize; }

        const oldSprite = this.sprite;
        const oldW = this.spriteWidth;
        const oldH = this.spriteHeight;

        const next = [];

        for (let y = 0; y < newH; y++)
        {
            const row = [];

            for (let x = 0; x < newW; x++)
            {
                let colorId = 0; // 0 = transparent

                if (
                    oldSprite &&
                    y < oldH &&
                    x < oldW &&
                    oldSprite[y] &&
                    oldSprite[y][x] !== undefined
                )
                {
                    colorId = oldSprite[y][x];
                }

                row.push(colorId);
            }

            next.push(row);
        }

        this.sprite = next;
        this.spriteWidth = newW;
        this.spriteHeight = newH;
    }

    //==================================================================
    // KEY HANDLING
    //==================================================================

    handleKeyDown(event)
    {
        if (this.activeField === null) return;
        const field = this.activeField;

        if (field.troopOnly && this.creepTypeOptions[this.creepTypeIndex] === "VEHICLE") return;

        if (event.key === "Enter" || event.key === "Tab" || event.key === "Escape")
        {
            field.editing = false;
            this.activeField = null;
            return;
        }

        if (event.key === "Backspace")
        {
            if (!field.editing)
            {
                field.value = "";
                field.editing = true;
                return;
            }

            field.value = field.value.slice(0, -1);
            return;
        }

        if (event.key.length !== 1) return;

        if (field.numeric && !/[0-9]/.test(event.key)) return;

        if (!field.editing)
        {
            field.value = "";
            field.editing = true;
        }

        if (field.value.length >= field.maxLength) return;

        field.value += event.key;

        if (field.isSizeW || field.isSizeH)
        {
            this.applySizeChange();
        }
    }

    //==================================================================
    // APPLY SIZE CHANGE
    //==================================================================

    applySizeChange()
    {
        const sizeW = this.fields[1];
        const sizeH = this.fields[2];

        let w = parseInt(sizeW.value, 10);
        let h = parseInt(sizeH.value, 10);

        if (isNaN(w) || w < 1) { w = 1; }
        if (isNaN(h) || h < 1) { h = 1; }

        if (w > this.gridMaxSize)
        {
            w = this.gridMaxSize;
            sizeW.value = String(w);
        }

        if (h > this.gridMaxSize)
        {
            h = this.gridMaxSize;
            sizeH.value = String(h);
        }

        this.resizeSprite(w, h);
    }

    //==================================================================
    // BUILD EXPORT TEXT
    //==================================================================

    buildExportText()
    {
        const lines = [];
        
        lines.push("  custom-creep: " + this.fields[0].value);
        lines.push("    creep-type: " + (this.creepTypeIndex === 1 ? "vehicle" : "troop"));
        lines.push("            hp: " + this.fields[3].value);
        lines.push("     max speed: " + this.fields[4].value + " pixel/s");
        lines.push("      recovery: " + this.fields[9].value + " energy/second");
        lines.push("    fog of war: " + this.fields[5].value + " pixles");
        lines.push("        points: " + this.fields[6].value);
        lines.push("    spawn rate: " + this.fields[7].value + " seconds");
        lines.push("  spawn points: " + this.fields[10].value);
        lines.push("          size: " + this.fields[1].value + " x " + this.fields[2].value + " pixles");
        
        for (const rule of this.rules) {
            lines.push("           " + rule.key + ": " + rule.value.toFixed(1));
        }
        
        lines.push("          GM01: " + (this.gameModeIndex === 0 || this.gameModeIndex === 2 ? "yes" : "no"));
        lines.push("          GM03: " + (this.gameModeIndex === 1 || this.gameModeIndex === 2 ? "yes" : "no"));
        
        const crewField = this.fields.find(f => f.isCrew);
        if (this.creepTypeIndex === 1 && crewField) {
            lines.push("       vehicle: " + crewField.value + " crew");
        }
        
        // Format the ability exactly as the new text files expect
        let abilityText = "";
        if (this.abilityIndex === 11) abilityText = "default-01, digger, dig holes for shelter - 50% black on creep map & 7% darker on image";
        else if (this.abilityIndex === 12) abilityText = "default-02, insperation, can give there stats to near by solders; spawns with creep01";
        else if (this.abilityIndex === 13) abilityText = "default-03, crew inside, can spawn solder/paratrooper when destroid";
        else if (this.abilityIndex === 14) abilityText = "default-04, soft-target, only proximity fuse can damage";
        else if (this.abilityIndex > 0) abilityText = "ability-" + String(this.abilityIndex).padStart(2, "0") + ", " + this.abilityOptions[this.abilityIndex].name.toLowerCase();

        if (abilityText) {
            lines.push("        ability: " + abilityText);
        }

        // Add Sprite Matrix safely
        lines.push("");
        lines.push("sprite");
        for (let y = 0; y < this.spriteHeight; y++) {
            if (this.sprite[y]) {
                lines.push(this.sprite[y].join(";"));
            } else {
                lines.push("0"); // Fallback if matrix is smaller than expected
            }
        }
        lines.push("endsprite");

        return lines.join("\n");
    }

    //==================================================================
    // OPEN
    //==================================================================

    open()
    {
        console.log("CREEP EDITOR OPEN");
        
        // Generate initial preview
        CreepPreview.setCreep({
            stats: {
                hp: this.fields[3].value,
                energy: this.fields[8].value,
                recovery: this.fields[9].value,
                speed: this.fields[4].value,
                width: this.spriteWidth,
                height: this.spriteHeight
            },
            rules: {
                social: this.rules[0].value,
                light: this.rules[1].value,
                danger: this.rules[2].value,
                navigation: this.rules[3].value,
                energyUse: this.rules[4].value
            },
            sprite: this.sprite
        });
    }

    //==================================================================
    // UPDATE
    //==================================================================

    update(delta)
    {
		CreepPreview.update();
		
        this.cursorTimer += delta;

        if (this.cursorTimer > 0.5)
        {
            this.cursorTimer = 0;
            this.cursorVisible = !this.cursorVisible;
        }

        const click = input.takeClick();

        if (!click) return;

        this.handleClick(click);
    }

    //==================================================================
    // HIT TEST
    //==================================================================

    hitTest(click, x, y, w, h)
    {
        return (
            click.x >= x &&
            click.x <= x + w &&
            click.y >= y &&
            click.y <= y + h
        );
    }

    //==================================================================
    // PAINT CELL (DRAG)
    //==================================================================

    paintCell(mx, my)
    {
        const cellSize = Math.floor(this.spriteEditorSize / Math.max(this.spriteWidth, this.spriteHeight));
        const gridW = this.spriteWidth * cellSize;
        const gridH = this.spriteHeight * cellSize;
        
        const gridX = 470 + Math.floor((420 - gridW) / 2);
        const gridY = this.spriteEditorY + Math.floor((this.spriteEditorSize - gridH) / 2);

        if (mx >= gridX && mx <= gridX + gridW && my >= gridY && my <= gridY + gridH) {
            const cx = Math.floor((mx - gridX) / cellSize);
            const cy = Math.floor((my - gridY) / cellSize);

            if (cy >= 0 && cy < this.spriteHeight && cx >= 0 && cx < this.spriteWidth) {
                if (this.spriteTool === "ERASER") {
                    this.sprite[cy][cx] = 0;
                } else {
                    this.sprite[cy][cx] = this.spriteColor;
                }
            }
        }
    }

    //==================================================================
    // HANDLE CLICK
    //==================================================================

        handleClick(click)
    {
        //--------------------------------------------------
        // 1. HEADQUARTERS
        //--------------------------------------------------

        const hqX = canvas.width - 260;
        const hqY = 20;
        const hqW = 220;
        const hqH = 50;

        if (this.hitTest(click, hqX, hqY, hqW, hqH))
        {
            if (typeof saveManager !== "undefined" && saveManager && typeof saveManager.saveCurrent === "function") {
                saveManager.saveCurrent();
            }

            screenManager.changeScreenByName("hub");
            return;
        }

        //--------------------------------------------------
        // 2. PREVIEW BOX (SWAP MAP)
        //--------------------------------------------------
        
        const ddX = 1480;
        const ddW = 380;

        // Swap Map Button (top right of preview box)
        if (this.hitTest(click, ddX + ddW - 90, 130 + 10, 80, 30)) {
            CreepPreview.cycleMap();
            return;
        }

        //--------------------------------------------------
        // 3. RIGHT PANEL BUTTONS
        //--------------------------------------------------
        
        const ddY = 310;
        const ddH = 40;

        // Toggle Dropdown
        if (this.hitTest(click, ddX, ddY, ddW, ddH)) {
            this.showDefaultDropdown = !this.showDefaultDropdown;
            return;
        }

        // Dropdown Items
        if (this.showDefaultDropdown) {
            if (typeof creepTypes !== "undefined") {
                const customCreeps = (typeof currentSave !== "undefined" && currentSave && currentSave.customCreeps) ? currentSave.customCreeps : [];
                const totalOptions = creepTypes.length + customCreeps.length;

                for (let i = 0; i < totalOptions; i++) {
                    const itemY = ddY + ddH + 10 + (i * 30) - this.dropdownScroll;

                    if (
                        click.x >= ddX && click.x <= ddX + ddW &&
                        click.y >= itemY && click.y <= itemY + 30
                    ) {
                        if (i < creepTypes.length) {
                            this.loadDefaultCreep(i);
                        } else {
                            this.loadCustomCreep(customCreeps[i - creepTypes.length]);
                        }
                        this.showDefaultDropdown = false;
                        this.dropdownScroll = 0;
                        this.exportScroll = 0;
                        return;
                    }
                }
            }

            // Any click outside the items (including when creepTypes is undefined)
            // just closes the dropdown — it must NOT fall through to CREATE NEW.
            this.showDefaultDropdown = false;
            this.dropdownScroll = 0;
            return;
        }

        // Create New
        if (this.hitTest(click, ddX, 360, ddW, 40)) {
            this.newCreep();
            this.exportScroll = 0;
            return;
        }

        // ReadOnly Actions
        if (this.isReadOnly) {
            if (this.hitTest(click, ddX, 410, ddW, 40)) { // Save As New
                this.isReadOnly = false;
                this.creepId = this.generateId();
                this.exportScroll = 0;
                return;
            }
            return; // Ignore everything else if ReadOnly
        }

        // Save
        if (this.hitTest(click, ddX, 410, ddW, 40)) { 
            if (typeof currentSave !== "undefined" && currentSave) {
                if (!currentSave.customCreeps) currentSave.customCreeps = [];
                
                const newCreep = {
                    id: this.creepId,
                    name: this.fields[0].value,
                    sprite: this.sprite,
                    stats: {
                        hp: parseInt(this.fields[3].value) || 1,
                        energy: parseInt(this.fields[8].value) || 0,
                        recovery: parseInt(this.fields[9].value) || 0,
                        speed: parseInt(this.fields[4].value) || 0,
                        // fog of war: the editor has the field but never saved it, so every
                        // custom creep would have played with the default sight range
                        fog: parseInt(this.fields[5].value) || 0,
                        points: parseInt(this.fields[6].value) || 0,
                        spawnRate: parseInt(this.fields[7].value) || 0,
                        spawnCount: parseInt(this.fields[10].value) || 0,
                        width: this.spriteWidth,
                        height: this.spriteHeight
                    },
                    rules: {
                        social: this.rules[0].value,
                        light: this.rules[1].value,
                        danger: this.rules[2].value,
                        navigation: this.rules[3].value,
                        energyUse: this.rules[4].value
                    },
                    ability: this.abilityOptions[this.abilityIndex].name
                };

                const idx = currentSave.customCreeps.findIndex(c => c.id === this.creepId);
                if (idx >= 0) currentSave.customCreeps[idx] = newCreep;
                else currentSave.customCreeps.push(newCreep);

                saveManager.saveCurrent();

                // UPDATE PREVIEW ON SAVE
                CreepPreview.setCreep({
                    stats: newCreep.stats,
                    rules: newCreep.rules,
                    sprite: newCreep.sprite
                });
            }
            return;
        }

        // Delete
        if (this.hitTest(click, ddX, 460, ddW, 40)) { 
            if (typeof currentSave !== "undefined" && currentSave && currentSave.customCreeps) {
                currentSave.customCreeps = currentSave.customCreeps.filter(c => c.id !== this.creepId);
                saveManager.saveCurrent();
                this.newCreep(); // Reset to a new blank creep
            }
            return;
        }

        // Copy
        if (this.hitTest(click, ddX, 510, 180, 40)) { 
            const text = this.buildExportText();
            navigator.clipboard.writeText(text);
            return;
        }

        // Paste
        if (this.hitTest(click, ddX + 200, 510, 180, 40)) { 
            navigator.clipboard.readText().then(text => {
                this.parseText(text);
            }).catch(err => console.error("Clipboard read failed", err));
            return;
        }

        //--------------------------------------------------
        // 4. TYPE DROPDOWN
        //--------------------------------------------------

        if (this.hitTest(click, 260, 290, 140, 30))
        {
            this.creepTypeIndex++;
            if (this.creepTypeIndex >= this.creepTypeOptions.length) {
                this.creepTypeIndex = 0;
            }
            return;
        }

        //--------------------------------------------------
        // 5. GAME MODE DROPDOWN
        //--------------------------------------------------

        if (this.hitTest(click, 260, 395, 140, 30))
        {
            this.gameModeIndex++;
            if (this.gameModeIndex >= this.gameModeOptions.length) {
                this.gameModeIndex = 0;
            }
            return;
        }

        //--------------------------------------------------
        // 6. ABILITY DROPDOWN
        //--------------------------------------------------

        if (this.hitTest(click, 920, 560, 380, 40))
        {
            this.abilityIndex++;
            if (this.abilityIndex >= this.abilityOptions.length) {
                this.abilityIndex = 0;
            }
            return;
        }

        //--------------------------------------------------
        // 7. CR SLIDERS & ARROWS
        //--------------------------------------------------

        const crTrackX = 1060; // FIXED: Changed from 1010 to match draw()
        const crTrackW = 320;
        const crRowStartY = 190;
        const crRowH = 80; 

        for (let i = 0; i < this.rules.length; i++)
        {
            const rowY = crRowStartY + i * crRowH;

            if (this.hitTest(click, crTrackX - 10, rowY - 15, crTrackW + 20, 30))
            {
                const t = (click.x - crTrackX) / crTrackW;
                let v = 1.0 + t * 8.0;
                v = Math.round(v * 10) / 10;

                if (v < 1.0) { v = 1.0; }
                if (v > 9.0) { v = 9.0; }

                this.rules[i].value = v;
                return;
            }

            if (this.hitTest(click, 940, rowY - 15, 40, 24))
            {
                if (i > 0)
                {
                    const tmp = this.rules[i - 1];
                    this.rules[i - 1] = this.rules[i];
                    this.rules[i] = tmp;
                }
                return;
            }

            if (this.hitTest(click, 940, rowY + 10, 40, 24))
            {
                if (i < this.rules.length - 1)
                {
                    const tmp = this.rules[i + 1];
                    this.rules[i + 1] = this.rules[i];
                    this.rules[i] = tmp;
                }
                return;
            }
        }

        //--------------------------------------------------
        // 8. SPRITE GRID
        //--------------------------------------------------

        const cellSize = Math.floor(this.spriteEditorSize / Math.max(this.spriteWidth, this.spriteHeight));
        const gridW = this.spriteWidth * cellSize;
        const gridH = this.spriteHeight * cellSize;
        const gridX = 470 + Math.floor((420 - gridW) / 2);
        const gridY = this.spriteEditorY + Math.floor((this.spriteEditorSize - gridH) / 2);

        if (click.x >= gridX && click.x <= gridX + gridW && click.y >= gridY && click.y <= gridY + gridH)
        {
            const cx = Math.floor((click.x - gridX) / cellSize);
            const cy = Math.floor((click.y - gridY) / cellSize);

            if (cy >= 0 && cy < this.spriteHeight && cx >= 0 && cx < this.spriteWidth)
            {
                if (this.spriteTool === "ERASER") {
                    this.sprite[cy][cx] = 0;
                } else {
                    this.sprite[cy][cx] = this.spriteColor;
                }
            }

            return;
        }

        //--------------------------------------------------
        // 9. COLOR PALETTE & TOOLS
        //--------------------------------------------------
        
        const palStartX = 510;
        const palStartY = 700;
        const swatchSize = 35;
        const spacing = 15;

        for (let i = 0; i < 14; i++)
        {
            const row = Math.floor(i / 7);
            const col = i % 7;

            const sx = palStartX + (col * (swatchSize + spacing));
            const sy = palStartY + (row * (swatchSize + spacing));

            if (this.hitTest(click, sx, sy, swatchSize, swatchSize))
            {
                this.spriteColor = i + 1;
                this.spriteTool = "PENCIL";
                return;
            }
        }

        // Eraser
        if (this.hitTest(click, 510, 790, 100, 40))
        {
            this.spriteTool = "ERASER";
            return;
        }

        // Reset
        if (this.hitTest(click, 630, 790, 100, 40))
        {
            for (let y = 0; y < this.spriteHeight; y++) {
                for (let x = 0; x < this.spriteWidth; x++) {
                    this.sprite[y][x] = 0;
                }
            }
            return;
        }

        //--------------------------------------------------
        // 10. TEXT FIELDS
        //--------------------------------------------------

        if (this.activeField !== null && this.activeField.editing) {
            this.activeField.editing = false;
        }

        this.activeField = null;

        for (const field of this.fields)
        {
            if (this.hitTest(click, field.x, field.y, field.w, field.h))
            {
                const type = this.creepTypeOptions[this.creepTypeIndex];

                if (field.troopOnly && type === "VEHICLE") return;
                if (field.isCrew && type === "TROOP") return;

                this.activeField = field;
                return;
            }
        }
    }

    //==================================================================
    // DRAW PANEL
    //==================================================================

    drawPanel(ctx, x, y, w, h, title)
    {
        ctx.strokeStyle = "#d8b46a";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        ctx.fillStyle = "#d8c090";
        ctx.font = "20px Georgia";
        ctx.textAlign = "center";
        ctx.fillText(title, x + w / 2, y + 25);
    }

    //==================================================================
    // WRAP TEXT
    //==================================================================

    wrapText(ctx, text, x, y, maxWidth, lineHeight)
    {
        const words = text.split(" ");
        let line = "";
        let drawY = y;

        for (let n = 0; n < words.length; n++)
        {
            const testLine = line + words[n] + " ";
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;

            if (testWidth > maxWidth && n > 0)
            {
                ctx.fillText(line, x, drawY);
                line = words[n] + " ";
                drawY += lineHeight;
            }
            else
            {
                line = testLine;
            }
        }

        ctx.fillText(line, x, drawY);
    }

    //==================================================================
    // DRAW TEXT FIELD
    //==================================================================

    drawField(ctx, field)
    {
        let disabled = false;
        const type = this.creepTypeOptions[this.creepTypeIndex];

        if (field.troopOnly && type === "VEHICLE") disabled = true;
        if (field.isCrew && type === "TROOP") disabled = true;

        if (this.activeField === field && !disabled)
        {
            ctx.fillStyle = "rgba(216,180,106,0.18)";
            ctx.fillRect(field.x, field.y, field.w, field.h);
        }

        let borderColor = "#d8b46a";
        if (disabled) borderColor = "#555555";
        else if (this.activeField === field) borderColor = "#f4d18a";

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = (this.activeField === field && !disabled) ? 2 : 1;
        ctx.strokeRect(field.x, field.y, field.w, field.h);

        let text = field.value;
        if (this.activeField === field && this.cursorVisible && !disabled) {
            text += "|";
        }

        ctx.fillStyle = disabled ? "#666666" : "#d8c090";
        ctx.font = "18px Georgia";
        ctx.textAlign = "left";
        ctx.fillText(text, field.x + 8, field.y + 21);
    }

    //==================================================================
    // DRAW
    //==================================================================

    draw(ctx)
    {
        if (this.background && this.background.complete) {
            ctx.drawImage(this.background, 0, 0, canvas.width, canvas.height);
        }

        ctx.fillStyle = "rgba(0,0,0,0.75)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        //--------------------------------------------------
        // title
        //--------------------------------------------------

        ctx.fillStyle = "#d8b46a";
        ctx.font = "64px Georgia";
        ctx.textAlign = "center";
        ctx.fillText("CREEP EDITOR", canvas.width / 2, 90);

        //--------------------------------------------------
        // headquarters button
        //--------------------------------------------------

        const hqX = canvas.width - 260;
        const hqY = 20;
        const hqW = 220;
        const hqH = 50;

        ctx.fillStyle = "#2a1d10";
        ctx.fillRect(hqX, hqY, hqW, hqH);
        ctx.strokeStyle = "#d8b46a";
        ctx.lineWidth = 2;
        ctx.strokeRect(hqX, hqY, hqW, hqH);

        ctx.fillStyle = "#d8c090";
        ctx.font = "22px Georgia";
        ctx.fillText("HEADQUARTERS", hqX + hqW / 2, hqY + 33);

        //--------------------------------------------------
        // creep data panel (Left)
        //--------------------------------------------------

        this.drawPanel(ctx, 40, 130, 400, 750, "CREEP DATA");

        ctx.fillStyle = "#d8c090";
        ctx.font = "18px Georgia";
        ctx.textAlign = "left";

        ctx.fillText("ID : " + this.creepId, 60, 190);
        ctx.fillText("NAME", 60, 240);
        
        ctx.fillText("TYPE", 60, 310);
        ctx.strokeRect(260, 290, 140, 30);
        ctx.fillText(this.creepTypeOptions[this.creepTypeIndex] + " \u25BC", 270, 312);

        ctx.fillText("SIZE  W / H", 60, 360);

        ctx.fillText("GAME MODE", 60, 415);
        ctx.strokeRect(260, 395, 140, 30); 
        ctx.fillText(this.gameModeOptions[this.gameModeIndex] + " \u25BC", 270, 417);

        //--------------------------------------------------
        // stat labels
        //--------------------------------------------------

        ctx.fillStyle = "#d8c090";
        ctx.font = "18px Georgia";

        ctx.fillText("HIT POINTS", 60, 460);
        
        ctx.fillText("MAX SPEED", 60, 510);
        ctx.font = "14px Georgia";
        ctx.fillStyle = "#a08850";
        ctx.fillText("pixel/s", 370, 510);
        
        ctx.font = "18px Georgia";
        ctx.fillStyle = "#d8c090";
        ctx.fillText("FOG OF WAR", 60, 560);
        ctx.font = "14px Georgia";
        ctx.fillStyle = "#a08850";
        ctx.fillText("pixels", 370, 560);
        
        ctx.font = "18px Georgia";
        ctx.fillStyle = "#d8c090";
        ctx.fillText("POINTS", 60, 610);
        
        ctx.fillText("SPAWN RATE", 60, 660);
        ctx.font = "14px Georgia";
        ctx.fillStyle = "#a08850";
        ctx.fillText("seconds", 370, 660);
        
        ctx.font = "18px Georgia";
        ctx.fillStyle = "#d8c090";
        ctx.fillText("ENERGY", 60, 710);
        ctx.font = "14px Georgia";
        ctx.fillStyle = "#a08850";
        ctx.fillText("seconds", 370, 710);
        
        ctx.font = "18px Georgia";
        ctx.fillStyle = "#d8c090";
        ctx.fillText("RECOVERY", 60, 760);
        ctx.font = "14px Georgia";
        ctx.fillStyle = "#a08850";
        ctx.fillText("energy/s", 370, 760);
        
        ctx.font = "18px Georgia";
        ctx.fillStyle = "#d8c090";
        ctx.fillText("SPAWN POINTS", 60, 810);

        for (let i = 0; i < this.fields.length; i++) {
            this.drawField(ctx, this.fields[i]);
        }

        //--------------------------------------------------
        // sprite editor panel (Center)
        //--------------------------------------------------

        this.drawPanel(ctx, 470, 130, 420, 750, "SPRITE EDITOR");

        const cellSize = Math.floor(this.spriteEditorSize / Math.max(this.spriteWidth, this.spriteHeight));
        const gridW = this.spriteWidth * cellSize;
        const gridH = this.spriteHeight * cellSize;
        const gridX = 470 + Math.floor((420 - gridW) / 2);
        const gridY = this.spriteEditorY + Math.floor((this.spriteEditorSize - gridH) / 2);

        ctx.fillStyle = "#d8c090";
        ctx.font = "18px Georgia";
        ctx.textAlign = "center";

        ctx.fillText(this.spriteWidth + " x " + this.spriteHeight + " PIXELS", gridX + gridW / 2, 200);

        for (let y = 0; y < this.spriteHeight; y++) {
            for (let x = 0; x < this.spriteWidth; x++) {
                const px = gridX + x * cellSize;
                const py = gridY + y * cellSize;
                const colorId = this.sprite[y][x];

                ctx.fillStyle = "rgba(216,192,144,0.08)";
                ctx.fillRect(px, py, cellSize, cellSize);

                if (colorId > 0) {
                    ctx.fillStyle = this.colorPalette[colorId];
                    ctx.fillRect(px, py, cellSize, cellSize);
                }

                ctx.strokeStyle = "#777777";
                ctx.lineWidth = 1;
                ctx.strokeRect(px, py, cellSize, cellSize);
            }
        }

        //--------------------------------------------------
        // color palette
        //--------------------------------------------------
        
        const palStartX = 510;
        const palStartY = 700;
        const swatchSize = 35;
        const spacing = 15;

        for (let i = 0; i < 14; i++) {
            const row = Math.floor(i / 7);
            const col = i % 7;
            const sx = palStartX + (col * (swatchSize + spacing));
            const sy = palStartY + (row * (swatchSize + spacing));

            ctx.fillStyle = this.colorPalette[i + 1];
            ctx.fillRect(sx, sy, swatchSize, swatchSize);

            ctx.strokeStyle = (this.spriteColor === i + 1 && this.spriteTool === "PENCIL") ? "#ffffff" : "#555555";
            ctx.lineWidth = (this.spriteColor === i + 1 && this.spriteTool === "PENCIL") ? 3 : 1;
            ctx.strokeRect(sx, sy, swatchSize, swatchSize);
        }

        const eraserActive = this.spriteTool === "ERASER";
        ctx.strokeStyle = "#d8b46a";
        
        ctx.lineWidth = eraserActive ? 3 : 1;
        ctx.strokeRect(510, 790, 100, 40);
        ctx.lineWidth = 1;
        ctx.strokeRect(630, 790, 100, 40);

        ctx.fillStyle = "#d8c090";
        ctx.font = "18px Georgia";
        ctx.fillText("ERASER", 560, 817);
        ctx.fillText("RESET", 680, 817);

        //--------------------------------------------------
        // behavior rules panel (Right)
        //--------------------------------------------------

        this.drawPanel(ctx, 930, 130, 520, 750, "BEHAVIOR RULES");

        const crTrackX = 1060;
        const crTrackW = 320;
        const crRowStartY = 190;
        const crRowH = 80; 

        ctx.textAlign = "left";

        for (let i = 0; i < this.rules.length; i++) {
            const rule = this.rules[i];
            const rowY = crRowStartY + i * crRowH;

            ctx.strokeStyle = "rgba(216,180,106,0.3)";
            ctx.lineWidth = 1;
            ctx.strokeRect(940, rowY - 20, 40, 48);

            ctx.fillStyle = "#d8b46a";
            ctx.font = "16px Georgia";
            ctx.textAlign = "center";
            ctx.fillText("\u25B2", 960, rowY - 2);
            ctx.fillText("\u25BC", 960, rowY + 22);

            ctx.fillStyle = "#d8c090";
            ctx.font = "16px Georgia";
            ctx.textAlign = "left";
            ctx.fillText(rule.label, crTrackX, rowY - 18);

            ctx.textAlign = "right";
            ctx.fillText(rule.value.toFixed(1), crTrackX + crTrackW, rowY - 18);

            ctx.strokeStyle = "#d8b46a";
            ctx.lineWidth = 2;

            ctx.beginPath();
            ctx.moveTo(crTrackX, rowY);
            ctx.lineTo(crTrackX + crTrackW, rowY);
            ctx.stroke();

            for (let t = 0; t <= 8; t++) {
                const tx = crTrackX + (t / 8) * crTrackW;
                ctx.beginPath();
                ctx.moveTo(tx, rowY - 5);
                ctx.lineTo(tx, rowY + 5);
                ctx.stroke();
            }

            const markerX = crTrackX + ((rule.value - 1) / 8) * crTrackW;
            ctx.fillStyle = "#3a7cff";
            ctx.fillRect(markerX - 3, rowY - 14, 6, 28);

            const lowWord = rule.low.replace(/^[0-9]\s*=\s*/, "");
            const highWord = rule.high.replace(/^[0-9]\s*=\s*/, "");

            ctx.fillStyle = "#a08850";
            ctx.font = "12px Georgia";
            ctx.textAlign = "left";
            ctx.fillText(lowWord, crTrackX, rowY + 20);
            ctx.textAlign = "right";
            ctx.fillText(highWord, crTrackX + crTrackW, rowY + 20);
        }

        ctx.fillStyle = "#d8c090";
        ctx.font = "18px Georgia";
        ctx.textAlign = "left";

        ctx.fillText("ABILITY", 950, 560);
        ctx.strokeRect(970, 580, 380, 40);
        ctx.fillText(this.abilityOptions[this.abilityIndex].name + " \u25BC", 990, 607);

        ctx.strokeStyle = "#d8b46a";
        ctx.lineWidth = 1;
        ctx.strokeRect(970, 640, 440, 90);

        ctx.fillStyle = "#a08850";
        ctx.font = "14px Georgia";
        ctx.fillText("DESCRIPTION", 980, 662);

        ctx.fillStyle = "#d8c090";
        ctx.font = "15px Georgia";
        this.wrapText(ctx, this.abilityOptions[this.abilityIndex].desc, 980, 688, 420, 20);

        //--------------------------------------------------
        // CREW FIELD (Under Ability)
        //--------------------------------------------------
        
        const crewField = this.fields.find(f => f.isCrew);
        if (crewField) {
            ctx.fillStyle = "#d8c090";
            ctx.font = "18px Georgia";
            ctx.textAlign = "left";
            ctx.fillText("CREW #", 970, 760);
            this.drawField(ctx, crewField);
        }

        //--------------------------------------------------
        // RIGHT SIDE PANELS
        //--------------------------------------------------

        const ddX = 1480;
        const ddW = 380;

        // 1. PREVIEW BOX
        this.drawPanel(ctx, ddX, 130, ddW, 170, "PREVIEW");
        // Call the preview system
        CreepPreview.draw(ctx, ddX, 130, ddW, 170); 

        // 2. LOAD DEFAULT DROPDOWN
        const ddY = 310;
        const ddH = 40;
        ctx.fillStyle = "#2a1d10";
        ctx.fillRect(ddX, ddY, ddW, ddH);
        ctx.strokeStyle = "#d8b46a";
        ctx.lineWidth = 2;
        ctx.strokeRect(ddX, ddY, ddW, ddH);
        ctx.fillStyle = "#d8c090";
        ctx.font = "18px Georgia";
        ctx.textAlign = "center";
        
        // Button text — find the loaded default creep by rawId, not by parsing "CREEP<n>"
        let ddLabel = "LOAD CREEP \u25BC";
        if (this.isReadOnly && typeof creepTypes !== "undefined") {
            const idx = creepTypes.findIndex(t => t && t.rawId && String(t.rawId).toUpperCase() === this.creepId);
            if (idx >= 0) {
                // Shorten name for button too
                let shortName = creepTypes[idx].name.split("+")[0].replace(/vehicle/gi, "").trim().toUpperCase();
                ddLabel = shortName + " \u25BC";
            }
        }
        ctx.fillText(ddLabel, ddX + ddW / 2, ddY + 26);

        // 3. ACTION BUTTONS (Only draw if menu is closed)
        if (!this.showDefaultDropdown) {
            const btnY = 360;
            ctx.fillStyle = "#2a1d10";
            ctx.fillRect(ddX, btnY, ddW, 40);
            ctx.strokeStyle = "#d8b46a";
            ctx.lineWidth = 2;
            ctx.strokeRect(ddX, btnY, ddW, 40);
            ctx.fillStyle = "#d8c090";
            ctx.font = "18px Georgia";
            ctx.textAlign = "center";
            ctx.fillText("CREATE NEW CUSTOM CREEP", ddX + ddW / 2, btnY + 26);

            if (this.isReadOnly) {
                // Save As New
                const saY = 410;
                ctx.fillStyle = "#5a4020";
                ctx.fillRect(ddX, saY, ddW, 40);
                ctx.strokeStyle = "#d8b46a";
                ctx.strokeRect(ddX, saY, ddW, 40);
                ctx.fillStyle = "#fff0c0";
                ctx.fillText("SAVE AS NEW CUSTOM CREEP", ddX + ddW / 2, saY + 26);
            } else {
                // Save & Delete
                const svY = 410;
                ctx.fillStyle = "#2a1d10";
                ctx.fillRect(ddX, svY, ddW, 40);
                ctx.strokeStyle = "#d8b46a";
                ctx.strokeRect(ddX, svY, ddW, 40);
                ctx.fillStyle = "#d8c090";
                ctx.fillText("SAVE TO GAME SLOT", ddX + ddW / 2, svY + 26);

                const dlY = 460;
                ctx.fillStyle = "#2a1d10";
                ctx.fillRect(ddX, dlY, ddW, 40);
                ctx.strokeStyle = "#d8b46a";
                ctx.strokeRect(ddX, dlY, ddW, 40);
                ctx.fillStyle = "#d8c090";
                ctx.fillText("DELETE FROM GAME SLOT", ddX + ddW / 2, dlY + 26);
            }

            // 4. COPY / PASTE BUTTONS
            const ctY = 510;
            ctx.fillStyle = "#2a1d10";
            ctx.fillRect(ddX, ctY, 180, 40);
            ctx.strokeStyle = "#d8b46a";
            ctx.lineWidth = 2;
            ctx.strokeRect(ddX, ctY, 180, 40);

            const iconX = ddX + 30;
            const iconY = ctY + 12;
            ctx.strokeStyle = "#d8c090";
            ctx.lineWidth = 1;
            ctx.strokeRect(iconX + 4, iconY - 4, 12, 12);
            ctx.fillStyle = "#2a1d10";
            ctx.fillRect(iconX, iconY, 12, 12);
            ctx.strokeRect(iconX, iconY, 12, 12);

            ctx.fillStyle = "#d8c090";
            ctx.font = "18px Georgia";
            ctx.textAlign = "left";
            ctx.fillText("COPY", iconX + 25, ctY + 26);

            const ptX = ddX + 200;
            ctx.fillStyle = "#2a1d10";
            ctx.fillRect(ptX, ctY, 180, 40);
            ctx.strokeStyle = "#d8b46a";
            ctx.strokeRect(ptX, ctY, 180, 40);
            
            const pIconX = ptX + 30;
            ctx.strokeRect(pIconX, ctY + 10, 12, 14);
            ctx.fillStyle = "#d8c090";
            ctx.fillRect(pIconX + 3, ctY + 7, 6, 4);

            ctx.fillStyle = "#d8c090";
            ctx.fillText("PASTE", pIconX + 25, ctY + 26);

            // 5. EXPORT BOX
            const fixedExportY = 560;
            ctx.fillStyle = "#111";
            ctx.fillRect(ddX, fixedExportY, ddW, 320);
            ctx.strokeStyle = "#d8b46a";
            ctx.lineWidth = 2;
            ctx.strokeRect(ddX, fixedExportY, ddW, 320);
            
            const fileText = this.buildExportText();
            const lines = fileText.split("\n");
            
            ctx.fillStyle = "#88ff88";
            ctx.font = "12px monospace";
            ctx.textAlign = "left";
            
            ctx.save();
            ctx.beginPath();
            ctx.rect(ddX + 10, fixedExportY + 10, 360, 300);
            ctx.clip();
            
            for (let i = 0; i < lines.length; i++) {
                const lineY = fixedExportY + 25 + (i * 15) - this.exportScroll;
                if (lineY > fixedExportY && lineY < fixedExportY + 320) {
                    ctx.fillText(lines[i], ddX + 10, lineY);
                }
            }
            ctx.restore();
        } else {
            // 6. DROPDOWN OVERLAY (Draw only if open)
            if (typeof creepTypes !== "undefined") {
                const customCreeps = (typeof currentSave !== "undefined" && currentSave && currentSave.customCreeps) ? currentSave.customCreeps : [];
                const totalOptions = creepTypes.length + customCreeps.length;

                // Save and clip to prevent drawing over the buttons below
                ctx.save();
                ctx.beginPath();
                ctx.rect(ddX, ddY + ddH + 10, ddW, 400); 
                ctx.clip();

                for (let i = 0; i < totalOptions; i++) {
                    const itemY = ddY + ddH + 10 + (i * 30) - this.dropdownScroll;
                    
                    if (itemY < ddY + ddH - 30 || itemY > ddY + ddH + 400) continue;

                    const itemH = 30;

                    const hovered = (
                        input.mouseX >= ddX && input.mouseX <= ddX + ddW &&
                        input.mouseY >= itemY && input.mouseY <= itemY + itemH
                    );
                    
                    ctx.fillStyle = hovered ? "#5a4020" : "#1a1108";
                    ctx.fillRect(ddX, itemY, ddW, itemH);
                    
                    ctx.strokeStyle = "#555";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(ddX, itemY, ddW, itemH);

                    ctx.fillStyle = "#d8c090";
                    ctx.textAlign = "left";
                    
                    if (i < creepTypes.length) {
                        let shortName = creepTypes[i].name.split("+")[0].replace(/vehicle/gi, "").trim().toUpperCase();
                        ctx.fillText(shortName + " (DEFAULT)", ddX + 10, itemY + 20);
                    } else {
                        const c = customCreeps[i - creepTypes.length];
                        ctx.fillText(c.name.toUpperCase() + " (CUSTOM)", ddX + 10, itemY + 20);
                    }
                }

                // Draw a thicker, more visible scrollbar
                if (totalOptions * 30 > 400) {
                    const barHeight = Math.max(30, 400 * (400 / (totalOptions * 30)));
                    const barY = ddY + ddH + 10 + (this.dropdownScroll / (totalOptions * 30)) * 400;
                    ctx.fillStyle = "#d8b46a"; // Brighter scrollbar
                    ctx.fillRect(ddX + ddW - 12, barY, 8, barHeight);
                }

                ctx.restore();
            }
        }

    } // closes draw()
} // closes class

const screenCreepEditor =
    new ScreenCreepEditor();