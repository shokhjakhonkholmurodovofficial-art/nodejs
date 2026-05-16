'use strict';

const http = require('http');

// ─── In-Memory Database ────────────────────────────────────────────────────────
let students = [
  { id: 1, name: 'Ali',   age: 15 },
  { id: 2, name: 'Laylo', age: 14 },
];

let idCounter = 2;

// ─── Global Statistics ─────────────────────────────────────────────────────────
const serverStats = {
  totalRequests:   0,
  studentsCount:   0,
  lastRequestTime: null,
};

// ─── Helper ────────────────────────────────────────────────────────────────────
function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type':   'application/json',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

// ─── Request Handler ───────────────────────────────────────────────────────────
const server = http.createServer((req, res) => {

  // Global stats — runs synchronously at the top of every request
  serverStats.totalRequests  += 1;
  serverStats.studentsCount   = students.length;
  serverStats.lastRequestTime = new Date().toISOString();
  console.log(`[REQUEST] ${req.method} ${req.url}`);

  const { method, url } = req;

  // ── A) GET /students ──────────────────────────────────────────────────────
  if (method === 'GET' && url === '/students') {
    console.log('[GET /students] HANDLER START');

    setTimeout(() => {
      console.log('[GET /students] TIMEOUT CALLBACK');
      sendJson(res, 200, students);
    }, 500);

    return;
  }

  // ── B) POST /students ─────────────────────────────────────────────────────
  if (method === 'POST' && url === '/students') {
    let rawBody = '';

    req.on('data', (chunk) => {
      rawBody += chunk.toString('utf8');
    });

    req.on('end', () => {
      let parsed;
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        sendJson(res, 400, { error: 'INVALID JSON' });
        return;
      }

      const { name, age } = parsed;
      const newStudent = { id: ++idCounter, name, age };
      students.push(newStudent);

      sendJson(res, 201, newStudent);

      // Fires in the check phase of the current loop iteration — after poll I/O settles
      setImmediate(() => {
        console.log('[POST /students] AFTER PARSING BODY (SETIMMEDIATE/SETTIMEOUT 0)');
      });
    });

    return;
  }

  // ── C) GET /stats ─────────────────────────────────────────────────────────
  if (method === 'GET' && url === '/stats') {
    sendJson(res, 200, { ...serverStats });
    return;
  }

  // ── D) POST to any unhandled URL → 405 ───────────────────────────────────
  if (method === 'POST') {
    sendJson(res, 405, { error: 'METHOD NOT ALLOWED' });
    return;
  }

  // ── E) Catch-all → 404 ───────────────────────────────────────────────────
  sendJson(res, 404, { error: 'NOT FOUND' });
});

// ─── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
