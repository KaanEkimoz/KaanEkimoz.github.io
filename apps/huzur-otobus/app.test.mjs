import {test} from 'node:test';import {strict as assert} from 'node:assert';import app,{parseArrivals,parseBuses} from './dist/server/index.js';
test('estimates sorted, B is never treated as live minutes',()=>{assert.deepEqual(parseArrivals('departure-times-header content-header <span>25A</span><p>HACI<b>(20:00) 12 dk</b></p><span>25Y</span><p>Yeni Uyum<b>(19:54) 6 dk</b></p><span>25Y</span><p>Yeni Uyum<b>(20:02) B 15 dk</b></p>').map(x=>x.minutes),[6,12,null]);assert.throws(()=>parseArrivals('error'))});
test('GPS removes stale vehicles and omits plate numbers',()=>{const now=Date.parse('2026-12-04T17:00:00Z'),r={route_code:'25Y',latitude:41.13,longitude:29.04,last_seen:'2026-12-04T16:59:11.000+0000',plate:'NOT SHARED'};const vehicles=parseBuses([r,{...r,last_seen:'2026-12-04T16:49:00Z'}, {...r,route_code:'25A'}],'25Y',now);assert.equal(vehicles.length,1);assert.equal(vehicles[0].plate,undefined)});
test('mobile page and stop allowlist',async()=>{const request=pathname=>new Request('https://service.test'+pathname);const page=await (await app.fetch(request('/'))).text();assert.match(page,/Durağa kaç dakikada yürüyorsun\?/);assert.doesNotMatch(page,/Dışarı çıkacağım|id="go"/);assert.equal((await app.fetch(request('/api?durak=999999'))).status,400);assert.equal((await (await app.fetch(request('/manifest.webmanifest'))).json()).display,'standalone')});

test('known upstream Istanbul timezone mismatch is normalized only when fresh',()=>{const now=Date.parse('2026-12-04T17:00:00Z'),v={route_code:'25Y',latitude:41.13,longitude:29.04,last_seen:'2026-12-04T19:59:11.000+0000'};assert.equal(parseBuses([v],'25Y',now)[0].seen,Date.parse('2026-12-04T16:59:11Z'));assert.equal(parseBuses([{...v,last_seen:'2026-12-04T19:30:00Z'}],'25Y',now).length,0)});
test('serves notification worker, colored PNG and the requested navigation',async()=>{const q=async p=>app.fetch(new Request('https://service.test'+p));const sw=await q('/sw.js');assert.match(sw.headers.get('content-type'),/javascript/);assert.match(await sw.text(),/notificationclick/);const icon=await q('/ikon.png');assert.equal(icon.headers.get('content-type'),'image/png');assert.deepEqual([...new Uint8Array(await icon.arrayBuffer()).slice(0,4)],[137,80,78,71]);const html=await(await q('/')).text();assert.match(html,/<h2 id="dirTitle" class="dir-label">Yön<\/h2>/);assert.match(html,/<header[^]*id="install"[^]*id="themeToggle"[^]*id="share"[^]*<\/header>/);assert.match(html,/En geç çıkış/);assert.doesNotMatch(html,/Yurttan Çıkman Gereken Saat|B · belirsiz/);assert.match(html,/POLL_MS=30000/);assert.doesNotMatch(html,/tile.openstreetmap|cartocdn/);});
test('departure alert is opt-in, fires once in the five-minute window, and uses active worker',async()=>{
 const {runInNewContext}=await import('node:vm');const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const code=html.slice(html.indexOf('async function maybeNotify('),html.indexOf("$('#notify').onclick"));
 const notifications=[],status={};const sandbox={alertEnabled:false,alertSent:false,Notification:{permission:'granted'},NOTIFY_WINDOW:300000,active:true,activeExit:{departAt:1,line:'25A'},exitTime:{format:()=> '20:15'},atClock:()=>'20.15’te',registration:Promise.resolve({active:true,showNotification:async(...args)=>notifications.push(args)}),selected:'114071',URL,document:{baseURI:'https://kaanusta.dev/otobus/'},$:()=>status};
 runInNewContext(code,sandbox);await sandbox.maybeNotify(200000);assert.equal(notifications.length,0);sandbox.alertEnabled=true;await sandbox.maybeNotify(300001);assert.equal(notifications.length,0);await sandbox.maybeNotify(300000);await sandbox.maybeNotify(100000);assert.equal(notifications.length,1);assert.match(notifications[0][1].body,/25A/);assert.equal(notifications[0][1].data.stop,'114071');
});
test('departure subtracts walking time only, with no extra buffer',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const sandbox={};runInNewContext(html.slice(html.indexOf('function chooseExit('),html.indexOf('function tip()')),sandbox);
 const base=Date.parse('2026-12-04T17:00:00Z');
 const departure=sandbox.chooseExit([{line:'25A',minutes:3},{line:'25Y',minutes:10}],base,base,4);
 assert.equal(departure.line,'25Y');assert.equal(departure.departAt,Date.parse('2026-12-04T17:06:00Z'));
 assert.equal(sandbox.chooseExit([{line:'25A',minutes:4}],base,base,4).departAt,base);
 assert.doesNotMatch(html,/2 dakika pay/);
});
test('map keeps only verified direction codes for each line and stop side',async()=>{
 const {busesForStop,destinationLabel}=await import('./dist/server/index.js');
 const pins=[{line:'25A',direction:'G'},{line:'25A',direction:'D'},{line:'25Y',direction:'G'},{line:'25Y',direction:'D'},{line:'25Y'}];
 assert.deepEqual(busesForStop(pins,'114071'),[pins[0],pins[3]]);
 assert.deepEqual(busesForStop(pins,'114072'),[pins[1],pins[2]]);
 assert.equal(destinationLabel('YENİ UYUM - HACIOSMAN METRO'),'Hacıosman');
 assert.equal(destinationLabel('HACIOSMAN METRO - YENİ UYUM'),'YENİ UYUM');
});
test('walking preference survives page reload and can be cleared',async()=>{
 const {runInNewContext}=await import('node:vm');const html=await (await app.fetch(new Request('https://service.test/'))).text();const data=new Map();
 const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const helpers=html.slice(html.indexOf('function getPref('),html.indexOf('const walk='));
 const first={localStorage};runInNewContext(helpers,first);assert(first.savePref('7'));
 const reload={localStorage};runInNewContext(helpers,reload);assert.equal(reload.getPref(),'7');assert(reload.savePref(''));assert.equal(first.getPref(),'');
 assert.match(html,/>Sarıyer M\.<\/button>/);assert.match(html,/<footer>[\s\S]*Tarabya Diyanet Gençlik Merkezi<\/span>/);assert.match(html,/<h1 class="brand">Huzur Mahallesi<\/h1>/);
});
test('theme toggle persists light and dark independently from the walking preference',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const boot=html.match(/<script id="themeBoot">([\s\S]*?)<\/script>/)[1];
 const ui=html.slice(html.indexOf('const themeToggle='),html.indexOf('const syncBar=')).replace(/^const PUBLIC_APP=.*$/m,'');
 const data=new Map([['huzur-walk','7']]);const localStorage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};let systemDark=false;const matchMedia=()=>({matches:systemDark});
 const create=()=>{const attrs={},label={},meta={};const button={setAttribute:(k,v)=>attrs[k]=v,querySelector:()=>label};const document={documentElement:{dataset:{}},querySelector:selector=>selector==='#themeToggle'?button:meta};return {document,attrs,button,meta,localStorage,matchMedia}};
 systemDark=true;const phone=create();runInNewContext(boot,phone);assert.equal(phone.document.documentElement.dataset.theme,undefined,'the phone or browser setting does not pick the theme');assert.notEqual(phone.meta.content,'#000000');assert.match(html,/<meta name="color-scheme" content="only light">/);assert.doesNotMatch(html,/prefers-color-scheme/);systemDark=false;
 const first=create();runInNewContext(boot+'\n'+ui,first);assert.equal(first.document.documentElement.dataset.theme,'light');first.button.onclick({target:{closest:()=>({dataset:{mode:'dark'}})}});assert.equal(data.get('huzur-theme'),'dark');
 systemDark=false;const reload=create();runInNewContext(boot+'\n'+ui,reload);assert.equal(reload.attrs['aria-pressed'],'true','a saved choice beats the phone setting');assert.equal(reload.meta.content,'#000000');reload.button.onclick({target:{closest:()=>({dataset:{mode:'light'}})}});assert.equal(data.get('huzur-theme'),'light');assert.doesNotMatch(html,/#101916|#f4f7f5/);assert.equal(data.get('huzur-walk'),'7');
});
test('API allows the portfolio origin and does not allow unrelated origins',async()=>{
 const request=(origin,method='GET')=>new Request('https://service.test/api?durak=bad',{method,headers:{Origin:origin}});
 const res=await app.fetch(request('https://kaanusta.dev'));
 assert.equal(res.status,400);assert.equal(res.headers.get('Access-Control-Allow-Origin'),'https://kaanusta.dev');
 assert.equal(res.headers.get('Vary'),'Origin');
 const denied=await app.fetch(request('https://unrelated.invalid'));
 assert.equal(denied.headers.get('Access-Control-Allow-Origin'),null);
 const opt=await app.fetch(request('https://kaanusta.dev','OPTIONS'));
 assert.equal(opt.status,204);assert.match(opt.headers.get('Access-Control-Allow-Methods'),/GET/);
});
test('portfolio assets and notification navigation work beneath /otobus/',async()=>{
 const get=path=>app.fetch(new Request('https://service.test'+path));
 const html=await(await get('/')).text(),sw=await(await get('/sw.js')).text();
 assert.match(html,/href="\.\/manifest\.webmanifest"/);assert.match(html,/register\('\.\/sw\.js'\)/);
 assert.match(html,/https:\/\/kaanusta\.dev\/otobus\//);assert.match(sw,/self\.registration\.scope/);
 const manifest=await(await get('/manifest.webmanifest')).json();
 assert.equal(new URL(manifest.start_url,'https://kaanusta.dev/otobus/manifest.webmanifest').href,'https://kaanusta.dev/otobus/');
});
test('Sarıyer side adds planned Hacıosman departures by day type, without doubling live buses',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const sandbox={Intl};const plain=x=>JSON.parse(JSON.stringify(x));runInNewContext(html.slice(html.indexOf("const PLAN_STOP="),html.indexOf('async function loadPlan(')).replace(/^const |^let /gm,'var '),sandbox);
 sandbox.plan={'25A':{H:['22:20','23:00'],C:['22:30'],P:[]},'25Y':{H:['23:50'],C:[],P:[]}};
 const fri=Date.parse('2026-12-04T19:55:00Z'); // Friday 22:55 in Istanbul
 assert.deepEqual(plain(sandbox.plannedFor('114072',fri,[]).map(x=>[x.line,x.minutes,x.planned])),[['25A',9,'23.00'],['25Y',59,'23.50']]);
 assert.deepEqual(plain(sandbox.plannedFor('114072',fri,[{line:'25A',minutes:7}]).map(x=>x.line)),['25Y']);
 assert.equal(sandbox.plannedFor('114071',fri,[]).length,0);
 const sat=Date.parse('2026-12-05T19:20:00Z'); // Saturday 22:20
 assert.deepEqual(plain(sandbox.plannedFor('114072',sat,[]).map(x=>[x.line,x.minutes])),[['25A',14]]);
 assert.match(html,/for\(let i=1;i<=15;i\+\+\)/);
});
test('measured travel times replace İETT minutes only for matching, fresh rows, and lengthen planned rides',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const sandbox={Intl};const plain=x=>JSON.parse(JSON.stringify(x));
 runInNewContext(html.slice(html.indexOf("const PLAN_STOP="),html.indexOf('async function loadPlan(')).replace(/^const |^let /gm,'var '),sandbox);
 runInNewContext(html.slice(html.indexOf('function measured('),html.indexOf('function render(){')),sandbox);
 const now=Date.parse('2026-12-04T19:55:00Z');
 const live=[{line:'25A',bus:'O-1209',minutes:3,destination:'Sarıyer'},{line:'25Y',bus:'O-1500',minutes:8,destination:'Yeni Uyum'},{line:'25A',bus:null,minutes:null,destination:'Sarıyer'},{line:'25A',bus:'O-1300',minutes:20,destination:'Sarıyer'}];
 const learned={checkedAt:now-30000,arrivals:[{line:'25A',bus:'O-1209',est:10,from:'plan'},{line:'25Y',bus:'O-1501',est:15,from:'gps'},{line:'25Y',bus:'O-1300',est:5,from:'gps'}],plan:{'25A':{min:6,n:9}}};
 assert.deepEqual(plain(sandbox.measured(live,learned,now).map(r=>[r.line,r.minutes,r.iett??null])),[['25A',10,3],['25Y',8,null],['25A',null,null],['25A',20,null]],'only the same bus of the same line is replaced');
 assert.deepEqual(plain(sandbox.measured(live,{...learned,checkedAt:now-200000},now)),plain(live),'stale recorder answer is ignored');
 assert.deepEqual(plain(sandbox.measured(live,{...learned,checkedAt:now-120000},now).map(r=>r.minutes)),[8,8,null,20],'a 2-minute-old answer counts those minutes off');
 assert.deepEqual(plain(sandbox.measured(live,null,now)),plain(live));
 assert.deepEqual(plain(sandbox.rideTimes(learned)),{'25A':6});
 sandbox.plan={'25A':{H:['23:00'],C:[],P:[]},'25Y':{H:['23:50'],C:[],P:[]}};
 assert.deepEqual(plain(sandbox.plannedFor('114072',now,[],sandbox.rideTimes(learned)).map(x=>[x.line,x.minutes])),[['25A',11],['25Y',59]]);
 assert.match(html,/LEARN_URL='https:\/\/huzur-otobus-olcum\.kaanekimoz\.workers\.dev\/tahmin'/);
});
test('status shows how fresh the data is',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const sandbox={Date};runInNewContext(html.slice(html.indexOf('function since('),html.indexOf('function showStatus(')),sandbox);
 const now=Date.now();
 assert.equal(sandbox.since(now-5000),'Az önce');assert.equal(sandbox.since(now-40000),'40 sn önce');assert.equal(sandbox.since(now-130000),'2 dk önce');
 assert.match(html,/Date\.now\(\)-current\.receivedAt<120000\)\{current\.offline=true\}/,'keeps the last data for two minutes when offline');
 assert.match(html,/if\(next\.departAt!==lastDepart\)\{lastDepart=next\.departAt;alertSent=false\}/,'a new bus gets its own reminder');
});
test('exit times take the Turkish suffix the clock is read with',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const sandbox={Intl};runInNewContext("var exitTime=new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});"+html.slice(html.indexOf('function atClock('),html.indexOf('// Minutes since the data arrived')),sandbox);
 const at=hm=>Date.parse('2026-12-04T'+hm+':00+03:00');
 assert.deepEqual(['02:01','03:03','10:40','08:06','09:00','00:00','13:30','07:20'].map(x=>sandbox.atClock(at(x))),['02.01’de','03.03’te','10.40’ta','08.06’da','09.00’da','00.00’da','13.30’da','07.20’de']);
});
test('manifest has the 512px icon Chrome needs to install, served by both builds',async()=>{
 const get=path=>app.fetch(new Request('https://service.test'+path));
 const manifest=await(await get('/manifest.webmanifest')).json();
 assert(manifest.icons.some(i=>i.src==='./ikon-512.png'&&i.sizes==='512x512'));
 const png=await get('/ikon-512.png');assert.equal(png.headers.get('content-type'),'image/png');assert.deepEqual([...new Uint8Array(await png.arrayBuffer()).slice(0,4)],[137,80,78,71]);
});
test('live data comes straight from iett-middle, for both directions',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 assert.doesNotMatch(html,/chatgpt\.site/,'the old Sites API is gone');
 const now=Date.now(),seen=new Date(now-30000).toISOString();
 const bus=(line,dir)=>({route_code:line,direction_letter:dir,latitude:41.14,longitude:29.05,last_seen:seen});
 const replies={'/stops/114071/arrivals':[{route_code:'25Y',destination:'HACIOSMAN METRO',eta_minutes:4},{route_code:'25A',destination:'25A - HACIOSMAN',eta_minutes:11},{route_code:'40',eta_minutes:2},{route_code:'25A',eta_minutes:null}],
  '/routes/25A/buses':[bus('25A','G'),bus('25A','D')],'/routes/25Y/buses':[bus('25Y','D'),bus('25Y','G')]};
 const asked=[];const fetch=async url=>{const path=url.replace('https://iettapi.pcislocked.net/v1','');asked.push(path);return {ok:path in replies,json:async()=>replies[path]}};
 const sandbox={fetch,AbortSignal,Date,Number,Promise,Error,Array,String};
 runInNewContext(html.slice(html.indexOf('const IETT='),html.indexOf('// Travel times measured')).replace(/^const |^let /gm,'var ')+';this.loadLive=loadLive',sandbox);
 const r=await sandbox.loadLive('114071');
 assert.deepEqual(r.arrivals.map(a=>[a.line,a.destination,a.minutes]),[['25Y','Hacıosman',4],['25A','Hacıosman',11],['25A','',null]]);
 assert.deepEqual([...r.buses.map(b=>b.line+b.direction)].sort(),['25AG','25YD'],'only buses heading to the Hacıosman side');
 assert.equal(r.missingLines.length,0);
 replies['/stops/114072/arrivals']=[];const other=await sandbox.loadLive('114072');
 assert.deepEqual([...other.buses.map(b=>b.line+b.direction)].sort(),['25AD','25YG']);
 for(const k of Object.keys(replies))delete replies[k];await assert.rejects(sandbox.loadLive('114071'),/offline/);
});
