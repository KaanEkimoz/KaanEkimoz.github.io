// Serves the page and its files, for local use and the tests; kaanusta.dev/otobus is static.
const PAGE=__PAGE__, SW=__SW__, ICON_PNG=__ICON_PNG__, ICON_512=__ICON_512__;
const icon=__ICON_SVG__, MANIFEST=__MANIFEST__;
const wrap=(body,mime)=>new Response(body,{headers:{'content-type':mime,'cache-control':'no-store','x-content-type-options':'nosniff','x-robots-tag':'noindex, nofollow'}});
export default {async fetch(req){
 const u=new URL(req.url);
 if(req.method!=='GET')return new Response('Method not allowed',{status:405});
 if(u.pathname==='/')return wrap(PAGE,'text/html; charset=utf-8');
 if(u.pathname==='/sw.js')return wrap(SW,'text/javascript; charset=utf-8');
 if(u.pathname==='/ikon.png')return wrap(Uint8Array.from(atob(ICON_PNG),c=>c.charCodeAt(0)),'image/png');
 if(u.pathname==='/ikon-512.png')return wrap(Uint8Array.from(atob(ICON_512),c=>c.charCodeAt(0)),'image/png');
 if(u.pathname==='/ikon.svg')return wrap(icon,'image/svg+xml');
 if(u.pathname==='/manifest.webmanifest')return wrap(MANIFEST,'application/manifest+json');
 return new Response('Bulunamadı',{status:404});
}};
