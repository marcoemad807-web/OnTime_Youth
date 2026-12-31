import {api} from './api.js'

export function listMemories(beforeId=null,pageSize=20){
 const query=new URLSearchParams({pageSize:String(pageSize)})
 if(beforeId)query.set('beforeId',String(beforeId))
 return api('/memories?'+query.toString())
}

export function createMemory(content,photo){
 const data=new FormData()
 if(content)data.set('content',content)
 if(photo)data.set('photo',photo)
 return api('/memories',data,false,'POST')
}

export function toggleMemoryLike(id){
 return api(`/memories/${id}/like`,null,false,'POST')
}

export function deleteMemory(id){
 return api(`/memories/${id}`,null,false,'DELETE')
}
