import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
export const root = path.resolve(import.meta.dirname, '../..');
export const sha256 = value => createHash('sha256').update(value).digest('hex');
export function sourceRevision() {
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  return { commit: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain').length > 0 };
}
export async function modelFingerprint() {
  const schema = await readFile(path.join(root, 'prisma/schema.prisma'), 'utf8');
  return sha256(schema.slice(schema.indexOf('model ')));
}

export async function databaseFingerprint() {
  const directory = path.join(root, 'prisma/manual-migrations');
  const files = (await readdir(directory)).filter(name => name.endsWith('.sql')).sort();
  const migrations = [];
  for (const name of files) migrations.push([name, sha256(await readFile(path.join(directory, name)))]);
  return sha256(JSON.stringify({ models: await modelFingerprint(), migrations }));
}
