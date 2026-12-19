// AI helper for the game maker. Uses Claude through the server when an API key is set,
// otherwise falls back to a simple built-in helper that understands keywords.
(function () {
    const SUFFIX = { catch: 'Catcher', dodge: 'Dodge', jump: 'Run', snake: 'Snake', plane: 'Flight', football: 'Kick', tennis: 'Match', race: 'Race', hoops: 'Hoops', bricks: 'Bricks' };
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v) ? v : d);

    function sanitize(g, base) {
        base = base || {};
        const t = ['catch', 'dodge', 'jump', 'snake', 'plane', 'football', 'tennis', 'race', 'hoops', 'bricks', 'custom'].includes(g.template) ? g.template : (base.template || 'catch');
        const em = (v, d) => (typeof v === 'string' && v.trim() ? [...v.trim()].slice(0, 3).join('') : d);
        const rawCode = typeof g.code === 'string' && g.code.length > 20 ? g.code : (base.template === 'custom' ? base.code : null);
        const code = t === 'custom' && rawCode ? rawCode.slice(0, 120000) : null;
        return Object.assign({
            template: code || t !== 'custom' ? t : 'catch',
            title: String(g.title || base.title || 'My game').slice(0, 28),
            player: em(g.player, base.player || '😎'),
            item: em(g.item, base.item || '⭐'),
            bad: t === 'snake' ? '' : em(g.bad, base.bad || '💣'),
            bg1: hex(g.bg1, base.bg1 || '#7ad7ff'),
            bg2: hex(g.bg2, base.bg2 || '#2f9e44'),
            speed: clamp(+g.speed || base.speed || 1, 0.5, 2.5),
            lives: clamp(Math.round(+g.lives || base.lives || 3), 1, 9)
        }, code ? { code } : {});
    }

    // ---- Built-in helper (no key needed) ----
    const THEMES = [
        { f: ['racing', 'race', 'racer', 'car', 'cars', 'driving', 'drive', 'driver', 'rally', 'formula', 'traffic', 'highway'], player: '😎', item: '🪙', bad: '🚧', bg: ['#2e8b3d', '#14532d'], name: 'Road', title: 'Road Rush', t: 'race', w: [] },
        { f: ['basketball', 'hoops', 'hoop', 'basket', 'dunk', 'nba'], player: '😎', item: '🏀', bad: '🤺', bg: ['#ff9f43', '#6c3b1a'], name: 'Hoops', title: 'Hoop Star', t: 'hoops', w: [] },
        { f: ['bricks', 'brick', 'breakout', 'smash'], player: '🛸', item: '⚪', bad: '💣', bg: ['#1b1f4a', '#4b2a7a'], name: 'Bricks', title: 'Brick Smash', t: 'bricks', w: [] },
        { f: ['football', 'soccer', 'penalty', 'penalties', 'striker', 'goalkeeper', 'goalie'], player: '🏃', item: '⚽', bad: '🧤', bg: ['#7ad7ff', '#2e8b3d'], name: 'Football', title: 'Penalty Kick', t: 'football', w: [] },
        { f: ['airplane', 'aeroplane', 'plane', 'jet', 'pilot', 'flying', 'aircraft', 'helicopter'], player: '✈️', item: '🪙', bad: '🐦', bg: ['#5cc8ff', '#b9ecff'], name: 'Sky', title: 'Sky Pilot', t: 'plane', w: [] },
        { f: ['tennis', 'racket', 'racquet', 'wimbledon', 'pingpong', 'pong'], player: '🧑‍🦱', item: '🎾', bad: '🤖', bg: ['#4aa3ff', '#2f6fd0'], name: 'Tennis', title: 'Tennis Pro', t: 'tennis', w: [] },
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
    // Words -> emoji, so "a dog catching bones" works too
    const EMO = {
        dog: '🐶', puppy: '🐶', cat: '🐱', mouse: '🐭', rabbit: '🐰', bunny: '🐰', fox: '🦊', bear: '🐻', panda: '🐼', monkey: '🐵', lion: '🦁', tiger: '🐯', cow: '🐮', pig: '🐷', frog: '🐸', chicken: '🐔', penguin: '🐧', bird: '🐦', owl: '🦉', duck: '🦆', unicorn: '🦄', horse: '🐴', dragon: '🐲', dinosaur: '🦖', turtle: '🐢', snake: '🐍', shark: '🦈', whale: '🐳', dolphin: '🐬', fish: '🐟', octopus: '🐙', crab: '🦀', bee: '🐝', butterfly: '🦋', spider: '🕷️', bat: '🦇', ghost: '👻', alien: '👽', robot: '🤖', monster: '👹', zombie: '🧟', wizard: '🧙', witch: '🧙', ninja: '🥷', pirate: '🏴‍☠️', king: '🤴', queen: '👸', clown: '🤡', baby: '👶', girl: '👧', boy: '👦', man: '👨', woman: '👩', astronaut: '👨‍🚀', superhero: '🦸', skeleton: '💀', skull: '💀',
        bone: '🦴', bones: '🦴', apple: '🍎', banana: '🍌', strawberry: '🍓', cherry: '🍒', grape: '🍇', watermelon: '🍉', orange: '🍊', lemon: '🍋', carrot: '🥕', corn: '🌽', pizza: '🍕', burger: '🍔', fries: '🍟', hotdog: '🌭', taco: '🌮', sushi: '🍣', donut: '🍩', cookie: '🍪', cake: '🎂', cupcake: '🧁', candy: '🍬', chocolate: '🍫', icecream: '🍦', ice: '🍦', popcorn: '🍿', egg: '🥚', cheese: '🧀', milk: '🥛', coffee: '☕', juice: '🧃',
        star: '⭐', moon: '🌙', sun: '☀️', cloud: '☁️', rain: '🌧️', snowflake: '❄️', lightning: '⚡', rainbow: '🌈', fire: '🔥', water: '💧', flower: '🌸', rose: '🌹', tree: '🌳', cactus: '🌵', mushroom: '🍄', leaf: '🍃', rock: '🪨', stone: '🪨', volcano: '🌋',
        coin: '🪙', gold: '🪙', gem: '💎', diamond: '💎', crown: '👑', key: '🔑', gift: '🎁', present: '🎁', balloon: '🎈', bomb: '💣', rocket: '🚀', ufo: '🛸', plane: '✈️', car: '🚗', bus: '🚌', train: '🚂', bike: '🚲', boat: '⛵', ship: '🚢', ball: '⚽', football: '🏈', basketball: '🏀', soccer: '⚽', trophy: '🏆', heart: '❤️', sword: '⚔️', shield: '🛡️', magic: '✨', potion: '🧪', book: '📚', pencil: '✏️', music: '🎵', guitar: '🎸', pumpkin: '🎃', snowman: '⛄', santa: '🎅', tree2: '🎄', meteor: '☄️', asteroid: '☄️', asteroids: '☄️', spike: '🔺', spikes: '🔺', lava: '🔥', poison: '☠️'
    };
    const COLORS = { blue: ['#7ad7ff', '#1e63c6'], red: ['#ff8a80', '#a31515'], green: ['#8fe388', '#1f7a3a'], yellow: ['#fff3a0', '#d9a441'], purple: ['#c9a0ff', '#4a1d96'], pink: ['#ffb3d9', '#c2185b'], orange: ['#ffbb66', '#c24d00'], black: ['#2b2b2b', '#000000'], white: ['#ffffff', '#b0c4de'], gray: ['#c7c7c7', '#555555'] };
    const has = (s, words) => words.some(w => new RegExp('\\b' + w + 's?\\b').test(s));

    function localAsk(text, cur) {
        const tm = text.match(/(?:call(?:ed)?|name(?:d)?|title)\s+(?:it\s+)?["“']?([^"”'.,!?]{2,28})/i);
        const s = (tm ? text.replace(tm[0], ' ') : text).toLowerCase();
        const g = Object.assign({}, cur);
        if (g.template === 'custom') { return { reply: 'This game was written by the AI, and I\'m only the basic helper right now, so I can\'t change its code. Use the 🔑 Set up AI button to bring the real AI back.', game: cur }; }
        const notes = [];
        const autoTitle = !cur.title || /^(my game|your game)$/i.test(cur.title) || /(Catcher|Dodge|Run|Snake|Flight|Kick|Match|Race|Hoops|Bricks)$/.test(cur.title) || THEMES.some(t => t.title === cur.title);
        const isNoun = w => !!(EMO[w] || EMO[w.replace(/s$/, '')]);
        const theme = THEMES.find(t => (t.f || []).some(w => has(s, [w]))) || THEMES.find(t => t.w.some(w => !isNoun(w) && has(s, [w])));
        if (theme) {
            Object.assign(g, { player: theme.player, item: theme.item, bad: theme.bad, bg1: theme.bg[0], bg2: theme.bg[1] });
            if (!has(s, ['snake', 'jump', 'run', 'dodge', 'avoid', 'catch', 'collect'])) g.template = theme.t;
            if (theme.f && theme.f.some(w => has(s, [w]))) g.template = theme.t;
            notes.push('themed it as ' + theme.name.toLowerCase());
        }
        if (has(s, ['snake'])) { g.template = 'snake'; notes.push('made it a snake game'); }
        else if (has(s, ['jump', 'run', 'runner', 'hop'])) { g.template = 'jump'; notes.push('made it a runner'); }
        else if (has(s, ['dodge', 'avoid', 'fly', 'swim', 'escape'])) { g.template = 'dodge'; notes.push('made it a dodge game'); }
        else if (has(s, ['catch', 'collect', 'fall', 'falling', 'rain'])) { g.template = 'catch'; notes.push('made it a catcher'); }
        else if (has(s, ['airplane', 'plane', 'flight', 'pilot'])) { g.template = 'plane'; notes.push('made it an airplane game'); }
        else if (has(s, ['racing', 'race', 'driving']) ) { g.template = 'race'; notes.push('made it a racing game'); }
        else if (has(s, ['basketball', 'hoops', 'dunk'])) { g.template = 'hoops'; notes.push('made it a basketball game'); }
        else if (has(s, ['bricks', 'breakout'])) { g.template = 'bricks'; notes.push('made it a brick smasher'); }
        else if (has(s, ['tennis', 'pong'])) { g.template = 'tennis'; notes.push('made it a tennis game'); }
        else if (has(s, ['football', 'soccer', 'penalty'])) { g.template = 'football'; notes.push('made it a football game'); }
        if (has(s, ['faster', 'fast', 'speed', 'hard', 'harder', 'difficult', 'crazy', 'insane'])) { g.speed = clamp((g.speed || 1) * 1.3, 0.5, 2.5); notes.push('made it faster'); }
        if (has(s, ['slower', 'slow', 'easy', 'easier', 'calm', 'relax'])) { g.speed = clamp((g.speed || 1) / 1.3, 0.5, 2.5); notes.push('made it slower'); }
        const lm = s.match(/(\d+)\s*(lives|life|hearts?)/);
        if (lm) { g.lives = +lm[1]; notes.push('set ' + clamp(+lm[1], 1, 9) + ' lives'); }
        else if (/more (lives|life|hearts)/.test(s)) { g.lives = (g.lives || 3) + 2; notes.push('added more lives'); }
        else if (/(fewer|less) (lives|life|hearts)/.test(s)) { g.lives = Math.max(1, (g.lives || 3) - 1); notes.push('took a life away'); }
        if (theme && !tm && autoTitle) g.title = theme.title || theme.name + ' ' + (SUFFIX[g.template] || 'Game');
        if (tm) { g.title = tm[1].trim(); notes.push('named it "' + g.title + '"'); }
        if (/\b(darker|dark|night)\b/.test(s) && !theme) { g.bg1 = '#12122e'; g.bg2 = '#2a1a4d'; notes.push('made it dark'); }
        if (/\b(brighter|bright|sunny|day)\b/.test(s) && !theme) { g.bg1 = '#8fdcff'; g.bg2 = '#4caf50'; notes.push('made it bright'); }
        // Nouns in the request -> emojis (first = you, second = good thing, third = bad thing)
        {
            let state = 'auto', player = null, good = null, bad = null;
            for (const w of s.match(/[a-z]+/g) || []) {
                if (/^(avoid|dodg|escap|hat|fear|over|enemy|enemies|bad|without)/.test(w)) { state = 'bad'; continue; }
                if (/^(collect|catch|caught|eat|ate|get|grab|find|gather|pick|want|love|good)/.test(w)) { state = 'good'; continue; }
                if (theme && theme.f && theme.f.includes(w)) continue;
                const key = EMO[w] ? w : (EMO[w.replace(/s$/, '')] ? w.replace(/s$/, '') : null);
                if (!key || (key === 'snake' && g.template === 'snake')) continue;
                const e = EMO[key];
                if ([player, good, bad].includes(e)) continue;
                if (state === 'bad') { if (!bad) bad = e; }
                else if (state === 'good') { if (!good) good = e; }
                else if (!player) player = e;
                else if (!good) good = e; else if (!bad) bad = e;
                if (!g._first) g._first = w;
            }
            if (player || good || bad) {
                if (player) g.player = player;
                if (good) g.item = good;
                if (bad) g.bad = bad;
                notes.push('picked ' + [player, good, bad].filter(Boolean).join(' ') + ' for the game');
                if (!tm && autoTitle) g.title = g._first.replace(/s$/, '').replace(/^./, c => c.toUpperCase()) + ' ' + (SUFFIX[g.template] || 'Game');
            }
            delete g._first;
        }
        const col = Object.keys(COLORS).find(c => new RegExp('\\b' + c + '\\b').test(s));
        if (col && !theme && /(background|sky|world|level|colou?r|\bmake it\b|\bturn\b)/.test(s)) { g.bg1 = COLORS[col][0]; g.bg2 = COLORS[col][1]; notes.push('made the background ' + col); }
        if (!notes.length) {
            return { reply: 'Hmm, I didn\'t get that. I\'m only the basic helper (the real AI can build ANY game: click 🔑 Set up AI). Try things like "a dog catching bones", "dragon eating pizza", "space game", "make the background purple", "faster", "5 lives" or "snake".', game: cur };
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
