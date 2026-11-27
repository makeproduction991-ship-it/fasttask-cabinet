import { spawn } from 'node:child_process';

const commands = [
  { name: 'api', command: process.platform === 'win32' ? 'npm.cmd' : 'npm', args: ['run', 'server'] },
  { name: 'web', command: process.platform === 'win32' ? 'npm.cmd' : 'npm', args: ['run', 'dev'] }
];

const children = commands.map(({ name, command, args }) => {
  const child = spawn(command, args, { stdio: 'inherit', shell: false });
  child.on('exit', (code) => {
    process.stdout.write(`[${name}] exited with code ${code}\n`);
    children.forEach((item) => item.kill());
  });
  return child;
});

process.on('SIGINT', () => children.forEach((child) => child.kill('SIGINT')));
process.on('SIGTERM', () => children.forEach((child) => child.kill('SIGTERM')));
