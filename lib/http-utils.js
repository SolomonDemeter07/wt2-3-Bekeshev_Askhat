const MAX_BODY_BYTES = 10 * 1024; // 10 KB

export class PayloadTooLargeError extends Error {
  constructor(maxBytes = MAX_BODY_BYTES) {
    super(`Request body exceeds the ${maxBytes} byte limit.`);
    this.name = 'PayloadTooLargeError';
    this.statusCode = 413;
  }
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function sendHtml(res, statusCode, html, extraHeaders = {}) {
  if (res.headersSent) return;
  const body = Buffer.from(html, 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': body.length,
    ...extraHeaders,
  });
  res.end(body);
}

export function sendJson(res, statusCode, data, extraHeaders = {}) {
  if (res.headersSent) return;
  const body = Buffer.from(`${JSON.stringify(data, null, 2)}\n`, 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    ...extraHeaders,
  });
  res.end(body);
}

export function parseQuery(urlObj) {
  return Object.fromEntries(urlObj.searchParams.entries());
}

export function readBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let exceeded = false;

    const onData = (chunk) => {
      if (exceeded) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        exceeded = true;
        chunks.length = 0;
        req.off('data', onData);
        req.resume(); // drain remaining stream without buffering so HTTP 413 response sends cleanly
        reject(new PayloadTooLargeError(maxBytes));
        return;
      }
      chunks.push(chunk);
    };

    req.on('data', onData);
    req.on('end', () => {
      if (exceeded) return;
      const rawBody = Buffer.concat(chunks).toString('utf8');
      const params = new URLSearchParams(rawBody);
      resolve(Object.fromEntries(params.entries()));
    });
    req.on('error', (err) => {
      if (!exceeded) reject(err);
    });
  });
}
