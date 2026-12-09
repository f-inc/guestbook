import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { root, sourceRevision } from './provenance.mjs';
import path from 'node:path';
const source = sourceRevision();
if (source.dirty) throw Error('Consumer notifications require a clean source revision.');
if (!process.env.GH_TOKEN) throw Error('Configure the existing cross-repository release credential as GUESTBOOK_CONSUMER_TOKEN.');
const registry = JSON.parse(await readFile(path.join(root, 'scripts/packages/consumers.json'), 'utf8'));
for (const entry of registry.consumers) {
  if (entry.requires?.length) continue; // The backend dispatches dependents only after its adoption merges.
  const repository = process.env[entry.repositoryVariable];
  if (!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repository ?? '')) throw Error(`Configure the ${entry.id} consumer repository variable.`);
  execFileSync('gh', ['workflow', 'run', entry.updateWorkflow, '--repo', repository, '-f', `release=guestbook-${source.commit.slice(0,12)}`, '-f', `source_repository=${process.env.GITHUB_REPOSITORY}`], { stdio: 'inherit' });
  console.log(`Dispatched ${entry.id} update; deployment remains governed by its release workflow.`);
}
