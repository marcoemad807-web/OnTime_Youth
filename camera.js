export async function camera(video,onCode,signal){
 let stream,frame
 const stop=()=>{
  stream?.getTracks().forEach(track=>track.stop())
  cancelAnimationFrame(frame)
  video.srcObject=null
 }
 signal.addEventListener('abort',stop,{once:true})
 try{
  stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})
  if(signal.aborted)return stop()
  video.srcObject=stream
  await video.play()
  let last=0
  const read=time=>{
   if(signal.aborted)return
   if(time-last>180&&video.readyState>=2){
    last=time
    const code=decode(video,video.videoWidth,video.videoHeight)
    if(code){stop();onCode(code);return}
   }
   frame=requestAnimationFrame(read)
  }
  read(0)
 }catch(error){stop();if(!signal.aborted)throw error}
}
const canvas=document.createElement('canvas')
const ctx=canvas.getContext('2d',{willReadFrequently:true})
function decode(source,w,h){
 const scale=Math.min(1,960/Math.max(w,h))
 canvas.width=w*scale;canvas.height=h*scale
 ctx.drawImage(source,0,0,canvas.width,canvas.height)
 const data=ctx.getImageData(0,0,canvas.width,canvas.height)
 return window.jsQR(data.data,data.width,data.height)?.data
}
export async function readFile(file){
 const url=URL.createObjectURL(file)
 try{
  const image=new Image()
  image.src=url
  await image.decode()
  return decode(image,image.width,image.height)
 }finally{URL.revokeObjectURL(url)}
}
