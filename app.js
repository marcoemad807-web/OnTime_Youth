import {logo,sky} from './art.js'
import {listMemories,createMemory,toggleMemoryLike,deleteMemory} from './memories.js'
import {get,set,api,authenticate,logout} from './api.js'
import {camera,readFile} from './camera.js'
import {compressPhoto,formatBytes} from './photo.js'

const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const num=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d])
const ascii=s=>String(s??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
const icons={
 heart:'M12 21 3 12C-3 4 7-1 12 6C17-1 27 4 21 12Z',
 image:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
 home:'M3 10l9-7 9 7v11h-6v-7H9v7H3z',
 team:'M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21a8 7 0 0 1 16 0M18 4q5 4 0 8m1 3q3 2 3 6',
 left:'M15 6l-6 6 6 6',
 key:'M20 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M11 12l-8 8h5v-3h3l3-4',
 refresh:'M21 11a9 9 0 1 0-2 7M21 4v7h-7',
 phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2',
 arrow:'M20 12H4m7-7-7 7 7 7',
 lock:'M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
 scan:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M2 12h20M8 8h8M8 16h8',
 camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 logout:'M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5',
 check:'M4 12l5 5L20 6',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`

const errors={
 NOT_YOUR_TEAM:'التحدي ده مش لتيمك.',
 LOCKED:'زميلك بيحل تحدي.',
 TEAM_BUSY:'زميلك بيحل تحدي تاني دلوقتي.',
 CHANCE_USED:'استخدمت فرصتك.',
 SOLVED:'التحدي اتحل.',
 CHALLENGE_NOT_FOUND:'الكود ده مش صالح',
 TEAM_FULL:'الفريق اكتمل، اختار لون تاني',
 PHONE_EXISTS:'الرقم مسجّل بالفعل. سجّل دخولك.',
 REGISTRATION_CLOSED:'التسجيل مقفول حاليًا',
 LOCK_EXPIRED:'انتهت مهلة التحدي، امسح الكود تاني',
 NOT_LOCK_HOLDER:'التحدي مش متاح ليك دلوقتي',
 GAME_NOT_STARTED:'اللعبة لسه مبدأتش',
 GAME_ENDED:'اللعبة خلصت',
 INVALID_CREDENTIALS:'رقم الموبايل مش مسجّل. تأكد منه أو اعمل حساب جديد.',
 RATE_LIMITED:'محاولات كتير، استنى شوية وجرّب تاني',
 PHOTO_REQUIRED:'ارفع صورة الأول لحل التحدي',
 PHOTO_TOO_LARGE:'حجم الصورة كبير، اختار صورة لحد ٥ ميجا',
 INVALID_PHOTO_TYPE:'اختار صورة JPG أو PNG أو WebP',
 MEMORY_NOT_FOUND:'الذكرى دي مش موجودة أو اتحذفت',
 FORBIDDEN:'مش مسموح لك تنفّذ الإجراء ده',
 CONCURRENCY_CONFLICT:'البيانات اتعدلت بالتزامن، جرّب تاني'
}
const palette={red:['أحمر','#df5049'],blue:['أزرق','#3577d5'],green:['أخضر','#169771'],orange:['برتقالي','#f48c26'],purple:['بنفسجي','#8858cc'],pink:['بمبي','#ec6ca3'],yellow:['أصفر','#f2c32b'],turquoise:['فيروزي','#18bac4'],brown:['بني','#885537'],black:['أسود','#222']}
const color=c=>{
 const name=String(c??'').trim()
 const known=palette[name.toLowerCase()]||Object.values(palette).find(([label])=>label===name)
 if(known)return known
 const extra={'بمبي':'#ec6ca3','لبني':'#59bee9','وردي':'#ec6ca3','تركوازي':'#18bac4'}
 return [esc(name),extra[name]||(/^#[0-9a-f]{6}$/i.test(name)?name:'#999')]
}
const MAX_CACHED_PHOTOS=150
const sessionPhotos=new Map()
let sessionEpoch=0,controller,pending=extractCode(location.href),profile,installPrompt=null,installDismissed=false

function clearSessionPhotos(prefix=null){
 if(!prefix)sessionEpoch++
 for(const [k,entry] of [...sessionPhotos.entries()]){
  if(prefix&&!k.startsWith(prefix))continue
  sessionPhotos.delete(k)
  if(entry.url)URL.revokeObjectURL(entry.url)
 }
}
function rememberPhoto(path,promise,epoch){
 if(sessionPhotos.size>=MAX_CACHED_PHOTOS){
  const oldestKey=sessionPhotos.keys().next().value
  const oldest=sessionPhotos.get(oldestKey)
  sessionPhotos.delete(oldestKey)
  if(oldest?.url)URL.revokeObjectURL(oldest.url)
 }
 const entry={promise,url:null}
 sessionPhotos.set(path,entry)
 promise.then(url=>{
  if(epoch!==sessionEpoch||sessionPhotos.get(path)!==entry){
   URL.revokeObjectURL(url)
   return url
  }
  entry.url=url
  return url
 }).catch(()=>{
  if(sessionPhotos.get(path)===entry)sessionPhotos.delete(path)
 })
}
const isStandalone=()=>window.matchMedia?.('(display-mode: standalone)').matches||window.navigator.standalone===true
const isIos=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)&&!window.MSStream
function installBannerHtml(){
 if(isStandalone()||installDismissed)return ''
 if(installPrompt)return `<div class="installBar" id="installBar"><span>${icon('phone')} ثبّت On Time على موبايلك</span><div style="display:flex;align-items:center;gap:6px"><button type="button" class="installBtn" id="installBtn">تثبيت</button><button type="button" class="installClose" id="installClose" aria-label="إغلاق">×</button></div></div>`
 if(isIos())return `<div class="installBar" id="installBar"><span>${icon('phone')} للتثبيت: اضغط مشاركة (Share) ثم "إضافة إلى الشاشة الرئيسية"</span><button type="button" class="installClose" id="installClose" aria-label="إغلاق">×</button></div>`
 return ''
}
function bindInstallBanner(){
 const bar=$('#installBar')
 if(!bar)return
 const btn=$('#installBtn')
 if(btn)btn.onclick=async()=>{
  if(!installPrompt)return
  const promptEvent=installPrompt
  installPrompt=null
  await promptEvent.prompt().catch(()=>{})
  const choice=await promptEvent.userChoice.catch(()=>null)
  if(choice?.outcome==='accepted')installDismissed=true
  bar.remove()
 }
 const close=$('#installClose')
 if(close)close.onclick=()=>{installDismissed=true;bar.remove()}
}
window.addEventListener('beforeinstallprompt',e=>{
 e.preventDefault()
 installPrompt=e
 if(!isStandalone()&&!installDismissed){
  const existing=$('#installBar')
  if(existing)existing.remove()
  const host=$('.entry section article')||$('.game article')
  if(host){host.insertAdjacentHTML('beforeend',installBannerHtml());bindInstallBanner()}
 }
})
window.addEventListener('appinstalled',()=>{
 installPrompt=null;installDismissed=true
 $('#installBar')?.remove()
})
if('serviceWorker' in navigator&&window.isSecureContext){
 window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{})},{once:true})
}

function extractCode(raw){
 if(!raw)return ''
 const trimmed=String(raw).trim()
 if(!trimmed)return ''
 if(!trimmed.includes('/')&&!trimmed.includes('?')){
  return /^[\w.~-]+$/.test(trimmed)?trimmed:''
 }
 try{
  const url=new URL(trimmed,location.protocol==='file:'?'http://localhost':location.origin)
  const qCode=url.searchParams.get('code')||url.searchParams.get('token')
  if(qCode)return qCode.trim()
  const match=url.pathname.match(/\/scan\/([^/]+)\/?$/i)
  return match?decodeURIComponent(match[1]).trim():''
 }catch{return ''}
}

if(pending){
 const cleanPath=location.pathname.replace(/\/scan(?:\/.*)?$/i,'/')||'/'
 history.replaceState(null,'',cleanPath)
}

const alertBox='<p role="alert" id="error"></p>'
function warn(e){
 if(e?.status===401&&get('token')){set('token',null);clearSessionPhotos();profile=null;auth();e='انتهت الجلسة، سجّل دخولك تاني'}
 const box=$('#error')
 if(!box)return
 box.textContent=typeof e==='string'?e:errors[e?.code]||e?.message||'تعذّر الاتصال، جرّب تاني'
}
function page(html,entry=false,section=''){
 controller?.abort()
 controller=new AbortController()
 $('#app').className=entry?'entry':'game'
 $('#app').innerHTML=entry?`<aside>${sky()}</aside><section><article>${html}</article></section>`:`<header><div class="bar">${logo}
 <div class="tabs">
 <button id="feed" class="${section==='wall'?'on':''}">${icon('home')} ذكرياتنا</button>
 <button id="main" class="${section==='main'?'on':''}">${icon('scan')} اللعبة</button>
 <button id="group" class="${section==='team'?'on':''}">${icon('team')} فريقي</button>
 <button id="account" class="${section==='account'?'on':''}">${icon('user')} حسابي</button>
 </div><button id="logout" class="link">${icon('logout')} خروج</button></div></header><article class="${['main','team'].includes(section)&&!html.includes('profileCard')?'dashboard':''}">${html}</article>`
 if(!entry){
  if($('#feed'))$('#feed').onclick=()=>profile&&memories()
  $('#main').onclick=()=>home('main',false,null,true)
  $('#group').onclick=()=>home('team',false,null,true)
  $('#account').onclick=()=>profile&&showProfile(me(profile))
  $('#logout').onclick=async()=>{
   $('#logout').disabled=true
   await logout()
   clearSessionPhotos()
   pending='';profile=null;auth()
  }
 }
 window.scrollTo(0,0)
 return controller.signal
}
function timer(fn,ms,signal){
 const id=setInterval(fn,ms)
 signal.addEventListener('abort',()=>clearInterval(id),{once:true})
}
function auth(register=false){
 const signal=page(`${logo}
 <h1>${register?'اعمل حسابك':'أهلًا بيك'} <span>✦</span></h1>
 <p>${register?'سجّل بياناتك عشان تنضم لفريقك.':'سجّل دخولك برقم موبايلك وكمّل رحلة البحث عن الكنز.'}</p>
 <nav><button class="${register?'':'selected'}">تسجيل الدخول</button><button class="${register?'selected':''}">إنشاء حساب</button></nav>
 <form>
 ${register?`<div class="row"><label>الاسم الثنائي<input name="fullName" required placeholder="الاسم الأول واسم العائلة" autocomplete="name"></label><label>السن<input name="age" required type="number" min="1" max="120" placeholder="١٨"></label></div>`:''}
 <label>رقم الموبايل<div class="field">${icon('phone')}<input type="tel" inputmode="tel" name="phone" dir="ltr" autocomplete="tel" required placeholder="01X XXXX XXXX"></div></label>
 ${register?`<label class="upload">${icon('camera')}<span>اختار صورة شخصية</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label>
 <label>لون الفريق <small>(اختياري)</small></label><div id="colors">بنحمّل الفرق…</div>` :''}
 ${alertBox}<button class="primary">${register?'إنشاء حساب':'دخول'} ${icon('arrow')}</button>
 </form>
 <small id="connection" role="status">بنتأكد من الاتصال بالسيرفر…</small>
 ${installBannerHtml()}
 `,true)
 bindInstallBanner()
 $('nav button').onclick=()=>auth()
 $('nav button+button').onclick=()=>auth(true)
 const form=$('form')
 api('/health').then(data=>{
  if(!signal.aborted)$('#connection').textContent=data.status==='Healthy'?'● النسخة المتصلة بالسيرفر':'السيرفر مش جاهز حاليًا'
 }).catch(()=>{if(!signal.aborted)$('#connection').textContent='تعذّر التأكد من حالة السيرفر. جرّب تحديث الصفحة.'})
 let registerPhoto=null
 if(register){
  const photo=form.elements.photo
  photo.onchange=async()=>{
   const file=photo.files[0]
   registerPhoto=null
   $('#error').textContent=''
   if(!file){$('.upload span').textContent='اختار صورة شخصية';return}
   $('.upload span').textContent='بنجهّز الصورة…'
   try{
    const optimized=await compressPhoto(file,{maxDimension:720,quality:0.78})
    if(signal.aborted)return
    registerPhoto=optimized
    $('.upload span').textContent=`${optimized.name} (${formatBytes(optimized.size)})`
   }catch(err){
    if(signal.aborted)return
    photo.value=''
    $('.upload span').textContent='اختار صورة شخصية'
    warn(err)
   }
  }
  api('/teams/options').then(teams=>{
   if(signal.aborted)return
   $('#colors').innerHTML=teams.map(t=>{
    const [name,hex]=color(t.color)
    return `<label title="${name}${t.isFull?' • مكتمل':''}"><input type="radio" name="teamId" value="${t.id}" ${t.isFull?'disabled':''} aria-label="${name}"><b style="background:${hex}">${t.isFull?icon('lock'):icon('check')}</b></label>`
   }).join('')+'<label><input type="radio" name="teamId" value="" checked><em>تلقائي</em></label>'
  }).catch(e=>{if(!signal.aborted){$('#colors').textContent='التوزيع تلقائي';warn(e)}})
 }

 form.onsubmit=async event=>{
  event.preventDefault()
  const f=form.elements
  f.phone.value=ascii(f.phone.value).replace(/[\s-]/g,'')
  if(!/^\+?\d{7,15}$/.test(f.phone.value))return warn('اكتب رقم موبايل صحيح')
  if(register){
   f.fullName.value=f.fullName.value.trim()
   if(!/^\S+\s+\S+/.test(f.fullName.value))return warn('اكتب اسمك الثنائي')
   if(!registerPhoto)return warn('اختار صورة شخصية وانتظر تجهيزها')
  }
  if($('.primary').disabled)return
  $('.primary').disabled=true
  try{await authenticate(form,register?registerPhoto:null);landing()}catch(e){
   if(signal.aborted)return
   $('.primary').disabled=false
   warn(e)
  }
 }
}

const back='<button class="link back">→ رجوع للرئيسية</button>'
const avatar=x=>`<span class="avatar" data-photo="${esc(x.photoUrl||'')}">${esc((x.fullName||'?')[0])}</span>`
const me=m=>({...m,id:m.userId})

function loadPhotos(active){
 const epoch=sessionEpoch
 for(const el of document.querySelectorAll('[data-photo]')){
  const path=el.dataset.photo
  if(!path||(!path.startsWith('/api/me/')&&!path.startsWith('/api/memories/')))continue
  let entry=sessionPhotos.get(path)
  if(!entry){
   const promise=api(path.slice(4),null,true)
   rememberPhoto(path,promise,epoch)
   entry=sessionPhotos.get(path)
  }
  entry.promise.then(url=>{
   if(active.aborted||epoch!==sessionEpoch)return
   if(el.tagName==='IMG'){if(el.src!==url)el.src=url}
   else el.innerHTML=`<img src="${url}" alt="">`
  }).catch(()=>{})
 }
}

function teamBadge(m){
 const [name,hex]=color(m.teamColor)
 return `<span class="badge"><b style="background:${hex}"></b>فريق ${num(m.teamId)} <span>·</span> ${name}</span>`
}

async function showProfile(x){
 const own=x.id===profile.userId
 if(!own){
  const loading=page('<p>بنحمّل بيانات العضو…</p>'+alertBox+back,false,'team')
  $('.back').onclick=()=>home('team',false,null,true)
  try{
   const fresh=await api(`/me/team/members/${x.id}`)
   if(loading.aborted)return
   x={...fresh,teamColor:fresh.teamColor,teamId:fresh.teamId}
  }catch(e){if(!loading.aborted)return warn(e)}
 }
 const signal=page(`${back}<div class="profileCard"><div class="profileTop">${sky()}</div>
 ${avatar(x)}<h2>${esc(x.fullName)}</h2>${teamBadge(own?profile:x)}
 </div>
 ${own?`<form class="edit">
 <div class="row"><label>الاسم الثنائي<input name="fullName" required value="${esc(profile.fullName)}" autocomplete="name"></label><label>السن<input name="age" required type="number" min="1" max="120" value="${esc(profile.age)}"></label></div>
 <label class="upload">${icon('camera')}<span>تغيير صورتي</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
 ${alertBox}<button class="primary">حفظ التغييرات ${icon('check')}</button></form>`:`<button class="secondary" id="team">عرض باقي الفريق</button>`}`,false,own?'account':'team')
 $('.back').onclick=()=>home('main',false,null,true)
 loadPhotos(signal)
 if(!own){$('#team').onclick=()=>home('team',false,null,true);return}
 const form=$('.edit'),photo=form.elements.photo
 let selectedPhoto=null,previewUrl=null
 signal.addEventListener('abort',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl)},{once:true})
 photo.onchange=async()=>{
  const f=photo.files[0]
  selectedPhoto=null
  if(!f)return
  $('#error').textContent=''
  $('.upload span').textContent='بنجهّز الصورة…'
  try{
   const optimized=await compressPhoto(f,{maxDimension:720,quality:0.78})
   if(signal.aborted)return
   selectedPhoto=optimized
   if(previewUrl)URL.revokeObjectURL(previewUrl)
   previewUrl=URL.createObjectURL(optimized)
   $('.profileCard .avatar').innerHTML=`<img src="${previewUrl}" alt="">`
   $('.upload span').textContent=`جاهزة (${formatBytes(optimized.size)}) · اختار صورة تانية`
  }catch(err){
   if(signal.aborted)return
   photo.value=''
   $('.upload span').textContent='تغيير صورتي'
   warn(err)
  }
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const newName=form.elements.fullName.value.trim()
  const newAge=Number(form.elements.age.value)
  if(!/^\S+\s+\S+/.test(newName))return warn('اكتب اسمك الثنائي')
  if(!Number.isInteger(newAge)||newAge<1||newAge>120)return warn('اكتب سن صحيح بين ١ و١٢٠')
  const detailsChanged=newName!==profile.fullName||newAge!==profile.age
  if(!detailsChanged&&!selectedPhoto)return warn('مفيش تعديل جديد للحفظ')
  $('.primary').disabled=true
  $('#error').textContent=''
  try{
   if(detailsChanged){
    profile=await api('/me',{fullName:newName,age:newAge},false,'PUT')
   }
   if(selectedPhoto){
    const data=new FormData()
    data.set('photo',selectedPhoto)
    await api('/me/photo',data,false,'PUT')
    clearSessionPhotos('/api/me/photo')
    clearSessionPhotos('/api/memories/')
   }
   if(!signal.aborted)home('main',true,null,true)
  }catch(err){if(!signal.aborted){$('.primary').disabled=false;warn(err)}}
 }
}

function landing(){return home()}

async function home(section='main',saved=false,updated=null,skipResume=false){
 if(!['team','wall'].includes(section))section='main'
 const signal=page('<p>بنحمّل بيانات فريقك…</p>'+alertBox+'<button class="link" id="reload">تحديث</button>')
 $('#reload').onclick=()=>home(section,false,null,skipResume)
 try{
  const m=updated||await api('/me')
  if(signal.aborted)return
  profile=m
  if(pending){const code=pending;pending='';return scan(code)}
  if(section==='wall')return memories()
  if(section==='main'&&!skipResume&&m.activeLockTeamChallengeId){
   const activeQuest=await api('/active-challenge').catch(()=>null)
   if(signal.aborted)return
   if(activeQuest)return challenge(activeQuest)
  }
  const teamData=section==='team'?await api('/me/team').catch(()=>null):null
  if(signal.aborted)return
  const memberList=teamData?teamData.members:m.members
  const memberCount=teamData?teamData.memberCount:m.memberCount
  const badgeData=teamData?{teamId:teamData.teamId,teamColor:teamData.teamColor}:m
  const active=page(`${saved?'<div class="saved" role="status">✓ تم حفظ التغييرات</div>':''}
  ${section==='main'?`<div class="greeting"><button class="person" id="self">${avatar(me(m))}<h1>أهلًا، ${esc(m.fullName)} <span>✦</span></h1></button>${teamBadge(m)}</div>
  <section class="score">${sky()}<div class="stats">
  <div class="progressTitle"><h2>تقدّم الفريق</h2><div><strong>${num(m.solvedCount)}</strong> من ${num(m.totalChallenges)} تحديات</div></div>
  <progress max="${m.totalChallenges}" value="${m.solvedCount}"></progress>
  <p>${icon('key')} أرقام كلمة السر</p>
  <div class="digits" dir="ltr">${Array.from({length:m.totalChallenges},(_,i)=>{
   const d=m.solvedDigits.find(d=>d.position===i+1)
   return `<b class="${d?'open':''}" aria-label="الخانة ${i+1} ${d?d.digit:'مقفولة'}">${d?num(d.digit):icon('lock')}</b>`
  }).join('')}</div>
  <button id="scan" class="primary" ${m.gameStatus==='Running'?'':'disabled'}>${icon('scan')} ${m.gameStatus==='Running'?'سكان الكود':m.gameStatus==='Ended'?'اللعبة خلصت':'اللعبة لسه مبدأتش'}</button>
  ${m.activeLockTeamChallengeId&&m.gameStatus==='Running'?`<button id="resume" class="resumeBtn">كمّل التحدي المفتوح ${icon('arrow')}</button>`:''}
  </div></section>`:`<div class="greeting"><h1>فريقي</h1>${teamBadge(badgeData)}</div>`}
  ${alertBox}<h3><span>${icon('team')} أعضاء الفريق <small>${num(memberCount)}</small></span> <button id="refresh" class="link">${icon('refresh')} تحديث</button></h3>
  <div class="members">${memberList.map(x=>{
   const isSelf=x.isMe??(x.id===m.userId)
   return `<button>${avatar(x)}<span>${esc(x.fullName)}${isSelf?'<small>أنا</small>':''}</span>${icon('left')}</button>`
  }).join('')}</div>${section==='main'?installBannerHtml():''}`,false,section)
  bindInstallBanner()
  if($('#scan'))$('#scan').onclick=scanner
  if($('#resume'))$('#resume').onclick=async()=>{
   try{
    const q=await api('/active-challenge')
    if(q&&!active.aborted)challenge(q)
    else home('main',false,null,true)
   }catch(e){warn(e)}
  }
  if($('#self'))$('#self').onclick=()=>showProfile(me(m))
  document.querySelectorAll('.members button').forEach((button,i)=>button.onclick=()=>{
   const x=memberList[i]
   const isSelf=x.isMe??(x.id===m.userId)
   showProfile(isSelf?me(m):x)
  })
  $('#refresh').onclick=()=>{clearSessionPhotos('/api/me/');home(section,false,null,skipResume)}
  loadPhotos(active)
  if(m.gameStatus!=='Ended'){
   let refreshing=false
   async function refresh(){
    if(document.hidden||active.aborted||refreshing)return
    refreshing=true
    try{
     const latest=await api('/me')
     if(!active.aborted&&JSON.stringify(latest)!==JSON.stringify(m)){
      const y=window.scrollY
      await home(section,false,latest,skipResume)
      window.scrollTo(0,y)
     }
    }catch(e){if(!active.aborted&&e.status===401)warn(e)}
    finally{refreshing=false}
   }
   timer(refresh,15000,active)
   document.addEventListener('visibilitychange',refresh,{signal:active})
  }
 }catch(e){if(!signal.aborted)warn(e)}
}

function scanner(){
 const signal=page(`${back}<h1>سكان</h1><p>وجّه الكاميرا لكود التحدي على كارت فريقك.</p>
 <div class="lens"><video muted playsinline autoplay></video></div>
 <p id="status">بنفتح الكاميرا…</p>${alertBox}
 <label class="upload">${icon('scan')} اختار صورة QR<input type="file" accept="image/*"></label>
 <button class="link" id="retry">إعادة تشغيل الكاميرا</button>
 `)
 $('.back').onclick=()=>home('main',false,null,true)
 $('#retry').onclick=scanner

 function receive(raw){
  if(signal.aborted)return
  const code=extractCode(raw)
  if(!code){
   $('#status').textContent=''
   return warn('مش قادر أقرأ كود التحدي، جرّب صورة أوضح أو شغّل الكاميرا تاني')
  }
  scan(code)
 }
 $('input').onchange=async e=>{
  if(e.target.files.length)receive(await readFile(e.target.files[0]).catch(()=>null))
 }
 camera($('video'),receive,signal).then(()=>{
  if(!signal.aborted)$('#status').textContent='الكاميرا شغّالة'
 }).catch(()=>{
  if(!signal.aborted)$('#status').textContent=window.isSecureContext?'اتأكد إن الكاميرا متاحة واسمح للمتصفح باستخدامها، أو اختار صورة.':'الكاميرا محتاجة HTTPS أو localhost.'
 })
}

async function scan(code){
 const signal=page('<p id="checking">بنتأكد من الكود…</p>'+alertBox+'<button class="secondary">رجوع للسكان</button>')
 $('.secondary').onclick=scanner
 try{
  const q=await api('/scan',{code})
  if(!signal.aborted)challenge(q)
 }catch(e){
  if(!signal.aborted){
   $('#checking')?.remove()
   warn(e)
  }
 }
}

async function awake(signal){
 if(!navigator.wakeLock||document.hidden||signal.aborted)return
 try{
  const lock=await navigator.wakeLock.request('screen')
  if(signal.aborted)lock.release()
  else signal.addEventListener('abort',()=>lock.release(),{once:true})
 }catch{}
}

function challenge(q){
 const id={teamChallengeId:q.teamChallengeId}
 const choice=q.type==='Choice'
 const servant=q.type==='ServantCode'||q.type==='PhotoAndServantCode'
 const numberQ=q.type==='Number'
 const requiresPhoto=Boolean(q.requiresPhoto||q.type==='Photo'||q.type==='PhotoAndServantCode')
 const requiresAnswer=q.requiresAnswer!==undefined?Boolean(q.requiresAnswer):q.type!=='Photo'
 const [legacyTitle,bank]=String(q.question||'').split(/\r?\n\[ترتيب\]\s*/)
 const words=q.type==='WordOrder'?(q.options||[]):(q.type==='Text'&&bank?bank.split('|').map(w=>w.trim()).filter(Boolean):[])
 const puzzle=words.length>1
 const kindLabel=q.type==='Choice'?'اختيار من متعدد':q.type==='WordOrder'||puzzle?'ترتيب كلمات':q.type==='Number'?'سؤال رقمي':q.type==='Photo'?'رفع صورة':q.type==='PhotoAndServantCode'?'صورة + كود الخادم':q.type==='ServantCode'?'مهمة الفريق':'سؤال'
 const photoSection=requiresPhoto?`<label class="upload">${icon('camera')}<span>اختار صورة التحدي</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label><div class="challengePreview" id="challengePreview" hidden><img alt="معاينة الصورة"><button type="button" aria-label="إزالة الصورة">×</button></div>`:''
 const answerSection=!requiresAnswer?'':puzzle?`<input type="hidden" name="answer"><div class="slots" aria-live="polite"></div><div class="tiles"></div><small>دوس على الكلمات بالترتيب. دوس على كلمة فوق عشان ترجعها.</small>`:choice?q.options.map((x,i)=>`<label class="option"><input required type="radio" name="answer" value="${esc(x)}"><b>${num(i+1)}</b>${esc(x)}${icon("check")}</label>`).join(''):`<label>${servant?'كود الخادم':numberQ?'اكتب الرقم':'إجابتك'}<input required name="answer" ${numberQ?'inputmode="decimal"':''} autocomplete="off"></label>`
 const signal=page(`<div class="quest"><i></i><small>فريق ${num(profile.teamId)} · ${kindLabel}</small>
 <h2>${esc(puzzle&&q.type==='Text'?legacyTitle:q.question)}</h2></div>
 <form>${photoSection}${answerSection}
 <div class="cool"><span></span></div>${alertBox}<button class="primary">تأكيد الإجابة</button></form>${back}`)
 $('.back').onclick=()=>home('main',false,null,true)
 awake(signal)
 let until=Date.parse(q.retryAt)||0,sending=false,expired=false,photoFile=null,previewUrl=null
 const btn=$('.primary'),form=$('form'),cool=$('.cool')
 signal.addEventListener('abort',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl)},{once:true})

 if(requiresPhoto){
  const photoInput=form.elements.photo
  const preview=$('#challengePreview')
  const clearPhoto=()=>{
   if(previewUrl)URL.revokeObjectURL(previewUrl)
   previewUrl=null;photoFile=null;photoInput.value='';preview.hidden=true
   preview.querySelector('img').removeAttribute('src')
   $('.upload span').textContent='اختار صورة التحدي'
   tick()
  }
  preview.querySelector('button').onclick=clearPhoto
  photoInput.onchange=async()=>{
   const f=photoInput.files[0]
   if(!f)return clearPhoto()
   $('#error').textContent=''
   $('.upload span').textContent='بنجهّز الصورة…'
   try{
    const optimized=await compressPhoto(f,{maxDimension:1280,quality:0.78})
    if(signal.aborted)return
    if(previewUrl)URL.revokeObjectURL(previewUrl)
    photoFile=optimized
    previewUrl=URL.createObjectURL(optimized)
    preview.querySelector('img').src=previewUrl
    preview.hidden=false
    $('.upload span').textContent=`جاهزة (${formatBytes(optimized.size)})`
    tick()
   }catch(err){
    if(signal.aborted)return
    clearPhoto()
    warn(err)
   }
  }
 }

 if(puzzle){
  const order=[]
  function draw(){
   $('.slots').innerHTML=words.map((_,i)=>i<order.length?`<button type="button">${esc(words[order[i]])}</button>`:`<span>${num(i+1)}</span>`).join('')
   $('.tiles').innerHTML=words.map((word,i)=>`<button type="button" ${order.includes(i)?'disabled':''}>${esc(word)}</button>`).join('')
   form.querySelectorAll('.slots button').forEach((b,i)=>b.onclick=()=>{order.splice(i,1);draw()})
   form.querySelectorAll('.tiles button').forEach((b,i)=>b.onclick=()=>{order.push(i);draw()})
   form.elements.answer.value=order.length===words.length?order.map(i=>words[i]).join(' '):''
   tick()
  }
  form.onreset=()=>{order.length=0;draw()}
  draw()
 }
 form.oninput=tick
 function tick(){
  const left=Math.ceil((until-Date.now())/1000)
  const hasAnswer=!requiresAnswer||Boolean(form.elements.answer?.value?.trim())
  const hasPhoto=!requiresPhoto||Boolean(photoFile)
  btn.disabled=expired||sending||left>0||!hasAnswer||!hasPhoto
  cool.hidden=left<=0
  cool.style.setProperty('--left',Math.max(0,Math.min(100,(until-Date.now())/200))+'%')
  btn.textContent=left>0?'إجابة غلط، جرّب بعد '+num(left)+' ثانية':sending?'بنراجع إجابتك…':requiresPhoto&&!requiresAnswer?'رفع الصورة وتأكيد':'تأكيد الإجابة'
 }
 tick();timer(tick,250,signal)
 function error(e){
  if(signal.aborted)return
  if(e.code==='RETRY_COOLDOWN'){until=Date.parse(e.retryAt)||Date.now()+20000;return}
  if(['LOCK_EXPIRED','NOT_LOCK_HOLDER','SOLVED','GAME_ENDED'].includes(e.code))expired=true
  warn(e)
 }
 async function beat(){
  if(!expired&&!sending&&!document.hidden)try{await api('/heartbeat',id)}catch(e){error(e)}
 }
 timer(beat,10000,signal)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){awake(signal);beat()}},{signal})
 $('form').onsubmit=async e=>{
  e.preventDefault()
  if(btn.disabled)return
  const raw=requiresAnswer?String(new FormData(e.target).get('answer')||''):''
  const answer=choice?raw:ascii(raw.trim())
  if(requiresAnswer&&!answer)return warn('اكتب إجابتك')
  if(requiresPhoto&&!photoFile)return warn('ارفع الصورة الأول')
  sending=true;tick();$('#error').textContent=''
  try{
   let r
   if(requiresPhoto){
    const fd=new FormData()
    fd.set('teamChallengeId',String(q.teamChallengeId))
    fd.set('photo',photoFile)
    if(requiresAnswer)fd.set('answer',answer)
    r=await api('/answer/photo',fd,false,'POST')
   }else{
    r=await api('/answer',{...id,answer})
   }
   if(signal.aborted)return
   if(!r.correct){
    if(requiresAnswer&&form.elements.answer&&!puzzle&&!choice)form.elements.answer.value=''
    else if(!requiresPhoto)form.reset()
    until=Date.parse(r.retryAt)||Date.now()+20000
   }else{
    page(`<div class="win"><div class="burst">${Array.from({length:18},(_,i)=>`<span style="--a:${20*i}deg">✦</span>`).join('')}</div><i></i><h1>مبروك!</h1><p>فتحت رقم جديد لفريقك</p><strong>${num(r.digit)}</strong><h2>الخانة رقم ${num(r.position)}</h2><button class="primary">رجوع للرئيسية</button></div>`)
    $('.primary').onclick=()=>home('main',false,null,true)
   }
  }catch(err){error(err)}finally{sending=false;tick()}
 }
}

window.addEventListener('pagehide',()=>controller?.abort())
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(get('token'))landing()
else auth()

async function memories(){
 if(!profile||!get('token'))return
 const m=profile
 const signal=page(`<div class="wall">
 <section class="stream"><h1>ذكرياتنا <span>✦</span></h1>
 <p>شارك لحظتك مع كل الفرق.</p>
 <form id="composer" class="paper">
 <div class="author">${avatar(me(m))}<strong>${esc(m.fullName)}</strong>${teamBadge(m)}</div>
 <textarea aria-label="نص الذكرى" maxlength="1000" rows="3" placeholder="إيه أجمل لحظة عشتها النهارده؟"></textarea>
 <div id="previewPic" hidden><img alt="معاينة الصورة"><button type="button" aria-label="إزالة الصورة">×</button></div>
 <div class="actions"><label class="attach">${icon('image')} إضافة صورة<input type="file" accept="image/jpeg,image/png,image/webp"></label>
 <button class="primary" id="publish" disabled>نشر ${icon('arrow')}</button></div>
 </form>
 ${alertBox}
 <div class="wallTitle"><h3>آخر الذكريات</h3><button class="link" id="updateWall">${icon('refresh')} تحديث</button></div>
 <div id="posts" aria-live="polite"><p>بنحمّل الذكريات…</p></div>
 <button class="secondary" id="loadMore" hidden>عرض ذكريات أقدم</button></section>
 <div class="playPanel">${sky()}<h2>رحلة الكنز</h2><p>فريق ${num(m.teamId)} حلّ ${num(m.solvedCount)} من ${num(m.totalChallenges)} تحديات</p><button id="toGame">افتح اللعبة ${icon('arrow')}</button></div>
 </div>`,false,'wall')
 $('.game article').classList.add('wallPage')
 $('#toGame').onclick=()=>home('main',false,null,true)
 loadPhotos(signal)

 const form=$('#composer'),area=$('textarea'),file=$('.attach input'),preview=$('#previewPic'),publish=$('#publish'),loadMoreBtn=$('#loadMore')
 let attachment,previewUrl,busy=false,items=[],hasMore=false,nextBeforeId=null,loadingFeed=false,loadedPages=0
 signal.addEventListener('abort',()=>{
  if(previewUrl)URL.revokeObjectURL(previewUrl)
 },{once:true})

 function drawPosts(){
  const container=$('#posts')
  container.innerHTML=items.map(post=>{
   const stamp=new Date(post.createdAtUtc).toLocaleString('ar-EG',{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'})
   const authorAvatar=post.authorPhotoUrl
    ?`<span class="avatar" data-photo="${esc(post.authorPhotoUrl)}">${esc((post.authorName||'?')[0])}</span>`
    :`<span class="avatar">${esc((post.authorName||'?')[0])}</span>`
   const picture=post.photoUrl
    ?`<img class="memoryPhoto" data-photo="${esc(post.photoUrl)}" loading="lazy" alt="صورة من ${esc(post.authorName)}">`
    :''
   const [teamName,teamHex]=color(post.authorTeamColor)
   return `<div class="paper post" data-id="${post.id}">
    <div class="author">${authorAvatar}<div><strong>${esc(post.authorName)}</strong><small>فريق ${num(post.authorTeamId)} · ${teamName} · ${stamp}</small></div><span class="badge"><b style="background:${teamHex}"></b>${esc(post.authorTeamGroup)}</span></div>
    ${post.content?`<p dir="auto">${esc(post.content)}</p>`:''}${picture}
    <div class="actions"><button class="like link" aria-pressed="${post.isLikedByMe}">${icon('heart')} ${post.isLikedByMe?'حبيت الذكرى':'أحببت'} ${post.likesCount?num(post.likesCount):''}</button>
    ${post.canDelete?'<button class="remove link">حذف</button>':''}</div></div>`
  }).join('')||`<div class="empty">${icon('image')}<strong>لسّه مفيش ذكريات</strong><p>شارك أول صورة أو اكتب موقف من يومك.</p></div>`
  loadMoreBtn.hidden=!hasMore
  loadPhotos(signal)
 }

 async function loadFeed(append=false){
  if(loadingFeed||signal.aborted)return
  loadingFeed=true
  try{
   const res=await listMemories(append?nextBeforeId:null,20)
   if(signal.aborted)return
   if(append){
    loadedPages++
    const existing=new Set(items.map(i=>i.id))
    items=[...items,...res.items.filter(i=>!existing.has(i.id))]
    hasMore=res.hasMore
    nextBeforeId=res.nextBeforeId
   }else{
    loadedPages=1
    items=res.items
    hasMore=res.hasMore
    nextBeforeId=res.nextBeforeId
   }
   drawPosts()
  }catch(e){if(!signal.aborted)warn(e)}
  finally{loadingFeed=false}
 }

 $('#posts').onclick=async e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const id=Number(btn.closest('.post').dataset.id)
  const remove=btn.classList.contains('remove')
  if(remove&&!confirm('تحب تحذف الذكرى دي؟'))return
  btn.disabled=true
  $('#error').textContent=''
  try{
   if(remove){
    await deleteMemory(id)
    clearSessionPhotos(`/api/memories/${id}/`)
    items=items.filter(i=>i.id!==id)
    if(!signal.aborted)drawPosts()
   }else{
    const updated=await toggleMemoryLike(id)
    const target=items.find(i=>i.id===id)
    if(target){target.likesCount=updated.likesCount;target.isLikedByMe=updated.isLikedByMe}
    if(!signal.aborted)drawPosts()
   }
  }catch(err){if(!signal.aborted){btn.disabled=false;warn(err)}}
 }

 function update(){publish.disabled=busy||!(area.value.trim()||attachment)}
 function clearPhoto(){
  if(previewUrl)URL.revokeObjectURL(previewUrl)
  previewUrl=null;attachment=null;file.value='';preview.hidden=true
  preview.querySelector('img').removeAttribute('src')
  update()
 }
 area.oninput=update
 preview.querySelector('button').onclick=clearPhoto
 file.onchange=async()=>{
  const f=file.files[0]
  if(!f)return
  clearPhoto()
  $('#error').textContent=''
  try{
   const optimized=await compressPhoto(f,{maxDimension:1080,quality:0.75})
   if(signal.aborted)return
   const img=preview.querySelector('img')
   const url=previewUrl=URL.createObjectURL(optimized)
   img.src=url
   attachment=optimized
   preview.hidden=false
   update()
  }catch(err){
   if(!signal.aborted){clearPhoto();warn(err)}
  }
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(publish.disabled)return
  busy=true;update()
  $('#error').textContent=''
  try{
   const created=await createMemory(area.value.trim(),attachment)
   if(signal.aborted)return
   area.value='';clearPhoto()
   items=[created,...items.filter(i=>i.id!==created.id)]
   drawPosts()
   $('#posts').scrollIntoView({block:'nearest'})
  }catch(err){if(!signal.aborted)warn(err)}
  finally{busy=false;update()}
 }
 loadMoreBtn.onclick=()=>loadFeed(true)
 $('#updateWall').onclick=()=>{clearSessionPhotos('/api/memories/');loadFeed(false)}
 timer(()=>{if(!document.hidden&&!busy&&loadedPages<=1)loadFeed(false)},15000,signal)
 await loadFeed(false)
}
