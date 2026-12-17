// Compile-time examples for package consumers. This file never opens the app.
import {Cassette, type EditRequest} from '@cassette/sdk';

const app = await Cassette.connect();
const project = await app.projects.choose({permissions: ['timeline.write']});
const {revision} = await project.timeline.read();
const batch = project.timeline.edit({revision});
const gap = batch.addGap({durationFrames: 90});
const tail = batch.split({clip: gap, atFrame: 30});
batch.addText({text: '你好 🌄', durationFrames: 30, position: {anchor: tail, offsetFrames: 0, lane: 1}});
const request: EditRequest = batch.request();
const result = await project.timeline.write(request, {writeId: batch.writeId});
await project.export.start({revision: result.revision});
for await (const {page} of project.media.pages()) page.files.map(file => file.id);
for (const item of (await project.media.import(['/tmp/intro.mov'])).files) {
  if ('refused' in item) item.refused.toUpperCase();
  else await project.timeline.occurrences(item.mediaFileId);
}
// @ts-expect-error A split needs an absolute frame.
batch.split({clip: gap});
// @ts-expect-error A program cannot grant itself Agent execution.
await app.projects.choose({permissions: ['agent.run']});
// @ts-expect-error A project has no package path.
project.folder;
// @ts-expect-error An edit requires a supported action.
batch.add({action: 'unknown'});
