// Generated from cassette operations by scripts/types.mjs.

type EditRequestPart0 = number;
type EditRequestPart1 = string;
type EditRequestPart2 = {action: "addMedia"; durationFrames: EditRequestPart3; name?: EditRequestPart4; position?: EditRequestPart5; type: "video" | "image" | "audio"; mediaId: EditRequestPart8; source?: EditRequestPart11} | {action: "addText"; durationFrames: EditRequestPart3; name?: EditRequestPart4; position?: EditRequestPart5; text: string} | {action: "addGap"; durationFrames: EditRequestPart3; name?: EditRequestPart4; position?: EditRequestPart5} | {action: "trim"; clip: EditRequestPart9; durationFrames: EditRequestPart3; source?: EditRequestPart11} | {action: "split"; clip: EditRequestPart9; atFrame: EditRequestPart0} | {action: "move"; clip: EditRequestPart9; position: EditRequestPart6} | {action: "rename"; clip: EditRequestPart9; name: EditRequestPart1} | {action: "renameSequence"; sequenceId?: EditRequestPart7; name: EditRequestPart1} | {action: "setText"; clip: EditRequestPart9; text: string} | {action: "setVolume"; clip: EditRequestPart9; volume: number} | {action: "transform"; clip: EditRequestPart9; transform: {x?: EditRequestPart12; y?: EditRequestPart13; rotation?: EditRequestPart14; scaleX?: EditRequestPart15; scaleY?: EditRequestPart16; opacity?: EditRequestPart17}} | {action: "remove"; clip: EditRequestPart9} | {action: "addTransition"; after: EditRequestPart9; style: "fade" | "dissolve"; durationFrames: number; crossfade?: boolean} | {action: "removeTransition"; transitionId: EditRequestPart8};
type EditRequestPart3 = number;
type EditRequestPart4 = EditRequestPart1;
type EditRequestPart5 = EditRequestPart6;
type EditRequestPart6 = {at: "start" | "end"; sequenceId?: EditRequestPart7} | {before: EditRequestPart9} | {after: EditRequestPart9} | {startFrame: EditRequestPart0; lane: EditRequestPart10; sequenceId?: EditRequestPart7} | {anchor: EditRequestPart9; offsetFrames: number; lane: EditRequestPart10};
type EditRequestPart7 = EditRequestPart8;
type EditRequestPart8 = string;
type EditRequestPart9 = EditRequestPart8 | {edit: EditRequestPart0};
type EditRequestPart10 = number;
type EditRequestPart11 = {startUs: EditRequestPart0; endUs: EditRequestPart3};
type EditRequestPart12 = number;
type EditRequestPart13 = number;
type EditRequestPart14 = number;
type EditRequestPart15 = number;
type EditRequestPart16 = number;
type EditRequestPart17 = number;
export type EditRequest = {revision: EditRequestPart0; label?: EditRequestPart1; edits: Array<EditRequestPart2>};

type ProjectsListPart0 = string;
export type ProjectsList = {projects: Array<{projectId: string; title: ProjectsListPart0; modifiedAt: ProjectsListPart0}>};

type ProjectsChoosePart0 = string;
export type ProjectsChoose = {projectId: string; title: ProjectsChoosePart0; modifiedAt: ProjectsChoosePart0};

type ProjectsCreatePart0 = string;
export type ProjectsCreate = {projectId: string; title: ProjectsCreatePart0; modifiedAt: ProjectsCreatePart0};

type TimelineReadPart0 = number;
type TimelineReadPart1 = string;
type TimelineReadPart2 = number;
export type TimelineRead = {revision: TimelineReadPart0; activeSequenceId: TimelineReadPart1; sequences: Array<{id: TimelineReadPart1; name: string; durationFrames: TimelineReadPart0; fps: {num: TimelineReadPart2; den: TimelineReadPart2}; width: TimelineReadPart2; height: TimelineReadPart2; clipCount: TimelineReadPart0}>};

type TimelineHistoryPart0 = number;
type TimelineHistoryPart1 = string;
export type TimelineHistory = {revision: TimelineHistoryPart0; groups: Array<{revision: TimelineHistoryPart0; source: TimelineHistoryPart1; label: TimelineHistoryPart1; at: TimelineHistoryPart1; applied: boolean}>};

export type TimelineSchema = {schema: Record<string, unknown>};

type TimelineWritePart0 = number;
type TimelineWritePart1 = string;
type TimelineWritePart2 = Array<{code: TimelineWritePart1}>;
export type TimelineWrite = {revision: TimelineWritePart0; ok: true; status: TimelineWritePart1; created: Array<{edit: TimelineWritePart0; id: string}>; warnings: TimelineWritePart2; adjustments: TimelineWritePart2};

type TimelineCheckPart0 = number;
type TimelineCheckPart1 = string;
type TimelineCheckPart2 = Array<{code: TimelineCheckPart1}>;
export type TimelineCheck = {revision: TimelineCheckPart0; ok: true; status: TimelineCheckPart1; created: Array<{edit: TimelineCheckPart0; id: string}>; warnings: TimelineCheckPart2; adjustments: TimelineCheckPart2};

type TimelineRangePart0 = number;
type TimelineRangePart1 = string;
type TimelineRangePart2 = string;
type TimelineRangePart3 = number;
type TimelineRangePart4 = boolean;
type TimelineRangePart5 = number;
type TimelineRangePart6 = number;
type TimelineRangePart7 = number;
type TimelineRangePart8 = number;
type TimelineRangePart9 = number;
type TimelineRangePart10 = number;
export type TimelineRange = {revision: TimelineRangePart0; sequenceId: TimelineRangePart1; startFrame: TimelineRangePart0; endFrame: TimelineRangePart0; clips: Array<{id: TimelineRangePart1; name: TimelineRangePart2; type: TimelineRangePart2; lane: TimelineRangePart3; startFrame: TimelineRangePart0; endFrame: TimelineRangePart0; protected: TimelineRangePart4; disabled: TimelineRangePart4; mediaId?: TimelineRangePart1; text?: TimelineRangePart2; source?: {startUs: TimelineRangePart0; endUs: TimelineRangePart0}; volume?: TimelineRangePart3; transform?: {x?: TimelineRangePart5; y?: TimelineRangePart6; rotation?: TimelineRangePart7; scaleX?: TimelineRangePart8; scaleY?: TimelineRangePart9; opacity?: TimelineRangePart10}}>; transitions: Array<{id: TimelineRangePart1; from: TimelineRangePart1; to: TimelineRangePart1; startFrame: TimelineRangePart0; endFrame: TimelineRangePart0; style: TimelineRangePart2}>};

type TimelineFramePart0 = number;
type TimelineFramePart1 = string;
type TimelineFramePart2 = string;
type TimelineFramePart3 = number;
type TimelineFramePart4 = Array<TimelineFramePart1>;
type TimelineFramePart5 = boolean;
export type TimelineFrame = {revision: TimelineFramePart0; sequenceId: TimelineFramePart1; frame: TimelineFramePart0; picture: {state: TimelineFramePart2; layers: Array<{clipId: TimelineFramePart1; type: TimelineFramePart2; lane: TimelineFramePart3; sequenceId: TimelineFramePart1; instances: TimelineFramePart4; paints: TimelineFramePart5; opacity: TimelineFramePart3}>}; audio: {state: TimelineFramePart2; layers: Array<{clipId: TimelineFramePart1; type: TimelineFramePart2; lane: TimelineFramePart3; sequenceId: TimelineFramePart1; instances: TimelineFramePart4; audible: TimelineFramePart5; gain: TimelineFramePart3}>}; transitions: Array<{id: TimelineFramePart1; from: TimelineFramePart1; to: TimelineFramePart1; progress: TimelineFramePart3}>};

type TimelineOccurrencesPart0 = number;
type TimelineOccurrencesPart1 = string;
export type TimelineOccurrences = {revision: TimelineOccurrencesPart0; mediaFileId: TimelineOccurrencesPart1; startUs: TimelineOccurrencesPart0; endUs: TimelineOccurrencesPart0; occurrences: Array<{clipId: TimelineOccurrencesPart1; sequenceId: TimelineOccurrencesPart1; instances: Array<TimelineOccurrencesPart1>; ranges: Array<{startFrame: TimelineOccurrencesPart0; endFrame: TimelineOccurrencesPart0}>}>};

type TimelineChangesPart0 = number;
type TimelineChangesPart1 = {id: TimelineChangesPart2; sequenceId: TimelineChangesPart2; kind: string};
type TimelineChangesPart2 = string;
export type TimelineChanges = {from: TimelineChangesPart0; to: TimelineChangesPart0; changes: {added: Array<TimelineChangesPart1>; removed: Array<TimelineChangesPart1>; changed: Array<TimelineChangesPart1>; ranges: Array<{sequenceId: TimelineChangesPart2; startFrame: TimelineChangesPart0; endFrame: TimelineChangesPart0}>}};

type TimelineFramesPart0 = number;
type TimelineFramesPart1 = string;
type TimelineFramesPart2 = string;
export type TimelineFrames = {status: "drawn"; revision: TimelineFramesPart0; sequenceId: TimelineFramesPart1; frames: Array<{frame: TimelineFramesPart0; file: TimelineFramesPart2}>} | {status: "failed"; frame?: TimelineFramesPart0} | {status: "device_unavailable"; reason: TimelineFramesPart2} | {status: "source_unavailable"; mediaFileIds: Array<TimelineFramesPart1>};

type MediaListPart0 = number;
type MediaListPart1 = {id: MediaListPart2; name: MediaListPart3; folderId: MediaListPart4; favorite?: MediaListPart5; rejected?: MediaListPart7; kind: MediaListPart3; durationUs: number | null; offline?: MediaListPart6; uploadStatus: MediaListPart3};
type MediaListPart2 = string;
type MediaListPart3 = string;
type MediaListPart4 = MediaListPart3 | null;
type MediaListPart5 = MediaListPart6;
type MediaListPart6 = boolean;
type MediaListPart7 = MediaListPart6;
export type MediaList = {revision: MediaListPart0; page: {files: Array<MediaListPart1>; parents: Array<MediaListPart1>; total: MediaListPart0; entries: Array<{kind: MediaListPart3; id: MediaListPart2}>; segments: Array<{id: MediaListPart2; name: MediaListPart3; folderId: MediaListPart4; favorite?: MediaListPart5; rejected?: MediaListPart7; mediaId: MediaListPart2; startUs: MediaListPart0; endUs: MediaListPart0; stale: MediaListPart6}>}; folders: Array<{id: MediaListPart2; name: MediaListPart3; parentId: MediaListPart3 | null}>; collections: Array<{id: MediaListPart2; name: MediaListPart3}>};

type MediaImportPart0 = string;
export type MediaImport = {files: Array<{path: MediaImportPart0; mediaFileId: string} | {path: MediaImportPart0; refused: MediaImportPart0}>};

type MediaTranscriptPart0 = string;
type MediaTranscriptPart1 = number;
export type MediaTranscript = {mediaFileId: string; analysis: MediaTranscriptPart0 | null; truncated: boolean; nextOffset?: MediaTranscriptPart1; utterances: Array<{startUs: MediaTranscriptPart1; endUs: MediaTranscriptPart1; speaker?: MediaTranscriptPart0 | null; text: MediaTranscriptPart0}>};

type MediaMatchesPart0 = number;
type MediaMatchesPart1 = string;
export type MediaMatches = {truncated: boolean; nextOffset?: MediaMatchesPart0; matches: Array<{mediaFileId: string; record: "utterance"; startUs: MediaMatchesPart0; endUs: MediaMatchesPart0; speaker?: MediaMatchesPart1 | null; text: MediaMatchesPart1}>};

type MediaSearchPart0 = string;
type MediaSearchPart1 = number;
export type MediaSearch = {query: MediaSearchPart0; matches: Array<{mediaFileId: string; startUs: MediaSearchPart1 | null; endUs: MediaSearchPart1 | null; text?: MediaSearchPart0}>};

type ExportStartPart0 = string;
export type ExportStart = {revision: number; jobId: string; status: ExportStartPart0; progress: number; outputFileName: ExportStartPart0; errorCode: ExportStartPart0 | null; cancelRequested: boolean};

type ExportStatusPart0 = string;
export type ExportStatus = {revision: number; jobId: string; status: ExportStatusPart0; progress: number; outputFileName: ExportStatusPart0; errorCode: ExportStatusPart0 | null; cancelRequested: boolean; saved: {file: ExportStatusPart0; captions: Array<{format: ExportStatusPart0; file: ExportStatusPart0}>} | null};

type ExportCancelPart0 = string;
export type ExportCancel = {revision: number; jobId: string; status: ExportCancelPart0; progress: number; outputFileName: ExportCancelPart0; errorCode: ExportCancelPart0 | null; cancelRequested: boolean};

export interface Results {
  'projects.list': ProjectsList;
  'projects.choose': ProjectsChoose;
  'projects.create': ProjectsCreate;
  'timeline.read': TimelineRead;
  'timeline.history': TimelineHistory;
  'timeline.schema': TimelineSchema;
  'timeline.write': TimelineWrite;
  'timeline.check': TimelineCheck;
  'timeline.range': TimelineRange;
  'timeline.frame': TimelineFrame;
  'timeline.occurrences': TimelineOccurrences;
  'timeline.changes': TimelineChanges;
  'timeline.frames': TimelineFrames;
  'media.list': MediaList;
  'media.import': MediaImport;
  'media.transcript': MediaTranscript;
  'media.matches': MediaMatches;
  'media.search': MediaSearch;
  'export.start': ExportStart;
  'export.status': ExportStatus;
  'export.cancel': ExportCancel;
}

