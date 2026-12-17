import type {EditRequest, Results} from './contract.js';
export type * from './contract.js';

export type ProjectPermission = 'project.read' | 'media.content' | 'timeline.write' | 'export';
export interface CassetteOperation {
  name: keyof Results;
  summary: string;
  usage: string;
  permission?: ProjectPermission;
  arguments?: Array<{name: string; summary: string}>;
  options?: Array<{name: string; kind: 'string' | 'integer' | 'flag'; summary: string}>;
  input?: string;
  inputRequired?: boolean;
}
export class CassetteError extends Error {
  code: string;
  exitCode: number | null;
  body: unknown;
  writeId?: string;
  retryable: boolean;
}
export type Edit = EditRequest['edits'][number];
type Created<A> = A extends 'addMedia' | 'addText' | 'addGap' | 'split' ? {edit: number} : void;
export type EditBatch = {
  readonly writeId: string;
  add<E extends Edit>(edit: E): Created<E['action']>;
  request(): EditRequest;
  check(): Promise<Results['timeline.check']>;
  commit(): Promise<Results['timeline.write']>;
} & {[A in Edit['action']]: (input: Omit<Extract<Edit, {action: A}>, 'action'>) => Created<A>};

interface WindowUs {startUs?: number; endUs?: number}
interface Page {offset?: number; limit?: number}
interface LibraryQuery extends Page {
  search?: string; kind?: 'video' | 'audio' | 'image'; rejected?: 'hide' | 'show' | 'only';
  sort?: 'name' | 'imported' | 'captured' | 'duration' | 'size' | 'type'; direction?: 'asc' | 'desc';
}
interface Matches extends Page {text: string; regex?: boolean; caseSensitive?: boolean; mediaFileIds?: string[]}
export interface CassetteProject {
  projectId: string;
  timeline: {
    read(): Promise<Results['timeline.read']>;
    history(): Promise<Results['timeline.history']>;
    schema(): Promise<Results['timeline.schema']>;
    edit(input: {revision: number; label?: string; writeId?: string}): EditBatch;
    check(input: EditRequest): Promise<Results['timeline.check']>;
    write(input: EditRequest, options?: {writeId?: string}): Promise<Results['timeline.write']>;
    range(input: {startFrame: number; endFrame: number; sequence?: string}): Promise<Results['timeline.range']>;
    frame(input: {frame: number; sequence?: string}): Promise<Results['timeline.frame']>;
    frames(input: {frames: number[]; sequenceId?: string; width?: number}): Promise<Results['timeline.frames']>;
    occurrences(mediaId: string, window?: WindowUs): Promise<Results['timeline.occurrences']>;
    changes(input: {from: number; to?: number}): Promise<Results['timeline.changes']>;
  };
  media: {
    list(options?: LibraryQuery): Promise<Results['media.list']>;
    pages(options?: LibraryQuery): AsyncIterable<Results['media.list']>;
    import(files: string[]): Promise<Results['media.import']>;
    transcript(id: string, options?: WindowUs & Page): Promise<Results['media.transcript']>;
    transcripts(id: string, options?: WindowUs & Page): AsyncIterable<Results['media.transcript']>;
    matches(query: Matches): Promise<Results['media.matches']>;
    matchPages(query: Matches): AsyncIterable<Results['media.matches']>;
    search(query: {query: string; limit?: number}): Promise<Results['media.search']>;
  };
  export: {
    start(request?: {revision?: number; fileName?: string; sequenceId?: string; range?: {startFrame: number; endFrame: number};
      output?: Record<string, unknown>; settings?: Record<string, unknown>; sidecars?: string[];
      omitRoles?: string[]; force?: boolean}): Promise<Results['export.start']>;
    status(jobId: string): Promise<Results['export.status']>;
    cancel(jobId: string): Promise<Results['export.cancel']>;
  };
}
export class Cassette {
  private constructor();
  static connect(options?: {command?: string; signal?: AbortSignal; timeoutMs?: number}): Promise<Cassette>;
  readonly operations: CassetteOperation[];
  projects: {
    list(): Promise<Results['projects.list']['projects']>;
    choose(options?: {permissions?: ProjectPermission[]}): Promise<CassetteProject & Results['projects.choose']>;
    create(options?: {title?: string; permissions?: ProjectPermission[]}): Promise<CassetteProject & Results['projects.create']>;
  };
  project(projectId: string): CassetteProject;
}
