/** Generate an isolated SQLite Prisma client; never replace the running backend's PostgreSQL client. */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const backend = path.resolve('../zawana-web-app/backend');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'zawana-native-push-'));
const client = path.join(work, 'client');
fs.writeFileSync(path.join(work, 'package.json'), JSON.stringify({private: true}));
fs.symlinkSync(path.join(backend, 'node_modules'), path.join(work, 'node_modules'), 'dir');
const schema = fs.readFileSync(path.join(backend, 'prisma/schema.prisma'), 'utf8').replace('provider = "prisma-client-js"', `provider = "prisma-client-js"\n  output = "${client}"`);
fs.writeFileSync(path.join(work, 'schema.prisma'), schema);
const env = { ...process.env, DATABASE_URL: `file:${work}/test.db`, NATIVE_PUSH_TEST_CLIENT: client, NODE_ENV: 'test', PRISMA_GENERATE_SKIP_AUTOINSTALL: 'true' };
try {
 execFileSync(path.join(backend, 'node_modules/.bin/prisma'), ['generate', '--schema', path.join(work, 'schema.prisma')], { cwd: backend, env, stdio: 'inherit' });
 fs.writeFileSync(path.join(work, 'tsconfig.json'), JSON.stringify({ extends: path.join(backend, 'tsconfig.json'), compilerOptions: { noEmit: true, paths: { '@prisma/client': [path.join(client, 'index.d.ts')] } }, include: [path.join(backend, 'src/**/*.ts'), path.join(backend, 'prisma/**/*.ts')] }));
 execFileSync(path.join(backend, 'node_modules/.bin/tsc'), ['--project', path.join(work, 'tsconfig.json')], { cwd: backend, env, stdio: 'inherit' });
 fs.writeFileSync(path.join(work, 'runtime-tsconfig.json'), JSON.stringify({ extends: path.join(backend, 'tsconfig.json'), compilerOptions: { paths: { '@prisma/client': [path.join(client, 'index.js')] } } }));
 execFileSync(path.join(backend, 'node_modules/.bin/tsx'), ['--tsconfig', path.join(work, 'runtime-tsconfig.json'), '--test', 'tests/native-push.test.ts', 'tests/notifications.test.ts', 'tests/browser-push.test.ts', 'tests/badminton-renewals.test.ts', 'tests/customer-requests.test.ts', 'tests/rescheduling-api.test.ts', 'tests/attendance.test.ts', 'tests/court-booking.test.ts', 'tests/private-course.test.ts', 'tests/private-course-finance.test.ts', 'tests/unified-rescheduling.test.ts'], { cwd: backend, env, stdio: 'inherit' });
} finally { fs.rmSync(work, { recursive: true, force: true }); }
