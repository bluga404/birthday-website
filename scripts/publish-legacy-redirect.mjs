import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const projectDir = resolve(import.meta.dirname, '..');
const redirectDir = join(projectDir, 'legacy-redirect');
if (!existsSync(join(redirectDir, 'index.html'))) {
  throw new Error('The legacy redirect is missing.');
}

function git(args, options = {}) {
  const result = spawnSync('git', args, { cwd: options.cwd ?? projectDir, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`git ${args[0]} failed with exit code ${result.status}.`);
}

const remote = execFileSync('git', ['remote', 'get-url', 'origin'], {
  cwd: projectDir,
  encoding: 'utf8',
}).trim();
const checkoutDir = mkdtempSync(join(tmpdir(), 'birthday-pages-'));

try {
  git(['clone', '--depth', '1', '--branch', 'gh-pages', remote, checkoutDir]);
  for (const entry of readdirSync(checkoutDir)) {
    if (entry !== '.git') rmSync(join(checkoutDir, entry), { recursive: true, force: true });
  }
  for (const entry of readdirSync(redirectDir)) {
    cpSync(join(redirectDir, entry), join(checkoutDir, entry), { recursive: true });
  }
  writeFileSync(join(checkoutDir, '.nojekyll'), '');
  git(['add', '-A'], { cwd: checkoutDir });

  const diff = spawnSync('git', ['diff', '--cached', '--quiet'], { cwd: checkoutDir });
  if (diff.error) throw diff.error;
  if (diff.status === 0) {
    console.log('The GitHub Pages compatibility redirect is already published.');
  } else if (diff.status === 1) {
    git(['commit', '-m', 'Redirect legacy birthday links to Cloudflare Pages'], {
      cwd: checkoutDir,
    });
    git(['push', 'origin', 'gh-pages'], { cwd: checkoutDir });
    console.log('GitHub Pages compatibility redirect pushed to gh-pages.');
  } else {
    throw new Error('Could not compare the GitHub Pages build.');
  }
} finally {
  rmSync(checkoutDir, { recursive: true, force: true });
}
