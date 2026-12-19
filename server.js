const http = require('http');
const net = require('net');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3005;
const ROOT = __dirname;
const FILES = new Set(['index.html', 'style.css', 'engine.js', 'ai.js', 'app.js']);
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8'
};

// API key: environment variable or a local .env file (never committed)
try {
    for (const line of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
        if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
} catch (e) { /* no .env */ }
const API_URL = (process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages';
const MODEL = process.env.ARCADE_MODEL || 'claude-sonnet-5-5';

const SYSTEM = `You are the AI game designer inside a kids-friendly game maker. The user describes a game or asks for changes, and you build it.

Every game has these "card" fields: template, title (max 28 chars), player, item, bad (ONE emoji each; bad may be ""), bg1, bg2 (hex "#rrggbb" colors for the game's tile and background), speed (0.5-2.5), lives (1-9).

Two ways to build a game:
1. Built-in template - ONLY when the idea is exactly one of these: "catch" (player moves left/right at the bottom, things fall), "dodge" (player moves anywhere, things fly in from the right), "jump" (runner that jumps over obstacles), "snake", "plane" (side-scrolling airplane flight: move up/down, collect coins, dodge birds), "football" (penalty shootout: aim and shoot, bad = the goalkeeper emoji), "tennis" (rally against a bot: player = you, item = the ball, bad = the opponent emoji), "race" (top-down road racer: steer left/right, item = coins, bad = obstacles), "hoops" (basketball: aim and shoot, item = ball, bad = defender), "bricks" (brick smasher: player = paddle, item = ball, bad = falling hazards).
2. template "custom" - for EVERYTHING else (racing, platformers, shooters, puzzles, pong, breakout, memory, quiz, flappy-style, tower defense, anything). Then you write the whole game yourself as one complete, self-contained HTML document.

Rules for custom games:
- One HTML file with inline <style> and <script>. No external files, libraries, fonts or network requests. It runs in a sandboxed iframe that fills the whole panel (about 16:10); use a <canvas> that resizes to the window (window.innerWidth/innerHeight) and draw everything with canvas shapes and emoji text.
- Controls: keyboard (arrows and WASD, Space/Enter to start or act) AND mouse/touch. Call e.preventDefault() for arrows and Space.
- Show a start screen ("Click or press Space to start"), a visible score, and a game-over screen that restarts on click or Space. Games should be fun, get gradually harder, and feel polished (juicy movement, simple sound beeps with WebAudio are welcome).
- Keep it robust: no alert/prompt, no crashes on resize, use requestAnimationFrame with a capped delta time. Keep the code under about 450 lines.
- Child friendly, no violence beyond cartoon silliness.

Answer in EXACTLY this format and nothing else:
<reply>one or two short friendly sentences about what you made or changed</reply>
<game>{"template":"...","title":"...","player":"...","item":"...","bad":"...","bg1":"#......","bg2":"#......","speed":1,"lives":3}</game>
<code>the full HTML document (only when template is "custom", otherwise omit this tag)</code>

When the user asks for a change, keep everything else. For a custom game, always return the complete updated code, never a diff. If the current game is custom and the user asks for a different kind of game, make a new one.`;

function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', c => { data += c; if (data.length > 150000) { reject(new Error('too big')); req.destroy(); } });
        req.on('end', () => resolve(data));
        req.on('error', reject);
    });
}

function json(res, code, obj) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
}

async function askClaude(messages, current) {
    const msgs = messages.slice(-8).map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: String(m.text).slice(0, 1000) }));
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user') throw new Error('bad messages');
    const cur = Object.assign({}, current || {});
    const code = typeof cur.code === 'string' ? cur.code.slice(0, 40000) : null;
    delete cur.code;
    const last = msgs[msgs.length - 1];
    last.content = 'Current game card: ' + JSON.stringify(cur) + (code ? '\nCurrent custom game code:\n' + code : '') + '\n\nRequest: ' + last.content;
    const r = await fetch(API_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: MODEL, max_tokens: 16000, system: SYSTEM, messages: msgs }),
        signal: AbortSignal.timeout(180000)
    });
    if (!r.ok) throw new Error('API ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const data = await r.json();
    const text = (data.content || []).map(c => c.text || '').join('');
    const tag = n => { const m = text.match(new RegExp('<' + n + '>([\\s\\S]*?)</' + n + '>')); return m ? m[1].trim() : null; };
    const game = tag('game');
    if (!game) throw new Error('no <game> in reply');
    const out = { reply: tag('reply') || 'Done!', game: JSON.parse(game.match(/\{[\s\S]*\}/)[0]) };
    const c = tag('code');
    if (c) out.game.code = c.replace(/^```(?:html)?\n?|```$/g, '').trim();
    return out;
}

// Big games that are their own projects: Arcade starts them if they are not already running.
const APPS = [
    { id: 'chess', dir: path.join(ROOT, '..', 'chess'), port: 3001 },
    { id: 'flightsim', dir: path.join(ROOT, '..', 'flightsim'), port: 3002 }
];
const children = [];
function isUp(port) {
    return new Promise(resolve => {
        const c = net.connect({ port, host: '127.0.0.1' });
        c.once('connect', () => { c.destroy(); resolve(true); });
        c.once('error', () => resolve(false));
        c.setTimeout(800, () => { c.destroy(); resolve(false); });
    });
}
async function startApps() {
    for (const a of APPS) {
        if (!fs.existsSync(path.join(a.dir, 'server.js')) || await isUp(a.port)) continue;
        const child = spawn(process.execPath, ['server.js'], { cwd: a.dir, env: Object.assign({}, process.env, { PORT: String(a.port) }), stdio: 'ignore', windowsHide: true });
        child.on('error', () => {});
        children.push(child);
        console.log('Started ' + a.id + ' on http://localhost:' + a.port);
    }
}
function stopApps() { children.forEach(c => { try { c.kill(); } catch (e) {} }); }
process.on('exit', stopApps);
['SIGINT', 'SIGTERM'].forEach(sig => process.on(sig, () => process.exit(0)));

http.createServer(async (req, res) => {
    let name;
    try {
        name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\//, '') || 'index.html';
    } catch (e) { name = ''; }

    if (name === 'api/key' && req.method === 'POST') {
        const a = req.socket.remoteAddress || '';
        if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(a)) return json(res, 403, { error: 'local only' });
        try {
            const key = String(JSON.parse(await readBody(req)).key || '').trim();
            if (!/^sk-ant-[A-Za-z0-9_\-]{20,}$/.test(key)) return json(res, 400, { error: 'That doesn\'t look like an Anthropic key (it starts with sk-ant-).' });
            const test = await fetch(API_URL, {
                method: 'POST',
                headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
                body: JSON.stringify({ model: MODEL, max_tokens: 5, messages: [{ role: 'user', content: 'hi' }] })
            });
            if (test.status === 401 || test.status === 403) return json(res, 400, { error: 'Anthropic says this key is not valid.' });
            fs.writeFileSync(path.join(ROOT, '.env'), 'ANTHROPIC_API_KEY=' + key + '\n');
            process.env.ANTHROPIC_API_KEY = key;
            return json(res, 200, { ok: true });
        } catch (e) { return json(res, 400, { error: 'Could not save the key.' }); }
    }
    if (name === 'api/apps') {
        const out = {};
        for (const a of APPS) out[a.id] = { port: a.port, up: await isUp(a.port) };
        return json(res, 200, out);
    }
    if (name === 'api/ai/status') return json(res, 200, { online: !!process.env.ANTHROPIC_API_KEY });
    if (name === 'api/ai' && req.method === 'POST') {
        if (!process.env.ANTHROPIC_API_KEY) return json(res, 503, { error: 'no key' });
        try {
            const body = JSON.parse(await readBody(req));
            return json(res, 200, await askClaude(body.messages || [], body.game));
        } catch (e) {
            console.error('AI error:', e.message);
            return json(res, 502, { error: 'AI failed' });
        }
    }

    if (!FILES.has(name)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('404 Not found');
    }
    fs.readFile(path.join(ROOT, name), (err, content) => {
        if (err) { res.writeHead(404); return res.end('404 Not found'); }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(name)] });
        res.end(content);
    });
}).listen(PORT, () => { console.log('Arcade running on http://localhost:' + PORT); startApps(); });
