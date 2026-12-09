import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';
test('release workflows parse and keep verification, schema review and deployment ordering gates', async () => {
  for (const file of ['../../.github/workflows/shared-packages.yml', './consumer-workflow.yml', './dependents-workflow.yml']) {
    const document = parseDocument(await readFile(new URL(file, import.meta.url), 'utf8'));
    assert.deepEqual(document.errors, [], file);
    const workflow = document.toJS();
    assert.ok(workflow.jobs);
    if (file.includes('shared-packages')) assert.equal(workflow.jobs.release.needs, 'verify');
    if (file.includes('consumer-workflow')) {
      const steps = workflow.jobs.update.steps;
      assert.ok(steps.some(step => step.run?.includes('pin-backend.mjs')));
      assert.ok(steps.some(step => step.run?.includes('requiresManualSchemaReview')));
      assert.equal(steps.some(step => step.run?.includes('db push')), false);
    }
  }
});
