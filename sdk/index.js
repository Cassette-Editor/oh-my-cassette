// A thin client of the Cassette desktop app's `cassette` command. Everything is done by the app: this package holds
// no editing logic and no credential. Each call runs the command, which asks the app as the program running this code;
// the app asks the user once whether that program may use the project it names.
import {spawn} from 'node:child_process';

/** A call the app refused, could not read, or does not have. `code` names why; `body` is what the app answered. */
export class CassetteError extends Error {
  constructor(code, message, {exitCode = null, body = null} = {}) {
    super(message);
    this.name = 'CassetteError';
    this.code = code;
    this.exitCode = exitCode;
    this.body = body;
  }
}

/** Runs the command once: its words, the JSON on its input, and what it printed and exited with. */
function run(command, words, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, words, {stdio: ['pipe', 'pipe', 'pipe']});
    let stdout = '', stderr = '';
    child.stdout.on('data', chunk => {stdout += chunk;});
    child.stderr.on('data', chunk => {stderr += chunk;});
    child.on('error', error => reject(error.code === 'ENOENT'
      ? new CassetteError('command_not_found', `The ${command} command is not on the PATH. Install or update the Cassette desktop app and open it once.`)
      : error));
    child.on('close', exitCode => resolve({stdout, stderr, exitCode}));
    child.stdin.on('error', () => {});
    child.stdin.end(input === undefined ? '' : JSON.stringify(input));
  });
}

const optionWords = options => Object.entries(options ?? {}).flatMap(([name, value]) =>
  value === undefined || value === null || value === false ? [] : value === true ? [`--${name}`] : [`--${name}`, String(value)]);

export class Cassette {
  #command;
  #operations;

  constructor(command, operations) {
    this.#command = command;
    this.#operations = operations;
    this.projects = {
      list: async () => (await this.run(['projects', 'list'])).projects,
      create: ({title} = {}) => this.run(['projects', 'create', ...title ? ['--title', title] : []]),
    };
  }

  /** Connects to the app through its command, reading what the installed app's command takes. */
  static async connect({command = 'cassette'} = {}) {
    const {stdout, stderr, exitCode} = await run(command, ['operations']);
    if (exitCode !== 0) throw new CassetteError('unavailable', stderr.trim() || 'Cassette did not answer.', {exitCode});
    return new Cassette(command, JSON.parse(stdout).operations);
  }

  /** Every command the installed app answers: its name, what it does and what it takes. */
  get operations() {
    return this.#operations;
  }

  /** Runs the command's words with a JSON document on its input, and reads the JSON it answers. */
  async run(words, input) {
    const name = words.slice(0, 2).join('.');
    if (!this.#operations.some(operation => operation.name === name)) {
      throw new CassetteError('operation_unavailable', `The installed Cassette has no "${words.slice(0, 2).join(' ')}"; update the Cassette desktop app.`);
    }
    const {stdout, stderr, exitCode} = await run(this.#command, words, input);
    if (exitCode === 2 || stdout.trim() === '') throw new CassetteError('usage', stderr.trim() || 'Cassette could not read the command.', {exitCode});
    const body = JSON.parse(stdout);
    if (exitCode !== 0) {
      throw new CassetteError(body?.code ?? body?.status ?? body?.error ?? 'refused', body?.message ?? `Cassette refused ${name}.`, {exitCode, body});
    }
    return body;
  }

  /** A project the app keeps, by its id as `projects.list` gives it. */
  project(projectId) {
    const call = (name, {values = [], options, input} = {}) => this.run([...name.split('.'), projectId, ...values, ...optionWords(options)], input);
    return {
      projectId,
      call,
      timeline: {
        read: () => call('timeline.read'),
        history: () => call('timeline.history'),
        write: (write, {writeId} = {}) => call('timeline.write', {options: {'write-id': writeId}, input: write}),
        check: write => call('timeline.check', {input: write}),
        schema: ({entity, type} = {}) => call('timeline.schema', {options: {entity, type}}),
        range: ({startFrame, endFrame, sequence}) => call('timeline.range', {options: {'start-frame': startFrame, 'end-frame': endFrame, sequence}}),
        frame: ({frame, sequence}) => call('timeline.frame', {options: {frame, sequence}}),
        occurrences: (mediaId, {startUs, endUs} = {}) => call('timeline.occurrences', {values: [mediaId], options: {'start-us': startUs, 'end-us': endUs}}),
        changes: ({from, to}) => call('timeline.changes', {options: {from, to}}),
        frames: request => call('timeline.frames', {input: request}),
      },
      media: {
        list: options => call('media.list', {options}),
        import: files => call('media.import', {values: files}),
        transcript: (mediaId, {startUs, endUs} = {}) => call('media.transcript', {values: [mediaId], options: {'start-us': startUs, 'end-us': endUs}}),
        matches: query => call('media.matches', {input: query}),
        search: query => call('media.search', {input: query}),
      },
      export: {
        start: request => call('export.start', {input: request ?? {}}),
        status: jobId => call('export.status', {values: [jobId]}),
        cancel: jobId => call('export.cancel', {values: [jobId]}),
      },
    };
  }
}
