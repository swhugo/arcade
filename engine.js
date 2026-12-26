// Game engine: every game is a config {template, ...} played by one of four templates.
(function () {
    const W = 640, H = 400;

    const TEMPLATES = {
        catch: { name: 'Catcher', icon: '🧺', desc: 'Move left and right, catch the good things, dodge the bad ones.' },
        dodge: { name: 'Dodge', icon: '🏃', desc: 'Move anywhere and avoid the flying obstacles.' },
        jump: { name: 'Runner', icon: '🦘', desc: 'Jump over obstacles and collect items. Click or press Space.' },
        snake: { name: 'Snake', icon: '🐍', desc: 'Eat, grow, don\'t crash.' },
        plane: { name: 'Airplane', icon: '✈️', desc: 'Fly through the sky: move up and down, grab coins, avoid birds.' },
        football: { name: 'Football', icon: '⚽', desc: 'Penalty shootout: aim with the mouse or arrows, click or Space to shoot.' },
        tennis: { name: 'Tennis', icon: '🎾', desc: 'Rally against the bot: move up and down and return the ball.' },
        race: { name: 'Road Rush', icon: '🏁', desc: 'Steer left and right, grab coins, dodge the road blocks.' },
        hoops: { name: 'Hoops', icon: '🏀', desc: 'Move the mouse to aim, hold click or Space for power, release to shoot.' },
        bricks: { name: 'Brick Smash', icon: '🧱', desc: 'Bounce the ball, smash all bricks, avoid the falling bombs.' },
        app: { name: 'Full game', icon: '🎮', desc: '', hidden: true },
        custom: { name: 'AI game', icon: '✨', desc: 'Built by the AI just for you.', hidden: true }
    };

    function rnd(a, b) { return a + Math.random() * (b - a); }

    function emoji(ctx, ch, x, y, size) {
        ctx.font = size + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch, x, y);
    }

    // ---- Templates: each returns {update(dt), draw(ctx), score(), lives(), over()} ----
    const makers = {
        catch(cfg, input) {
            const s = { x: W / 2, items: [], t: 0, spawn: 0, score: 0, lives: cfg.lives, over: false };
            return {
                update(dt) {
                    s.t += dt;
                    if (input.pointerX !== null) s.x += (input.pointerX - s.x) * Math.min(1, dt * 14);
                    if (input.keys.ArrowLeft || input.keys.a) s.x -= 420 * dt;
                    if (input.keys.ArrowRight || input.keys.d) s.x += 420 * dt;
                    s.x = Math.max(30, Math.min(W - 30, s.x));
                    s.spawn -= dt;
                    if (s.spawn <= 0) {
                        s.spawn = Math.max(0.25, 0.9 / (cfg.speed * (1 + s.t / 60)));
                        s.items.push({ x: rnd(30, W - 30), y: -20, bad: Math.random() < 0.35, v: rnd(110, 170) * cfg.speed * (1 + s.t / 90) });
                    }
                    for (const it of s.items) it.y += it.v * dt;
                    s.items = s.items.filter(it => {
                        if (Math.abs(it.x - s.x) < 40 && Math.abs(it.y - (H - 50)) < 34) {
                            if (it.bad) { s.lives--; if (s.lives <= 0) s.over = true; } else s.score++;
                            return false;
                        }
                        if (it.y > H + 20) return false;
                        return true;
                    });
                },
                draw(ctx) {
                    for (const it of s.items) emoji(ctx, it.bad ? cfg.bad : cfg.item, it.x, it.y, 34);
                    emoji(ctx, cfg.player, s.x, H - 48, 54);
                },
                score: () => s.score, lives: () => s.lives, over: () => s.over
            };
        },

        dodge(cfg, input) {
            const s = { x: 80, y: H / 2, items: [], t: 0, spawn: 0, score: 0, lives: cfg.lives, over: false, inv: 0 };
            return {
                update(dt) {
                    s.t += dt; s.inv -= dt;
                    s.score += 0; // time-based score added below
                    if (input.pointerX !== null) {
                        s.x += (input.pointerX - s.x) * Math.min(1, dt * 12);
                        s.y += (input.pointerY - s.y) * Math.min(1, dt * 12);
                    }
                    const sp = 320;
                    if (input.keys.ArrowLeft || input.keys.a) s.x -= sp * dt;
                    if (input.keys.ArrowRight || input.keys.d) s.x += sp * dt;
                    if (input.keys.ArrowUp || input.keys.w) s.y -= sp * dt;
                    if (input.keys.ArrowDown || input.keys.s) s.y += sp * dt;
                    s.x = Math.max(25, Math.min(W - 25, s.x));
                    s.y = Math.max(25, Math.min(H - 25, s.y));
                    s.spawn -= dt;
                    if (s.spawn <= 0) {
                        s.spawn = Math.max(0.18, 0.7 / (cfg.speed * (1 + s.t / 50)));
                        s.items.push({ x: W + 20, y: rnd(25, H - 25), bad: Math.random() < 0.72, v: rnd(160, 250) * cfg.speed * (1 + s.t / 80) });
                    }
                    for (const it of s.items) it.x -= it.v * dt;
                    s.items = s.items.filter(it => {
                        if (Math.hypot(it.x - s.x, it.y - s.y) < 34) {
                            if (it.bad) { if (s.inv <= 0) { s.lives--; s.inv = 1; if (s.lives <= 0) s.over = true; } return true; }
                            s.score += 3; return false;
                        }
                        return it.x > -30;
                    });
                    s.sec = (s.sec || 0) + dt;
                    if (s.sec >= 1) { s.sec -= 1; s.score++; }
                },
                draw(ctx) {
                    for (const it of s.items) emoji(ctx, it.bad ? cfg.bad : cfg.item, it.x, it.y, 34);
                    ctx.globalAlpha = s.inv > 0 && Math.floor(s.inv * 10) % 2 ? 0.35 : 1;
                    emoji(ctx, cfg.player, s.x, s.y, 46);
                    ctx.globalAlpha = 1;
                },
                score: () => Math.floor(s.score), lives: () => s.lives, over: () => s.over
            };
        },

        jump(cfg, input) {
            const GROUND = H - 70;
            const s = { y: GROUND, vy: 0, items: [], t: 0, spawn: 1, score: 0, lives: cfg.lives, over: false, inv: 0, dist: 0 };
            let wasJump = false;
            return {
                update(dt) {
                    s.t += dt; s.inv -= dt;
                    const want = input.keys[' '] || input.keys.ArrowUp || input.keys.w || input.pointerDown;
                    if (want && !wasJump && s.y >= GROUND - 1) s.vy = -620;
                    wasJump = !!want;
                    s.vy += 1700 * dt;
                    s.y += s.vy * dt;
                    if (s.y > GROUND) { s.y = GROUND; s.vy = 0; }
                    const speed = 260 * cfg.speed * (1 + s.t / 70);
                    s.dist += speed * dt;
                    s.spawn -= dt;
                    if (s.spawn <= 0) {
                        s.spawn = rnd(0.9, 1.7) / Math.sqrt(cfg.speed * (1 + s.t / 70));
                        const bad = Math.random() < 0.65;
                        s.items.push({ x: W + 30, y: bad ? GROUND + 4 : GROUND - rnd(50, 130), bad });
                    }
                    for (const it of s.items) it.x -= speed * dt;
                    s.items = s.items.filter(it => {
                        if (Math.abs(it.x - 90) < 32 && Math.abs(it.y - s.y) < 40) {
                            if (it.bad) { if (s.inv <= 0) { s.lives--; s.inv = 1; if (s.lives <= 0) s.over = true; } return true; }
                            s.score += 5; return false;
                        }
                        return it.x > -40;
                    });
                    s.sec = (s.sec || 0) + dt;
                    if (s.sec >= 0.5) { s.sec -= 0.5; s.score++; }
                },
                draw(ctx) {
                    ctx.fillStyle = 'rgba(0,0,0,.25)';
                    ctx.fillRect(0, GROUND + 28, W, H);
                    for (const it of s.items) emoji(ctx, it.bad ? cfg.bad : cfg.item, it.x, it.y, 38);
                    ctx.globalAlpha = s.inv > 0 && Math.floor(s.inv * 10) % 2 ? 0.35 : 1;
                    emoji(ctx, cfg.player, 90, s.y, 52);
                    ctx.globalAlpha = 1;
                },
                score: () => Math.floor(s.score), lives: () => s.lives, over: () => s.over
            };
        },


        plane(cfg, input) {
            const s = { y: H / 2, items: [], clouds: [], t: 0, spawn: 0.5, score: 0, lives: cfg.lives, over: false, inv: 0, sec: 0 };
            for (let i = 0; i < 7; i++) s.clouds.push({ x: rnd(0, W), y: rnd(20, H - 20), v: rnd(30, 110), r: rnd(0.6, 1.4) });
            return {
                update(dt) {
                    s.t += dt; s.inv -= dt;
                    if (input.pointerY !== null) s.y += (input.pointerY - s.y) * Math.min(1, dt * 7);
                    const k = input.keys;
                    if (k.ArrowUp || k.w) { s.y -= 330 * dt; input.pointerY = null; }
                    if (k.ArrowDown || k.s) { s.y += 330 * dt; input.pointerY = null; }
                    s.y = Math.max(30, Math.min(H - 30, s.y));
                    const sp = 230 * cfg.speed * (1 + s.t / 80);
                    for (const c of s.clouds) { c.x -= (c.v + sp * 0.25) * dt; if (c.x < -80) { c.x = W + 80; c.y = rnd(20, H - 20); } }
                    s.spawn -= dt;
                    if (s.spawn <= 0) {
                        s.spawn = rnd(0.7, 1.4) / Math.sqrt(cfg.speed * (1 + s.t / 80));
                        if (Math.random() < 0.45) {
                            const y = rnd(60, H - 60), n = 3 + Math.floor(Math.random() * 3);
                            for (let i = 0; i < n; i++) s.items.push({ x: W + 30 + i * 46, y: y + Math.sin(i * 0.9) * 22, bad: false, ph: 0, amp: 0 });
                        } else {
                            s.items.push({ x: W + 30, y: rnd(50, H - 50), bad: true, ph: rnd(0, 6), amp: rnd(0, 60), base: 0 });
                        }
                    }
                    for (const it of s.items) {
                        it.x -= (it.bad ? sp * 1.15 : sp) * dt;
                        if (it.bad && it.amp) { it.ph += dt * 3; it.y += Math.cos(it.ph) * it.amp * dt * 3; it.y = Math.max(30, Math.min(H - 30, it.y)); }
                    }
                    s.items = s.items.filter(it => {
                        if (Math.hypot(it.x - 120, it.y - s.y) < 36) {
                            if (it.bad) { if (s.inv <= 0) { s.lives--; s.inv = 1.2; if (s.lives <= 0) s.over = true; } return true; }
                            s.score += 2; return false;
                        }
                        return it.x > -40;
                    });
                    s.sec += dt; if (s.sec >= 1) { s.sec -= 1; s.score++; }
                },
                draw(ctx) {
                    ctx.fillStyle = 'rgba(255,255,255,.55)';
                    for (const c of s.clouds) {
                        ctx.beginPath();
                        ctx.ellipse(c.x, c.y, 46 * c.r, 18 * c.r, 0, 0, 7);
                        ctx.ellipse(c.x - 24 * c.r, c.y + 5 * c.r, 28 * c.r, 14 * c.r, 0, 0, 7);
                        ctx.ellipse(c.x + 26 * c.r, c.y + 4 * c.r, 30 * c.r, 14 * c.r, 0, 0, 7);
                        ctx.fill();
                    }
                    for (const it of s.items) emoji(ctx, it.bad ? cfg.bad : cfg.item, it.x, it.y, it.bad ? 38 : 30);
                    ctx.globalAlpha = s.inv > 0 && Math.floor(s.inv * 10) % 2 ? 0.35 : 1;
                    emoji(ctx, cfg.player, 120, s.y, 56);
                    ctx.globalAlpha = 1;
                },
                score: () => Math.floor(s.score), lives: () => s.lives, over: () => s.over
            };
        },

        football(cfg, input) {
            const GL = 180, GR = 460, GT = 70, GB = 175; // goal rectangle
            const s = { aimX: W / 2, aimY: 120, phase: 'aim', t: 0, bx: W / 2, by: 330, tx: 0, ty: 0, kx: W / 2, ky: 150, kFrom: W / 2, kTo: W / 2, sway: 0, msg: '', msgT: 0, score: 0, lives: cfg.lives, over: false, goals: 0 };
            let wasDown = !!(input.pointerDown || input.keys[' ']);
            return {
                update(dt) {
                    const k = input.keys, down = !!(input.pointerDown || k[' '] || k.Enter);
                    const press = down && !wasDown; wasDown = down;
                    s.sway += dt;
                    if (s.phase === 'aim') {
                        if (input.pointerX !== null) { s.aimX = input.pointerX; s.aimY = input.pointerY; }
                        if (k.ArrowLeft || k.a) { s.aimX -= 260 * dt; input.pointerX = null; }
                        if (k.ArrowRight || k.d) { s.aimX += 260 * dt; input.pointerX = null; }
                        if (k.ArrowUp || k.w) { s.aimY -= 200 * dt; input.pointerX = null; }
                        if (k.ArrowDown || k.s) { s.aimY += 200 * dt; input.pointerX = null; }
                        s.aimX = Math.max(GL - 40, Math.min(GR + 40, s.aimX));
                        s.aimY = Math.max(GT - 25, Math.min(GB + 10, s.aimY));
                        s.kx = W / 2 + Math.sin(s.sway * 2.2 * cfg.speed) * 70;
                        s.ky = 150;
                        if (press) {
                            s.phase = 'shot'; s.t = 0; s.tx = s.aimX; s.ty = s.aimY;
                            const p = Math.min(0.75, 0.2 * cfg.speed + s.goals * 0.03);
                            const guess = Math.random() < p;
                            s.kFrom = s.kx;
                            s.kTo = guess ? s.tx + rnd(-25, 25) : rnd(GL + 20, GR - 20);
                            s.kTo = Math.max(GL + 25, Math.min(GR - 25, s.kTo));
                        }
                    } else if (s.phase === 'shot') {
                        s.t += dt / 0.55;
                        const e = Math.min(1, s.t), ke = 1 - Math.pow(1 - Math.min(1, s.t * 1.2), 2);
                        s.bx = W / 2 + (s.tx - W / 2) * e; s.by = 330 + (s.ty - 330) * e;
                        s.kx = s.kFrom + (s.kTo - s.kFrom) * ke;
                        s.ky = 150 + Math.sin(ke * Math.PI) * -14;
                        if (s.t >= 1) {
                            const inGoal = s.tx > GL && s.tx < GR && s.ty > GT && s.ty < GB;
                            if (!inGoal) { s.msg = 'Wide! 😬'; s.lives--; }
                            else if (Math.abs(s.tx - s.kx) < 52 && Math.abs(s.ty - s.ky) < 62) { s.msg = 'Saved! 🧤'; s.lives--; }
                            else { s.msg = 'GOAL! 🎉'; s.score++; s.goals++; }
                            s.phase = 'result'; s.msgT = 1.2;
                        }
                    } else if (s.phase === 'result') {
                        s.msgT -= dt;
                        if (s.msgT <= 0) {
                            if (s.lives <= 0) s.over = true;
                            else { s.phase = 'aim'; s.bx = W / 2; s.by = 330; s.kx = W / 2; }
                        }
                    }
                },
                draw(ctx) {
                    // grass stripes
                    ctx.fillStyle = 'rgba(255,255,255,.07)';
                    for (let i = 0; i < 8; i += 2) ctx.fillRect(0, 190 + i * 26, W, 26);
                    // penalty box + spot
                    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3;
                    ctx.strokeRect(95, GT + 105, 450, 140);
                    ctx.beginPath(); ctx.arc(W / 2, 330, 4, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
                    // net + goal frame
                    ctx.save(); ctx.beginPath(); ctx.rect(GL, GT, GR - GL, GB - GT); ctx.clip();
                    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(GL, GT, GR - GL, GB - GT);
                    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1;
                    for (let x = GL; x <= GR; x += 14) { ctx.beginPath(); ctx.moveTo(x, GT); ctx.lineTo(x, GB); ctx.stroke(); }
                    for (let y = GT; y <= GB; y += 14) { ctx.beginPath(); ctx.moveTo(GL, y); ctx.lineTo(GR, y); ctx.stroke(); }
                    ctx.restore();
                    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.lineJoin = 'round';
                    ctx.beginPath(); ctx.moveTo(GL, GB); ctx.lineTo(GL, GT); ctx.lineTo(GR, GT); ctx.lineTo(GR, GB); ctx.stroke();
                    emoji(ctx, cfg.bad, s.kx, s.ky, 54);
                    // striker
                    emoji(ctx, cfg.player, W / 2 - 46, 352, 58);
                    // ball (shrinks with distance)
                    const sc = 1 - 0.45 * Math.min(1, s.phase === 'aim' ? 0 : (330 - s.by) / 260);
                    emoji(ctx, cfg.item, s.bx, s.by, 34 * sc);
                    if (s.phase === 'aim') {
                        ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3;
                        ctx.beginPath(); ctx.arc(s.aimX, s.aimY, 16, 0, 7); ctx.stroke();
                        ctx.beginPath(); ctx.moveTo(s.aimX - 24, s.aimY); ctx.lineTo(s.aimX + 24, s.aimY); ctx.moveTo(s.aimX, s.aimY - 24); ctx.lineTo(s.aimX, s.aimY + 24); ctx.stroke();
                    }
                    if (s.phase === 'result') {
                        ctx.font = '800 46px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(s.msg, W / 2, 255);
                        ctx.fillStyle = '#fff'; ctx.fillText(s.msg, W / 2, 255);
                    }
                },
                score: () => s.score, lives: () => s.lives, over: () => s.over
            };
        },

        tennis(cfg, input) {
            const PX = 56, BX = W - 56, PH = 84;
            const s = { py: H / 2, by: H / 2, bsy: H / 2, x: W / 2, y: H / 2, vx: 0, vy: 0, wait: 0.9, dir: 1, speed: 320 * cfg.speed, rally: 0, score: 0, lives: cfg.lives, over: false, bt: 0 };
            const serve = dir => { s.x = W / 2; s.y = rnd(120, H - 120); s.dir = dir; s.wait = 0.9; s.vx = 0; s.vy = 0; s.speed = 320 * cfg.speed; s.rally = 0; };
            return {
                update(dt) {
                    const k = input.keys;
                    if (input.pointerY !== null) s.py += (input.pointerY - s.py) * Math.min(1, dt * 16);
                    if (k.ArrowUp || k.w) { s.py -= 430 * dt; input.pointerY = null; }
                    if (k.ArrowDown || k.s) { s.py += 430 * dt; input.pointerY = null; }
                    s.py = Math.max(PH / 2, Math.min(H - PH / 2, s.py));
                    // bot: follows the ball with limited speed and some error
                    s.bt += dt;
                    const aim = (s.vx > 0 ? s.y : H / 2) + Math.sin(s.bt * 1.7) * 26;
                    const bs = (170 + Math.min(180, s.score * 6)) * cfg.speed;
                    const d = aim - s.by;
                    s.by += Math.max(-bs * dt, Math.min(bs * dt, d));
                    s.by = Math.max(PH / 2, Math.min(H - PH / 2, s.by));
                    if (s.wait > 0) {
                        s.wait -= dt;
                        if (s.wait <= 0) { s.vx = s.speed * s.dir; s.vy = rnd(-160, 160); }
                        return;
                    }
                    s.x += s.vx * dt; s.y += s.vy * dt;
                    if (s.y < 14) { s.y = 14; s.vy = Math.abs(s.vy); }
                    if (s.y > H - 14) { s.y = H - 14; s.vy = -Math.abs(s.vy); }
                    // player hit
                    if (s.vx < 0 && s.x < PX + 34 && s.x > PX - 10 && Math.abs(s.y - s.py) < PH / 2 + 12) {
                        s.speed = Math.min(760, s.speed * 1.06);
                        s.vx = s.speed; s.vy = (s.y - s.py) * 6 + s.vy * 0.2; s.x = PX + 34; s.rally++; s.score++;
                    }
                    // bot hit
                    if (s.vx > 0 && s.x > BX - 34 && s.x < BX + 10 && Math.abs(s.y - s.by) < PH / 2 + 12) {
                        s.speed = Math.min(760, s.speed * 1.04);
                        s.vx = -s.speed; s.vy = (s.y - s.by) * 6 + s.vy * 0.2; s.x = BX - 34;
                    }
                    if (s.x < -20) { s.lives--; if (s.lives <= 0) s.over = true; else serve(-1); }
                    else if (s.x > W + 20) { s.score += 5; serve(1); }
                },
                draw(ctx) {
                    // court
                    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
                    ctx.strokeRect(20, 20, W - 40, H - 40);
                    ctx.beginPath(); ctx.moveTo(20, H / 2); ctx.lineTo(W - 20, H / 2); ctx.moveTo(150, 20); ctx.lineTo(150, H - 20); ctx.moveTo(W - 150, 20); ctx.lineTo(W - 150, H - 20); ctx.stroke();
                    ctx.setLineDash([10, 10]); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.9)';
                    ctx.beginPath(); ctx.moveTo(W / 2, 20); ctx.lineTo(W / 2, H - 20); ctx.stroke(); ctx.setLineDash([]);
                    // rackets
                    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(PX + 24, s.py - PH / 2, 9, PH, 5); ctx.fill();
                    ctx.fillStyle = '#ffd54a'; ctx.beginPath(); ctx.roundRect(BX - 33, s.by - PH / 2, 9, PH, 5); ctx.fill();
                    emoji(ctx, cfg.player, PX - 4, s.py, 52);
                    emoji(ctx, cfg.bad, BX + 4, s.by, 52);
                    // ball with shadow
                    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(s.x + 4, s.y + 10, 11, 5, 0, 0, 7); ctx.fill();
                    emoji(ctx, cfg.item, s.x, s.y, 26);
                    if (s.rally >= 3) { ctx.font = '700 16px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText('Rally ' + s.rally + '!', W / 2, H - 28); }
                },
                score: () => s.score, lives: () => s.lives, over: () => s.over
            };
        },


        race(cfg, input) {
            const RW = 360, L = W / 2 - RW / 2 + 28, R = W / 2 + RW / 2 - 28;
            const s = { x: W / 2, items: [], t: 0, spawn: 0.4, dash: 0, score: 0, dist: 0, lives: cfg.lives, over: false, inv: 0 };
            return {
                update(dt) {
                    s.t += dt; s.inv -= dt;
                    if (input.pointerX !== null) s.x += (input.pointerX - s.x) * Math.min(1, dt * 10);
                    const k = input.keys;
                    if (k.ArrowLeft || k.a) { s.x -= 360 * dt; input.pointerX = null; }
                    if (k.ArrowRight || k.d) { s.x += 360 * dt; input.pointerX = null; }
                    s.x = Math.max(L, Math.min(R, s.x));
                    const sp = 300 * cfg.speed * (1 + s.t / 70);
                    s.dash = (s.dash + sp * dt) % 60;
                    s.dist += sp * dt;
                    s.spawn -= dt;
                    if (s.spawn <= 0) {
                        s.spawn = rnd(0.35, 0.8) / Math.sqrt(cfg.speed * (1 + s.t / 70));
                        s.items.push({ x: rnd(L, R), y: -30, bad: Math.random() < 0.6, v: sp * (Math.random() < 0.5 ? 0.15 : 0) });
                    }
                    for (const it of s.items) it.y += (sp - it.v * 0 + (it.bad ? 0 : 0)) * dt;
                    s.items = s.items.filter(it => {
                        if (Math.abs(it.x - s.x) < 34 && Math.abs(it.y - (H - 70)) < 44) {
                            if (it.bad) { if (s.inv <= 0) { s.lives--; s.inv = 1.2; if (s.lives <= 0) s.over = true; } return true; }
                            s.score += 5; return false;
                        }
                        return it.y < H + 40;
                    });
                    s.score += sp * dt / 400;
                },
                draw(ctx) {
                    const x0 = W / 2 - RW / 2;
                    ctx.fillStyle = '#3a3d46'; ctx.fillRect(x0, 0, RW, H);
                    ctx.fillStyle = '#fff'; ctx.fillRect(x0 - 6, 0, 6, H); ctx.fillRect(x0 + RW, 0, 6, H);
                    ctx.fillStyle = 'rgba(255,255,255,.8)';
                    for (let y = -60 + s.dash; y < H; y += 60) { ctx.fillRect(W / 2 - 3 - RW / 6, y, 6, 30); ctx.fillRect(W / 2 - 3 + RW / 6, y, 6, 30); }
                    for (const it of s.items) emoji(ctx, it.bad ? cfg.bad : cfg.item, it.x, it.y, it.bad ? 42 : 34);
                    ctx.globalAlpha = s.inv > 0 && Math.floor(s.inv * 10) % 2 ? 0.35 : 1;
                    // the car: a drawn body with the driver on top
                    const cx = s.x, cy = H - 70;
                    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.roundRect(cx - 24, cy - 36, 52, 84, 12); ctx.fill();
                    ctx.fillStyle = cfg.bg2 === '#3a3d46' ? '#e63946' : '#e63946';
                    ctx.beginPath(); ctx.roundRect(cx - 26, cy - 42, 52, 84, 14); ctx.fill();
                    ctx.fillStyle = '#1d3557'; ctx.beginPath(); ctx.roundRect(cx - 19, cy - 22, 38, 22, 6); ctx.fill();
                    ctx.fillStyle = '#ffd166'; ctx.fillRect(cx - 22, cy - 40, 10, 6); ctx.fillRect(cx + 12, cy - 40, 10, 6);
                    ctx.fillStyle = '#111'; ctx.fillRect(cx - 31, cy - 28, 6, 20); ctx.fillRect(cx + 25, cy - 28, 6, 20); ctx.fillRect(cx - 31, cy + 14, 6, 20); ctx.fillRect(cx + 25, cy + 14, 6, 20);
                    emoji(ctx, cfg.player, cx, cy - 10, 26);
                    ctx.globalAlpha = 1;
                },
                score: () => Math.floor(s.score), lives: () => s.lives, over: () => s.over
            };
        },

        hoops(cfg, input) {
            const BX = 90, BY = 330, G = 900;
            const s = { phase: 'aim', ang: 1, pow: 0, powDir: 1, x: BX, y: BY, vx: 0, vy: 0, t: 0, hx: 470, hy: 170, scored: false, score: 0, lives: cfg.lives, over: false, wait: 0, msg: '', dy: 250, dt: 0 };
            let wasDown = !!(input.pointerDown || input.keys[' ']);
            const vel = (a, p) => ({ vx: Math.cos(a) * (280 + p * 640), vy: -Math.sin(a) * (280 + p * 640) });
            const hit = (px, py, r, bounce) => {
                const dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy);
                if (d < r + 14 && d > 0) {
                    const nx = dx / d, ny = dy / d, dot = s.vx * nx + s.vy * ny;
                    if (dot < 0) { s.vx = (s.vx - 2 * dot * nx) * bounce; s.vy = (s.vy - 2 * dot * ny) * bounce; }
                    s.x = px + nx * (r + 14); s.y = py + ny * (r + 14);
                }
            };
            return {
                update(dt) {
                    const k = input.keys, down = !!(input.pointerDown || k[' ']);
                    const press = down && !wasDown, release = !down && wasDown; wasDown = down;
                    s.dt += dt;
                    s.dy = 250 + Math.sin(s.dt * 1.6 * cfg.speed) * 90; // defender
                    if (s.phase === 'aim') {
                        if (input.pointerX !== null && !down) s.ang = Math.atan2(BY - input.pointerY, Math.max(20, input.pointerX - BX));
                        if (k.ArrowUp || k.w) { s.ang += 1.1 * dt; input.pointerX = null; }
                        if (k.ArrowDown || k.s) { s.ang -= 1.1 * dt; input.pointerX = null; }
                        s.ang = Math.max(0.3, Math.min(1.5, s.ang));
                        if (down) { s.pow += s.powDir * dt * 1.2; if (s.pow >= 1) { s.pow = 1; s.powDir = -1; } if (s.pow <= 0) { s.pow = 0; s.powDir = 1; } }
                        if (release) { const v = vel(s.ang, s.pow); s.vx = v.vx; s.vy = v.vy; s.x = BX; s.y = BY; s.phase = 'fly'; s.t = 0; s.scored = false; }
                        if (press) { s.pow = 0; s.powDir = 1; }
                    } else if (s.phase === 'fly') {
                        s.t += dt;
                        const py = s.y;
                        s.vy += G * dt; s.x += s.vx * dt; s.y += s.vy * dt;
                        // rim, board and defender
                        hit(s.hx - 38, s.hy, 4, 0.55); hit(s.hx + 38, s.hy, 4, 0.55);
                        if (s.x > s.hx + 44 && s.x < s.hx + 62 && s.y > s.hy - 70 && s.y < s.hy + 6) { s.x = s.hx + 44; s.vx = -Math.abs(s.vx) * 0.5; }
                        if (s.score >= 3) hit(300, s.dy, 22, 0.7);
                        if (!s.scored && py < s.hy && s.y >= s.hy && s.vy > 0 && Math.abs(s.x - s.hx) < 30) { s.scored = true; s.score++; s.msg = 'Swish! +1'; }
                        if (s.y > H - 20) { s.y = H - 20; s.vy *= -0.4; s.vx *= 0.7; }
                        if (s.t > 3.2 || s.x > W + 40 || s.x < -40 || (s.y >= H - 21 && s.t > 0.6)) {
                            s.phase = 'result'; s.wait = 0.8;
                            if (!s.scored) { s.lives--; s.msg = 'Miss!'; if (s.lives <= 0) s.over = true; }
                            else { s.hx = rnd(380, 570); s.hy = rnd(120, 240); }
                        }
                    } else if (s.phase === 'result') {
                        s.wait -= dt;
                        if (s.wait <= 0 && !s.over) { s.phase = 'aim'; s.x = BX; s.y = BY; s.pow = 0; s.msg = ''; }
                    }
                },
                draw(ctx) {
                    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, H - 14, W, 14);
                    // backboard, rim, net
                    ctx.fillStyle = '#fff'; ctx.fillRect(s.hx + 48, s.hy - 70, 8, 74);
                    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
                    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(s.hx + i * 17, s.hy + 2); ctx.lineTo(s.hx + i * 10, s.hy + 40); ctx.stroke(); }
                    ctx.strokeStyle = '#ff5a36'; ctx.lineWidth = 6; ctx.lineCap = 'round';
                    ctx.beginPath(); ctx.moveTo(s.hx - 40, s.hy); ctx.lineTo(s.hx + 42, s.hy); ctx.stroke();
                    if (s.score >= 3) emoji(ctx, cfg.bad, 300, s.dy, 46);
                    emoji(ctx, cfg.player, BX - 44, BY + 14, 58);
                    if (s.phase === 'aim') {
                        const v = vel(s.ang, Math.max(0.35, s.pow));
                        ctx.fillStyle = 'rgba(255,255,255,.7)';
                        for (let i = 1; i <= 9; i++) {
                            const t = i * 0.07;
                            ctx.beginPath(); ctx.arc(BX + v.vx * t, BY + v.vy * t + 0.5 * G * t * t, 3.5, 0, 7); ctx.fill();
                        }
                        // power meter
                        ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(20, H - 36, 150, 14);
                        ctx.fillStyle = s.pow > 0.8 ? '#ff5a36' : '#ffd54a'; ctx.fillRect(20, H - 36, 150 * s.pow, 14);
                    }
                    emoji(ctx, cfg.item, s.x, s.y, 30);
                    if (s.phase === 'result' && s.msg) {
                        ctx.font = '800 40px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                        ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(s.msg, W / 2, 90);
                        ctx.fillStyle = '#fff'; ctx.fillText(s.msg, W / 2, 90);
                    }
                },
                score: () => s.score, lives: () => s.lives, over: () => s.over
            };
        },

        bricks(cfg, input) {
            const COLS = 10, BW = 56, BH = 20, GAP = 4, TOP = 56, PW = 104, PY = H - 34;
            const s = { px: W / 2, bx: W / 2, by: PY - 12, vx: 0, vy: 0, stuck: true, bricks: [], drops: [], score: 0, lives: cfg.lives, over: false, level: 0, speed: 330 * cfg.speed };
            const build = () => {
                s.bricks = [];
                const rows = Math.min(8, 4 + s.level);
                for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) s.bricks.push({ x: 20 + c * (BW + GAP), y: TOP + r * (BH + GAP), c: (r * 42 + s.level * 60) % 360 });
            };
            build();
            let wasDown = !!(input.pointerDown || input.keys[' ']);
            return {
                update(dt) {
                    const k = input.keys, down = !!(input.pointerDown || k[' ']);
                    const press = down && !wasDown; wasDown = down;
                    if (input.pointerX !== null) s.px += (input.pointerX - s.px) * Math.min(1, dt * 18);
                    if (k.ArrowLeft || k.a) { s.px -= 520 * dt; input.pointerX = null; }
                    if (k.ArrowRight || k.d) { s.px += 520 * dt; input.pointerX = null; }
                    s.px = Math.max(PW / 2, Math.min(W - PW / 2, s.px));
                    if (s.stuck) {
                        s.bx = s.px; s.by = PY - 12;
                        if (press) { s.stuck = false; s.vx = rnd(-120, 120); s.vy = -s.speed; }
                    } else {
                        const steps = 3;
                        for (let i = 0; i < steps; i++) {
                            s.bx += s.vx * dt / steps; s.by += s.vy * dt / steps;
                            if (s.bx < 10) { s.bx = 10; s.vx = Math.abs(s.vx); }
                            if (s.bx > W - 10) { s.bx = W - 10; s.vx = -Math.abs(s.vx); }
                            if (s.by < 10) { s.by = 10; s.vy = Math.abs(s.vy); }
                            if (s.vy > 0 && s.by > PY - 14 && s.by < PY + 8 && Math.abs(s.bx - s.px) < PW / 2 + 8) {
                                const off = (s.bx - s.px) / (PW / 2);
                                const sp = Math.hypot(s.vx, s.vy);
                                s.vx = off * sp * 0.75; s.vy = -Math.sqrt(Math.max(sp * sp - s.vx * s.vx, (sp * 0.4) ** 2)); s.by = PY - 14;
                            }
                            for (let b = 0; b < s.bricks.length; b++) {
                                const br = s.bricks[b];
                                if (s.bx > br.x - 8 && s.bx < br.x + BW + 8 && s.by > br.y - 8 && s.by < br.y + BH + 8) {
                                    const ox = Math.min(s.bx - (br.x - 8), br.x + BW + 8 - s.bx), oy = Math.min(s.by - (br.y - 8), br.y + BH + 8 - s.by);
                                    if (ox < oy) s.vx = -s.vx; else s.vy = -s.vy;
                                    s.bricks.splice(b, 1); s.score++;
                                    if (Math.random() < 0.13) s.drops.push({ x: br.x + BW / 2, y: br.y + BH });
                                    break;
                                }
                            }
                        }
                        if (s.by > H + 10) {
                            s.lives--; s.stuck = true; s.vx = 0; s.vy = 0;
                            if (s.lives <= 0) s.over = true;
                        }
                    }
                    for (const d of s.drops) d.y += 170 * dt;
                    s.drops = s.drops.filter(d => {
                        if (d.y > PY - 16 && d.y < PY + 16 && Math.abs(d.x - s.px) < PW / 2 + 10) { s.lives--; s.drops = []; if (s.lives <= 0) s.over = true; return false; }
                        return d.y < H + 20;
                    });
                    if (!s.bricks.length) { s.level++; s.score += 10; s.speed = Math.min(620, s.speed * 1.08); build(); s.stuck = true; s.vx = 0; s.vy = 0; s.drops = []; }
                },
                draw(ctx) {
                    for (const b of s.bricks) {
                        ctx.fillStyle = 'hsl(' + b.c + ',75%,58%)';
                        ctx.beginPath(); ctx.roundRect(b.x, b.y, BW, BH, 5); ctx.fill();
                        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(b.x + 4, b.y + 3, BW - 8, 4);
                    }
                    for (const d of s.drops) emoji(ctx, cfg.bad, d.x, d.y, 28);
                    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(s.px - PW / 2, PY, PW, 12, 6); ctx.fill();
                    emoji(ctx, cfg.player, s.px, PY - 8, 30);
                    emoji(ctx, cfg.item, s.bx, s.by, 22);
                    if (s.stuck && !s.over) { ctx.font = '700 15px system-ui'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillText('Click or press Space to launch', W / 2, H - 6); }
                },
                score: () => s.score, lives: () => s.lives, over: () => s.over
            };
        },

        snake(cfg, input) {
            const C = 20, COLS = W / C, ROWS = H / C;
            const s = { body: [{ x: 8, y: 10 }, { x: 7, y: 10 }, { x: 6, y: 10 }], dir: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: null, acc: 0, score: 0, over: false };
            const place = () => {
                do { s.food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
                while (s.body.some(b => b.x === s.food.x && b.y === s.food.y));
            };
            place();
            const turn = (x, y) => { if (x !== -s.dir.x || y !== -s.dir.y) s.next = { x, y }; };
            return {
                update(dt) {
                    const k = input.keys;
                    if (k.ArrowUp || k.w) turn(0, -1);
                    else if (k.ArrowDown || k.s) turn(0, 1);
                    else if (k.ArrowLeft || k.a) turn(-1, 0);
                    else if (k.ArrowRight || k.d) turn(1, 0);
                    if (input.swipe) { turn(input.swipe.x, input.swipe.y); input.swipe = null; }
                    s.acc += dt;
                    const step = 0.16 / cfg.speed;
                    while (s.acc >= step && !s.over) {
                        s.acc -= step;
                        s.dir = s.next;
                        const h = { x: s.body[0].x + s.dir.x, y: s.body[0].y + s.dir.y };
                        if (h.x < 0 || h.y < 0 || h.x >= COLS || h.y >= ROWS || s.body.some(b => b.x === h.x && b.y === h.y)) { s.over = true; break; }
                        s.body.unshift(h);
                        if (h.x === s.food.x && h.y === s.food.y) { s.score++; place(); } else s.body.pop();
                    }
                },
                draw(ctx) {
                    s.body.forEach((b, i) => {
                        ctx.fillStyle = i === 0 ? '#fff' : 'rgba(255,255,255,' + Math.max(0.35, 0.9 - i * 0.02) + ')';
                        ctx.beginPath();
                        ctx.roundRect(b.x * C + 1, b.y * C + 1, C - 2, C - 2, 6);
                        ctx.fill();
                    });
                    emoji(ctx, cfg.item, s.food.x * C + C / 2, s.food.y * C + C / 2 + 1, 18);
                    emoji(ctx, cfg.player, s.body[0].x * C + C / 2, s.body[0].y * C + C / 2 + 1, 18);
                },
                score: () => s.score, lives: () => null, over: () => s.over
            };
        }
    };

    // ---- Play: mounts a game on a canvas. Returns {stop()} ----
    const CSP = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; font-src data:">';

    // AI-written games run in a sandboxed iframe: no network, no storage, no access to this page.
    function playCustom(canvas, cfg) {
        const frame = document.createElement('iframe');
        frame.setAttribute('sandbox', 'allow-scripts');
        frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#000';
        frame.srcdoc = CSP + (cfg.code || '<body style="background:#000;color:#fff;font:20px sans-serif;display:grid;place-items:center">No code</body>');
        canvas.style.display = 'none';
        canvas.parentNode.appendChild(frame);
        const focus = () => { try { frame.contentWindow.focus(); } catch (e) {} };
        frame.addEventListener('load', focus);
        frame.addEventListener('mouseenter', focus);
        return { stop() { frame.remove(); canvas.style.display = ''; } };
    }

    // Full apps (chess, flight simulator) run on their own server and are shown in a frame.
    function playApp(canvas, cfg) {
        const frame = document.createElement('iframe');
        frame.setAttribute('allow', 'fullscreen; autoplay; pointer-lock; clipboard-write');
        frame.setAttribute('allowfullscreen', '');
        frame.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#000';
        const file = location.protocol === 'file:', src = cfg.url || (file ? 'http://localhost' : location.protocol + '//' + location.hostname) + ':' + cfg.port + '/';
        // never just a black screen: say what is going on until the game answers
        const box = document.createElement('div'), text = document.createElement('p'), link = document.createElement('a');
        box.style.cssText = 'height:100%;min-height:260px;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;text-align:center;color:#fff;background:#1b1740;font-size:20px';
        text.style.cssText = 'margin:0;max-width:34ch;line-height:1.45'; text.textContent = 'Loading ' + cfg.title + '…';
        link.href = src; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Open the game in its own tab'; link.style.cssText = 'color:#ffcb2e;font-weight:700';
        box.append(text, link); canvas.style.display = 'none'; canvas.parentNode.append(box, frame); frame.style.display = 'none';
        let timer = 0, gone = false;
        const knock = () => fetch(src, { mode: 'no-cors', cache: 'no-store' }).then(() => {
            if (gone) return;
            box.remove(); frame.style.display = 'block'; frame.src = src;
        }).catch(() => {
            if (gone) return;
            text.textContent = cfg.url ? cfg.title + ' cannot be reached. Is the internet on? Trying again…' : cfg.title + ' is not running. Double-click start-all-apps.bat on the computer. This page tries again by itself…';
            timer = setTimeout(knock, 2000);
        });
        knock();
        frame.addEventListener('load', () => frame.focus()); // so the keyboard works right away
        return { stop() { gone = true; clearTimeout(timer); box.remove(); frame.remove(); canvas.style.display = ''; } };
    }

    function play(canvas, cfg, hooks) {
        if (cfg.template === 'app') return playApp(canvas, cfg);
        if (cfg.template === 'custom') return playCustom(canvas, cfg);
        hooks = hooks || {};
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');
        const input = { keys: {}, pointerX: null, pointerY: null, pointerDown: false, swipe: null };
        const best = () => +localStorage.getItem('arcade.best.' + cfg.id) || 0;
        let state = 'ready', game = null, last = performance.now(), raf = 0, stopped = false, newBest = false;

        const toCanvas = e => {
            const r = canvas.getBoundingClientRect();
            return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
        };
        const start = () => { game = makers[cfg.template](cfg, input); state = 'play'; newBest = false; };
        const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '');
        const onKeyDown = e => {
            if (typing(e)) return;
            if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
            input.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
            if ((e.key === ' ' || e.key === 'Enter') && state !== 'play') start();
        };
        const onKeyUp = e => { if (typing(e)) return; input.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; };
        let sx = 0, sy = 0;
        const onDown = e => {
            const p = toCanvas(e);
            input.pointerX = p.x; input.pointerY = p.y; input.pointerDown = true; sx = p.x; sy = p.y;
            if (state !== 'play') start();
        };
        const onMove = e => {
            const p = toCanvas(e);
            if (cfg.template === 'snake') {
                if (input.pointerDown) {
                    const dx = p.x - sx, dy = p.y - sy;
                    if (Math.hypot(dx, dy) > 24) {
                        input.swipe = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
                        sx = p.x; sy = p.y;
                    }
                }
                return;
            }
            if (e.pointerType === 'mouse' || input.pointerDown) { input.pointerX = p.x; input.pointerY = p.y; }
        };
        const onUp = () => { input.pointerDown = false; };
        canvas.addEventListener('pointerdown', onDown);
        canvas.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        canvas.style.touchAction = 'none';

        function drawBg() {
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, cfg.bg1); g.addColorStop(1, cfg.bg2);
            ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        function text(str, x, y, size, color, align) {
            ctx.font = '700 ' + size + 'px system-ui, "Segoe UI", sans-serif';
            ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = color || '#fff';
            ctx.fillText(str, x, y);
        }
        function overlay(title, sub1, sub2) {
            ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, W, H);
            emoji(ctx, cfg.player, W / 2, H / 2 - 95, 64);
            text(title, W / 2, H / 2 - 30, 38);
            text(sub1, W / 2, H / 2 + 15, 22, '#ffd54a');
            text(sub2, W / 2, H / 2 + 60, 18, 'rgba(255,255,255,.8)');
        }

        function frame(now) {
            if (stopped) return;
            const dt = Math.min(0.05, (now - last) / 1000); last = now;
            drawBg();
            if (state === 'play') {
                game.update(dt);
                if (game.over()) {
                    state = 'over';
                    const sc = game.score();
                    if (sc > best()) { localStorage.setItem('arcade.best.' + cfg.id, sc); newBest = sc > 0; }
                    if (hooks.onOver) hooks.onOver(sc);
                }
            }
            if (game) {
                game.draw(ctx);
                text('Score ' + game.score(), 14, 24, 20, '#fff', 'left');
                const l = game.lives();
                if (l !== null) text('❤️'.repeat(Math.max(0, l)), W - 14, 24, 18, '#fff', 'right');
                text('Best ' + Math.max(best(), game.score()), W / 2, 24, 16, 'rgba(255,255,255,.8)');
            }
            if (state === 'ready') overlay(cfg.title || 'Game', 'Click or press Space to start', TEMPLATES[cfg.template].desc);
            if (state === 'over') overlay('Game over', (newBest ? '🏆 New best: ' : 'Score: ') + game.score(), 'Click or press Space to play again');
            raf = requestAnimationFrame(frame);
        }
        // Show a preview of the playfield behind the start overlay
        game = makers[cfg.template](cfg, input);
        raf = requestAnimationFrame(frame);

        return {
            stop() {
                stopped = true; cancelAnimationFrame(raf);
                canvas.removeEventListener('pointerdown', onDown);
                canvas.removeEventListener('pointermove', onMove);
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('keydown', onKeyDown);
                window.removeEventListener('keyup', onKeyUp);
            }
        };
    }

    window.ArcadeEngine = { play, TEMPLATES, W, H };
})();
