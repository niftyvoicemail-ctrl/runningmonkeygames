/*
==============================================================================
SCREEN GAME MODE
==============================================================================

PURPOSE
------------------------------------------------------------------------------

Choose which game mode to play, then hand control to gameplay.

GM02 is retired - gravity now always lines up with the viewing
direction, so there are only two modes.

==============================================================================
SCREEN FLOW
------------------------------------------------------------------------------

screen-hub.js
    |
    +-- Start Game
            |
            v
    screen-gameMode.js
            |
            +-- Bomber
            |
            +-- Anti-Aircraft
            |
            +-- Back To Main Hub

==============================================================================
*/

class ScreenGameMode extends MenuScreen
{
    constructor()
    {
        super("SELECT GAME MODE");
        
        this.background = new Image();
        this.background.src = "assets/104-menu_gameMode.png";
    }

    //----------------------------------------------------------------------
    // open
    //----------------------------------------------------------------------

    open()
    {
        console.log("GAME MODE OPEN");

        this.setLines(
        [
            "the next screen takes the photo",
            "that becomes your battlefield"
        ]);

        this.setButtons(
        [
            {
                label: "BOMBER",
                action: () => startGameplay("gm01")
            },

            {
                label: "ANTI-AIRCRAFT",
                action: () => startGameplay("gm03")
            },

            {
                label: "BACK TO MAIN HUB",
                action: () => screenManager.changeScreenByName("hub")
            }
        ]);
    }

    //----------------------------------------------------------------------
    // layout (overrides MenuScreen to give us a fixed starting Y)
    //----------------------------------------------------------------------

    layout()
    {
        const btnW = 500;
        const btnH = 70;
        const gap = 20;
        
        // MOVED DOWN: Start the buttons at 450 to sit in the empty void
        const startY = 450; 
        
        const x = (canvas.width - btnW) / 2;

        for (let i = 0; i < this.buttons.length; i++)
        {
            const b = this.buttons[i];
            b.x = x;
            b.y = startY + i * (btnH + gap);
            b.w = btnW;
            b.h = btnH;
        }
    }

    //----------------------------------------------------------------------
    // draw (overrides MenuScreen to remove hover and add background)
    //----------------------------------------------------------------------

    draw(ctx)
    {
        // 1. Background Image
        if (this.background && this.background.complete)
        {
            ctx.drawImage(this.background, 0, 0, canvas.width, canvas.height);
        }
        else
        {
            ctx.fillStyle = "#111111";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        // 2. Dark Overlay
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 3. Title
        ctx.fillStyle = "#d8b46a";
        ctx.font = "64px Georgia";
        ctx.textAlign = "center";
        
        // Add a slight shadow so it pops off the bright spot
        ctx.shadowColor = "rgba(0,0,0,0.9)";
        ctx.shadowBlur = 10;
        ctx.shadowOffsetY = 4;
        
        ctx.fillText(this.title, canvas.width / 2, 120);

        // 4. Subtitle Lines
        ctx.font = "18px Georgia";
        ctx.fillStyle = "#b99d67";
        
        // MOVED DOWN: Start the lines at 360 to sit just above the buttons
        let lineY = 360; 
        
        for (const line of this.lines)
        {
            ctx.fillText(line, canvas.width / 2, lineY);
            lineY += 25;
        }
        
        // Turn off shadows for the buttons
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // 5. Buttons (Static style, no hover)
        this.layout();

        for (const b of this.buttons)
        {
            // Background
            ctx.fillStyle = "#2a1d10";
            ctx.fillRect(b.x, b.y, b.w, b.h);

            // Border
            ctx.strokeStyle = "#d8b46a";
            ctx.lineWidth = 2;
            ctx.strokeRect(b.x, b.y, b.w, b.h);

            // Text
            ctx.fillStyle = "#d8c090";
            ctx.font = "26px Georgia";
            ctx.textAlign = "center";
            ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 8);
        }
    }
}

const screenGameMode = new ScreenGameMode();