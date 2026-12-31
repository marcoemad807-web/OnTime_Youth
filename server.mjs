import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',ttf:'font/ttf',jpg:'image/jpeg',png:'image/png',webmanifest:'application/manifest+json; charset=utf-8',json:'application/json; charset=utf-8'}
createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 try{
  const file=/^\/(assets\/)?[\w.-]+\.(js|css|ttf|jpg|png|webmanifest|json)$/.test(path)?path.slice(1):'index.html'
  res.setHeader('Content-Type',types[file.split('.').pop()])
  res.end(await readFile(new URL(file,import.meta.url)))
 }catch(e){res.statusCode=e.status||400;res.end(JSON.stringify({code:e.code||'VALIDATION_ERROR',retryAt:e.retryAt}))}
}).listen(5173,'127.0.0.1',()=>console.log('http://localhost:5173'))
