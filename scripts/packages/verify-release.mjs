import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { checkArtifact } from './check-artifact.mjs';
const [directory, expectedDirectory] = process.argv.slice(2);
if (!directory || !expectedDirectory) throw Error('Supply downloaded and expected release directories.');
const expected = JSON.parse(await readFile(path.join(expectedDirectory, 'guestbook-release.json'), 'utf8'));
for (const kind of ['frontend', 'backend']) {
  const { manifest, pkg } = await checkArtifact(directory, kind);
  if (manifest.source.commit !== expected.source.commit || pkg.sha256 !== expected.packages[kind].sha256) throw Error('An immutable release contains different artifacts.');
}
console.log('Both published artifacts match the verified source release and checksums.');
