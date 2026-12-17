// Generate only from the public JSON printed by the installed desktop command.
import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const input = new URL('../operations.json', import.meta.url);
const output = new URL('../contract.d.ts', import.meta.url);
const {edit, results, operations} = JSON.parse(readFileSync(input, 'utf8'));
assert.deepEqual(Object.keys(results).sort(), operations.map(({name}) => name).sort());

function declaration(root, name) {
  const ref = key => name + key.replace('__schema', 'Part');
  function type(node) {
    if (node.$ref) return ref(node.$ref.split('/').at(-1));
    if (Array.isArray(node.type)) return node.type.map(t => type({type: t})).join(" | ");
    if ('const' in node) return JSON.stringify(node.const);
    if (node.enum) return node.enum.map(x => JSON.stringify(x)).join(' | ');
    if (node.anyOf || node.oneOf) return [...new Set((node.anyOf ?? node.oneOf).map(type))].join(' | ');
    if (node.type === 'integer') return 'number';
    if (node.type === 'array') return 'Array<' + type(node.items) + '>';
    if (node.type === 'object') {
      if (!node.properties) return 'Record<string, unknown>';
      return '{' + Object.entries(node.properties).map(([key, child]) =>
        key + (node.required?.includes(key) ? '' : '?') + ': ' + type(child)).join('; ') + '}';
    }
    if (!['number', 'string', 'boolean', 'null'].includes(node.type)) throw Error('Unknown public schema in ' + name);
    return node.type;
  }
  return [...Object.entries(root.$defs ?? {}).map(([key, child]) => 'type ' + ref(key) + ' = ' + type(child) + ';'),
    'export type ' + name + ' = ' + type(root) + ';'].join('\n');
}
const names = Object.keys(results).map(key => [key, key.split('.').map(word => word[0].toUpperCase() + word.slice(1)).join('')]);
const generated = [
  '// Generated from cassette operations by scripts/types.mjs.',
  declaration(edit, 'EditRequest'),
  ...names.map(([key, name]) => declaration(results[key], name)),
  'export interface Results {\n' + names.map(([key, name]) => "  '" + key + "': " + name + ';').join('\n') + '\n}',
].join('\n\n') + '\n';
if (process.argv.includes('--check')) assert.equal(readFileSync(output, 'utf8'), generated);
else writeFileSync(output, generated);
