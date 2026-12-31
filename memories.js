export function wallStore(owner){
 const dbReady=new Promise((resolve,reject)=>{
  const req=indexedDB.open('on-time-local-'+owner,2)
  req.onupgradeneeded=()=>{
   if(!req.result.objectStoreNames.contains('posts'))req.result.createObjectStore('posts',{keyPath:'id',autoIncrement:true})
  }
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>resolve(req.result)
 })
 async function transact(mode,run){
  const db=await dbReady
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('posts',mode)
   const result=run(tx.objectStore('posts'))
   tx.oncomplete=()=>resolve(result.result)
   tx.onabort=()=>reject(tx.error)
  })
 }
 return {
  close:()=>dbReady.then(db=>db.close(),()=>{}),
  list:()=>transact('readonly',s=>s.getAll()),
  publish:post=>transact('readwrite',s=>s.add({...post,owner,time:Date.now(),likes:[]})),
  change:(id,action)=>transact('readwrite',s=>{
   const req=s.get(id)
   req.onsuccess=()=>{
    const p=req.result
    if(!p)return
    if(action==='delete'){
     if(p.owner===owner)s.delete(id)
    }else{
     p.likes=p.likes.includes(owner)?p.likes.filter(key=>key!==owner):[...p.likes,owner]
     s.put(p)
    }
   }
   return req
  })
 }
}
