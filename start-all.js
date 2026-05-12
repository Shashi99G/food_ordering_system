/**
 * start-all.js
 * Starts all 5 microservices + API Gateway as child processes.
 * Run from the project root:  node start-all.js
 * Stop all services:          Ctrl+C
 */

'use strict';

const { spawn } = require('child_process');
const path      = require('path');
const fs        = require('fs');

// ── Service definitions ────────────────────────────────────────────────────
const SERVICES = [
  { name: 'restaurant-service', dir: 'restaurant-service', port: 5001 },
  { name: 'user-service',       dir: 'user-service',       port: 5002 },
  { name: 'order-service',      dir: 'order-service',      port: 5003 },
  { name: 'delivery-service',   dir: 'delivery-service',   port: 5004 },
  { name: 'payment-service',    dir: 'payment-service',    port: 5005 },
  { name: 'api-gateway',        dir: 'api-gateway',        port: 5000 },
];

// ── ANSI colour palette (one per service) ─────────────────────────────────
const COLOURS = ['\x1b[36m', '\x1b[32m', '\x1b[33m', '\x1b[35m', '\x1b[34m', '\x1b[37m'];
const RESET   = '\x1b[0m';
const BOLD    = '\x1b[1m';
const RED     = '\x1b[31m';

// ── Helpers ────────────────────────────────────────────────────────────────
const pad     = (str, len) => str.padEnd(len, ' ');
const maxLen  = Math.max(...SERVICES.map((s) => s.name.length));
const label   = (name, colour) => `${colour}${BOLD}[${pad(name, maxLen)}]${RESET}`;
const ts      = () => new Date().toTimeString().slice(0, 8);

const log = (name, colour, line) =>
  process.stdout.write(`${label(name, colour)} ${line}\n`);

const err = (name, colour, line) =>
  process.stderr.write(`${label(name, colour)} ${RED}${line}${RESET}\n`);

// ── Pre-flight checks ──────────────────────────────────────────────────────
const ROOT = __dirname;

console.log(`\n${BOLD}Food Delivery System — starting all services${RESET}`);
console.log('─'.repeat(60));

for (const svc of SERVICES) {
  const dir     = path.join(ROOT, svc.dir);
  const server  = path.join(dir, 'server.js');
  const pkgJson = path.join(dir, 'package.json');

  if (!fs.existsSync(dir)) {
    console.error(`${RED}✗ Directory not found: ${svc.dir}${RESET}`);
    process.exit(1);
  }
  if (!fs.existsSync(server)) {
    console.error(`${RED}✗ server.js not found in: ${svc.dir}${RESET}`);
    process.exit(1);
  }
  if (!fs.existsSync(pkgJson)) {
    console.error(`${RED}✗ package.json not found in: ${svc.dir}${RESET}`);
    process.exit(1);
  }

  // Warn if node_modules is missing
  if (!fs.existsSync(path.join(dir, 'node_modules'))) {
    console.warn(`  ${RED}⚠ node_modules missing in ${svc.dir} — run "npm install" first${RESET}`);
  }
}

console.log('─'.repeat(60));
console.log(`  ${'Service'.padEnd(maxLen + 2)} Port    Status`);
console.log('─'.repeat(60));
SERVICES.forEach((svc, i) =>
  console.log(`  ${COLOURS[i]}${BOLD}${svc.name.padEnd(maxLen + 2)}${RESET}  ${svc.port}    starting…`)
);
console.log('─'.repeat(60) + '\n');

// ── Launch all processes ───────────────────────────────────────────────────
const processes = [];

SERVICES.forEach((svc, i) => {
  const colour  = COLOURS[i];
  const cwd     = path.join(ROOT, svc.dir);
  const isWin   = process.platform === 'win32';

  const proc = spawn(isWin ? 'node.exe' : 'node', ['server.js'], {
    cwd,
    env:   { ...process.env, FORCE_COLOR: '1' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  processes.push({ proc, svc, colour });

  proc.stdout.on('data', (data) => {
    data.toString().trim().split('\n').forEach((line) => {
      if (line.trim()) log(svc.name, colour, line);
    });
  });

  proc.stderr.on('data', (data) => {
    data.toString().trim().split('\n').forEach((line) => {
      if (line.trim()) err(svc.name, colour, line);
    });
  });

  proc.on('error', (e) => {
    err(svc.name, colour, `Failed to spawn: ${e.message}`);
  });

  proc.on('exit', (code, signal) => {
    if (signal) {
      log(svc.name, colour, `Stopped (signal: ${signal})`);
    } else if (code !== 0) {
      err(svc.name, colour, `Exited with code ${code}. Check the output above.`);
    } else {
      log(svc.name, colour, `Exited cleanly.`);
    }
  });
});

// ── Graceful shutdown ──────────────────────────────────────────────────────
const shutdown = (signal) => {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`${BOLD}${signal} received — stopping all services…${RESET}`);

  processes.forEach(({ proc, svc, colour }) => {
    if (proc.exitCode === null) {
      log(svc.name, colour, 'Sending SIGTERM…');
      proc.kill('SIGTERM');
    }
  });

  // Force-kill anything still alive after 5 s
  setTimeout(() => {
    processes.forEach(({ proc, svc, colour }) => {
      if (proc.exitCode === null) {
        err(svc.name, colour, 'Force-killing (SIGKILL)…');
        proc.kill('SIGKILL');
      }
    });
    process.exit(0);
  }, 5000);
};

process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Windows Ctrl+C workaround
if (process.platform === 'win32') {
  const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
  rl.on('SIGINT', () => process.emit('SIGINT'));
}
