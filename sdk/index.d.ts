/** A command the installed Cassette app answers, as `cassette operations` lists it. */
export interface CassetteOperation {
  name: string;
  summary: string;
  usage: string;
  arguments?: Array<{name: string; summary: string}>;
  options?: Array<{name: string; kind: 'string' | 'integer' | 'flag'; summary: string}>;
  input?: string;
  inputRequired?: boolean;
}

/** A call the app refused (`exitCode` 1, `body` its answer), could not read (2), or does not have. */
export class CassetteError extends Error {
  code: string;
  exitCode: number | null;
  body: unknown;
}

/** An entity a change names: its id as the timeline reads it, or the entity an earlier change of the same write creates. */
export type TimelineReference = string | {createdAt: number};

/**
 * One change of a write. `value` is what a create writes and `set` what an update changes, in the fields the entity has
 * in the timeline document; `timeline.schema` gives the changes of one kind of entity as a JSON Schema.
 */
export interface TimelineChange {
  op: 'create' | 'update' | 'delete';
  entity: 'sequence' | 'clip' | 'transition' | 'effect' | 'annotation' | 'motionDesign' | 'colorLut';
  /** A clip's type: video, image, gif, sticker, audio, text, gap, adjustment, graphic, nested-sequence or multicam. */
  type?: string;
  target?: TimelineReference;
  value?: Record<string, unknown>;
  set?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  /** Where a clip sits in its sequence's storyline, or the clip a transition leaves. */
  placement?: {kind: 'storyline'; at: 'start' | 'end'; sequence?: TimelineReference} | {kind: 'storyline'; after: TimelineReference}
    | {kind: 'storyline'; before: TimelineReference} | {outgoing: TimelineReference};
  [field: string]: unknown;
}

/** A write of a timeline: the version it was authored on and its changes, committed whole or not at all. */
export interface TimelineWrite {
  base: {projectId: string; documentVersion: number};
  changes: TimelineChange[];
  /** What the write is for, which Cassette's history shows as the step's label. */
  reason?: string;
}

type Json = Record<string, any>;

export interface CassetteProject {
  projectId: string;
  /** Any operation by name, for one this package names no method for. */
  call(name: string, call?: {values?: string[]; options?: Record<string, string | number | boolean | undefined>; input?: unknown}): Promise<Json>;
  timeline: {
    read(): Promise<{document: Json; meta: {version: number; historyCursorSequence: number}}>;
    history(): Promise<Json>;
    write(write: TimelineWrite, options?: {writeId?: string}): Promise<Json>;
    check(write: TimelineWrite): Promise<Json>;
    /** The kinds of entity a write changes, or the changes of one kind as a JSON Schema. */
    schema(kind?: {entity?: string; type?: string}): Promise<Json>;
    range(range: {startFrame: number; endFrame: number; sequence?: string}): Promise<Json>;
    frame(at: {frame: number; sequence?: string}): Promise<Json>;
    occurrences(mediaId: string, stretch?: {startUs?: number; endUs?: number}): Promise<Json>;
    changes(between: {from: number; to?: number}): Promise<Json>;
    frames(request: {frames: number[]; width?: number; sequenceId?: string}): Promise<{status: string; frames?: Array<{frame: number; file: string}>} & Json>;
  };
  media: {
    list(options?: {kind?: 'video' | 'audio' | 'image'; search?: string; rejected?: 'hide' | 'show' | 'only'; sort?: string; direction?: 'asc' | 'desc';
      offset?: number; limit?: number}): Promise<Json>;
    import(files: string[]): Promise<{files: Array<{path: string; mediaFileId?: string; refused?: string}>}>;
    transcript(mediaId: string, stretch?: {startUs?: number; endUs?: number}): Promise<Json>;
    matches(query: {text: string; regex?: boolean; caseSensitive?: boolean; records?: 'utterance' | 'card'; mediaFileIds?: string[]; limit?: number}): Promise<Json>;
    search(query: {query: string; limit?: number}): Promise<Json>;
  };
  export: {
    start(request?: Json): Promise<Json>;
    status(jobId: string): Promise<Json>;
    cancel(jobId: string): Promise<Json>;
  };
}

export class Cassette {
  static connect(options?: {command?: string}): Promise<Cassette>;
  readonly operations: CassetteOperation[];
  projects: {
    list(): Promise<Array<{projectId: string; title: string; folder: string; modifiedAt: string}>>;
    create(options?: {title?: string}): Promise<{projectId: string; title: string; folder: string}>;
  };
  run(words: string[], input?: unknown): Promise<Json>;
  project(projectId: string): CassetteProject;
}
