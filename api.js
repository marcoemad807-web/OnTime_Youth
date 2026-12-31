const origin='https://ontime-party.runasp.net'
const key='on-time:'+origin+':'
const storage=localStorage
export const get=k=>storage.getItem(key+k)
export function set(k,v){if(v)storage.setItem(key+k,v);else storage.removeItem(key+k)}
export async function api(path,body,photo=false,method=null){
 const headers={}
 const token=get('token')
 if(token&&(!path.startsWith('/auth/')||path==='/auth/logout'))headers.Authorization='Bearer '+token
 if(body&&!(body instanceof FormData)){
  headers['Content-Type']='application/json'
  body=JSON.stringify(body)
 }
 const httpMethod=method||(body?(path==='/me/photo'?'PUT':'POST'):'GET')
 const res=await fetch(origin+(path==='/health'?'':'/api')+path,{
  method:httpMethod,body,headers,
  cache:'no-store',signal:AbortSignal.timeout?.(30000)
 })
 if(res.status===204)return
 if(res.ok&&photo){
  const blob=await res.blob()
  if(!blob.type.startsWith('image/'))throw new Error('Invalid photo')
  return URL.createObjectURL(blob)
 }
 const data=await res.json().catch(()=>null)
 if(!data)throw {status:res.status,code:'BAD_RESPONSE',message:'السيرفر مرجّعش بيانات صالحة. جرّب تاني.'}
 if(!res.ok)throw {...data,status:res.status}
 return data
}
export async function authenticate(form,photoFile=null){
 const data=new FormData(form)
 const phone=String(data.get('phone')||'').trim()
 const register=data.has('fullName')
 if(register){
  const deviceId=get('device')||crypto.randomUUID()
  set('device',deviceId)
  data.set('phone',phone)
  data.set('deviceId',deviceId)
  if(photoFile)data.set('photo',photoFile)
  if(!data.get('teamId'))data.delete('teamId')
 }
 const response=await api(register?'/auth/register':'/auth/login',register?data:{phone})
 if(!response.token||response.role!=='Youth')throw {code:'INVALID_SESSION',message:'تعذّر فتح جلسة اللاعب.'}
 set('token',response.token)
 return response
}
export async function logout(){
 try{if(get('token'))await api('/auth/logout',null,false,'POST')}catch{}
 set('token',null)
}
