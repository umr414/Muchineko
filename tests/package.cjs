// Verify packaged entry names and bytes, including fonts and the nested art folder.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const JSZip=require('jszip');
const sharp=require('sharp');
const paper=require('../web/palette.js').channels(1);
const root=path.resolve(__dirname,'..');
const file=name=>fs.readFileSync(path.join(root,name));
async function main(){
  const files=fs.readdirSync(path.join(root,'web'),{recursive:true,withFileTypes:true})
    .filter(entry=>entry.isFile()&&!entry.name.startsWith('.'))
    .map(entry=>path.relative(path.join(root,'web'),path.join(entry.parentPath||entry.path,entry.name)).split(path.sep).join('/')).sort();
  const cached=JSON.parse(file('web/sw.js').toString().match(/const FILES = (\[[\s\S]*?\]);/)[1]);
  assert.deepEqual(cached.sort(),files.filter(f=>f!=='sw.js'));
  const archives=[['Muchineko-Web.zip','']];
  if(!process.argv.includes('--web'))archives.push(['Muchineko.apk','assets/']);
  for(const [archive,prefix] of archives){
    const zip=await JSZip.loadAsync(file('dist/'+archive),{checkCRC32:true});
    for(const f of files) {
      const key=prefix+f;
      const entry=zip.file(key);
      assert(entry,'Missing '+key);
      const bytes=await entry.async('nodebuffer');
      assert(bytes.equals(file('web/'+f)),'Stale '+key);
    }
    console.log(archive+' matches all '+files.length+' web files.');
  }
  const html=file('dist/Muchineko.html').toString();
  assert(!html.includes('serviceWorker.register'));
  for(const f of files.filter(f=>/\.(woff2|webp|mp3)$/.test(f))){
    assert(html.includes(file('web/'+f).toString('base64')),'Missing embedded '+f);
  }
  console.log('The offline HTML contains all fonts, art and audio. Service worker file list is complete.');
  const art=files.filter(f=>f.endsWith('.webp'));
  for(const f of art){
    const pixels=await sharp(file('web/'+f)).ensureAlpha().raw().toBuffer();
    let white=0,abovePaper=0;
    for(let i=0;i<pixels.length;i+=4){
      if(pixels[i+3]<128)continue;
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
      if(r>paper[0]||g>paper[1]||b>paper[2])abovePaper++;
      if(r===255&&g===255&&b===255&&pixels[i+3]===255)white++;
    }
    if(f.startsWith('art/neko-'))assert(white>50000,'Missing bright white coat on '+f);
    else assert.equal(abovePaper,0,'Scenery should stay below the cat’s white. '+f);
  }
  console.log('Verified the coat and background brightness limits across '+art.length+' textures.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
