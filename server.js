'use strict';

const http = require('http');

let students = [
  { id: 1, name: 'Ali', age: 15 },
  { id: 2, name: 'Laylo', age: 14 },
];

let idCounter = 2;

const serverStats = {
  totalRequests: 0,
  studentsCount: 0,
  lastRequestTime: null,
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

const server = http.createServer((req, res) => {

  serverStats.totalRequests += 1;
  serverStats.studentsCount = students.length;
  serverStats.lastRequestTime = new Date().toISOString();
  console.log(`[REQUEST] ${req.method} ${req.url}`);

  const { method, url } = req;

  if (method === 'GET' && url === '/students') {
    console.log('[GET /students] HANDLER START');

    setTimeout(() => {
      console.log('[GET /students] TIMEOUT CALLBACK');
      sendJson(res, 200, students);
    }, 500);

    return;
  }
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
      setImmediate(() => {
        console.log('[POST /students] AFTER PARSING BODY (SETIMMEDIATE/SETTIMEOUT 0)');
      });
    });

    return;
  }

  if (method === 'GET' && url === '/stats') {
    sendJson(res, 200, { ...serverStats });
    return;
  }

  if (method === 'POST') {
    sendJson(res, 405, { error: 'METHOD NOT ALLOWED' });
    return;
  }

  sendJson(res, 404, { error: 'NOT FOUND' });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
