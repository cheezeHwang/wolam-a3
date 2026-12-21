// Rebuild the split preview and self-contained offline document.
// Run from any directory: node tools/build.mjs [absolute esbuild/lib/main.js]
// Otherwise install esbuild@0.28.2 in the project and omit the argument.
import {readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const {build}=await import(process.argv[2]?pathToFileURL(path.resolve(process.argv[2])).href:'esbuild');
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFile(path.join(root,p),'utf8');
const write=(p,s)=>writeFile(path.join(root,p),s);
const alias={name:'vendored-three',setup(b){b.onResolve({filter:/^three(?:\/addons\/.*)?$/},({path:p})=>({path:path.join(root,p==='three'?'assets/three.module.min.js':'assets/'+p.slice(6))}));}};
const common={absWorkingDir:root,entryPoints:['main.js'],bundle:true,minify:true,charset:'ascii',legalComments:'eof',plugins:[alias],platform:'browser',target:'es2020'};
const bundle=await build({...common,format:'esm',splitting:true,outdir:'modules',entryNames:'[name]-[hash]',chunkNames:'chunk-[hash]',metafile:true,write:false});
const outputs=bundle.metafile.outputs;
const entry=name=>Object.keys(outputs).find(p=>outputs[p].entryPoint===name+'.js');
const deps=(name,seen=new Set())=>{
  if(seen.has(name))return [];seen.add(name);
  return [name,...outputs[name].imports.filter(i=>i.kind!=='dynamic-import'&&outputs[i.path]).flatMap(i=>deps(i.path,seen))];
};
const main=entry('main'),href=p=>'./'+p;
if(!main||!entry('site')||!entry('interior'))throw Error('Missing split entry');
const sceneManifest=Object.fromEntries(['site','interior'].map(name=>[name,deps(entry(name)).map(href)]));
const template=await read('index.html');
const importmap=/<script type="importmap">[^<]*<\/script>/;
const entryTag='<script type="module" src="./main.js"></script>';
const staticLinks=deps(main).map(p=>`<link rel="modulepreload" href="${href(p)}">`).join('\n');
const preview=template.replace('/* scene preload manifest */ {}',JSON.stringify(sceneManifest)).replace(importmap,'').replace('<link rel="stylesheet" href="./style.css">',staticLinks+'\n<link rel="stylesheet" href="./style.css">').replace(entryTag,`<script type="module" src="${href(main)}"></script>`);
await rm(path.join(root,'modules'),{recursive:true,force:true});await mkdir(path.join(root,'modules'));
for(const f of bundle.outputFiles)await write(path.relative(root,f.path),f.contents);
await write('preview.html',preview);
const dataURI=async(p,mime)=>'data:'+mime+';base64,'+(await readFile(path.join(root,p))).toString('base64');
const assets=await Promise.all([['assets/mark.svg','image/svg+xml'],['assets/aerial.webp','image/webp'],['assets/portrait.webp','image/webp'],['assets/pretendard.woff2','font/woff2']].map(async([p,mime])=>[p,await dataURI(p,mime)]));
const assetMap=Object.fromEntries(assets);
const css=(await read('style.css')).replace('assets/pretendard.woff2',assetMap['assets/pretendard.woff2']);
const offlineBundle=(await build({...common,format:'iife',write:false})).outputFiles[0].text;
if(/<\/script\s*>/i.test(offlineBundle))throw Error('Unescaped closing script in bundle');
let offline=template.replace(importmap,'').replace(/<link rel="preload" href="\.\/assets\/pretendard\.woff2"[^>]*>\n/,'')
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
  .replace(/<a href="wolam-a3.zip" download>.*?<\/a>\n/,'')
  .replace(entryTag,()=>'<script>'+offlineBundle+'</script>');
for(const [p,u] of Object.entries(assetMap))if(!p.endsWith('.woff2'))offline=offline.replaceAll('./'+p,u).replaceAll(p,u);
await write('wolam-a3.html',offline);
console.log('Built',main,sceneManifest,'offline bytes',Buffer.byteLength(offline));
