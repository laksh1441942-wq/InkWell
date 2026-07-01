import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

const dataDirectory = path.join(process.cwd(), 'server', 'data');
let writeQueue = Promise.resolve();

export async function ensureDataFiles() {
  await mkdir(dataDirectory, { recursive: true });
  await Promise.all([
    ensureFile('Users.json'),
    ensureFile('diary.json'),
  ]);
}

async function ensureFile(fileName) {
  const filePath = path.join(dataDirectory, fileName);
  try {
    await readFile(filePath, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(filePath, '[]\n', 'utf8');
  }
}

export async function readJson(fileName) {
  await writeQueue;
  const contents = await readFile(path.join(dataDirectory, fileName), 'utf8');
  try {
    const parsed = JSON.parse(contents);
    if (!Array.isArray(parsed)) throw new Error('Expected a JSON array');
    return parsed;
  } catch {
    throw new Error(`${fileName} contains invalid JSON`);
  }
}

export function updateJson(fileName, updater) {
  const operation = writeQueue.then(async () => {
    const filePath = path.join(dataDirectory, fileName);
    const contents = await readFile(filePath, 'utf8');
    const current = JSON.parse(contents);
    const result = await updater(current);
    const temporaryPath = `${filePath}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(current, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, filePath);
    return result;
  });

  writeQueue = operation.catch(() => undefined);
  return operation;
}
