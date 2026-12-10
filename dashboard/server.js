import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { normalizeDataset } from '../src/pipeline.js';

const root = process.cwd();
const port = Number(process.env.PORT ?? 4173);
const files = new Map([['/', 'dashboard/index.html'], ['/index.html', 'dashboard/index.html'], ['/app.js', 'dashboard/app.js'], ['/style.css', 'dashboard/style.css'], ['/source-audit', 'docs/source-audit.md']]);
const types = new Map([['.html','text/html; charset=utf-8'],['.css','text/css; charset=utf-8'],['.js','text/javascript; charset=utf-8'],['.json','application/json; charset=utf-8'],['.md','text/plain; charset=utf-8']]);

export function createDashboardServer({ host = '127.0.0.1', port: listenPort = port } = {}) {
  return createServer(async (req, res) => {
    const headers = {'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",'Cache-Control':'no-store'};
    try {
      const pathname = new URL(req.url ?? '/', 'http://127.0.0.1').pathname;
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405,{...headers,Allow:'GET, HEAD','Content-Type':'text/plain; charset=utf-8'});res.end('Method not allowed');return; }
      if (pathname === '/api/deals') {
        const {deals,generatedAt,source}=await loadDealData();const body=JSON.stringify({deals,generatedAt,source});
        res.writeHead(200,{...headers,'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(body)});res.end(req.method==='HEAD'?undefined:body);return;
      }
      const relativePath=files.get(pathname);if(!relativePath){res.writeHead(404,{...headers,'Content-Type':'text/plain; charset=utf-8'});res.end('Not found');return;}
      const filePath=resolve(root,relativePath),body=await readFile(filePath);res.writeHead(200,{...headers,'Content-Type':types.get(extname(filePath))??'application/octet-stream','Content-Length':body.length});res.end(req.method==='HEAD'?undefined:body);
    } catch {const body='Local dashboard error';res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:body);}
  }).listen(listenPort,host,()=>console.log(`DealRadar local dashboard: http://${host}:${listenPort}`));
}
async function loadDealData(){
  const watchlists=JSON.parse(await readFile(resolve(root,'data/watchlists.json'),'utf8'));
  for(const[filename,source]of[['data/deals.json','local'],['data/sample-deals.json','sample']]){
    try{
      const parsed=JSON.parse(await readFile(resolve(root,filename),'utf8'));
      if(!Array.isArray(parsed)||!parsed.length)continue;
      const deals=normalizeDataset(parsed,watchlists);
      return{deals,generatedAt:await loadGeneratedAt(filename,parsed),source};
    }catch{/* Try the included sample file if the main dataset is unavailable. */}
  }
  throw new Error('No usable deal data');
}
async function loadGeneratedAt(filename,deals){if(filename==='data/deals.json'){try{const summary=JSON.parse(await readFile(resolve(root,'data/summary.json'),'utf8'));if(summary.generatedAt)return summary.generatedAt;}catch{/* Use the latest deal date when no summary exists. */}}return deals.reduce((latest,deal)=>{const value=Date.parse(deal.postedAt??'');return Number.isFinite(value)&&(!latest||value>latest.value)?{value,text:deal.postedAt}:latest;},null)?.text??null;}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)createDashboardServer();
