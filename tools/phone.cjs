// Opt-in Wi-Fi playtest. The desktop server stays on loopback.
// Expose only the single bundled web game on one private IPv4 interface.
'use strict';
const http = require('node:http');
const os = require('node:os');
const net = require('node:net');
const path = require('node:path');
const fs = require('node:fs');
const {gzipSync} = require('node:zlib');
const game = path.resolve(__dirname, '../dist/Muchineko.html');
const numeric = ip => ip.split('.').reduce((v, n) => (v << 8) | Number(n), 0) >>> 0;
function privateAddress(ip) {
  if (!net.isIPv4(ip)) return false;
  const [a,b] = ip.split('.').map(Number);
  return a===10 || (a===172 && b>=16 && b<=31) || (a===192 && b===168);
}
function interfaces() {
  return Object.values(os.networkInterfaces()).flat().filter(n =>
    n && !n.internal && n.family==='IPv4' && privateAddress(n.address) && net.isIPv4(n.netmask));
}
function adjacent(ip, nic) {
  return privateAddress(ip) &&
    ((numeric(ip) ^ numeric(nic.address)) & numeric(nic.netmask)) === 0;
}
function preview(nic, port) {
  const host = nic.address + ':' + port;
  let modified, raw, zipped;
  function refresh() {
    const stamp = fs.statSync(game).mtimeMs;
    if (stamp === modified) return;
    const bytes = fs.readFileSync(game);
    const gzip = gzipSync(bytes, {level:3});
    modified = stamp;
    raw = bytes;
    zipped = gzip;
  }
  refresh();
  return http.createServer((req, res) => {
    const end = status => { res.writeHead(status); res.end(); };
    if (!adjacent(req.socket.remoteAddress, nic) || req.headers.host !== host) return end(403);
    if (req.method !== 'GET' && req.method !== 'HEAD') return end(405);
    const pathname = req.url.split('?')[0];
    if (pathname !== '/' && pathname !== '/index.html') return end(404);
    try { refresh(); } catch (_) { return end(503); }
    const compress = /\bgzip\b/i.test(req.headers['accept-encoding'] || '');
    const body = compress ? zipped : raw;
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': body.length,
      'Vary': 'Accept-Encoding',
      ...(compress ? {'Content-Encoding':'gzip'} : {}),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer'
    });
    if (req.method==='GET' && req.socket.remoteAddress !== nic.address) {
      res.once('finish', () => console.log('Game sent to a Wi-Fi client.'));
    }
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}
if (require.main===module) {
  const all = interfaces();
  const addr = process.argv[2] || (all.length===1 ? all[0].address : '');
  const nic = all.find(n => n.address===addr);
  if (!nic) throw Error('Choose a private Wi-Fi IPv4 address. Available: '+all.map(n => n.address).join(', '));
  const port = 4175;
  const server = preview(nic,port);
  server.listen(port,addr,() => {
    console.log('Muchineko Wi-Fi preview: http://'+addr+':'+port+'/');
    console.log('Only the bundled game is served. Ctrl+C stops this preview.');
  });
}
module.exports = {interfaces, adjacent, preview};
