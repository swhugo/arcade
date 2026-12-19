(function () {
    const E = window.ArcadeEngine;
    const $ = id => document.getElementById(id);

    // ---- Built-in games (presets of the four templates) ----
    const G = (id, template, title, player, item, bad, bg1, bg2, speed, lives) =>
        ({ id, builtin: true, template, title, player, item, bad, bg1, bg2, speed, lives });
    const BUILTIN = [
        G('fruit-catch', 'catch', 'Fruit Catch', '🧺', '🍎', '💣', '#7ad7ff', '#2f9e44', 1, 3),
        G('pizza-rain', 'catch', 'Pizza Rain', '😋', '🍕', '🌶️', '#ffb347', '#b8442a', 1.1, 3),
        G('space-dodge', 'dodge', 'Space Dodge', '🚀', '⭐', '☄️', '#0b0b2e', '#3b1a73', 1, 3),
        G('shark-swim', 'dodge', 'Shark Swim', '🐠', '🫧', '🦈', '#3ec6ff', '#0a2f6b', 1, 3),
        G('dino-run', 'jump', 'Dino Run', '🦖', '🥩', '🌵', '#ffe9a8', '#d9a441', 1, 3),
        G('bunny-hop', 'jump', 'Bunny Hop', '🐰', '🥕', '🪨', '#a8e6ff', '#58b368', 1, 3),
        G('snake', 'snake', 'Snake', '🐍', '🍎', '', '#1c3b2a', '#0e1f16', 1, 1),
        G('candy-snake', 'snake', 'Candy Snake', '🐛', '🍬', '', '#ff9ccf', '#8e3cd8', 1.2, 1),
        G('snow-catch', 'catch', 'Snow Catcher', '⛄', '❄️', '🔥', '#bfe6ff', '#5d8fc7', 1, 3),
        G('lava-jump', 'jump', 'Lava Jump', '🥷', '💎', '🔥', '#ff8a3d', '#6b1308', 1.2, 3),
        G('sky-pilot', 'plane', 'Sky Pilot', '✈️', '🪙', '🐦', '#5cc8ff', '#b9ecff', 1, 3),
        G('jet-storm', 'plane', 'Jet Storm', '🛩️', '⭐', '⛈️', '#3a3f6b', '#8a6fb0', 1.3, 3),
        G('penalty-kick', 'football', 'Penalty Kick', '🏃', '⚽', '🧤', '#7ad7ff', '#2e8b3d', 1, 3),
        G('night-penalties', 'football', 'Night Penalties', '🕺', '⚽', '🦸', '#0b1033', '#14532d', 1.3, 3),
        G('tennis-pro', 'tennis', 'Tennis Pro', '🧑‍🦱', '🎾', '🤖', '#4aa3ff', '#2f6fd0', 1, 3),
        G('beach-tennis', 'tennis', 'Beach Tennis', '😎', '🎾', '🦀', '#ffe29a', '#f2a65a', 1, 3),
        G('road-rush', 'race', 'Road Rush', '😎', '🪙', '🚧', '#2e8b3d', '#14532d', 1, 3),
        G('desert-dash', 'race', 'Desert Dash', '🤠', '💎', '🌵', '#f4d58d', '#b5651d', 1.2, 3),
        G('hoop-star', 'hoops', 'Hoop Star', '😎', '🏀', '🤺', '#ff9f43', '#6c3b1a', 1, 3),
        G('street-hoops', 'hoops', 'Street Hoops', '🧢', '🏀', '🦹', '#2d3a5a', '#0b1020', 1.3, 3),
        G('brick-smash', 'bricks', 'Brick Smash', '🛸', '⚪', '💣', '#1b1f4a', '#4b2a7a', 1, 3),
        G('candy-bricks', 'bricks', 'Candy Bricks', '🍭', '🍬', '🌶️', '#ff9ccf', '#8e3cd8', 1.15, 3)
    ];

    const APPS = [
        { id: 'chess', builtin: true, template: 'app', port: 3001, title: 'Chess', player: '♟️', item: '♞', bad: '♚', bg1: '#2b2b3d', bg2: '#8a6f4d', speed: 1, lives: 1, big: true },
        { id: 'flightsim', builtin: true, template: 'app', port: 3002, title: 'Flight Simulator', player: '✈️', item: '☁️', bad: '', bg1: '#2e8bff', bg2: '#bfe6ff', speed: 1, lives: 1, big: true }
    ];
    BUILTIN.unshift(...APPS);

    const THEMES = [['#7ad7ff', '#2f9e44'], ['#0b0b2e', '#3b1a73'], ['#ffb347', '#b8442a'], ['#3ec6ff', '#0a2f6b'], ['#ff9ccf', '#8e3cd8'], ['#1c3b2a', '#0e1f16']];
    const PICKS = ['😀', '😎', '🐱', '🐶', '🦊', '🐸', '🦄', '🚀', '🤖', '👻', '🍎', '🍕', '🍪', '⭐', '💎', '🪙', '🎁', '💣', '☄️', '🔥', '🌵', '🦈', '👾', '🕷️'];

    // ---- Storage ----
    const loadMine = () => { try { return JSON.parse(localStorage.getItem('arcade.games') || '[]'); } catch (e) { return []; } };
    const saveMine = list => localStorage.setItem('arcade.games', JSON.stringify(list));
    // Games other people shared, plus play counts and likes (from the server)
    let community = [], stats = {};
    const owner = (() => { let o = localStorage.getItem('arcade.owner'); if (!o) { o = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()) + Date.now()); localStorage.setItem('arcade.owner', o); } return o; })();
    const liked = () => { try { return JSON.parse(localStorage.getItem('arcade.liked') || '[]'); } catch (e) { return []; } };
    const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).then(r => r.json());
    const allGames = () => {
        const mine = loadMine(), ids = new Set(mine.map(g => g.id));
        return mine.concat(community.filter(g => !ids.has(g.id)), BUILTIN);
    };
    const find = id => allGames().find(g => g.id === id);
    const statOf = id => stats[id] || { plays: 0, likes: 0 };
    function loadCommunity() {
        return fetch('/api/games').then(r => r.json()).then(d => {
            community = (d.games || []).map(g => Object.assign(g, { community: true }));
            stats = d.stats || {};
        }).catch(() => {});
    }
    const bestOf = id => +localStorage.getItem('arcade.best.' + id) || 0;

    function toast(msg) {
        const t = $('toast'); t.textContent = msg; t.hidden = false;
        clearTimeout(toast.h); toast.h = setTimeout(() => { t.hidden = true; }, 2200);
    }

    // ---- Home ----
    let filter = 'all', sortBy = 'default';
    const CHIPS = [['all', 'All'], ['app', '🎮 Big games'], ['mine', '⭐ My games'], ['catch', '🧺 Catcher'], ['dodge', '🏃 Dodge'], ['jump', '🦘 Runner'], ['plane', '✈️ Airplane'], ['football', '⚽ Football'], ['tennis', '🎾 Tennis'], ['race', '🏁 Racing'], ['hoops', '🏀 Hoops'], ['bricks', '🧱 Bricks'], ['snake', '🐍 Snake']];

    function renderHome() {
        $('chips').innerHTML = '';
        CHIPS.forEach(([k, label]) => {
            const b = document.createElement('button');
            b.className = 'chip' + (filter === k ? ' on' : '');
            b.textContent = label;
            b.onclick = () => { filter = k; renderHome(); };
            $('chips').appendChild(b);
        });
        $('sort').value = sortBy;
        const q = $('search').value.trim().toLowerCase();
        const mineIds = new Set(loadMine().map(g => g.id));
        let list = allGames().filter(g =>
            (filter === 'all' || (filter === 'mine' ? mineIds.has(g.id) : g.template === filter)) &&
            (!q || g.title.toLowerCase().includes(q)));
        const score = { plays: g => statOf(g.id).plays, likes: g => statOf(g.id).likes * 1000 + statOf(g.id).plays, new: g => g.created || 0 }[sortBy];
        if (score) list = list.slice().sort((a, b) => score(b) - score(a));
        const grid = $('grid');
        grid.innerHTML = '';
        if (!q && (filter === 'all' || filter === 'mine')) {
            const c = document.createElement('button');
            c.className = 'card new';
            c.innerHTML = '<div class="art">＋</div><div class="meta"><b>Create a game</b><small>Make your own in 1 minute</small></div>';
            c.onclick = () => { location.hash = '#/create'; };
            grid.appendChild(c);
        }
        list.forEach(g => {
            const c = document.createElement('button');
            c.className = 'card';
            c.style.background = 'linear-gradient(180deg,' + g.bg1 + ',' + g.bg2 + ')';
            const best = bestOf(g.id);
            c.innerHTML = '<div class="art"></div><div class="meta"><b></b><small></small></div>';
            const art = c.querySelector('.art');
            art.textContent = g.player;
            if (g.item) art.insertAdjacentHTML('beforeend', '<span class="a"></span>'), art.querySelector('.a').textContent = g.item;
            if (g.bad) art.insertAdjacentHTML('beforeend', '<span class="b"></span>'), art.querySelector('.b').textContent = g.bad;
            c.querySelector('b').textContent = g.title;
            c.querySelector('small').textContent = g.template === 'app' ? 'Full game' : E.TEMPLATES[g.template].name + (best ? ' · Best ' + best : '');
            const st = statOf(g.id);
            if (st.plays || st.likes) { const sp = document.createElement('span'); sp.className = 'stats'; sp.textContent = '▶ ' + st.plays + (st.likes ? '  ♥ ' + st.likes : ''); c.appendChild(sp); }
            if (!g.builtin) c.insertAdjacentHTML('beforeend', '<span class="tag">' + (mineIds.has(g.id) ? 'MINE' : 'COMMUNITY') + '</span>');
            c.onclick = () => { location.hash = '#/play/' + g.id; };
            grid.appendChild(c);
        });
        $('empty').hidden = list.length > 0 || !q;
    }

    // ---- Play ----
    let session = null;
    function stopSession() { if (session) { session.stop(); session = null; } }

    function showPlay(id) {
        const found = find(id);
        if (!found) { location.hash = '#/'; return; }
        // community games with custom code: load the code first
        if (found.template === 'custom' && !found.code && found.community) {
            fetch('/api/games/' + id).then(r => r.json()).then(full => {
                found.code = full.code;
                if (location.hash === '#/play/' + id) { stopSession(); startPlay(found); }
            }).catch(() => { location.hash = '#/'; });
            return;
        }
        startPlay(found);
    }

    function startPlay(g) {
        const id = g.id;
        const isMine = loadMine().some(x => x.id === id);
        $('play-title').textContent = g.player + ' ' + g.title;
        session = E.play($('canvas'), g);
        const isApp = g.template === 'app';
        $('stage').classList.toggle('tall', isApp);
        $('play-remix').hidden = isApp; $('play-share').hidden = isApp;
        if (isApp) fetch('/api/apps').then(r => r.json()).then(d => { if (d[g.id] && !d[g.id].up) toast('This game is starting… reload in a few seconds if it stays black.'); }).catch(() => {});
        $('play-remix').textContent = isMine ? '✏️ Edit' : '🎨 Remix';
        $('play-remix').onclick = () => { if (!isMine) { remixFrom = g; location.hash = '#/create'; } else location.hash = '#/edit/' + g.id; };
        // plays and likes
        post('/api/games/' + id + '/play').then(st => { stats[id] = st; showCounts(); }).catch(() => {});
        const showCounts = () => {
            const st = statOf(id), on = liked().includes(id);
            $('play-like').textContent = (on ? '♥ ' : '♡ ') + st.likes;
            $('play-like').classList.toggle('liked', on);
            $('play-count').textContent = '▶ ' + st.plays + ' plays';
        };
        showCounts();
        $('play-like').onclick = () => {
            const l = liked(), on = l.includes(id);
            localStorage.setItem('arcade.liked', JSON.stringify(on ? l.filter(x => x !== id) : l.concat(id)));
            const st = stats[id] = Object.assign({ plays: 0, likes: 0 }, stats[id]);
            st.likes = Math.max(0, st.likes + (on ? -1 : 1));
            showCounts();
            post('/api/games/' + id + '/like', { unlike: on }).then(s2 => { stats[id] = s2; showCounts(); }).catch(() => {});
        };
        $('play-share').onclick = () => {
            const code = btoa(unescape(encodeURIComponent(JSON.stringify(strip(g)))));
            (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(
                () => toast('Game code copied! Send it to a friend.'),
                () => prompt('Copy this game code:', code));
        };
        $('play-full').onclick = () => { const s = $('stage'); (document.fullscreenElement ? document.exitFullscreen() : s.requestFullscreen()).catch(() => {}); };
        $('play-back').onclick = () => { location.hash = '#/'; };
    }

    const strip = g => Object.assign({ template: g.template, title: g.title, player: g.player, item: g.item, bad: g.bad, bg1: g.bg1, bg2: g.bg2, speed: g.speed, lives: g.lives }, g.code ? { code: g.code } : {});

    // ---- Maker ----
    let remixFrom = null, draft = null, editingId = null, prev = null, prevTimer = 0;

    function newId() { return 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

    function showCreate(editId) {
        editingId = null;
        let base;
        const mine = editId && loadMine().find(g => g.id === editId);
        if (mine) { base = mine; editingId = mine.id; }
        else if (remixFrom) base = remixFrom;
        else base = G('', 'catch', '', '😎', '🍎', '💣', THEMES[0][0], THEMES[0][1], 1, 3);
        remixFrom = null;
        draft = strip(base);
        if (!mine && base.builtin) draft.title = base.title + ' (remix)';
        if (!mine && !base.builtin && !base.title) draft.title = '';
        $('f-delete').hidden = !editingId;
        $('f-share').checked = mine ? mine.shared !== false : true;
        syncForm();
        buildStatic();
        resetChat();
        restartPreview();
        $('cr-back').onclick = () => { location.hash = '#/'; };
    }

    function buildStatic() {
        const tpl = $('f-template'); tpl.innerHTML = '';
        Object.entries(E.TEMPLATES).filter(([k, t]) => !t.hidden).forEach(([k, t]) => {
            const b = document.createElement('button');
            b.type = 'button'; b.dataset.k = k;
            b.innerHTML = t.icon + ' ' + t.name + '<small>' + t.desc.split('.')[0] + '</small>';
            b.onclick = () => { draft.template = k; syncForm(); restartPreview(); };
            tpl.appendChild(b);
        });
        const picks = $('f-picks'); picks.innerHTML = '';
        PICKS.forEach(p => {
            const b = document.createElement('button');
            b.type = 'button'; b.textContent = p; b.title = 'Click to put it in the focused box';
            b.onmousedown = e => e.preventDefault(); // keep focus in the emoji field
            b.onclick = () => {
                const f = ['f-player', 'f-item', 'f-bad'].includes(document.activeElement.id) ? document.activeElement : $('f-player');
                f.value = p; f.dispatchEvent(new Event('input'));
            };
            picks.appendChild(b);
        });
        const th = $('f-themes'); th.innerHTML = '';
        THEMES.forEach(([a, b]) => {
            const t = document.createElement('button');
            t.type = 'button'; t.style.background = 'linear-gradient(135deg,' + a + ',' + b + ')';
            t.onclick = () => { draft.bg1 = a; draft.bg2 = b; syncForm(); restartPreview(); };
            th.appendChild(t);
        });
    }

    function syncForm() {
        $('f-title').value = draft.title;
        $('f-player').value = draft.player; $('f-item').value = draft.item; $('f-bad').value = draft.bad;
        $('f-bg1').value = draft.bg1; $('f-bg2').value = draft.bg2;
        $('f-speed').value = draft.speed; $('o-speed').textContent = draft.speed.toFixed(1) + '×';
        $('f-lives').value = draft.lives; $('o-lives').textContent = draft.lives;
        const snake = draft.template === 'snake', custom = draft.template === 'custom';
        $('lives-row').hidden = snake || custom;
        $('classic-fields').hidden = custom;
        $('custom-note').hidden = !custom;
        $('speed-row').hidden = custom;
        document.querySelectorAll('#f-template button').forEach(b => b.classList.toggle('on', b.dataset.k === draft.template));
    }

    function restartPreview() {
        clearTimeout(prevTimer);
        prevTimer = setTimeout(() => {
            if (prev) prev.stop();
            prev = E.play($('canvas-prev'), Object.assign({ id: '_preview' }, draft, { title: draft.title || 'Your game' }));
        }, 150);
    }
    function stopPreview() { clearTimeout(prevTimer); if (prev) { prev.stop(); prev = null; } }

    function bind(id, key, num) {
        $(id).addEventListener('input', e => {
            let v = e.target.value;
            if (num) v = parseFloat(v);
            draft[key] = v;
            if (key === 'speed') $('o-speed').textContent = v.toFixed(1) + '×';
            if (key === 'lives') $('o-lives').textContent = v;
            restartPreview();
        });
    }
    bind('f-title', 'title'); bind('f-player', 'player'); bind('f-item', 'item'); bind('f-bad', 'bad');
    bind('f-bg1', 'bg1'); bind('f-bg2', 'bg2'); bind('f-speed', 'speed', true); bind('f-lives', 'lives', true);

    $('form').addEventListener('submit', e => {
        e.preventDefault();
        if (!draft.title.trim()) { toast('Give your game a title first!'); $('f-title').focus(); return; }
        if (!draft.player.trim()) draft.player = '😎';
        if (!draft.item.trim()) draft.item = '⭐';
        if (draft.template !== 'snake' && !draft.bad.trim()) draft.bad = '💣';
        const list = loadMine();
        const share = $('f-share').checked;
        const game = Object.assign({ id: editingId || newId() }, draft, { title: draft.title.trim(), shared: share });
        const i = list.findIndex(g => g.id === game.id);
        if (i >= 0) list[i] = game; else list.unshift(game);
        saveMine(list);
        if (share) post('/api/games', { game, owner }).then(() => loadCommunity()).catch(() => toast('Saved here, but sharing failed'));
        else if (editingId) post('/api/games/' + game.id + '/delete', { owner }).then(() => loadCommunity()).catch(() => {});
        toast(share ? 'Published for everyone! 🎉' : 'Saved! 🎉');
        location.hash = '#/play/' + game.id;
    });

    $('f-delete').onclick = () => {
        if (!editingId || !confirm('Delete this game?')) return;
        const delId = editingId;
        post('/api/games/' + delId + '/delete', { owner }).then(() => loadCommunity()).catch(() => {});
        saveMine(loadMine().filter(g => g.id !== editingId));
        localStorage.removeItem('arcade.best.' + editingId);
        toast('Deleted');
        location.hash = '#/';
    };

    // ---- AI helper ----
    let chat = [], aiOnline = false, aiBusy = false;
    const IDEAS = ['A space game where I dodge asteroids', 'Make it faster', 'Ocean game with sharks', 'Make it a snake game', 'Give me 5 lives', 'Candy catcher called Sweet Rain'];

    function addMsg(role, text, cls) {
        const d = document.createElement('div');
        d.className = 'msg ' + role + (cls ? ' ' + cls : '');
        d.textContent = text;
        $('ai-log').appendChild(d);
        $('ai-log').scrollTop = 1e9;
        return d;
    }
    function resetChat() {
        chat = []; $('ai-log').innerHTML = '';
        addMsg('ai', 'Hi! Tell me what kind of game you want and I\'ll build it. You can keep chatting to change it afterwards. 🎮');
        $('ai-mode').textContent = aiOnline ? 'Powered by Claude – can build any game' : 'Basic helper (no API key)';
        $('ai-key').hidden = aiOnline;
    }
    $('ai-ideas').innerHTML = '';
    IDEAS.forEach(t => {
        const b = document.createElement('button');
        b.type = 'button'; b.textContent = t;
        b.onclick = () => { $('ai-input').value = t; $('ai-form').requestSubmit(); };
        $('ai-ideas').appendChild(b);
    });
    $('ai-form').addEventListener('submit', async e => {
        e.preventDefault();
        const text = $('ai-input').value.trim();
        if (!text || aiBusy) return;
        $('ai-input').value = '';
        addMsg('user', text);
        chat.push({ role: 'user', text });
        aiBusy = true; $('ai-send').disabled = true;
        const wait = addMsg('ai', aiOnline ? 'Thinking… (building a new game can take up to a minute)' : 'Thinking…', 'wait');
        try {
            const r = await window.ArcadeAI.ask(chat, draft, aiOnline);
            wait.remove();
            addMsg('ai', r.reply);
            chat.push({ role: 'ai', text: r.reply });
            draft = r.game;
            syncForm(); restartPreview();
        } catch (err) {
            wait.remove(); addMsg('ai', 'Oops, something went wrong. Try again!');
            chat.pop();
        }
        aiBusy = false; $('ai-send').disabled = false; $('ai-input').focus();
    });
    $('ai-key').onclick = async () => {
        const key = prompt('Paste your Anthropic API key (starts with sk-ant-). It is saved only on this computer, in the arcade folder:');
        if (!key) return;
        try {
            const r = await fetch('/api/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
            const d = await r.json();
            if (!r.ok) throw new Error(d.error);
            aiOnline = true; resetChat(); toast('AI connected! Ask for any game 🎉');
        } catch (err) { toast(err.message || 'Could not connect'); }
    };
    window.ArcadeAI.online().then(o => { aiOnline = o; resetChat(); });

    // ---- Import ----
    $('btn-import').onclick = () => {
        const code = prompt('Paste a game code from a friend:');
        if (!code) return;
        try {
            const g = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
            if (!E.TEMPLATES[g.template] || typeof g.title !== 'string') throw 0;
            const clean = Object.assign({ id: newId() }, window.ArcadeAI.sanitize(g));
            const list = loadMine(); list.unshift(clean); saveMine(list);
            toast('Game imported!');
            location.hash = '#/play/' + clean.id;
        } catch (e) { toast('That code doesn\'t work 😕'); }
    };

    // ---- Router ----
    function route() {
        stopSession(); stopPreview();
        const h = location.hash.replace(/^#\/?/, '').split('/');
        ['home', 'play', 'create'].forEach(v => { $('view-' + v).hidden = true; });
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        if (h[0] === 'play' && h[1]) { $('view-play').hidden = false; showPlay(h[1]); }
        else if (h[0] === 'create') { $('view-create').hidden = false; showCreate(); }
        else if (h[0] === 'edit' && h[1]) { $('view-create').hidden = false; showCreate(h[1]); }
        else { $('view-home').hidden = false; renderHome(); }
        window.scrollTo(0, 0);
    }
    $('sort').onchange = e => { sortBy = e.target.value; renderHome(); };
    $('btn-create').onclick = () => { remixFrom = null; location.hash = '#/create'; };
    $('logo').onclick = e => { e.preventDefault(); location.hash = '#/'; };
    $('search').addEventListener('input', () => {
        if (location.hash && location.hash !== '#/') location.hash = '#/';
        else renderHome();
    });
    window.addEventListener('hashchange', route);
    route();
    loadCommunity().then(() => { if (!$('view-home').hidden) renderHome(); });
})();
