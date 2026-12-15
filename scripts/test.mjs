// Runs every workspace's tests, or only the test files given as paths from the repo root:
//   npm test
//   npm test -- server/test/app.test.ts
//   npm test -- client/src/app/core/auth/auth.guard.spec.ts
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

// On Windows the shell may report the drive as "c:" or "C:". Vitest loads itself twice and fails if
// the two are mixed, so use the real path everywhere.
const root = realpathSync.native(path.resolve(import.meta.dirname, '..'));
const require = createRequire(path.join(root, 'package.json'));
const binary = (name, file) =>
  path.join(path.dirname(require.resolve(`${name}/package.json`)), file);
const vitest = binary('vitest', 'vitest.mjs');
const ng = binary('@angular/cli', 'bin/ng.js');

const runners = {
  server: (files) => [vitest, 'run', ...files],
  client: (files) => [ng, 'test', '--watch=false', ...files.flatMap((file) => ['--include', file])],
};

const filesByWorkspace = new Map();
for (const arg of process.argv.slice(2)) {
  const relative = path.relative(root, path.resolve(root, arg)).split(path.sep).join('/');
  const [workspace, ...rest] = relative.split('/');
  if (!Object.hasOwn(runners, workspace) || rest.length === 0) {
    console.error(
      `No tests are configured for "${arg}". Use a path such as server/test/app.test.ts.`,
    );
    process.exit(1);
  }
  filesByWorkspace.set(workspace, [...(filesByWorkspace.get(workspace) ?? []), rest.join('/')]);
}

if (filesByWorkspace.size === 0) {
  for (const workspace of Object.keys(runners)) filesByWorkspace.set(workspace, []);
}

let failed = false;
for (const [workspace, files] of filesByWorkspace) {
  const result = spawnSync(process.execPath, runners[workspace](files), {
    cwd: path.join(root, workspace),
    stdio: 'inherit',
  });
  if (result.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
