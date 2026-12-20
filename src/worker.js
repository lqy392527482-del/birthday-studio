const page=__STUDIO_HTML__;
const json=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
export default {async fetch(request){
 const url=new URL(request.url);
 if(url.pathname==='/favicon.ico')return new Response(null,{status:204});
 if(url.pathname==='/'){
  if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'请求方法不支持。'},405);
  return new Response(request.method==='HEAD'?null:page,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-cache','referrer-policy':'no-referrer','x-content-type-options':'nosniff','content-security-policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; frame-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'"}});
 }
 return json({error:'没有这个页面。'},404);
}};
