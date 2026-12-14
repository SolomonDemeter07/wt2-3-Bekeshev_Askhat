import http from 'node:http';
import fs from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { calculateHeartRateZones } from './lib/calculator.js';
import { LIMITS, validateHistoryLimit, validateInput } from './lib/validate.js';
import { appendHistory, clearHistory, getHistory } from './lib/storage.js';
import {
  PayloadTooLargeError,
  escapeHtml,
  parseQuery,
  readBody,
  sendHtml,
  sendJson,
} from './lib/http-utils.js';

const INDEX_HTML_PATH = fileURLToPath(new URL('./public/index.html', import.meta.url));
const STYLE_CSS_PATH = fileURLToPath(new URL('./public/style.css', import.meta.url));

const STUDENT_FOOTER =
  'Askhat Bekeshev &middot; Student ID: 250187 &middot; Variant 3: Gym and Fitness Class Booking';

function renderLayout(title, contentHtml) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)} · Gym &amp; Fitness Class Booking</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="/">FitZone Gym · Variant 3</a>
      <nav class="nav-links" aria-label="Main navigation">
        <a href="/">Calculator</a>
        <a href="/about">About</a>
        <a href="/api/history">History JSON</a>
        <a href="/api/history.csv">Download CSV</a>
      </nav>
    </div>
  </header>
  <main class="container">
    ${contentHtml}
  </main>
  <footer class="site-footer">
    ${STUDENT_FOOTER}
  </footer>
</body>
</html>`;
}

function renderFormPage({ raw = {}, errors = {} } = {}) {
  const errorEntries = Object.entries(errors);
  const alertHtml =
    errorEntries.length > 0
      ? `<div class="error-alert" role="alert">
          <strong>Please fix the following errors:</strong>
          <ul>
            ${errorEntries.map(([, msg]) => `<li>${escapeHtml(msg)}</li>`).join('')}
          </ul>
        </div>`
      : '';

  return renderLayout(
    'Validation Error — Heart-Rate Zones Calculator',
    `<section class="card">
      <h1>Karvonen Heart-Rate Training Zones</h1>
      <p class="subtitle">
        Calculate your five personalized training zones before booking a yoga, cardio, crossfit, or boxing class.
      </p>
      ${alertHtml}
      <form action="/calculate" method="POST">
        <div class="form-grid">
          <div class="form-group">
            <label for="age">Age (years)</label>
            <input
              id="age"
              name="age"
              type="number"
              min="${LIMITS.age.min}"
              max="${LIMITS.age.max}"
              step="1"
              required
              value="${escapeHtml(raw.age ?? '')}"
              class="${errors.age ? 'input-invalid' : ''}"
            >
            ${errors.age ? `<span class="field-error">${escapeHtml(errors.age)}</span>` : ''}
            <span class="hint">Whole number from ${LIMITS.age.min} to ${LIMITS.age.max} years.</span>
          </div>

          <div class="form-group">
            <label for="restingHr">Resting Heart Rate (bpm)</label>
            <input
              id="restingHr"
              name="restingHr"
              type="number"
              min="${LIMITS.restingHr.min}"
              max="${LIMITS.restingHr.max}"
              step="1"
              required
              value="${escapeHtml(raw.restingHr ?? '')}"
              class="${errors.restingHr ? 'input-invalid' : ''}"
            >
            ${errors.restingHr ? `<span class="field-error">${escapeHtml(errors.restingHr)}</span>` : ''}
            <span class="hint">Whole number from ${LIMITS.restingHr.min} to ${LIMITS.restingHr.max} bpm (must be below 220 &minus; age).</span>
          </div>
        </div>

        <div class="actions">
          <button type="submit" class="btn">Calculate Zones</button>
          <a href="/" class="btn btn-secondary">Reset Form</a>
        </div>
      </form>
    </section>`
  );
}

function renderResultPage(entry, recentHistory) {
  const { input, result } = entry;

  const zonesRows = result.zones
    .map(
      (z) => `<tr>
        <td><span class="zone-pill zone-${z.zone}">Zone ${z.zone}: ${escapeHtml(z.name)}</span></td>
        <td>${escapeHtml(z.intensity)}</td>
        <td><strong>${z.minBpm} &ndash; ${z.maxBpm} bpm</strong></td>
      </tr>`
    )
    .join('');

  const historyRows = recentHistory
    .map((item) => {
      const z1 = item.result.zones?.[0];
      const z5 = item.result.zones?.[4];
      return `<tr>
        <td>${escapeHtml(item.createdAt.replace('T', ' ').slice(0, 19))} UTC</td>
        <td>${escapeHtml(item.input.age)} yrs</td>
        <td>${escapeHtml(item.input.restingHr)} bpm</td>
        <td>${escapeHtml(item.result.maxHr)} bpm</td>
        <td><span class="badge badge-${escapeHtml(item.result.category)}">${escapeHtml(item.result.categoryLabel)}</span></td>
        <td>${z1 && z5 ? `${z1.minBpm}&ndash;${z5.maxBpm} bpm` : '&mdash;'}</td>
      </tr>`;
    })
    .join('');

  return renderLayout(
    'Training Zones Result',
    `<section class="card">
      <h1>Your Heart-Rate Training Zones</h1>
      <p class="subtitle">
        Resting heart-rate fitness category:
        <span class="badge badge-${escapeHtml(result.category)}">${escapeHtml(result.categoryLabel)}</span>
      </p>

      <div class="summary-grid">
        <div class="stat-box">
          <span class="stat-label">Age</span>
          <span class="stat-value">${escapeHtml(input.age)} years</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Resting Heart Rate</span>
          <span class="stat-value">${escapeHtml(input.restingHr)} bpm</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Maximum Heart Rate</span>
          <span class="stat-value">${escapeHtml(result.maxHr)} bpm</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">Heart-Rate Reserve</span>
          <span class="stat-value">${escapeHtml(result.reserveHr)} bpm</span>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Zone &amp; Category</th>
              <th>Intensity</th>
              <th>Target Heart-Rate Range</th>
            </tr>
          </thead>
          <tbody>
            ${zonesRows}
          </tbody>
        </table>
      </div>

      <div class="actions">
        <a href="/" class="btn">Calculate again</a>
        <a href="#recent-history" class="btn btn-secondary">Last 10 calculations</a>
        <a href="/api/history.csv" class="btn btn-secondary">Export CSV</a>
      </div>
    </section>

    <section class="card" id="recent-history">
      <h2>Last 10 Calculations</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Calculated At</th>
              <th>Age</th>
              <th>Resting HR</th>
              <th>Max HR</th>
              <th>Category</th>
              <th>Zones Span (50&ndash;100%)</th>
            </tr>
          </thead>
          <tbody>
            ${historyRows}
          </tbody>
        </table>
      </div>
    </section>`
  );
}

function renderAboutPage() {
  return renderLayout(
    'About',
    `<section class="card">
      <h1>About This Application</h1>
      <p class="subtitle">Assignment 1 &mdash; Server-Side Programming Fundamentals with Node.js</p>
      <div class="table-wrap">
        <table>
          <tbody>
            <tr>
              <th>Student Name</th>
              <td>Askhat Bekeshev</td>
            </tr>
            <tr>
              <th>Student ID</th>
              <td>250187</td>
            </tr>
            <tr>
              <th>Variant</th>
              <td>Variant 3</td>
            </tr>
            <tr>
              <th>Domain</th>
              <td>Gym and Fitness Class Booking</td>
            </tr>
            <tr>
              <th>A1 Calculator</th>
              <td>Karvonen Heart-Rate Training Zones (5 zones: Warm-up, Fat Burn, Aerobic, Anaerobic, Maximum)</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="actions">
        <a href="/" class="btn">Back to Calculator</a>
      </div>
    </section>`
  );
}

function renderErrorPage(statusCode, title, message) {
  return renderLayout(
    `${statusCode} ${title}`,
    `<section class="card">
      <h1>${statusCode} &mdash; ${escapeHtml(title)}</h1>
      <p>${escapeHtml(message)}</p>
      <div class="actions">
        <a href="/" class="btn">Back to Home</a>
      </div>
    </section>`
  );
}

function csvCell(value) {
  const str = String(value ?? '');
  return /[",\r\n]/.test(str) ? `"${str.replaceAll('"', '""')}"` : str;
}

async function handleHome(_req, res) {
  const html = await fs.readFile(INDEX_HTML_PATH, 'utf8');
  sendHtml(res, 200, html);
}

async function handleStyle(_req, res) {
  const css = await fs.readFile(STYLE_CSS_PATH, 'utf8');
  const body = Buffer.from(css, 'utf8');
  res.writeHead(200, {
    'Content-Type': 'text/css; charset=utf-8',
    'Content-Length': body.length,
  });
  res.end(body);
}

async function handleCalculateForm(req, res) {
  const raw = await readBody(req);
  const validation = validateInput(raw);

  if (!validation.ok) {
    sendHtml(res, 400, renderFormPage({ raw, errors: validation.errors }));
    return;
  }

  const result = calculateHeartRateZones(validation.values);
  const entry = await appendHistory({ input: validation.values, result });
  const recentHistory = await getHistory(10);
  sendHtml(res, 200, renderResultPage(entry, recentHistory));
}

async function handleApiCalculate(_req, res, url) {
  const query = parseQuery(url);
  const validation = validateInput(query);

  if (!validation.ok) {
    sendJson(res, 400, {
      error: 'ValidationError',
      details: validation.errors,
    });
    return;
  }

  const result = calculateHeartRateZones(validation.values);
  const entry = await appendHistory({ input: validation.values, result });
  sendJson(res, 200, {
    input: entry.input,
    result: entry.result,
    calculatedAt: entry.createdAt,
  });
}

async function handleApiHistory(_req, res, url) {
  const query = parseQuery(url);
  const limitCheck = validateHistoryLimit(query.limit);

  if (!limitCheck.ok) {
    sendJson(res, 400, {
      error: 'ValidationError',
      details: { limit: limitCheck.error },
    });
    return;
  }

  const records = await getHistory(limitCheck.limit);
  sendJson(res, 200, records);
}

async function handleDeleteHistory(_req, res) {
  await clearHistory();
  res.writeHead(204);
  res.end();
}

async function handleHistoryCsv(_req, res) {
  const records = await getHistory();
  const header = [
    'id',
    'createdAt',
    'age',
    'restingHr',
    'maxHr',
    'reserveHr',
    'category',
    'zone1_warmup',
    'zone2_fatburn',
    'zone3_aerobic',
    'zone4_anaerobic',
    'zone5_maximum',
  ];

  const lines = [header.join(',')];
  for (const rec of records) {
    const zoneRanges = (rec.result?.zones ?? []).map((z) => `${z.minBpm}-${z.maxBpm}`);
    const row = [
      rec.id,
      rec.createdAt,
      rec.input?.age,
      rec.input?.restingHr,
      rec.result?.maxHr,
      rec.result?.reserveHr,
      rec.result?.category,
      zoneRanges[0] ?? '',
      zoneRanges[1] ?? '',
      zoneRanges[2] ?? '',
      zoneRanges[3] ?? '',
      zoneRanges[4] ?? '',
    ];
    lines.push(row.map(csvCell).join(','));
  }

  const csvBody = Buffer.from(`${lines.join('\r\n')}\r\n`, 'utf8');
  res.writeHead(200, {
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': 'attachment; filename="history.csv"',
    'Content-Length': csvBody.length,
  });
  res.end(csvBody);
}

async function handleAbout(_req, res) {
  sendHtml(res, 200, renderAboutPage());
}

// Bonus: Route table (Map of "METHOD /path" -> handler) with 404 and 405 handled in one place
const ROUTES = new Map([
  ['GET /', handleHome],
  ['GET /style.css', handleStyle],
  ['POST /calculate', handleCalculateForm],
  ['GET /api/calculate', handleApiCalculate],
  ['GET /api/history', handleApiHistory],
  ['DELETE /api/history', handleDeleteHistory],
  ['GET /api/history.csv', handleHistoryCsv],
  ['GET /about', handleAbout],
]);

export function createAppServer() {
  return http.createServer(async (req, res) => {
    const startNs = process.hrtime.bigint();
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;
    const isApi = pathname.startsWith('/api/');

    res.on('finish', () => {
      const durationMs = (Number(process.hrtime.bigint() - startNs) / 1e6).toFixed(1);
      console.log(`${new Date().toISOString()} ${req.method} ${pathname} ${res.statusCode} ${durationMs}ms`);
    });

    const routeKey = `${req.method} ${pathname}`;
    const handler = ROUTES.get(routeKey);

    if (!handler) {
      const allowedMethods = [];
      for (const key of ROUTES.keys()) {
        const spaceIdx = key.indexOf(' ');
        const method = key.slice(0, spaceIdx);
        const routePath = key.slice(spaceIdx + 1);
        if (routePath === pathname) {
          allowedMethods.push(method);
        }
      }

      if (allowedMethods.length > 0) {
        const allowHeader = allowedMethods.join(', ');
        if (isApi) {
          sendJson(
            res,
            405,
            { error: 'MethodNotAllowed', message: `Allowed methods: ${allowHeader}` },
            { Allow: allowHeader }
          );
          return;
        }
        sendHtml(
          res,
          405,
          renderErrorPage(405, 'Method Not Allowed', `Allowed methods for ${pathname}: ${allowHeader}`),
          { Allow: allowHeader }
        );
        return;
      }

      if (isApi) {
        sendJson(res, 404, { error: 'NotFound', message: `Endpoint ${pathname} not found.` });
        return;
      }
      sendHtml(res, 404, renderErrorPage(404, 'Not Found', `The requested page ${pathname} does not exist.`));
      return;
    }

    try {
      await handler(req, res, url);
    } catch (err) {
      if (err instanceof PayloadTooLargeError || err?.statusCode === 413) {
        if (isApi) {
          sendJson(res, 413, { error: 'PayloadTooLarge', message: err.message }, { Connection: 'close' });
          return;
        }
        sendHtml(res, 413, renderErrorPage(413, 'Payload Too Large', err.message), { Connection: 'close' });
        return;
      }

      console.error('Server error while handling request:', err);
      if (isApi) {
        sendJson(res, 500, { error: 'InternalServerError', message: 'An internal server error occurred.' });
        return;
      }
      sendHtml(
        res,
        500,
        renderErrorPage(500, 'Internal Server Error', 'Something went wrong while processing your request.')
      );
    }
  });
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  const port = Number(process.env.PORT) || 3000;
  const server = createAppServer();
  server.listen(port, () => {
    console.log(`FitZone Gym A1 server listening on http://localhost:${port}`);
  });
}
