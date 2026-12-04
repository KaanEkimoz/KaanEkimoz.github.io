import {test} from 'node:test';import {strict as assert} from 'node:assert';import app,{parseArrivals,parseBuses} from './dist/server/index.js';
test('estimates sorted, B is never treated as live minutes',()=>{assert.deepEqual(parseArrivals('departure-times-header content-header <span>25A</span><p>HACI<b>(20:00) 12 dk</b></p><span>25Y</span><p>Yeni Uyum<b>(19:54) 6 dk</b></p><span>25Y</span><p>Yeni Uyum<b>(20:02) B 15 dk</b></p>').map(x=>x.minutes),[6,12,null]);assert.throws(()=>parseArrivals('error'))});
test('GPS removes stale vehicles and omits plate numbers',()=>{const now=Date.parse('2026-12-04T17:00:00Z'),r={route_code:'25Y',latitude:41.13,longitude:29.04,last_seen:'2026-12-04T16:59:11.000+0000',plate:'NOT SHARED'};const vehicles=parseBuses([r,{...r,last_seen:'2026-12-04T16:49:00Z'}, {...r,route_code:'25A'}],'25Y',now);assert.equal(vehicles.length,1);assert.equal(vehicles[0].plate,undefined)});
test('mobile page and stop allowlist',async()=>{const request=pathname=>new Request('https://service.test'+pathname);assert.match(await (await app.fetch(request('/'))).text(),/Dışarı çıkacağım/);assert.equal((await app.fetch(request('/api?durak=999999'))).status,400);assert.equal((await (await app.fetch(request('/manifest.webmanifest'))).json()).display,'standalone')});

test('known upstream Istanbul timezone mismatch is normalized only when fresh',()=>{const now=Date.parse('2026-12-04T17:00:00Z'),v={route_code:'25Y',latitude:41.13,longitude:29.04,last_seen:'2026-12-04T19:59:11.000+0000'};assert.equal(parseBuses([v],'25Y',now)[0].seen,Date.parse('2026-12-04T16:59:11Z'));assert.equal(parseBuses([{...v,last_seen:'2026-12-04T19:30:00Z'}],'25Y',now).length,0)});
test('serves notification worker, colored PNG and the requested navigation',async()=>{const q=async p=>app.fetch(new Request('https://service.test'+p));const sw=await q('/sw.js');assert.match(sw.headers.get('content-type'),/javascript/);assert.match(await sw.text(),/notificationclick/);const icon=await q('/ikon.png');assert.equal(icon.headers.get('content-type'),'image/png');assert.deepEqual([...new Uint8Array(await icon.arrayBuffer()).slice(0,4)],[137,80,78,71]);const html=await(await q('/')).text();assert.match(html,/Yön Seç/);assert.match(html,/Yurttan Çıkman Gereken Saat/);assert.match(html,/POLL_MS=30000/);assert.doesNotMatch(html,/tile.openstreetmap|cartocdn/);});
test('departure alert is opt-in, fires once in the five-minute window, and uses active worker',async()=>{
 const {runInNewContext}=await import('node:vm');const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const code=html.slice(html.indexOf('async function maybeNotify('),html.indexOf("$('#notify').onclick"));
 const notifications=[],status={};const sandbox={alertEnabled:false,alertSent:false,Notification:{permission:'granted'},NOTIFY_WINDOW:300000,active:true,activeExit:{departAt:1,line:'25A'},exitTime:{format:()=> '20:15'},registration:Promise.resolve({active:true,showNotification:async(...args)=>notifications.push(args)}),selected:'114071',URL,document:{baseURI:'https://kaanusta.dev/otobus/'},$:()=>status};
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
 assert.match(html,/>Sarıyer M\.<\/button>/);assert.match(html,/Tarabya Diyanet Gençlik Merkezi<\/span>/);
});
test('theme toggle persists light and dark independently from the walking preference',async()=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 const boot=html.match(/<script id="themeBoot">([\s\S]*?)<\/script>/)[1];
 const ui=html.slice(html.indexOf('const themeToggle='),html.indexOf('const PUBLIC_APP='));
 const data=new Map([['huzur-walk','7']]);const localStorage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
 const create=()=>{const attrs={},label={},meta={};const button={setAttribute:(k,v)=>attrs[k]=v,querySelector:()=>label};const document={documentElement:{dataset:{}},querySelector:selector=>selector==='#themeToggle'?button:meta};return {document,attrs,button,meta,localStorage}};
 const first=create();runInNewContext(boot+'\n'+ui,first);assert.equal(first.document.documentElement.dataset.theme,'light');first.button.onclick();assert.equal(data.get('huzur-theme'),'dark');
 const reload=create();runInNewContext(boot+'\n'+ui,reload);assert.equal(reload.attrs['aria-pressed'],'true');assert.equal(reload.meta.content,'#101916');reload.button.onclick();assert.equal(data.get('huzur-theme'),'light');assert.equal(data.get('huzur-walk'),'7');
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
 const live=[{line:'25A',minutes:3,destination:'Sarıyer'},{line:'25Y',minutes:8,destination:'Yeni Uyum'},{line:'25A',minutes:null,destination:'Sarıyer'}];
 const learned={checkedAt:now-30000,arrivals:[{line:'25A',iett:3,est:10,from:'plan'},{line:'25Y',iett:12,est:15,from:'gps'}],plan:{'25A':{min:6,n:9}}};
 assert.deepEqual(plain(sandbox.measured(live,learned,now).map(r=>[r.line,r.minutes,r.iett??null])),[['25A',10,3],['25Y',8,null],['25A',null,null]],'25Y differs too much from the recorder row to be the same bus');
 assert.deepEqual(plain(sandbox.measured(live,{...learned,checkedAt:now-200000},now)),plain(live),'stale recorder answer is ignored');
 assert.deepEqual(plain(sandbox.measured(live,null,now)),plain(live));
 assert.deepEqual(plain(sandbox.rideTimes(learned)),{'25A':6});
 sandbox.plan={'25A':{H:['23:00'],C:[],P:[]},'25Y':{H:['23:50'],C:[],P:[]}};
 assert.deepEqual(plain(sandbox.plannedFor('114072',now,[],sandbox.rideTimes(learned)).map(x=>[x.line,x.minutes])),[['25A',11],['25Y',59]]);
 assert.match(html,/LEARN_URL='https:\/\/huzur-otobus-olcum\.kaanekimoz\.workers\.dev\/tahmin'/);
});
