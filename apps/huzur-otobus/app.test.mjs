import {test} from 'node:test';import {strict as assert} from 'node:assert';import app from './dist/server/index.js';
test('mobile page',async()=>{const request=pathname=>new Request('https://service.test'+pathname);const page=await (await app.fetch(request('/'))).text();assert.match(page,/Durağa kaç dakikada yürüyorsun\?/);assert.doesNotMatch(page,/Dışarı çıkacağım|id="go"/);assert.equal((await (await app.fetch(request('/manifest.webmanifest'))).json()).display,'standalone')});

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
test('portfolio assets and notification navigation work beneath /otobus/',async()=>{
 const get=path=>app.fetch(new Request('https://service.test'+path));
 const html=await(await get('/')).text(),sw=await(await get('/sw.js')).text();
 assert.match(html,/href="\.\/manifest\.webmanifest"/);assert.match(html,/register\('\.\/sw\.js'\)/);
 assert.match(html,/https:\/\/kaanusta\.dev\/otobus\//);assert.match(sw,/self\.registration\.scope/);
 const manifest=await(await get('/manifest.webmanifest')).json();
 assert.equal(new URL(manifest.start_url,'https://kaanusta.dev/otobus/manifest.webmanifest').href,'https://kaanusta.dev/otobus/');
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

const pageFns=async(from,to,sandbox={})=>{
 const {runInNewContext}=await import('node:vm');
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 runInNewContext(html.slice(html.indexOf(from),html.indexOf(to)).replace(/^const |^let /gm,'var '),Object.assign(sandbox,{Intl}));
 return sandbox;
};
const plain=x=>JSON.parse(JSON.stringify(x));
const days=H=>({H,C:[],P:[]});
test('Sarıyer side adds planned Hacıosman departures by day type, without doubling live buses',async()=>{
 const s=await pageFns('const PLAN_STOP=','async function loadPlan(');
 s.plan={'25A':{G:days([]),D:{H:['22:20','23:00'],C:['22:30'],P:[]}},'25Y':{G:days(['23:50']),D:days([])}};
 const fri=Date.parse('2026-12-04T19:55:00Z'); // Friday 22:55 in Istanbul
 assert.deepEqual(plain(s.plannedFor('114072',fri,[]).map(x=>[x.line,x.minutes,x.planned])),[['25A',9,'23.00'],['25Y',59,'23.50']]);
 assert.deepEqual(plain(s.plannedFor('114072',fri,[{line:'25A',minutes:7}]).map(x=>x.line)),['25Y']);
 assert.deepEqual(plain(s.plannedFor('114072',fri,[],{'25A':6}).map(x=>x.minutes)),[11,59],'the measured ride replaces 4 min');
 const sat=Date.parse('2026-12-05T19:20:00Z'); // Saturday 22:20
 assert.deepEqual(plain(s.plannedFor('114072',sat,[]).map(x=>[x.line,x.minutes])),[['25A',14]]);
});
test('Hacıosman side falls back to the timetable, also with buses already on their way when live data is down',async()=>{
 const s=await pageFns('const PLAN_STOP=','async function loadPlan(');
 const tue=Date.parse('2026-12-22T15:30:00Z'); // Tuesday 18:30, when the live source had closed
 assert.equal(s.plannedFor('114071',tue,[{line:'25A',minutes:1}],{},false).length,0,'live rows are enough');
 const calm=plain(s.plannedFor('114071',tue,[],{},false)), down=plain(s.plannedFor('114071',tue,[],{},true));
 assert.deepEqual(calm.map(x=>[x.line,x.planned,x.minutes]),[['25A','18.45',42],['25Y','18.30',33],['25Y','19.05',68]]);
 assert.deepEqual(down.map(x=>[x.line,x.planned,x.minutes]),[['25A','18.20',17],['25A','18.45',42],['25Y','18.30',33],['25Y','19.05',68]]);
});
test('measured times are paired with İETT rows in order, and a bus İETT misses is added',async()=>{
 const s=await pageFns("const LINE_END=",'// "02.01');
 const now=Date.parse('2026-12-22T15:30:00Z'), row=(line,minutes)=>({line,minutes,destination:'Hacıosman'});
 const live=[row('25A',2),row('25Y',9),row('25A',18),row('25A',null)];
 const learned=(arrivals,age=0)=>({checkedAt:now-age,arrivals});
 const show=r=>plain(r.map(x=>[x.line,x.minutes,x.iett??null]));
 assert.deepEqual(show(s.measured(live,learned([{line:'25A',est:22,from:'gps'},{line:'25A',est:7,from:'gps'}]),'114071',now)),[['25A',7,2],['25Y',9,null],['25A',22,18],['25A',null,null]]);
 assert.deepEqual(show(s.measured(live,learned([{line:'25A',est:19,from:'gps'}]),'114071',now))[2],['25A',19,18],'one bus takes the nearest row');
 assert.deepEqual(show(s.measured(live,learned([{line:'25Y',est:11,from:'gps'}],120000),'114071',now))[1],['25Y',9,9],'two old minutes are counted off');
 assert.deepEqual(show(s.measured([],learned([{line:'25Y',est:12,from:'gps'},{line:'25A',est:2,from:'gps'},{line:'25A',est:9,from:'plan'}]),'114071',now)),[['25Y',12,null]],'neither a passing bus nor one waiting at the terminus is added');
 assert.equal(s.measured(live,learned([{line:'25A',est:7,from:'gps'}],200000),'114071',now),live,'a stale answer is ignored');
 assert.equal(s.measured(live,null,'114071',now),live);
 assert.deepEqual(plain(s.rideTimes({plan:{'25A':{min:6,n:9}}})),{'25A':6});
});
test('live data comes from our own Worker in one request; an answer without data counts as down',async()=>{
 const asked=[];let reply={checkedAt:1,arrivals:[{line:'25A',destination:'Hacıosman',minutes:4}],buses:[],missingLines:[]}, ok=true;
 const s=await pageFns('const API_URL=','const stops=',{AbortSignal,Error,Array,fetch:async url=>{asked.push(url);return {ok,status:ok?200:404,json:async()=>reply}}});
 assert.equal((await s.loadLive('114071')).arrivals.length,1);
 assert.deepEqual(asked,['https://huzur-otobus-olcum.kaanekimoz.workers.dev/canli?durak=114071']);
 reply={...reply,arrivals:null};assert.equal((await s.loadLive('114071')).arrivals,null,'positions alone are still shown');
 reply={...reply,buses:null};await assert.rejects(s.loadLive('114071'),/no live data/);
 ok=false;await assert.rejects(s.loadLive('114071'),/live 404/);
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 assert.doesNotMatch(html,/pcislocked|chatgpt\.site/,'nothing asks the closed sources');
});
test('buses at Hacıosman are drawn clear of the metro sign and of each other',async()=>{
 const s=await pageFns('function spreadLabels(','function drawBuses(');
 const metro={x:100,y:100}, buses=[{x:101,y:99},{x:99,y:101},{x:300,y:100}], down=plain(s.spreadLabels(buses,[metro]));
 const at=[metro,...buses.map((b,i)=>({x:b.x,y:b.y+down[i]}))];
 for(let i=0;i<at.length;i++)for(let j=0;j<i;j++)assert.ok(Math.abs(at[i].x-at[j].x)>=40||Math.abs(at[i].y-at[j].y)>=22,i+' covers '+j);
 assert.equal(down[2],0,'a bus on its own stays on its spot');
});
test('rows without a measured bus take the usual correction, and keep what İETT said',async()=>{
 const s=await pageFns('function usualTimes(','function rideTimes(');
 assert.deepEqual(plain(s.usualTimes([{line:'25A',minutes:20,usual:24},{line:'25Y',minutes:9},{line:'25A',minutes:7,iett:5,usual:6},{line:'25Y',minutes:null}])),
  [{line:'25A',minutes:24,usual:24,iett:20},{line:'25Y',minutes:9},{line:'25A',minutes:7,iett:5,usual:6},{line:'25Y',minutes:null}]);
 const html=await (await app.fetch(new Request('https://service.test/'))).text();
 assert.match(html,/usualTimes\(measured\(/,'the list uses it');
});
