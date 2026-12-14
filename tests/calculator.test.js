import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateHeartRateZones } from '../lib/calculator.js';

test('calculates exact Karvonen zones for typical input (age 20, restingHr 60)', () => {
  const result = calculateHeartRateZones({ age: 20, restingHr: 60 });

  assert.equal(result.maxHr, 200);
  assert.equal(result.reserveHr, 140);
  assert.equal(result.category, 'normal');
  assert.equal(result.zones.length, 5);
  assert.deepEqual(
    result.zones.map((z) => ({ key: z.key, minBpm: z.minBpm, maxBpm: z.maxBpm })),
    [
      { key: 'warm-up', minBpm: 130, maxBpm: 144 },
      { key: 'fat-burn', minBpm: 144, maxBpm: 158 },
      { key: 'aerobic', minBpm: 158, maxBpm: 172 },
      { key: 'anaerobic', minBpm: 172, maxBpm: 186 },
      { key: 'maximum', minBpm: 186, maxBpm: 200 },
    ]
  );
});

test('rounds only displayed zone boundaries without intermediate rounding (age 33, restingHr 68)', () => {
  const result = calculateHeartRateZones({ age: 33, restingHr: 68 });

  assert.equal(result.maxHr, 187);
  assert.equal(result.reserveHr, 119);
  assert.equal(result.category, 'normal');
  assert.deepEqual(
    result.zones.map((z) => [z.minBpm, z.maxBpm]),
    [
      [128, 139],
      [139, 151],
      [151, 163],
      [163, 175],
      [175, 187],
    ]
  );
});

test('handles athlete/normal category boundary at restingHr 59 and 60', () => {
  const athlete = calculateHeartRateZones({ age: 25, restingHr: 59 });
  const normal = calculateHeartRateZones({ age: 25, restingHr: 60 });

  assert.equal(athlete.category, 'athlete');
  assert.deepEqual([athlete.zones[0].minBpm, athlete.zones[0].maxBpm], [127, 141]);
  assert.equal(normal.category, 'normal');
});

test('handles normal/elevated category boundary at restingHr 80 and 81', () => {
  const normal = calculateHeartRateZones({ age: 30, restingHr: 80 });
  const elevated = calculateHeartRateZones({ age: 30, restingHr: 81 });

  assert.equal(normal.category, 'normal');
  assert.equal(elevated.category, 'elevated');
  assert.deepEqual([elevated.zones[4].minBpm, elevated.zones[4].maxBpm], [179, 190]);
});

test('handles elevated/high category boundary at restingHr 100 and 101', () => {
  const elevated = calculateHeartRateZones({ age: 40, restingHr: 100 });
  const high = calculateHeartRateZones({ age: 40, restingHr: 101 });

  assert.equal(elevated.category, 'elevated');
  assert.equal(high.category, 'high');
  assert.deepEqual([high.zones[0].minBpm, high.zones[0].maxBpm], [141, 148]);
});

test('handles minimum and maximum age boundaries (age 10 and age 100)', () => {
  const young = calculateHeartRateZones({ age: 10, restingHr: 55 });
  const senior = calculateHeartRateZones({ age: 100, restingHr: 110 });

  assert.equal(young.maxHr, 210);
  assert.equal(young.zones[4].maxBpm, 210);

  assert.equal(senior.maxHr, 120);
  assert.equal(senior.reserveHr, 10);
  assert.deepEqual(
    senior.zones.map((z) => [z.minBpm, z.maxBpm]),
    [
      [115, 116],
      [116, 117],
      [117, 118],
      [118, 119],
      [119, 120],
    ]
  );
});
