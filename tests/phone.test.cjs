'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {gunzipSync} = require('node:zlib');
const {readFileSync} = require('node:fs');
const {EventEmitter} = require('node:events');
const path = require('node:path');
const {preview, adjacent} = require('../tools/phone.cjs');

const nic = {address:'192.168.4.81', netmask:'255.255.255.0'};
test('Wi-Fi clients must share the selected private IPv4 subnet', () => {
  assert(adjacent('192.168.4.92',nic));
  for (const bad of ['192.168.5.5','10.1.2.3','203.0.113.6','::1','::ffff:192.168.4.6','127.0.0.1'])
    assert(!adjacent(bad,nic));
  const example = {address:'172.16.1.146', netmask:'255.255.255.192'};
  assert(adjacent('172.16.1.170',example));
  assert(!adjacent('172.16.1.211',example));
});

test('Only the bundled game is readable, with optional gzip and no directory access', () => {
  const original = readFileSync(path.resolve(__dirname,'..','dist','Muchineko.html'));
  const server = preview(nic,4175);
  function request(url='/',method='GET',encoding='identity',host=nic.address+':4175',remoteAddress=nic.address) {
    const res = new EventEmitter();
    res.writeHead = (status,headers) => Object.assign(res,{status,headers});
    res.end = body => {res.body=body;};
    server.emit('request',{url,method,headers:{host,'accept-encoding':encoding},socket:{remoteAddress}},res);
    return res;
  }
  const game = request('/?seed=42','GET','gzip, deflate',nic.address+':4175','192.168.4.107');
  assert.equal(game.status,200);
  assert.equal(game.headers['Content-Encoding'],'gzip');
  assert.equal(game.headers['Content-Length'],game.body.length);
  assert(gunzipSync(game.body).equals(original));
  assert(request('/index.html').body.equals(original));
  assert.equal(request('/','HEAD').body,undefined);
  for(const file of ['/../.work/','/web/index.html','/tools/phone.cjs','/dist/','/%2e%2e%2fREADME.md','//'])
    assert.equal(request(file).status,404);
  for(const method of ['POST','PUT','DELETE','OPTIONS'])assert.equal(request('/',method).status,405);
  assert.equal(request('/','GET','identity','other.invalid:4175').status,403);
  assert.equal(request('/','GET','identity',nic.address+':4175','192.168.8.22').status,403);
});
