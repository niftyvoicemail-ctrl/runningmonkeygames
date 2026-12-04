/*
==============================================================================
SCREEN BADGE ROOM
==============================================================================
*/

const badgeRanks = [
    "RECRUIT", "PRIVATE", "CORPORAL", "SERGEANT", "LIEUTENANT",
    "CAPTAIN", "MAJOR", "COLONEL", "GENERAL", "SUPREME COMMANDER"
];

const badgeGoals = [10, 100, 1000, 10000, 100000, 1000000, 10000000, 100000000, 1000000000, 10000000000];
const timeGoals  = [100, 1000, 10000, 100000, 1000000, 10000000, 100000000, 1000000000, 10000000000, 100000000000];
const taskGoals  = [5, 50, 500, 5000, 50000, 500000, 5000000, 50000000, 500000000, 5000000000];

// Rank specific tasks (Mocked for now)
const rankTasks = [
    "Kill 5 troops with fire",
    "Kill 50 troops with fire",
    "Kill 500 troops with fire",
    "Kill 5K troops with fire",
    "Kill 50K troops with fire",
    "Kill 500K troops with fire",
    "Kill 5M troops with fire",
    "Kill 50M troops with fire",
    "Kill 500M troops with fire",
    "Kill 5B troops with fire"
];

class ScreenBadgeRoom
{
    constructor()
    {
        this.background = new Image();
        this.background.src = "assets/107-menu_badgeRoom.png";
    }

    //------------------------------------------------------------------
    // open
    //------------------------------------------------------------------

    open()
    {
        console.log("BADGE ROOM OPEN");

        if (currentSave && currentSave.statistics) {
            if (currentSave.statistics.gm01Kills === undefined) currentSave.statistics.gm01Kills = 0;
            if (currentSave.statistics.gm03Kills === undefined) currentSave.statistics.gm03Kills = 0;
            if (currentSave.statistics.rankTaskCount === undefined) currentSave.statistics.rankTaskCount = 0;
            if (currentSave.statistics.gamesPlayed === undefined) currentSave.statistics.gamesPlayed = 1;
        }
    }

    //------------------------------------------------------------------
    // format number
    //------------------------------------------------------------------

    formatNumber(value)
    {
        if (value >= 1000000000) return (value / 1000000000).toFixed(1) + "B";
        if (value >= 1000000) return (value / 1000000).toFixed(1) + "M";
        if (value >= 1000) return (value / 1000).toFixed(1) + "K";
        return Math.floor(value).toString();
    }

    //------------------------------------------------------------------
    // draw dial (Counter-Clockwise with Units)
    //------------------------------------------------------------------

    drawDial(ctx, x, y, radius, value, maxValue, title, unit)
    {
        const startAngle = Math.PI * 0.75;
        const endAngle = Math.PI * 2.25;
        const sweep = endAngle - startAngle; // 1.5 PI

        // Background ring
        ctx.strokeStyle = "#9da3a8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, radius, startAngle, endAngle, true);
        ctx.stroke();
        ctx.lineWidth = 1;

        // Ticks & Labels
        ctx.fillStyle = "#d8c090";
        ctx.font = "14px Georgia";
        ctx.textAlign = "center";

        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const angle = startAngle - (t * sweep);
            const innerR = radius - 10;
            const outerR = radius + 5;

            // Draw Tick
            ctx.strokeStyle = "#9da3a8";
            ctx.beginPath();
            ctx.moveTo(x + Math.cos(angle) * innerR, y + Math.sin(angle) * innerR);
            ctx.lineTo(x + Math.cos(angle) * outerR, y + Math.sin(angle) * outerR);
            ctx.stroke();

            // Add text at 0, 40%, 60%, 100%
            if (i === 0 || i === 4 || i === 6 || i === 10) {
                const textR = radius + 22;
                const tx = x + Math.cos(angle) * textR;
                const ty = y + Math.sin(angle) * textR;
                
                let labelVal = maxValue * t;
                let label = "";
                
                if (maxValue <= 5) label = labelVal.toFixed(1);
                else label = this.formatNumber(labelVal);
                
                if (i === 0) label = "0"; 
                if (i === 10) label = this.formatNumber(maxValue);
                
                ctx.fillText(label, tx, ty + 5);
            }
        }

        // Needle
        let clampedValue = Math.min(value, maxValue);
        const needleAngle = startAngle - ((clampedValue / maxValue) * sweep);

        ctx.strokeStyle = "#d85050";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(needleAngle) * radius, y + Math.sin(needleAngle) * radius);
        ctx.stroke();
        ctx.lineWidth = 1;

        // Center Post
        ctx.fillStyle = "#9da3a8";
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Title & Value
        ctx.fillStyle = "#d8c090";
        ctx.font = "18px Georgia";
        ctx.fillText(title, x, y + radius + 50);

        ctx.font = "20px Georgia";
        ctx.fillStyle = "#d8b46a";
        ctx.fillText(this.formatNumber(value) + " " + unit, x, y + radius + 75);
    }

    //------------------------------------------------------------------
    // draw tube (Flush Base, Bigger Bulb, Bigger Plaque)
    //------------------------------------------------------------------

    drawTube(ctx, x, y, w, h, value, maxValue, label, unit)
    {
        const progress = Math.min(1, value / maxValue);
        const isFull = progress >= 1;

        // 1. Liquid Fill (Background)
        if (progress > 0) {
            const fillHeight = h * progress;
            ctx.fillStyle = "#9da3a8";
            ctx.fillRect(x + 2, y + h, w - 4, -fillHeight);
            ctx.fillStyle = "rgba(255,255,255,0.4)";
            ctx.fillRect(x + 6, y + h, 8, -fillHeight);
        }

        // 2. The Bulb Fill
        if (isFull) {
            ctx.beginPath();
            ctx.arc(x + w / 2, y - 15, 26, 0, Math.PI * 2);
            ctx.fillStyle = "#9da3a8";
            ctx.fill();
            
            ctx.beginPath();
            ctx.arc(x + w / 2 - 6, y - 21, 6, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.7)";
            ctx.fill();
        }

        // 3. Tube Outline & Bulb Outline
        ctx.strokeStyle = "#d0d0d0";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
        
        ctx.beginPath();
        ctx.arc(x + w / 2, y - 15, 26, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.stroke();

        // 4. Tick Marks
        ctx.strokeStyle = "#b89040";
        ctx.lineWidth = 4; 
        for (let mark = 1; mark <= 4; mark++) {
            const markY = y + h - (mark * (h / 4));
            ctx.beginPath();
            ctx.moveTo(x - 12, markY);
            ctx.lineTo(x + w + 12, markY);
            ctx.stroke();
        }

        // 5. Brass Plaque
        const plaqueW = 140;
        const plaqueH = 50;
        const plaqueX = x + (w / 2) - (plaqueW / 2);
        const plaqueY = y + h + 10;

        ctx.fillStyle = "#d8b46a";
        ctx.fillRect(plaqueX, plaqueY, plaqueW, plaqueH);
        ctx.strokeStyle = "#8b6a2b";
        ctx.lineWidth = 2;
        ctx.strokeRect(plaqueX, plaqueY, plaqueW, plaqueH);

        ctx.fillStyle = "#111111";
        ctx.font = "bold 12px Georgia";
        ctx.textAlign = "center";
        ctx.fillText(label, x + w / 2, plaqueY + 18);

        ctx.font = "bold 16px Georgia";
        let goalText = this.formatNumber(maxValue);
        if (unit) goalText += " " + unit;
        ctx.fillText(goalText, x + w / 2, plaqueY + 38);
    }

    //------------------------------------------------------------------
    // draw rank badge (Fancier per rank)
    //------------------------------------------------------------------

    drawRankBadge(ctx, x, y, size, rank)
    {
        ctx.save();
        ctx.translate(x, y);
        
        // Metallic brass color
        ctx.fillStyle = "#d8b46a";
        ctx.strokeStyle = "#8b6a2b";
        ctx.lineWidth = 2;

        if (rank < 3) {
            // Chevrons (Recruit, Private, Corporal)
            const chevronCount = rank + 1;
            for (let i = 0; i < chevronCount; i++) {
                const cy = (i * 20) - (chevronCount * 10);
                ctx.beginPath();
                ctx.moveTo(-size, cy + 10);
                ctx.lineTo(0, cy - 10);
                ctx.lineTo(size, cy + 10);
                ctx.lineTo(size, cy);
                ctx.lineTo(0, cy - 20);
                ctx.lineTo(-size, cy);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
        } else if (rank < 6) {
            // Bars (Sergeant, Lieutenant, Captain)
            const barCount = rank - 2;
            for (let i = 0; i < barCount; i++) {
                const bx = (i * 15) - ((barCount - 1) * 7.5);
                ctx.fillRect(bx - 5, -size, 10, size * 2);
                ctx.strokeRect(bx - 5, -size, 10, size * 2);
            }
        } else {
            // Stars (Major and up)
            const starCount = rank - 5;
            for (let i = 0; i < starCount; i++) {
                let sx = 0, sy = 0;
                if (starCount === 1) { sx = 0; sy = 0; }
                else if (starCount === 2) { sx = (i === 0 ? -15 : 15); sy = 0; }
                else if (starCount === 3) { sx = (i === 0 ? 0 : (i === 1 ? -20 : 20)); sy = (i === 0 ? -15 : 10); }
                else { sx = (i === 0 ? 0 : (i === 1 ? -20 : (i === 2 ? 20 : 0))); sy = (i === 0 ? -15 : (i === 3 ? 15 : 10)); }

                this.drawStar(ctx, sx, sy, 5, size * 0.7, size * 0.3);
            }
        }

        ctx.restore();
    }

    drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius)
    {
        let rot = Math.PI / 2 * 3;
        let x = cx;
        let y = cy;
        let step = Math.PI / spikes;

        ctx.beginPath();
        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
            x = cx + Math.cos(rot) * outerRadius;
            y = cy + Math.sin(rot) * outerRadius;
            ctx.lineTo(x, y);
            rot += step;

            x = cx + Math.cos(rot) * innerRadius;
            y = cy + Math.sin(rot) * innerRadius;
            ctx.lineTo(x, y);
            rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    //------------------------------------------------------------------
    // update
    //------------------------------------------------------------------

    update(delta)
    {
        const click = input.takeClick();
        if (!click) return;

        const stats = currentSave.statistics;
        const rank = currentSave.career.currentRank;

        //--------------------------------------------------
        // HEADQUARTERS
        //--------------------------------------------------
        const hqX = canvas.width - 260;
        const hqY = 20;

        if (click.x >= hqX && click.x <= hqX + 220 && click.y >= hqY && click.y <= hqY + 50)
        {
            saveManager.saveCurrent();
            screenManager.changeScreenByName("hub");
            return;
        }

        //--------------------------------------------------
        // DEBUG BUTTONS
        //--------------------------------------------------
        const dbgX = 40;
        const dbgW = 160;
        const dbgH = 40;
        let dbgY = 120;

        if (click.x >= dbgX && click.x <= dbgX + dbgW && click.y >= dbgY && click.y <= dbgY + dbgH) { stats.totalBodyCount += 1000; saveManager.saveCurrent(); return; } dbgY += 50;
        if (click.x >= dbgX && click.x <= dbgX + dbgW && click.y >= dbgY && click.y <= dbgY + dbgH) { stats.totalPlayTime += 1000; saveManager.saveCurrent(); return; } dbgY += 50;
        if (click.x >= dbgX && click.x <= dbgX + dbgW && click.y >= dbgY && click.y <= dbgY + dbgH) { stats.gm01Kills += 100; saveManager.saveCurrent(); return; } dbgY += 50;
        if (click.x >= dbgX && click.x <= dbgX + dbgW && click.y >= dbgY && click.y <= dbgY + dbgH) { stats.gm03Kills += 100; saveManager.saveCurrent(); return; } dbgY += 50;
        if (click.x >= dbgX && click.x <= dbgX + dbgW && click.y >= dbgY && click.y <= dbgY + dbgH) { stats.rankTaskCount += 10; saveManager.saveCurrent(); return; } dbgY += 50;
        if (click.x >= dbgX && click.x <= dbgX + dbgW && click.y >= dbgY && click.y <= dbgY + dbgH) { 
            stats.totalBodyCount = 0; stats.totalPlayTime = 0; stats.gm01Kills = 0; stats.gm03Kills = 0; stats.rankTaskCount = 0;
            currentSave.career.currentRank = 0; currentSave.career.upgradePoints = 0; saveManager.saveCurrent(); return; 
        }

        //--------------------------------------------------
        // PROMOTION BUTTON
        //--------------------------------------------------
        const promoteX = canvas.width - 520;
        const promoteY = 20;
        
        const goal = badgeGoals[rank];
        const timeGoal = timeGoals[rank];
        const taskGoal = taskGoals[rank];

        const isReady = 
            stats.totalBodyCount >= goal &&
            stats.totalPlayTime >= timeGoal &&
            stats.gm01Kills >= goal &&
            stats.gm03Kills >= goal &&
            stats.rankTaskCount >= taskGoal;

        if (isReady) {
            if (click.x >= promoteX && click.x <= promoteX + 220 && click.y >= promoteY && click.y <= promoteY + 50) {
                if (currentSave.career.currentRank < badgeRanks.length - 1) {
                    currentSave.career.currentRank++;
                    currentSave.career.upgradePoints += 3;
                    saveManager.saveCurrent();
                }
            }
        }
    }

    //------------------------------------------------------------------
    // draw
    //------------------------------------------------------------------

    draw(ctx)
    {
        // Background
        if (this.background && this.background.complete) {
            ctx.drawImage(this.background, 0, 0, canvas.width, canvas.height);
        }
        
        // Overlay
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const rank = currentSave.career.currentRank;
        const stats = currentSave.statistics;

        //--------------------------------------------------
        // HEADQUARTERS & PROMOTE BUTTONS
        //--------------------------------------------------
        const hqX = canvas.width - 260;
        ctx.fillStyle = "#2a1d10";
        ctx.fillRect(hqX, 20, 220, 50);
        ctx.strokeStyle = "#d8b46a";
        ctx.lineWidth = 2;
        ctx.strokeRect(hqX, 20, 220, 50);
        ctx.fillStyle = "#d8c090";
        ctx.font = "22px Georgia";
        ctx.textAlign = "center";
        ctx.fillText("HEADQUARTERS", hqX + 110, 53);

        const promoteX = canvas.width - 520;
        const promoteY = 20;
        const goal = badgeGoals[rank];
        const timeGoal = timeGoals[rank];
        const taskGoal = taskGoals[rank];

        const isReady = 
            stats.totalBodyCount >= goal &&
            stats.totalPlayTime >= timeGoal &&
            stats.gm01Kills >= goal &&
            stats.gm03Kills >= goal &&
            stats.rankTaskCount >= taskGoal;

        ctx.fillStyle = isReady ? "#204020" : "#2a1d10";
        ctx.fillRect(promoteX, promoteY, 220, 50);
        ctx.strokeStyle = isReady ? "#6fcf6f" : "#555555";
        ctx.strokeRect(promoteX, promoteY, 220, 50);
        ctx.fillStyle = isReady ? "#d8c090" : "#666666";
        ctx.font = "22px Georgia";
        ctx.fillText("PROMOTE", promoteX + 110, promoteY + 33);

        //--------------------------------------------------
        // WOOD CRATE BASE
        //--------------------------------------------------
        const tubeStartX = 260;
        const tubeSpacing = 240;
        const tubeY = 110; 
        const tubeW = 40;
        const tubeH = 400;

        const baseY = tubeY + tubeH; 
        const baseH = 100; 
        const baseW = (tubeSpacing * 4) + tubeW + 180; 
        const baseX = tubeStartX - 80; 

        ctx.fillStyle = "#7a5230"; 
        ctx.fillRect(baseX, baseY, baseW, baseH);
        
        ctx.strokeStyle = "#5c3a21"; 
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
            ctx.beginPath();
            const yOffset = i * 15 + 15;
            ctx.moveTo(baseX, baseY + yOffset);
            ctx.bezierCurveTo(baseX + 200, baseY + yOffset - 5, baseX + 400, baseY + yOffset + 5, baseX + baseW, baseY + yOffset);
            ctx.stroke();
        }
        
        ctx.strokeStyle = "#221105";
        ctx.lineWidth = 4;
        ctx.strokeRect(baseX, baseY, baseW, baseH);

        //--------------------------------------------------
        // 5 TUBES
        //--------------------------------------------------
        this.drawTube(ctx, tubeStartX, tubeY, tubeW, tubeH, stats.totalBodyCount, goal, "TOTAL KILLS", "");
        this.drawTube(ctx, tubeStartX + tubeSpacing, tubeY, tubeW, tubeH, stats.totalPlayTime, timeGoal, "PLAY TIME", "sec");
        this.drawTube(ctx, tubeStartX + tubeSpacing * 2, tubeY, tubeW, tubeH, stats.gm01Kills, goal, "AIR ASSAULT", "");
        this.drawTube(ctx, tubeStartX + tubeSpacing * 3, tubeY, tubeW, tubeH, stats.gm03Kills, goal, "GROUND DEF", "");
        this.drawTube(ctx, tubeStartX + tubeSpacing * 4, tubeY, tubeW, tubeH, stats.rankTaskCount, taskGoal, "SPECIAL TASK", "");

        //--------------------------------------------------
        // 3 DIALS (Right Side)
        //--------------------------------------------------
        const dialX = canvas.width - 280; 
        
        const kps = stats.totalPlayTime > 0 ? (stats.totalBodyCount / stats.totalPlayTime) : 0;
        this.drawDial(ctx, dialX, 220, 70, kps, 1000, "KILLS / SEC", "KPS");

        const kpg = stats.gamesPlayed > 0 ? (stats.totalBodyCount / stats.gamesPlayed) : 0;
        this.drawDial(ctx, dialX, 480, 70, kpg, 100000, "KILLS / GAME", "K");

        const tpg = stats.gamesPlayed > 0 ? (stats.totalPlayTime / stats.gamesPlayed) : 0;
        this.drawDial(ctx, dialX, 740, 70, tpg, 10000, "TIME / GAME", "SEC");

        //--------------------------------------------------
        // HINTS & TIPS CARDSTOCK (Wider)
        //--------------------------------------------------
        const cardW = 960;
        const cardH = 250; 
        const cardX = (canvas.width - cardW) / 2;
        const cardY = canvas.height - 310; 

        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(cardX + 5, cardY + 5, cardW, cardH);

        ctx.fillStyle = "#e8d8b0"; 
        ctx.fillRect(cardX, cardY, cardW, cardH);
        ctx.strokeStyle = "#b89040";
        ctx.lineWidth = 2;
        ctx.strokeRect(cardX, cardY, cardW, cardH);

        ctx.fillStyle = "#111";
        ctx.font = "bold 14px Georgia";
        ctx.textAlign = "left";
        ctx.fillText("CIVIL DEFENCE:", cardX + 20, cardY + 25);
        ctx.fillText("OPERATION BURNT STAKE", cardX + 20, cardY + 45);
        
        ctx.textAlign = "right";
        ctx.fillText("DAY 125", cardX + cardW - 20, cardY + 25);

        ctx.strokeStyle = "#111";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + 20, cardY + 55);
        ctx.lineTo(cardX + cardW - 20, cardY + 55);
        ctx.stroke();

        // Title
        ctx.textAlign = "center";
        ctx.font = "bold 22px Georgia";
        ctx.fillText("CURRENT RANK: " + badgeRanks[rank], cardX + cardW / 2, cardY + 85);

        ctx.font = "16px Georgia";
        ctx.fillText("REQUIREMENTS FOR NEXT PROMOTION:", cardX + cardW / 2, cardY + 115);

        // Left Column
        ctx.textAlign = "left";
        ctx.fillText("- " + this.formatNumber(goal) + " Total Kills", cardX + 200, cardY + 145);
        ctx.fillText("- " + this.formatNumber(timeGoal) + " Sec Played", cardX + 200, cardY + 170);
        ctx.fillText("- " + this.formatNumber(goal) + " Air Assault Kills", cardX + 200, cardY + 195);

        // Right Column
        ctx.fillText("- " + this.formatNumber(goal) + " Ground Def Kills", cardX + 550, cardY + 145);
        ctx.fillText("- " + this.formatNumber(taskGoal) + " Special Task Kills", cardX + 550, cardY + 170);
        
        ctx.font = "italic 14px Georgia";
        ctx.fillText("Task: " + rankTasks[rank], cardX + 550, cardY + 195);

        const playtimeMinutes = stats.totalPlayTime / 60;
        const basePay = 10; 
        const totalMoney = Math.floor(playtimeMinutes * basePay);
        
        ctx.textAlign = "left";
        ctx.font = "bold 16px Georgia";
        ctx.fillStyle = "#333"; 
        ctx.fillText("BASE PAY: $" + basePay + " / min", cardX + 200, cardY + 225);
        ctx.fillText("TOTAL EARNINGS: $" + this.formatNumber(totalMoney), cardX + 550, cardY + 225);

        //--------------------------------------------------
        // RANK BADGE (Left Side of Card)
        //--------------------------------------------------
        this.drawRankBadge(ctx, cardX + 100, cardY + 130, 30, rank);

        //--------------------------------------------------
        // SEPARATE APPROVED STAMP (Right Side of Card)
        //--------------------------------------------------
        const stampX = cardX + cardW - 100;
        const stampY = cardY + cardH - 60;

        ctx.save();
        ctx.translate(stampX, stampY);
        ctx.rotate(-0.1); 

        ctx.strokeStyle = "#c44";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 45, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.fillStyle = "#c44";
        ctx.font = "bold 16px Georgia";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("APPROVED", 0, -10);
        ctx.fillText("FOR DUTY", 0, 15);

        ctx.restore();
        ctx.textBaseline = "alphabetic";

        //--------------------------------------------------
        // DEBUG PANEL
        //--------------------------------------------------
        const dbgX = 40;
        const dbgW = 160;
        const dbgH = 40;
        let dbgY = 120;

        ctx.font = "18px Georgia";
        ctx.textAlign = "center";

        const drawBtn = (label) => {
            ctx.fillStyle = "#2a1d10";
            ctx.fillRect(dbgX, dbgY, dbgW, dbgH);
            ctx.strokeStyle = "#d8b46a";
            ctx.strokeRect(dbgX, dbgY, dbgW, dbgH);
            ctx.fillStyle = "#d8c090";
            ctx.fillText(label, dbgX + dbgW/2, dbgY + 26);
            dbgY += 50;
        };

        drawBtn("+1000 KILLS");
        drawBtn("+1000 SEC");
        drawBtn("+100 GM01");
        drawBtn("+100 GM03");
        drawBtn("+10 TASK");
        drawBtn("RESET");
    }
}

const screenBadgeRoom = new ScreenBadgeRoom();