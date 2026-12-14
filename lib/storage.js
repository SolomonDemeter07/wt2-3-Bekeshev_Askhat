import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const DEFAULT_HISTORY_PATH = fileURLToPath(new URL('../data/history.json', import.meta.url));

let writeQueue = Promise.resolve();

function enqueueWrite(task) {
  const next = writeQueue.then(task);
  writeQueue = next.catch(() => {});
  return next;
}

async function readRawHistory(filePath = DEFAULT_HISTORY_PATH) {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      throw new Error('Corrupted history file: root value is not an array');
    }
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}

export async function getHistory(limit, filePath = DEFAULT_HISTORY_PATH) {
  await writeQueue;
  const records = await readRawHistory(filePath);
  const newestFirst = [...records].reverse();
  return typeof limit === 'number' ? newestFirst.slice(0, limit) : newestFirst;
}

export function appendHistory({ input, result, createdAt = new Date().toISOString() }, filePath = DEFAULT_HISTORY_PATH) {
  return enqueueWrite(async () => {
    const records = await readRawHistory(filePath);
    const entry = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt,
    };
    records.push(entry);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
    return entry;
  });
}

export function clearHistory(filePath = DEFAULT_HISTORY_PATH) {
  return enqueueWrite(async () => {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, '[]\n', 'utf8');
  });
}
