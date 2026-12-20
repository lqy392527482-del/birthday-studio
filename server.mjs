import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const port=Number(process.env.PORT||3000);
const host='127.0.0.1';
const page=await readFile(new URL('./dist/index.html',import.meta.url));
createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/favicon.ico'){res.writeHead(204);return res.end()}
  if(pathname!=='/'){res.writeHead(404);return res.end()}
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});return res.end()}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(req.method==='HEAD'?undefined:page);
}).listen(port,host,()=>console.log('http://'+host+':'+port));
