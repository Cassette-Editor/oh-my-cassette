import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';

const contract = JSON.parse(readFileSync(new URL('./operations.json', import.meta.url), 'utf8'));
const actions = new Set(contract.edit.$defs[contract.edit.properties.edits.items.$ref.split('/').at(-1)].oneOf.map(edit => edit.properties.action.const));

export class CassetteError extends Error {
  constructor(code, message, {exitCode = null, body = null, writeId, cause} = {}) {
    super(message, {cause});
    this.name = 'CassetteError';
    this.code = code;
    this.exitCode = exitCode;
    this.body = body;
    this.writeId = writeId;
    this.retryable = body?.retryable === true;
  }
}

function invoke({command, signal, timeoutMs}, words, input, writeId) {
  const payload = input === undefined ? '' : JSON.stringify(input);
  return new Promise((resolve, reject) => {
    const child = spawn(command, words, {stdio: ['pipe', 'pipe', 'pipe'], signal, timeout: timeoutMs});
    let stdout = '', stderr = '';
    child.stdout.setEncoding('utf8').on('data', chunk => {stdout += chunk;});
    child.stderr.setEncoding('utf8').on('data', chunk => {stderr += chunk;});
    const interrupted = (code, cause) => reject(new CassetteError(writeId ? 'commit_unknown' : code,
      writeId ? 'The commit result is unknown. Retry only the identical write with its original writeId.'
        : stderr.trim() || 'The Cassette command did not return a result.', {writeId, cause}));
    child.on('error', error => {
      if (error.code === 'ENOENT') reject(new CassetteError('command_not_found', 'Install and open Cassette, then check your PATH.'));
      else interrupted(error.name === 'AbortError' ? 'cancelled' : 'unavailable', error);
    });
    child.on('close', (exitCode, stop) => {
      if (stop) return interrupted('interrupted');
      if (exitCode === 2) return reject(new CassetteError('usage', stderr.trim(), {exitCode, writeId}));
      if (!stdout.trim()) return interrupted('unavailable');
      let body;
      try {body = JSON.parse(stdout);} catch (error) {return interrupted('invalid_result', error);}
      const name = words.slice(0, 2).join('.');
      if (exitCode !== 0 || body?.ok === false) {
        // Import is a per-file operation. A mixed batch has already changed the library.
        if (name === 'media.import' && Array.isArray(body?.files)) return resolve(body);
        if (writeId && body?.code === 'invalid_result') return interrupted('invalid_result');
        const code = body?.code ?? body?.status ?? body?.error ?? 'refused';
        return reject(new CassetteError(code, body?.message ?? body?.issues?.[0]?.message ?? 'Cassette refused ' + name + ' (' + code + ').',
          {exitCode, body, writeId}));
      }
      resolve(body);
    });
    child.stdin.on('error', () => {}); // Usage errors can close the pipe before the payload is consumed.
    child.stdin.end(payload);
  });
}

function flags(options) {
  return Object.entries(options ?? {}).flatMap(([name, value]) => value == null ? [] : ['--' + name, String(value)]);
}

// Check the shape we consume. The app owns value constraints, cross-item validity and authorization.
function matches(value, root, node = root) {
  if (!node || typeof node !== 'object') return false;
  if (node.$ref) {
    const ref = root.$defs?.[node.$ref.split('/').at(-1)];
    return !!ref && matches(value, root, ref);
  }
  if ('const' in node) return value === node.const;
  if (node.enum) return node.enum.includes(value);
  if (node.oneOf || node.anyOf) return (node.oneOf ?? node.anyOf).some(part => matches(value, root, part));
  if (Array.isArray(node.type)) return node.type.some(type => matches(value, root, {type}));
  if (node.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    if (node.required?.some(key => !Object.hasOwn(value, key))) return false;
    return Object.entries(value).every(([key, child]) => Object.hasOwn(node.properties ?? {}, key)
      ? matches(child, root, node.properties[key]) : node.additionalProperties !== false);
  }
  if (node.type === 'array') return Array.isArray(value) && value.every(child => matches(child, root, node.items));
  if (node.type === 'integer') return Number.isSafeInteger(value);
  return node.type === 'null' ? value === null : typeof value === node.type;
}

function batch(timeline, {revision, label, writeId = randomUUID()}) {
  const edits = [];
  let submitted;
  const request = () => structuredClone({revision, ...(label !== undefined && {label}), edits});
  const result = {
    writeId,
    add(edit) {
      if (submitted) throw new CassetteError('already_submitted', 'Start a new batch for a different write.');
      if (!actions.has(edit.action)) throw new CassetteError('invalid_request', 'Unknown editing action.');
      const index = edits.push(structuredClone(edit)) - 1;
      if (['addMedia', 'addText', 'addGap', 'split'].includes(edit.action)) return {edit: index};
    },
    request,
    check: () => timeline.check(request()),
    commit: () => timeline.write(submitted ??= request(), {writeId}),
  };
  for (const action of actions) result[action] = options => result.add({...options, action});
  return Object.freeze(result);
}

async function* pages(read, offset = 0) {
  let revision;
  for (;;) {
    const page = await read(offset);
    revision ??= page.revision;
    if (page.revision !== revision) throw new CassetteError('stale_page', 'The library changed while paging. Read it again.');
    yield page;
    const next = page.page ? offset + page.page.entries.length : page.nextOffset;
    if (page.page ? next >= page.page.total : !page.truncated) return;
    if (!Number.isSafeInteger(next) || next <= offset) throw new CassetteError('invalid_result', 'The page cursor did not advance.');
    offset = next;
  }
}

// Check the installed command before sending side effects. Optional flags are checked only when used.
function compatible(op, results) {
  const expected = contract.operations.find(entry => entry.name === op?.name);
  if (!expected || !results[op.name] || expected.permission !== op.permission || expected.inputRequired !== op.inputRequired) return false;
  const names = operation => (operation.arguments ?? []).map(arg => arg.name);
  if (JSON.stringify(names(expected)) !== JSON.stringify(names(op))) return false;
  const result = contract.results[op.name];
  return (result.required ?? []).every(key => results[op.name].required?.includes(key));
}

export class Cassette {
  #connection;
  #operations;
  constructor(connection, available) {
    this.#connection = connection;
    this.#operations = available;
    const open = async (name, {title, permissions} = {}) => {
      const info = await this.#run(name, [], {title, permissions: permissions?.length ? permissions.join(',') : undefined});
      return {...info, ...this.project(info.projectId)};
    };
    this.projects = {
      list: async () => (await this.#run('projects.list')).projects,
      choose: options => open('projects.choose', options),
      create: options => open('projects.create', options),
    };
  }

  static async connect({command = 'cassette', signal, timeoutMs = 0} = {}) {
    const connection = {command, signal, timeoutMs};
    const live = await invoke(connection, ['operations']);
    if (!Array.isArray(live?.operations) || !live.edit || !live.results) {
      throw new CassetteError('incompatible_app', 'Update Cassette to a build with public editing actions and typed command results.');
    }
    return new Cassette({...connection, edit: live.edit}, live.operations.filter(op => compatible(op, live.results)));
  }

  get operations() {return structuredClone(this.#operations);}

  async #run(name, values = [], options, input, writeId) {
    const operation = this.#operations.find(op => op.name === name);
    const spec = contract.operations.find(op => op.name === name);
    if (!operation || Object.keys(options ?? {}).some(key => options[key] != null && !operation.options?.some(o =>
      o.name === key && spec.options?.some(flag => flag.name === key && flag.kind === o.kind)))) {
      throw new CassetteError('operation_unavailable', 'The installed Cassette does not support this use of ' + name + '.');
    }
    if (name === 'timeline.write' || name === 'timeline.check') {
      if (!matches(input, contract.edit)) throw new CassetteError('invalid_request', 'Expected a revision and public editing actions. Check timeline.schema().');
      if (!matches(input, this.#connection.edit)) throw new CassetteError('operation_unavailable', 'The installed Cassette does not accept these edits.');
    }
    const result = await invoke(this.#connection, [...name.split('.'), ...values, ...flags(options)], input, writeId);
    if (!matches(result, contract.results[name])) {
      throw new CassetteError(writeId ? 'commit_unknown' : 'invalid_result', 'Unexpected result from ' + name + '.', {writeId});
    }
    return result;
  }

  project(projectId) {
    const call = (name, options, input, values = [], writeId) => this.#run(name, [projectId, ...values], options, input, writeId);
    const timeline = {
      read: () => call('timeline.read'),
      history: () => call('timeline.history'),
      schema: () => call('timeline.schema'),
      edit: options => batch(timeline, options),
      check: input => call('timeline.check', undefined, input),
      write: (input, {writeId = randomUUID()} = {}) => call('timeline.write', {'write-id': writeId}, input, [], writeId),
      range: ({startFrame, endFrame, sequence}) => call('timeline.range', {'start-frame': startFrame, 'end-frame': endFrame, sequence}),
      frame: ({frame, sequence}) => call('timeline.frame', {frame, sequence}),
      frames: request => call('timeline.frames', undefined, request),
      occurrences: (id, {startUs, endUs} = {}) => call('timeline.occurrences', {'start-us': startUs, 'end-us': endUs}, undefined, [id]),
      changes: options => call('timeline.changes', options),
    };
    const media = {
      list: options => call('media.list', options),
      import: files => call('media.import', undefined, undefined, files),
      transcript: (id, {startUs, endUs, offset, limit} = {}) => call('media.transcript', {'start-us': startUs, 'end-us': endUs, offset, limit}, undefined, [id]),
      matches: query => call('media.matches', undefined, query),
      search: query => call('media.search', undefined, query),
      pages: options => pages(offset => media.list({...options, offset}), options?.offset),
      transcripts: (id, options) => pages(offset => media.transcript(id, {...options, offset}), options?.offset),
      matchPages: query => pages(offset => media.matches({...query, offset}), query.offset),
    };
    return {projectId, timeline, media, export: {
      start: request => call('export.start', undefined, request ?? {}),
      status: id => call('export.status', undefined, undefined, [id]),
      cancel: id => call('export.cancel', undefined, undefined, [id]),
    }};
  }
}
