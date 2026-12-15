import {readFileSync} from 'node:fs';

// One virtual module for the development server and the self-contained bundles.
const encode = (name, type) => 'data:image/'+type+';base64,' +
  readFileSync(new URL('../examples/graphite/'+name, import.meta.url)).toString('base64');
const art = {floor:encode('floor.svg','svg+xml')};
for(const key of ['bench','plan-off','plan-heat','plan-vent','dial-off','dial-heat','dial-vent']) {
  art[key]=encode('art/'+key+'.webp','webp');
}
export const artModule = 'const seatArt = '+JSON.stringify(art)+';\n';
