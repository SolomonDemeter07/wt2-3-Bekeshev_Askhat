import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DEFAULT_DATA_PATH = fileURLToPath(new URL('../data/classes.json', import.meta.url));

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
  const next = writeQueue.then(task);
  writeQueue = next.catch(() => {});
  return next;
}

async function readRecords(filePath = DEFAULT_DATA_PATH) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Corrupted classes data file: root value must be an array');
    }
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

async function writeRecords(records, filePath = DEFAULT_DATA_PATH) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
}

export async function findAll(filePath = DEFAULT_DATA_PATH) {
  await writeQueue;
  const records = await readRecords(filePath);
  return records.map((item) => ({ ...item }));
}

export async function findById(id, filePath = DEFAULT_DATA_PATH) {
  await writeQueue;
  const records = await readRecords(filePath);
  const found = records.find((item) => item.id === id);
  return found ? { ...found } : null;
}

export function create(data, filePath = DEFAULT_DATA_PATH) {
  return enqueueWrite(async () => {
    const records = await readRecords(filePath);
    const now = new Date().toISOString();
    const record = {
      id: data.id ?? crypto.randomUUID(),
      ...data,
      createdAt: data.createdAt ?? now,
      updatedAt: data.updatedAt ?? now,
    };
    records.push(record);
    await writeRecords(records, filePath);
    return { ...record };
  });
}

export function update(id, patch, filePath = DEFAULT_DATA_PATH) {
  return enqueueWrite(async () => {
    const records = await readRecords(filePath);
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }

    const existing = records[index];
    const updated = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    records[index] = updated;
    await writeRecords(records, filePath);
    return { ...updated };
  });
}

export function remove(id, filePath = DEFAULT_DATA_PATH) {
  return enqueueWrite(async () => {
    const records = await readRecords(filePath);
    const index = records.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }

    records.splice(index, 1);
    await writeRecords(records, filePath);
    return true;
  });
}
