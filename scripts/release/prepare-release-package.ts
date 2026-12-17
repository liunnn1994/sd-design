import type { PackageJson } from 'type-fest';

import { readFile, writeFile } from 'node:fs/promises';

const [name, nextVersion] = process.argv.slice(2);
if (!['web-core', 'web-vue', 'web-react'].includes(name) || !nextVersion) {
  throw new Error('Expected a release package (web-core, web-vue, web-react) and version.');
}

const url = new URL(`../../packages/${name}/package.json`, import.meta.url);
const manifest: PackageJson = JSON.parse(await readFile(url, 'utf8'));
if (
  manifest.name !== `@sdata/${name}` ||
  (name !== 'web-core' && manifest.dependencies?.['@sdata/web-core'] !== 'workspace:^')
) {
  throw new Error('Unexpected package name or Core dependency other than workspace:^.');
}

manifest.version = nextVersion;
await writeFile(url, `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`Prepared ${manifest.name}@${nextVersion}\n`);
