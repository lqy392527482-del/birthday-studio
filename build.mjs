import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
const read=p=>readFile(p,'utf8');
let js=(await read('src/studio.js')).replace('__CARD_CSS__',()=>JSON.stringify('@@CSS@@')).replace('__CARD_JS__',()=>JSON.stringify('@@JS@@'));
const css=await read('src/card.css'),cardjs=(await read('src/card.js'))+'\n'+(await read('src/scene.js'))+'\n'+(await read('src/music.js'));
js=js.replace('"@@CSS@@"',()=>JSON.stringify(css)).replace('"@@JS@@"',()=>JSON.stringify(cardjs));
const html=(await read('src/studio.html')).replace('__SCRIPT__',()=>js);
const worker=(await read('src/worker.js')).replace('__STUDIO_HTML__',()=>JSON.stringify(html));
await mkdir('dist/server',{recursive:true});
await writeFile('dist/server/index.js',worker);
await writeFile('dist/index.html',html);
try{
 await mkdir('dist/.openai',{recursive:true});
 await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
}catch(e){
 if(e.code!=='ENOENT')throw e;
}
