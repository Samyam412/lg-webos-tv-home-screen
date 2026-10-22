const { spawnSync } = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const root = __dirname;
if (process.argv.includes('--help')) {
  console.log('Usage: node undo-dashboard.cjs [device-name] [expected-model]');
  console.log('Defaults: lg-cleanup 55UN7300PTC. Removes only the Bruno app and its added input.');
  process.exit(0);
}
const device = process.argv[2] || 'lg-cleanup';
const expectedModel = process.argv[3] || '55UN7300PTC';
const binaries = [path.join(root, 'node_modules/.bin'), path.join(root, '.tools/webos-cli/node_modules/.bin')]
  .find(directory => fs.existsSync(path.join(directory, 'ares-device')));
if (!binaries) throw new Error('LG CLI not found. Run npm ci in this project first.');
function run(binary, args) {
  const result = spawnSync(path.join(binaries, binary), args, { encoding: 'utf8', cwd: root });
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || 'LG CLI failed').trim());
  return result.stdout;
}
function json(output) {
  const start = output.indexOf('{');
  if (start < 0) throw new Error('Missing TV response');
  return JSON.parse(output.slice(start));
}
const info = run('ares-device', ['--system-info', '--device', device]);
const model = info.match(/^modelName\s*:\s*(.+)$/m);
if (!model || model[1].trim() !== expectedModel) throw new Error('Unexpected TV model; nothing changed.');
const before = json(run('ares-novacom', ['--device', device, '--run', "/usr/bin/luna-send-pub -n 1 luna://com.webos.service.eim/getAllInputStatus '{}' "]));
if (!before.returnValue || !Array.isArray(before.devices)) throw new Error('Could not read TV inputs; nothing changed.');
if (before.devices.some(device => device.appId === 'tv.local.cleandashboard')) {
  const result = json(run('ares-novacom', ['--device', device, '--run', '/usr/bin/luna-send-pub -n 1 luna://com.webos.service.eim/deleteDevice \'{"appId":"tv.local.cleandashboard"}\'']));
  if (!result.returnValue) throw new Error('TV could not unregister dashboard input; app left installed.');
}
run('ares-install', ['--device', device, '--remove', 'tv.local.cleandashboard']);
console.log('Bruno dashboard input and app removed. Original TV apps were untouched.');
