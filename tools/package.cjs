'use strict';
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const JSZip=require('jszip');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file));
const write=(file,data)=>fs.writeFileSync(path.join(root,file),data);
const text=file=>read(file).toString('utf8');
const dataUri=(file,mime)=>'data:'+mime+';base64,'+read(file).toString('base64');
function files(dir) {
  return fs.readdirSync(path.join(root,dir),{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))
    .filter(f=>!f.name.startsWith('.') && f.name!=='xcuserdata' && f.name!=='DerivedData' && f.name!=='build')
    .flatMap(f=>f.isDirectory()?files(dir+'/'+f.name):[dir+'/'+f.name]);
}
function revision() {
  const hash=crypto.createHash('sha256');
  const sw=text('web/sw.js');
  const manifest=files('web').filter(f=>f!=='web/sw.js').map(f=>f.slice(4));
  const blank=sw.replace(/const FILES = \[[\s\S]*?\];/,'const FILES = '+JSON.stringify(manifest,null,2)+';')
    .replace(/const REVISION = '[^']+';/,"const REVISION = '';");
  hash.update(blank);
  for(const f of files('web')) if (f!=='web/sw.js') hash.update(f).update(read(f));
  const version=hash.digest('hex').slice(0,16);
  const next=blank.replace("const REVISION = '';","const REVISION = '"+version+"';");
  if (next!==sw) write('web/sw.js',next);
  console.log('Web cache revision '+version);
}
function standalone() {
  const css=text('web/style.css').replace(/url\((fonts\/[^)]+\.woff2)\)/g,
    (_,file)=>'url('+dataUri('web/'+file,'font/woff2')+')');
  const licenses=files('web/fonts').filter(file=>file.endsWith('.txt')).map(text).join('\n\n');
  const images=Object.fromEntries(files('web/art').filter(f=>f.endsWith('.webp'))
    .map(f=>[path.basename(f,'.webp'),dataUri(f,'image/webp')]));
  const audio=Object.fromEntries(files('web/audio').filter(f=>f.endsWith('.mp3'))
    .map(f=>[path.basename(f),dataUri(f,'audio/mpeg')]));
  const html=text('web/index.html')
    .replace(/  <script>[\s\S]*?<\/script>\s*/,'')
    .replace('href="icons/180.png"','href="'+dataUri('web/icons/180.png','image/png')+'"')
    .replace('href="icons/192.png"','href="'+dataUri('web/icons/192.png','image/png')+'"')
    .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+css+'\n</style>')
    .replace(/<script src="([\w.-]+)"><\/script>/g,(_,file)=>{
      let js=text('web/'+file);
      if(file==='sprites.js')js='window.muchiFiles='+JSON.stringify(images)+';\n'+js;
      if(file==='mix.js')js='window.muchiAudio='+JSON.stringify(audio)+';\n'+js;
      if(file==='main.js') js=js.replace(/  if \(!native && 'serviceWorker'[\s\S]*?\n  }/,'');
      return '<script>\n'+js+'\n</script>';
    }).replace('</body>',()=>'<script type="text/plain" id="font-licenses">\n'+licenses+'\n</script>\n</body>');
  if (html.includes('serviceWorker.register') || html.includes('manifest.webmanifest') || /<script src=/.test(html))
    throw Error('Standalone game still has external dependencies.');
  write('dist/Muchineko.html',html);
}
async function pack(name,entries) {
  const zip=new JSZip();
  for(const [file,archiveName] of entries) zip.file(archiveName,read(file));
  const bytes=await zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:9}});
  const check=await JSZip.loadAsync(bytes,{checkCRC32:true});
  if(Object.values(check.files).filter(f=>!f.dir).length!==entries.length) throw Error('Archive is incomplete');
  write('dist/'+name,bytes);
  console.log(name+' ('+entries.length+' files, '+bytes.length+' bytes)');
}
async function main() {
  fs.mkdirSync(path.join(root,'dist'),{recursive:true});
  revision();
  standalone();
  await pack('Muchineko-Web.zip',files('web').map(f=>[f,f.slice(4)]));
  if (process.argv.includes('--ios')) await pack('Muchineko-iOS.zip',[...files('ios'),...files('web')].map(f=>[f,'Muchineko/'+f]));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
