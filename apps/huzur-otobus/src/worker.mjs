const PAGE=__PAGE__, SW=__SW__, ICON_PNG=__ICON_PNG__, ICON_512=__ICON_512__;
const lines=['25A','25Y'];
const stops=['114071','114072'];
const directions={"114071":{"25A":"G","25Y":"D"},"114072":{"25A":"D","25Y":"G"}};
const icon=__ICON_SVG__, MANIFEST=__MANIFEST__;
const wrap=(body,mime)=>new Response(body,{headers:{'content-type':mime,'cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'}});
const json=x=>wrap(JSON.stringify(x),'application/json; charset=utf-8');
const clientOrigins=new Set(['https://kaanusta.dev','https://www.kaanusta.dev','http://localhost:4321','http://127.0.0.1:4321']);
function allowClient(req,res){
 const origin=req.headers.get('Origin');res.headers.set('Vary','Origin');
 if(clientOrigins.has(origin))res.headers.set('Access-Control-Allow-Origin',origin);
 return res;
}
function decode(s){return s.replace(/&#(x[\da-f]+|\d+);/gi,(_,n)=>{const cp=n[0].toLowerCase()==='x'?parseInt(n.slice(1),16):Number(n);return cp<=0x10ffff?String.fromCodePoint(cp):''}).replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').trim().replace(/\s+/g,' ')}
export function destinationLabel(raw){
 const value=raw.split(/\s+[-–—]\s+/).at(-1).trim();
 return /^HAC[Iİ]\s*OSMAN(?:\s+METRO)?$/iu.test(value)?'Hacıosman':value;
}
export function busesForStop(buses,stop){
 return buses.filter(b=>Object.hasOwn(directions[stop]??{},b.line) && b.direction===directions[stop][b.line]);
}
export function parseArrivals(html){
 if(!html.includes('departure-times-header')||!html.includes('content-header'))throw Error('unexpected html');
 const out=[];
 for(const row of html.matchAll(/<span>\s*(25A|25Y)\s*<\/span>\s*<p>([^<]*)<b>([^<]*)<\/b>/gi)){
  const raw=decode(row[3]);const m=raw.match(/\b(\d{1,3})\s*dk\b/i);
  if(!m&&!/\bB\b/.test(raw))continue;
  out.push({line:row[1].toUpperCase(),destination:destinationLabel(decode(row[2])),minutes:/\bB\b/.test(raw)?null:Number(m[1])});
 }
 return out.sort((a,b)=>(a.minutes??999)-(b.minutes??999));
}
export function parseBuses(rows,line,now=Date.now()){
 if(!Array.isArray(rows))throw Error('unexpected GPS response');
 return rows.flatMap(x=>{const lat=Number(x.latitude),lon=Number(x.longitude), stamp=String(x.last_seen||'');
 let seen=Date.parse(stamp.replace(/([+-]\d{2})(\d{2})$/,'$1:$2'));
 // Upstream sometimes labels Istanbul wall time as UTC. Only correct an otherwise future stamp if the corrected sample fits the freshness window.
 const local=seen-10800000;
 if(/(?:Z|\+00:?00)$/.test(stamp)&&seen>now+60000&&local>=now-300000&&local<=now+60000)seen=local;
 return x.route_code===line&&lat>40.9&&lat<41.4&&lon>28.8&&lon<29.4&&seen>=now-300000&&seen<=now+60000?[{lat,lon,line,seen,direction:x.direction_letter}]:[]});
}
const backing=new Map();
async function get(key,action){
 const old=backing.get(key);if(old&&old.until>Date.now())return old.promise;
 const entry={until:Date.now()+25000,promise:Promise.resolve().then(action).catch(e=>{if(backing.get(key)===entry)backing.delete(key);throw e;})}; backing.set(key,entry);return entry.promise;
}
async function checked(url){const r=await fetch(url,{signal:AbortSignal.timeout(8500),headers:{accept:'application/json,text/html;q=0.9'}});if(!r.ok)throw Error('upstream '+r.status);return r}
const arrivals=stop=>get('a'+stop,async()=>parseArrivals(await (await checked('https://iett.istanbul/tr/RouteStation/GetStationInfo?langid=1&dcode='+stop)).text()));
const gps=line=>get('b'+line,async()=>parseBuses(await(await checked('https://iettapi.pcislocked.net/v1/routes/'+line+'/buses')).json(),line));
export default {async fetch(req){
 const u=new URL(req.url);
 if(u.pathname==='/api'&&req.method==='OPTIONS'){
   const res=allowClient(req,new Response(null,{status:204}));
   if(res.headers.has('Access-Control-Allow-Origin'))res.headers.set('Access-Control-Allow-Methods','GET, OPTIONS');
   return res;
 }
 if(req.method!=='GET')return new Response('Method not allowed',{status:405});
 if(u.pathname==='/')return wrap(PAGE,'text/html; charset=utf-8');
 if(u.pathname==='/sw.js')return wrap(SW,'text/javascript; charset=utf-8');
 if(u.pathname==='/ikon.png')return wrap(Uint8Array.from(atob(ICON_PNG),c=>c.charCodeAt(0)),'image/png');
 if(u.pathname==='/ikon-512.png')return wrap(Uint8Array.from(atob(ICON_512),c=>c.charCodeAt(0)),'image/png');
 if(u.pathname==='/ikon.svg')return wrap(icon,'image/svg+xml');
 if(u.pathname==='/manifest.webmanifest')return wrap(MANIFEST,'application/manifest+json');
 if(u.pathname!=='/api')return new Response('Bulunamadı',{status:404});
 const stop=u.searchParams.get('durak')||stops[0];if(!stops.includes(stop))return allowClient(req,new Response('Bilinmeyen durak',{status:400}));
 const [a,...b]=await Promise.allSettled([arrivals(stop),...lines.map(gps)]);
 return allowClient(req,json({checkedAt:Date.now(),arrivals:a.status==='fulfilled'?a.value:null,buses:b.some(x=>x.status==='fulfilled')?busesForStop(b.flatMap(x=>x.status==='fulfilled'?x.value:[]),stop):null,missingLines:lines.filter((_,i)=>b[i].status==='rejected')}));
}};
