import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, validateData } from '../middlewares/validate.js';
import { CLASS_SCHEMA } from '../services/classes.service.js';

test('validate(CLASS_SCHEMA) trims strings, coerces integers, and calls next() without error', () => {
  const middleware = validate(CLASS_SCHEMA);
  const req = {
    body: {
      title: '  Sunset Vinyasa Yoga  ',
      type: 'yoga',
      startsAt: '2027-08-15T18:00',
      durationMin: '60',
      capacity: '20',
      level: 'beginner',
    },
  };
  const res = { locals: {} };
  let capturedErr = 'not-called';

  middleware(req, res, (err) => {
    capturedErr = err;
  });

  assert.equal(capturedErr, undefined);
  assert.deepEqual(req.validated, {
    title: 'Sunset Vinyasa Yoga',
    type: 'yoga',
    startsAt: '2027-08-15T18:00',
    durationMin: 60,
    capacity: 20,
    level: 'beginner',
  });
  assert.deepEqual(res.locals.validated, req.validated);
});

test('validate(CLASS_SCHEMA) collects all field errors and forwards a 400 ValidationError', () => {
  const middleware = validate(CLASS_SCHEMA);
  const req = {
    body: {
      title: 'A',
      type: 'swimming',
      startsAt: 'not-a-date',
      durationMin: '12.5',
      capacity: '150',
      level: '',
    },
  };
  const res = { locals: {} };
  let capturedErr = null;

  middleware(req, res, (err) => {
    capturedErr = err;
  });

  assert.ok(capturedErr instanceof Error);
  assert.equal(capturedErr.status, 400);
  assert.equal(capturedErr.error, 'ValidationError');
  assert.deepEqual(Object.keys(capturedErr.details).sort(), [
    'capacity',
    'durationMin',
    'level',
    'startsAt',
    'title',
    'type',
  ]);
});

test('validateData enforces number bounds and rejects impossible calendar dates', () => {
  const schema = {
    fee: { type: 'number', required: true, min: 0, max: 500 },
    startsAt: { type: 'date', required: true },
  };

  const valid = validateData({ fee: '49.95', startsAt: '2027-06-15T09:30' }, schema);
  assert.equal(valid.ok, true);
  assert.equal(valid.values.fee, 49.95);

  const invalid = validateData({ fee: '-5', startsAt: '2027-02-31T10:00' }, schema);
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.fee);
  assert.ok(invalid.errors.startsAt);
});

test('validateData allows omitted optional fields and validates enum membership', () => {
  const schema = {
    note: { type: 'string', required: false, min: 3, max: 50 },
    level: { type: 'enum', required: true, values: ['beginner', 'intermediate', 'advanced'] },
  };

  const okResult = validateData({ level: 'intermediate' }, schema);
  assert.equal(okResult.ok, true);
  assert.deepEqual(okResult.values, { level: 'intermediate' });

  const badEnum = validateData({ note: 'Hi', level: 'pro' }, schema);
  assert.equal(badEnum.ok, false);
  assert.ok(badEnum.errors.note);
  assert.ok(badEnum.errors.level);
});
