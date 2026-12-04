/*
==============================================================================
SCREEN HUB
==============================================================================

The Main Hub.

Your flow doc in screen-manager.js describes the hub as part of
the screen manager, but that class is deliberately navigation-only
("knows NOTHING about gameplay"). So the hub gets its own screen,
and the manager just routes to it like any other.

==============================================================================
SCREEN FLOW
------------------------------------------------------------------------------

screen-menu.js
    |
    v
screen-hub.js
    |
    +-- Start Game ----------> screen-gameMode.js
    |
    +-- Upgrades ------------> screen-upgrade.js
    |
    +-- Badge Room ----------> screen-badgeRoom.js
    |
    +-- Loadout -------------> screen-loadout.js
    |
    +-- Creep Editor --------> screen-creepEditor.js
    |
    +-- Return To Save Menu -> screen-menu.js

==============================================================================
*/

class ScreenHub extends MenuScreen
{
    constructor()
    {
        super("HEADQUARTERS");

        this.background = new Image();
        this.background.src = "assets/103-menu_main.png";

        this.background.onload = () => {
            console.log("HUB BACKGROUND LOADED");
        };

        this.background.onerror = () => {
            console.log("HUB BACKGROUND FAILED");
        };
    }
    //end

    //----------------------------------------------------------------------
    // open
    //----------------------------------------------------------------------

    open()
    {
        console.log("HUB OPEN");
        this.refresh();
    }

    //----------------------------------------------------------------------
    // refresh
    //----------------------------------------------------------------------

    refresh()
    {
        const name =
            currentSave
                ? currentSave.playerName
                : "no save loaded";

        this.setLines([]);

        this.setButtons(
        [
            {
                label: "Start Game",
                action: () => screenManager.changeScreenByName("gameMode")
            },
            {
                label: "Upgrades",
                action: () => screenManager.changeScreenByName("upgrade")
            },
            {
                label: "Badge Room",
                action: () => screenManager.changeScreenByName("badgeRoom")
            },
            {
                label: "Loadout",
                action: () => screenManager.changeScreenByName("loadout")
            },
            {
                label: "Creep Editor",
                action: () => screenManager.changeScreenByName("creepEditor")
            },
            {
                label: "Return To Save Menu",
                action: () =>
                {
                    saveManager.saveCurrent();
                    screenManager.changeScreenByName("menu");
                }
            }
        ]);
    }

    //----------------------------------------------------------------------
    // draw (Overridden to remove hover and brighten background)
    //----------------------------------------------------------------------

    draw(ctx)
    {
        //------------------------------------------------------
        // background image
        //------------------------------------------------------

        if (
            this.background &&
            this.background.complete
        )
        {
            ctx.drawImage(
                this.background,
                0,
                0,
                canvas.width,
                canvas.height
            );
        }
        else
        {
            ctx.fillStyle =
                "#111111";

            ctx.fillRect(
                0,
                0,
                canvas.width,
                canvas.height
            );
        }

        //------------------------------------------------------
        // dark overlay (Brightened to 0.45)
        //------------------------------------------------------

        ctx.fillStyle =
            "rgba(0,0,0,0.45)";

        ctx.fillRect(
            0,
            0,
            canvas.width,
            canvas.height
        );

        //------------------------------------------------------
        // title
        //------------------------------------------------------

        ctx.fillStyle = "#d8b46a";
        ctx.textAlign = "center";
        ctx.font = "bold 64px Georgia";

        ctx.fillText(
            this.title,
            canvas.width / 2,
            90
        );

        //------------------------------------------------------
        // draw buttons statically (No hover)
        //------------------------------------------------------

        this.layout(); // Ensures buttons have up-to-date x, y, w, h

        for (const b of this.buttons)
        {
            // Background
            ctx.fillStyle = "#2a1d10";
            ctx.fillRect(
                b.x,
                b.y,
                b.w,
                b.h
            );

            // Border
            ctx.strokeStyle = "#d8b46a";
            ctx.lineWidth = 2;
            ctx.strokeRect(
                b.x,
                b.y,
                b.w,
                b.h
            );

            // Text
            ctx.fillStyle = "#d8c090";
            ctx.font = "26px Georgia";
            ctx.textAlign = "center";

            ctx.fillText(
                b.label,
                b.x + b.w / 2,
                b.y + b.h / 2 + 6
            );
        }

        ctx.textAlign = "left";
    }
}

const screenHub = new ScreenHub();