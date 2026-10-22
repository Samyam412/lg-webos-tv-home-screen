const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, 'undo-dashboard.cjs'), 'utf8');

// Exercise the real undo script with a fake CLI: never contact or change a TV.
function simulate({ model = 'TEST-TV', deleteSucceeds = true } = {}) {
  const calls = [];
  let error;
  const spawnSync = (binary, args) => {
    calls.push({ binary: path.basename(binary), args });
    let stdout;
    if (path.basename(binary) === 'ares-device') stdout = '[Info] Target\nmodelName : ' + model + '\n';
    else if (args.includes('--run')) {
      const command = args[args.indexOf('--run') + 1];
      stdout = command.includes('/getAllInputStatus')
        ? JSON.stringify({ returnValue: true, devices: [{ appId: 'com.webos.app.hdmi1' }, { appId: 'tv.local.cleandashboard' }] })
        : JSON.stringify({ returnValue: deleteSucceeds });
    } else stdout = 'Success';
    return { status: 0, stdout, stderr: '' };
  };
  try {
    vm.runInNewContext(source, {
      __dirname,
      process: { argv: ['node', 'undo-dashboard.cjs', 'test-target', 'TEST-TV'] },
      console: { log() {} },
      require(name) {
        if (name === 'node:child_process') return { spawnSync };
        if (name === 'node:fs') return { existsSync: () => true };
        if (name === 'node:path') return path;
        throw new Error('Unexpected dependency: ' + name);
      },
    });
  } catch (caught) { error = caught; }
  return { calls, error };
}

const success = simulate();
assert.ifError(success.error);
assert.equal(success.calls.length, 4);
for (const call of success.calls) assert.equal(call.args[call.args.indexOf('--device') + 1], 'test-target');
const mutation = success.calls[2].args.at(-1);
assert.ok(mutation.includes('/deleteDevice'));
assert.ok(mutation.includes('"appId":"tv.local.cleandashboard"'));
assert.ok(!mutation.includes('hdmi'));
assert.deepEqual(Array.from(success.calls[3].args), ['--device', 'test-target', '--remove', 'tv.local.cleandashboard']);

const mismatch = simulate({ model: 'DIFFERENT-TV' });
assert.match(mismatch.error.message, /Unexpected TV model/);
assert.equal(mismatch.calls.length, 1, 'Model mismatch must stop before input or app changes');

const failedDelete = simulate({ deleteSucceeds: false });
assert.match(failedDelete.error.message, /app left installed/);
assert.ok(!failedDelete.calls.some(call => call.args.includes('--remove')), 'Failed input removal must preserve the app');
console.log('PASS: undo targets only Bruno and stops on wrong model or failed input removal.');
