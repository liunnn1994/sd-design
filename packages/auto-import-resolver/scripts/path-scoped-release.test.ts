import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { analyzeCommits } from '../../../scripts/release/path-scoped-release.ts';
import config from '../release.config.ts';

test('resolver ignores new components and includes mixed commits', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'sd-resolver-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git('init', '--quiet');
  git('config', 'user.email', 'test@example.org');
  git('config', 'user.name', 'Test');
  const [, options] = config.plugins[0];
  const commits = [];
  for (const folder of ['web-vue/components', 'auto-import-resolver']) {
    const message =
      folder === 'auto-import-resolver' ? 'fix: update resolver and docs' : 'feat: add component';
    mkdirSync(join(cwd, 'packages', folder), { recursive: true });
    writeFileSync(join(cwd, 'packages', folder, 'index.ts'), message);
    writeFileSync(join(cwd, 'README.md'), message);
    git('add', '.');
    git('commit', '--quiet', '-m', message);
    commits.push({ hash: git('rev-parse', 'HEAD'), message });
    const result = await analyzeCommits(options, { cwd, commits, logger: { log: t.mock.fn() } });
    assert.equal(result, commits.length === 1 ? null : 'patch');
  }
});
