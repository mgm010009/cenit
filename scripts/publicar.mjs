// Publica dist/ en la rama gh-pages, que es la que sirve GitHub Pages. No toca main ni tus archivos.
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { resolve } from 'node:path';

const index = resolve('.git/indice-publicar');
const env = { ...process.env, GIT_INDEX_FILE: index, GIT_WORK_TREE: resolve('dist'), GIT_DIR: resolve('.git') };
const git = (...args) => execFileSync('git', args, { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const tryGit = (...args) => { try { return git(...args); } catch { return ''; } };

rmSync(index, { force: true });
tryGit('fetch', 'origin', 'gh-pages');
const parent = tryGit('rev-parse', '--verify', 'refs/remotes/origin/gh-pages');
execFileSync('git', ['add', '-A', '-f', '.'], { env, cwd: resolve('dist'), stdio: 'ignore' });
const commit = git('commit-tree', git('write-tree'), ...(parent ? ['-p', parent] : []), '-m', `Publicar ${git('rev-parse', '--short', 'main')}`);
execFileSync('git', ['push', 'origin', `${commit}:refs/heads/gh-pages`], { env, stdio: 'inherit' });
rmSync(index, { force: true });
