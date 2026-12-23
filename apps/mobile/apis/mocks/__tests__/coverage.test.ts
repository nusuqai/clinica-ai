// Node built-ins (the app tsconfig has no Node types).

import routes from '@/apis/mocks/handlers';
import { createRouter } from '@/apis/mocks/router';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const fs = require('fs') as {
  readdirSync: (dir: string) => string[];
  readFileSync: (file: string, encoding: 'utf8') => string;
};
// eslint-disable-next-line @typescript-eslint/no-require-imports
const path = require('path') as { join: (...parts: string[]) => string };

const resolve = createRouter(routes);
// Jest runs from the app root.
const dir = path.join(
  (globalThis as unknown as { process: { cwd: () => string } }).process.cwd(),
  'apis',
  'services'
);

it('every service endpoint has a mock route', () => {
  const missing: string[] = [];
  let total = 0;
  for (const feature of fs.readdirSync(dir)) {
    const src = fs.readFileSync(path.join(dir, feature, 'index.ts'), 'utf8');
    // each `url: ...` with the nearest following/preceding method
    const re =
      /url:\s*(['`])([^'`]+)\1[\s\S]{0,200}?method:\s*'([A-Z]+)'|method:\s*'([A-Z]+)'[\s\S]{0,40}?url:\s*(['`])([^'`]+)\5/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(src))) {
      const url = (m[2] ?? m[6]).replace(/\$\{[^}]+\}/g, 'x1');
      const method = m[3] ?? m[4];
      total += 1;
      if (!resolve({ url, method }).route) missing.push(`${feature}: ${method} ${url}`);
    }
  }
  expect(total).toBeGreaterThan(190);
  expect(missing).toEqual([]);
});
