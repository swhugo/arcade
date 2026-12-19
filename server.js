const http = require('http');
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
const MODEL = process.env.ARCADE_MODEL || 'claude-haiku-5-5';

const SYSTEM = `You are the AI game designer inside a kids-friendly game maker. The user describes a game or asks for changes. You configure the game by returning JSON.

A game has these fields:
- template: "catch" (player moves left/right at the bottom, things fall), "dodge" (player moves anywhere, things fly in from the right), "jump" (runner: player jumps over obstacles), or "snake".
- title: max 28 chars, fun and short.
- player, item, bad: ONE emoji each. player = the hero, item = the good thing to collect, bad = the thing to avoid (use "" for snake).
- bg1, bg2: hex colors "#rrggbb", top and bottom of the background. Pick a matching mood, dark enough that emojis stand out.
- speed: number 0.5 to 2.5 (1 = normal).
- lives: integer 1 to 9 (ignored for snake).

Reply with ONLY a JSON object, no markdown: {"reply": "<one or two short, friendly sentences about what you made or changed>", "game": {all fields above}}.
Always return the complete game. When the user asks for a change, keep everything else from the current game. Keep it appropriate for children.`;

function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', c => { data += c; if (data.length > 20000) { reject(new Error('too big')); req.destroy(); } });
        req.on('end', () => resolve(data));
        req.on('error', reject);
    });
}

function json(res, code, obj) {
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(obj));
}

async function askClaude(messages, current) {
    const msgs = messages.slice(-10).map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: String(m.text).slice(0, 1000) }));
    if (!msgs.length || msgs[msgs.length - 1].role !== 'user') throw new Error('bad messages');
    // The model must see the current game state with the latest request.
    const last = msgs[msgs.length - 1];
    last.content = 'Current game: ' + JSON.stringify(current || {}) + '\n\nRequest: ' + last.content;
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: MODEL, max_tokens: 600, system: SYSTEM, messages: msgs })
    });
    if (!r.ok) throw new Error('API ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const data = await r.json();
    const text = (data.content || []).map(c => c.text || '').join('');
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('no JSON in reply');
    return JSON.parse(m[0]);
}

http.createServer(async (req, res) => {
    let name;
    try {
        name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\//, '') || 'index.html';
    } catch (e) { name = ''; }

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
}).listen(PORT, () => console.log('Arcade running on http://localhost:' + PORT));
