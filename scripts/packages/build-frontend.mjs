import { build } from 'esbuild';
import { sourceRevision } from './provenance.mjs';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';
const root = path.resolve(import.meta.dirname, '../..');
const pkg = path.join(root, 'packages/frontend');
const outdir = path.join(pkg, 'dist');
await rm(outdir, { recursive: true, force: true });
await mkdir(outdir, { recursive: true });
const entries = { index: 'packages/frontend/src/index.ts', workspace: 'packages/frontend/src/workspace.tsx', requests: 'packages/frontend/src/requests.tsx', merge: 'packages/frontend/src/merge.tsx', admin: 'packages/frontend/src/admin.tsx', 'api-docs': 'packages/frontend/src/api-docs.tsx' };
const panels = ['email-removal-ui', 'email-verification-ui', 'email-verification-history', 'invitation-tracking-ui', 'luma-connection-status', 'luma-session-settings', 'workspace-settings'];
for (const name of panels) entries['panels/' + name] = 'packages/frontend/src/' + name + '.tsx';
const helpers = ['activity-status','audience-answer-rules','audience-cohort','event-analytics','event-count-reconciliation','event-selection','event-switch-diagnostics','guest-actions','guest-display-status','guest-selection','guest-status-date','guest-status-notification','guest-status-messages','invite-message','invite-tracking','luma-event-url','people-search-cache','people-search-url','phone-search','workspace-url'];
for (const name of helpers) entries['helpers/' + name] = 'app/' + name + '.ts';
entries['helpers/event-feedback'] = 'app/api/luma/event-feedback.ts';
entries['helpers/merge-matching'] = 'app/api/luma/merge-matching.ts';
entries['helpers/merge-queue'] = 'app/merge/merge-queue.ts';
entries['panels/code-block'] = 'app/api-docs/code-block.tsx';
const version = JSON.parse(await readFile(path.join(root, "packages/frontend/package.json"), "utf8")).version;
await build({
  define: { __GUESTBOOK_VERSION__: JSON.stringify(version), __GUESTBOOK_COMMIT__: JSON.stringify(sourceRevision().commit) },
  absWorkingDir: root,
  entryPoints: entries,
  outdir, bundle: true, splitting: true, format: 'esm', platform: 'browser', target: 'es2022', jsx: 'automatic',
  packages: 'external', banner: { js: '"use client";' }, metafile: true,
});
const expanded = await postcss([tailwind({ base: root })]).process(await readFile(path.join(root, 'app/globals.css'), 'utf8'), { from: path.join(root, 'app/globals.css') });
const css = postcss.parse(expanded.css);
css.walkAtRules('import', rule => rule.remove());
css.walkAtRules('theme', rule => rule.replaceWith(postcss.rule({ selector: '.guestbook-surface', nodes: rule.nodes })));
css.walkRules(rule => {
  for (let p = rule.parent; p; p = p.parent) if (p.type === 'rule' || (p.type === 'atrule' && /keyframes$/i.test(p.name))) return;
  rule.selectors = rule.selectors.map(s => s.startsWith('.guestbook-surface') ? s : /^(html|body|:root|:host)(?=[\s.:#[]|$)/.test(s) ? s.replace(/^(html|body|:root|:host)/, ':where(.guestbook-surface)') : ':where(.guestbook-surface) ' + s);
});
// CSS modules are emitted by esbuild with matching class names in the JavaScript.
const generated = ['index.css'];
let styles = css.toString();
for (const name of generated) styles += '\n' + await readFile(path.join(outdir, name), 'utf8');
await writeFile(path.join(outdir, 'styles.css'), styles);
execFileSync(path.join(root, 'node_modules/.bin/tsc'), ['-p', path.join(pkg, 'tsconfig.build.json')], { cwd: root, stdio: 'inherit' });
console.log('Built the shared Guestbook frontend and scoped styles.');
