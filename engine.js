// Game engine: every game is a config {template, ...} played by one of four templates.
(function () {
    const W = 640, H = 400;

    const TEMPLATES = {
        catch: { name: 'Catcher', icon: '🧺', desc: 'Move left and right, catch the good things, dodge the bad ones.' },
        dodge: { name: 'Dodge', icon: '🏃', desc: 'Move anywhere and avoid the flying obstacles.' },
        jump: { name: 'Runner', icon: '🦘', desc: 'Jump over obstacles and collect items. Click or press Space.' },
        snake: { name: 'Snake', icon: '🐍', desc: 'Eat, grow, don\'t crash.' },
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

    function play(canvas, cfg, hooks) {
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
