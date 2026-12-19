// AI helper for the game maker. Uses Claude through the server when an API key is set,
// otherwise falls back to a simple built-in helper that understands keywords.
(function () {
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);

    function sanitize(g, base) {
        base = base || {};
        const t = ['catch', 'dodge', 'jump', 'snake'].includes(g.template) ? g.template : (base.template || 'catch');
        const em = (v, d) => (typeof v === 'string' && v.trim() ? [...v.trim()].slice(0, 3).join('') : d);
        return {
            template: t,
            title: String(g.title || base.title || 'My game').slice(0, 28),
            player: em(g.player, base.player || '😎'),
            item: em(g.item, base.item || '⭐'),
            bad: t === 'snake' ? '' : em(g.bad, base.bad || '💣'),
            bg1: hex(g.bg1, base.bg1 || '#7ad7ff'),
            bg2: hex(g.bg2, base.bg2 || '#2f9e44'),
            speed: clamp(+g.speed || base.speed || 1, 0.5, 2.5),
            lives: clamp(Math.round(+g.lives || base.lives || 3), 1, 9)
        };
    }

    // ---- Built-in helper (no key needed) ----
    const THEMES = [
        { w: ['space', 'rocket', 'galaxy', 'planet', 'alien', 'star'], player: '🚀', item: '⭐', bad: '☄️', bg: ['#0b0b2e', '#3b1a73'], name: 'Space', t: 'dodge' },
        { w: ['ocean', 'sea', 'fish', 'shark', 'water', 'swim', 'underwater'], player: '🐠', item: '🫧', bad: '🦈', bg: ['#3ec6ff', '#0a2f6b'], name: 'Ocean', t: 'dodge' },
        { w: ['snow', 'winter', 'christmas', 'ice', 'xmas'], player: '⛄', item: '🎁', bad: '🔥', bg: ['#bfe6ff', '#5d8fc7'], name: 'Winter', t: 'catch' },
        { w: ['lava', 'fire', 'volcano', 'ninja'], player: '🥷', item: '💎', bad: '🔥', bg: ['#ff8a3d', '#6b1308'], name: 'Lava', t: 'jump' },
        { w: ['candy', 'sweet', 'sugar', 'cake', 'cookie'], player: '🧁', item: '🍬', bad: '🌶️', bg: ['#ff9ccf', '#8e3cd8'], name: 'Candy', t: 'catch' },
        { w: ['pizza', 'food', 'burger', 'eat', 'hungry'], player: '😋', item: '🍕', bad: '🌶️', bg: ['#ffb347', '#b8442a'], name: 'Pizza', t: 'catch' },
        { w: ['dino', 'dinosaur', 'desert', 'cactus'], player: '🦖', item: '🥩', bad: '🌵', bg: ['#ffe9a8', '#d9a441'], name: 'Dino', t: 'jump' },
        { w: ['forest', 'jungle', 'tree', 'bunny', 'rabbit', 'carrot'], player: '🐰', item: '🥕', bad: '🪨', bg: ['#a8e6ff', '#58b368'], name: 'Forest', t: 'jump' },
        { w: ['robot', 'tech', 'cyber', 'future'], player: '🤖', item: '🔋', bad: '⚡', bg: ['#0f2027', '#2c5364'], name: 'Robot', t: 'dodge' },
        { w: ['ghost', 'halloween', 'spooky', 'night', 'scary'], player: '👻', item: '🎃', bad: '🕷️', bg: ['#1a1033', '#4b1d6b'], name: 'Spooky', t: 'catch' },
        { w: ['cat', 'kitten'], player: '🐱', item: '🐟', bad: '🐶', bg: ['#ffd9a0', '#c9783a'], name: 'Cat', t: 'catch' },
        { w: ['money', 'gold', 'coin', 'rich', 'treasure'], player: '🤑', item: '🪙', bad: '💣', bg: ['#2b2b2b', '#6b5a14'], name: 'Gold', t: 'catch' }
    ];
    const has = (s, words) => words.some(w => new RegExp('\\b' + w + 's?\\b').test(s));

    function localAsk(text, cur) {
        const tm = text.match(/(?:call(?:ed)?|name(?:d)?|title)\s+(?:it\s+)?["“']?([^"”'.,!?]{2,28})/i);
        const s = (tm ? text.replace(tm[0], ' ') : text).toLowerCase();
        const g = Object.assign({}, cur);
        const notes = [];
        const theme = THEMES.find(t => has(s, t.w));
        if (theme) {
            Object.assign(g, { player: theme.player, item: theme.item, bad: theme.bad, bg1: theme.bg[0], bg2: theme.bg[1] });
            if (!has(s, ['snake', 'jump', 'run', 'dodge', 'avoid', 'catch', 'collect'])) g.template = theme.t;
            notes.push('themed it as ' + theme.name.toLowerCase());
        }
        if (has(s, ['snake'])) { g.template = 'snake'; notes.push('made it a snake game'); }
        else if (has(s, ['jump', 'run', 'runner', 'hop'])) { g.template = 'jump'; notes.push('made it a runner'); }
        else if (has(s, ['dodge', 'avoid', 'fly', 'swim', 'escape'])) { g.template = 'dodge'; notes.push('made it a dodge game'); }
        else if (has(s, ['catch', 'collect', 'fall', 'falling', 'rain'])) { g.template = 'catch'; notes.push('made it a catcher'); }
        if (has(s, ['faster', 'fast', 'speed', 'hard', 'harder', 'difficult', 'crazy', 'insane'])) { g.speed = clamp((g.speed || 1) * 1.3, 0.5, 2.5); notes.push('made it faster'); }
        if (has(s, ['slower', 'slow', 'easy', 'easier', 'calm', 'relax'])) { g.speed = clamp((g.speed || 1) / 1.3, 0.5, 2.5); notes.push('made it slower'); }
        const lm = s.match(/(\d+)\s*(lives|life|hearts?)/);
        if (lm) { g.lives = +lm[1]; notes.push('set ' + clamp(+lm[1], 1, 9) + ' lives'); }
        else if (/more (lives|life|hearts)/.test(s)) { g.lives = (g.lives || 3) + 2; notes.push('added more lives'); }
        else if (/(fewer|less) (lives|life|hearts)/.test(s)) { g.lives = Math.max(1, (g.lives || 3) - 1); notes.push('took a life away'); }
        if (theme && !tm && (!cur.title || /^(my game|your game)$/i.test(cur.title))) g.title = theme.name + ' ' + { catch: 'Catcher', dodge: 'Dodge', jump: 'Run', snake: 'Snake' }[g.template];
        if (tm) { g.title = tm[1].trim(); notes.push('named it "' + g.title + '"'); }
        if (/\b(darker|dark|night)\b/.test(s) && !theme) { g.bg1 = '#12122e'; g.bg2 = '#2a1a4d'; notes.push('made it dark'); }
        if (/\b(brighter|bright|sunny|day)\b/.test(s) && !theme) { g.bg1 = '#8fdcff'; g.bg2 = '#4caf50'; notes.push('made it bright'); }
        if (!notes.length) {
            return { reply: 'I\'m the basic helper, so I only know a few words. Try "space game", "ocean dodge", "make it faster", "5 lives" or "make it a snake game". (Add an Anthropic API key to the server to chat with a real AI!)', game: cur };
        }
        return { reply: 'Done! I ' + notes.join(', ') + '.', game: g };
    }

    async function online() {
        try { return (await (await fetch('/api/ai/status')).json()).online; } catch (e) { return false; }
    }

    async function ask(messages, game, isOnline) {
        const lastUser = [...messages].reverse().find(m => m.role === 'user').text;
        if (isOnline) {
            try {
                const r = await fetch('/api/ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, game }) });
                if (r.ok) {
                    const d = await r.json();
                    return { reply: String(d.reply || 'Done!').slice(0, 400), game: sanitize(d.game || {}, game) };
                }
            } catch (e) { /* fall through to the basic helper */ }
        }
        const d = localAsk(lastUser, game);
        return { reply: d.reply, game: sanitize(d.game, game) };
    }

    window.ArcadeAI = { ask, online, sanitize };
})();
