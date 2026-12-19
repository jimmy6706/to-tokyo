// Two isolated loopback origins exercise the actual Pages → API CORS flow.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createTripServer } from '../server.mjs';

const root = new URL('../',import.meta.url);
const allowed = new Set(['index.html','trip-planner.js','stage2.css','stage2.js','route-map.js','journey-guide.js','sw.js',
  'fx.js','tax-free.js','fx.css','ledger.js','expenses.js','expenses.css',
  'vendor/pretendard/font.css','vendor/pretendard/PretendardVariable.woff2',
  'apple-touch-icon.png','favicon-16.png','favicon-32.png',
  'vouchers/index.html','vouchers/sw.js','vendor/leaflet/leaflet.js','vendor/leaflet/leaflet.css']);
// Simulate a network drop at the origin, even where browser offline emulation
// blocks navigation before the service worker gets a fetch event.
let unavailable = false;
process.stdin.on('data',command=>{
  unavailable = command.toString().trim()==='down';
  console.log(unavailable ? 'down' : 'up');
});
const pages = createServer((req,res)=>{
  if (unavailable) return req.socket.destroy();
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  if (!allowed.has(file)) return res.writeHead(404).end();
  const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.html') ? 'text/html' : 'text/css';
  res.writeHead(200,{'Content-Type':file.endsWith('.woff2') ? 'font/woff2' : file.endsWith('.png') ? 'image/png' : type + '; charset=utf-8'});
  res.end(readFileSync(new URL(file,root)));
});
async function listen(server) {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  return 'http://127.0.0.1:' + server.address().port;
}
const site = await listen(pages);
const roomKey = randomBytes(32).toString('base64url');
const {server,store} = createTripServer({database:':memory:',pagesUrl:site,roomKey});
// Service worker subrequests can bypass browser route interception in WebKit.
// Fail both origins at the server during the offline/reopen test.
const [handle] = server.listeners('request');
server.off('request',handle);
server.on('request',(req,res)=>{
  if (!unavailable || req.method==='OPTIONS') return handle(req,res);
  res.writeHead(503,{'Content-Type':'application/json','Access-Control-Allow-Origin':site});
  res.end(JSON.stringify({error:'offline'}));
});
const api = await listen(server);
const room = site+'/#'+new URLSearchParams({room:roomKey,api});
const member = api+'/#join='+store.issue('member','pilgyu').code;
const viewer = api+'/#read='+store.issue('viewer','','18','tower.18/tower').code;
console.log(JSON.stringify({site,room,member,viewer}));
