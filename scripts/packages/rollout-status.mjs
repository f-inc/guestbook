import { readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
export async function rolloutStatus(manifest, registry, { env = process.env, readReceipt, fetcher = fetch } = {}) {
  const results = [];
  for (const consumer of registry.consumers) {
    const result = { consumer: consumer.id, adopted: false, deployed: false, state: 'unconfigured' };
    try {
      const repository = env[consumer.repositoryVariable];
      if (!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(repository ?? '')) throw Error('configuration');
      const receipt = await readReceipt(repository);
      result.adopted = !receipt.source.dirty && receipt.releaseId === manifest.releaseId && receipt.packages[consumer.package].sha256 === manifest.packages[consumer.package].sha256;
      if (!result.adopted) { result.state = 'awaiting-adoption'; results.push(result); continue; }
      const endpoint = env[consumer.probeVariable];
      if (!endpoint) { result.state = 'awaiting-production-verification'; results.push(result); continue; }
      const url = new URL(endpoint);
      if (url.protocol !== 'https:' || url.username || url.password || url.hash) throw Error('configuration');
      const headers = consumer.probeHeadersVariable && env[consumer.probeHeadersVariable] ? JSON.parse(env[consumer.probeHeadersVariable]) : {};
      const response = await fetcher(url, { headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(15_000) });
      if (!response.ok) throw Error('probe');
      if (consumer.package === 'backend') result.deployed = response.headers.get('x-guestbook-source') === manifest.source.commit;
      else {
        if (!response.body) throw Error('probe');
        const reader = response.body.getReader();
        let text = '', size = 0;
        const decoder = new TextDecoder();
        try { while (true) { const { value, done } = await reader.read(); if (done) break; size += value.byteLength; if (size > 2_000_000) throw Error('probe'); text += decoder.decode(value, { stream: true }); } }
        finally { await reader.cancel().catch(() => {}); }
        result.deployed = text.includes(`data-guestbook-source="${manifest.source.commit}"`);
      }
      result.state = result.deployed ? 'verified' : 'version-mismatch';
    } catch { result.state = 'unverified'; }
    results.push(result);
  }
  return { releaseId: manifest.releaseId, complete: results.length > 0 && results.every(result => result.deployed), consumers: results };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2] || !process.argv[3]) throw Error('Supply a release manifest and your private consumer registry.');
  const manifest = JSON.parse(await readFile(process.argv[2], 'utf8'));
  const registry = JSON.parse(await readFile(process.argv[3], 'utf8'));
  const readReceipt = async repository => {
    const file = JSON.parse(execFileSync('gh', ['api', `repos/${repository}/contents/guestbook-release.json?ref=main`], { encoding: 'utf8' }));
    return JSON.parse(Buffer.from(file.content, 'base64').toString('utf8'));
  };
  const status = await rolloutStatus(manifest, registry, { readReceipt });
  console.log(JSON.stringify(status, null, 2));
  if (!status.complete) process.exitCode = 1;
}
