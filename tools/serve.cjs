// A dependency-free loopback server for development and offline-cache tests.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root=path.resolve(__dirname,'../web');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8',
  '.mp3':'audio/mpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.webmanifest':'application/manifest+json'};
function createServer() {
  return http.createServer((request,response)=>{
    const fail=code=>{ response.writeHead(code); response.end(); };
    if (request.method!=='GET' && request.method!=='HEAD') return fail(405);
    let url;
    try { url=decodeURIComponent(new URL(request.url,'http://localhost').pathname); }
    catch (_) {return fail(400);}
    if(url==='/') url='/index.html';
    const file=path.resolve(root,'.'+url);
    if(!file.startsWith(root+path.sep)||!mime[path.extname(file)]||file.includes('\0')) return fail(404);
    fs.readFile(file,(error,content)=>{
      if (error) return fail(404);
      response.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
      response.end(request.method==='HEAD'?undefined:content);
    });
  });
}
if (require.main===module) {
  const server=createServer();
  server.listen(Number(process.env.PORT || 4173),'127.0.0.1',()=>{
    console.log('Muchineko is running at http://127.0.0.1:'+server.address().port+'/');
  });
}
module.exports=createServer;
