const origin='https://ontime-party.runasp.net'
const key='on-time:'+origin+':'
const storage=localStorage
export const get=k=>storage.getItem(key+k)
export function set(k,v){if(v)storage.setItem(key+k,v);else storage.removeItem(key+k)}
export async function api(path,body,photo=false){
 const headers={}
 if(get('token')&&!path.startsWith('/auth/'))headers.Authorization='Bearer '+get('token')
 if(body&&!(body instanceof FormData)){
  headers['Content-Type']='application/json'
  body=JSON.stringify(body)
 }
 const res=await fetch(origin+(path==='/health'?'':'/api')+path,{
  method:body?(path==='/me/photo'?'PUT':'POST'):'GET',body,headers,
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
export async function authenticate(form){
 const data=new FormData(form)
 const phone=data.get('phone')
 const deviceId=get('device')||crypto.randomUUID()
 set('device',deviceId)
 const register=data.has('fullName')
 if(register){
  data.set('deviceId',deviceId)
  if(!data.get('teamId'))data.delete('teamId')
 }
 const secret=get('secret'+phone)
 const response=await api(register?'/auth/register':'/auth/login',register?data:{
  phone,deviceId,...(secret?{deviceSecret:secret}:{})
 })
 if(!response.token||response.role!=='Youth')throw {code:'INVALID_SESSION',message:'تعذّر فتح جلسة اللاعب.'}
 if(response.deviceSecret)set('secret'+phone,response.deviceSecret)
 set('token',response.token)
}
