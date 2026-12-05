import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const [worker,html,sw,png,svg,manifest,png512]=await Promise.all(
 ['worker.mjs','page.html','sw.js','icon.png','icon.svg','manifest.webmanifest','icon-512.png'].map(p=>readFile(resolve(root,'src',p),p.endsWith('.png')?undefined:'utf8')));
const mode=process.argv[2];
if(mode==='--pages'){
 const output=process.argv[3];
 if(!output)throw Error('Usage: node build.mjs --pages <output directory>');
 const out=resolve(output);
 await mkdir(out,{recursive:true});
 await Promise.all(Object.entries({'index.html':html,'sw.js':sw,'ikon.png':png,'ikon-512.png':png512,'ikon.svg':svg,'manifest.webmanifest':manifest}).map(([filename,data])=>writeFile(resolve(out,filename),data)));
}else{
 if(mode)throw Error('Unknown argument: '+mode);
 const out=resolve(root,'dist/server');await mkdir(out,{recursive:true});
 const parts={__PAGE__:html,__SW__:sw,__ICON_PNG__:png.toString('base64'),__ICON_512__:png512.toString('base64'),__ICON_SVG__:svg,__MANIFEST__:manifest};
 await writeFile(resolve(out,'index.js'),worker.replace(/__PAGE__|__SW__|__ICON_PNG__|__ICON_512__|__ICON_SVG__|__MANIFEST__/g,key=>JSON.stringify(parts[key])));
}
