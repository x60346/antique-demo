import {mkdir,readFile,writeFile,cp,rm} from 'node:fs/promises';
// Version all imports together (including relative module dependencies) to
// prevent a cached old game.js/data.js from mixing with a new app.js.
const version=JSON.parse(await readFile('package.json','utf8')).version;
const assets='assets-'+version;
await rm('dist',{recursive:true,force:true});
await mkdir('dist',{recursive:true});
const html=(await readFile('index.html','utf8')).replaceAll('./src/','./'+assets+'/');
await writeFile('dist/index.html',html);
await cp('src','dist/'+assets,{recursive:true});
