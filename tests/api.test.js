import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import app from '../app.js';

const CLASSES_DATA_PATH = fileURLToPath(new URL('../data/classes.json', import.meta.url));
const SEED_CLASS_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';

test('GET /api/classes returns 200 with a JSON array of seed fitness classes', async () => {
  const res = await request(app).get('/api/classes');

  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /application\/json/);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length >= 8);
  assert.ok(res.body.some((item) => item.title.includes('Askhat Bekeshev') && item.title.includes('250187')));
});

test('GET /api/classes supports case-insensitive search, enum filter, and sorting', async () => {
  const searchRes = await request(app).get('/api/classes?q=askhat');
  assert.equal(searchRes.status, 200);
  assert.equal(searchRes.body.length, 1);
  assert.equal(searchRes.body[0].id, SEED_CLASS_ID);

  const filterSortRes = await request(app).get('/api/classes?type=yoga&sort=capacity&order=desc');
  assert.equal(filterSortRes.status, 200);
  assert.ok(filterSortRes.body.length >= 2);
  assert.ok(filterSortRes.body.every((item) => item.type === 'yoga'));
  assert.ok(filterSortRes.body[0].capacity >= filterSortRes.body[1].capacity);
});

test('GET /api/classes returns 400 JSON for invalid sort, order, or type query values', async () => {
  const badSort = await request(app).get('/api/classes?sort=unknownField');
  assert.equal(badSort.status, 400);
  assert.equal(badSort.body.error, 'ValidationError');
  assert.ok(badSort.body.details.sort);

  const badOrder = await request(app).get('/api/classes?order=random');
  assert.equal(badOrder.status, 400);
  assert.equal(badOrder.body.error, 'ValidationError');
  assert.ok(badOrder.body.details.order);

  const badType = await request(app).get('/api/classes?type=swimming');
  assert.equal(badType.status, 400);
  assert.equal(badType.body.error, 'ValidationError');
  assert.ok(badType.body.details.type);
});

test('GET /api/classes/:id returns 200 JSON for existing class and 404 JSON for missing id', async () => {
  const okRes = await request(app).get(`/api/classes/${SEED_CLASS_ID}`);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.body.id, SEED_CLASS_ID);
  assert.equal(okRes.body.type, 'yoga');

  const missingRes = await request(app).get('/api/classes/non-existent-id');
  assert.equal(missingRes.status, 404);
  assert.equal(missingRes.body.error, 'NotFound');
  assert.equal(typeof missingRes.body.message, 'string');
});

test('GET /api/calculate returns 200 JSON zones for valid input and 400 JSON for invalid input', async () => {
  const okRes = await request(app).get('/api/calculate?age=20&restingHr=60');
  assert.equal(okRes.status, 200);
  assert.equal(okRes.body.result.maxHr, 200);
  assert.equal(okRes.body.result.reserveHr, 140);
  assert.equal(okRes.body.result.zones.length, 5);

  const badRes = await request(app).get('/api/calculate?age=5&restingHr=200');
  assert.equal(badRes.status, 400);
  assert.equal(badRes.body.error, 'ValidationError');
  assert.ok(badRes.body.details.age);
  assert.ok(badRes.body.details.restingHr);
});

test('GET /api/unknown returns 404 JSON from the not-found and error-handler chain', async () => {
  const res = await request(app).get('/api/does-not-exist');

  assert.equal(res.status, 404);
  assert.match(res.headers['content-type'], /application\/json/);
  assert.equal(res.body.error, 'NotFound');
});

test('POST /classes enforces validation (400), schedule conflict rule (409), and XSS escaping on create (303)', async (t) => {
  const backup = await fs.readFile(CLASSES_DATA_PATH, 'utf8');
  t.after(async () => {
    await fs.writeFile(CLASSES_DATA_PATH, backup, 'utf8');
  });

  // 400 validation error preserves entered values on the form
  const invalidRes = await request(app)
    .post('/classes')
    .type('form')
    .send({
      title: 'X',
      type: 'yoga',
      startsAt: '2027-07-01T10:00',
      durationMin: '10',
      capacity: '15',
      level: 'beginner',
    });
  assert.equal(invalidRes.status, 400);
  assert.ok(invalidRes.text.includes('value="X"'));

  // 409 schedule conflict when overlapping an existing yoga class (2027-06-01T08:00, 60 min)
  const conflictRes = await request(app)
    .post('/classes')
    .type('form')
    .send({
      title: 'Overlapping Yoga',
      type: 'yoga',
      startsAt: '2027-06-01T08:30',
      durationMin: '60',
      capacity: '15',
      level: 'beginner',
    });
  assert.equal(conflictRes.status, 409);
  assert.ok(conflictRes.text.includes('Schedule conflict'));

  // 303 PRG create + escaped XSS title on details page
  const xssRes = await request(app)
    .post('/classes')
    .type('form')
    .send({
      title: '<script>alert(1)</script>',
      type: 'cardio',
      startsAt: '2027-10-01T10:00',
      durationMin: '45',
      capacity: '20',
      level: 'beginner',
    });
  assert.equal(xssRes.status, 303);
  assert.match(xssRes.headers.location, /^\/classes\/.+\?msg=created$/);

  const showRes = await request(app).get(xssRes.headers.location);
  assert.equal(showRes.status, 200);
  assert.ok(showRes.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!showRes.text.includes('<script>alert(1)</script>'));
});
