import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const [pack] = JSON.parse(execFileSync('npm', ['pack','--json','--dry-run','--ignore-scripts'], {encoding:'utf8'}));
const allowed = ['README.md','contract.d.ts','index.d.ts','index.js','operations.json','package.json'];
assert.deepEqual(pack.files.map(file=>file.path).sort(), allowed);
for (const name of allowed) {
  const contents = readFileSync(name,'utf8');
  for (const word of ['@cassette/shared', 'TimelineDocument', 'documentVersion', 'createdAt', 'repairOptions',
    'timeline-write', 'agent-core/', '/api/projects/', 'sourceWindow', 'propertyValues']) {
    assert.ok(!contents.includes(word), name + ' contains a private implementation detail: ' + word);
  }
}
console.log('Verified package contents',pack.id,pack.unpackedSize,'bytes');
