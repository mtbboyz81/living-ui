// Offline design review. Keep the simulator separate from Home Assistant.
import { readFileSync, writeFileSync } from 'node:fs';
import { validate, designSchema } from '../../src/model.mjs';
const read = path => readFileSync(new URL(path, import.meta.url));
const design = JSON.parse(read('../../design.json'));
const errors = validate(designSchema, design);
if (errors.length) throw Error(errors.join('\n'));
const artwork = {};
for (const name of ['graphite-off','graphite-heat','graphite-vent']) {
  artwork[name] = 'data:image/webp;base64,' + read('art/' + name + '.webp').toString('base64');
}
// Both scripts run inline, including when opening the file directly from Finder.
const renderer = read('../../living-ui.js').toString().replace(/^export /gm, '');
const html = read('preview.template').toString()
  .replace('/* living-ui */', () => renderer)
  .replace('/* assets */', () => 'const art = {...seatArt,...' + JSON.stringify(artwork) + '};')
  .replace('/* theme */', () => 'const theme = ' + JSON.stringify(design.theme).replaceAll('<','\\u003c') + ';');
writeFileSync(process.argv[2] || new URL('preview.html', import.meta.url), html);
