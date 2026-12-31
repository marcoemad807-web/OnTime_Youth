import {logo,sky} from './art.js'
import {wallStore} from './memories.js'
import {get,set,api,authenticate} from './api.js'
import {camera,readFile} from './camera.js'

const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const num=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d])
const ascii=s=>s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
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
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`

const errors={NOT_YOUR_TEAM:'التحدي ده مش لتيمك',LOCKED:'زميلك بيحل تحدي',TEAM_BUSY:'زميلك بيحل تحدي',CHANCE_USED:'استخدمت فرصتك',SOLVED:'التحدي اتحل',CHALLENGE_NOT_FOUND:'الكود ده مش صالح',TEAM_FULL:'الفريق اكتمل، اختار لون تاني',PHONE_EXISTS:'الرقم مسجّل بالفعل. سجّل دخولك.',REGISTRATION_CLOSED:'التسجيل مقفول حاليًا',LOCK_EXPIRED:'انتهت مهلة التحدي، امسح الكود تاني',NOT_LOCK_HOLDER:'التحدي مش متاح ليك دلوقتي',GAME_NOT_STARTED:'اللعبة لسه مبدأتش',GAME_ENDED:'اللعبة خلصت',INVALID_CREDENTIALS:'راجع رقم الموبايل. لو ده جهاز جديد ومش قادر تدخل، تواصل مع الأدمن.',RATE_LIMITED:'محاولات كتير، استنى شوية وجرّب تاني'}
const palette={red:['أحمر','#df5049'],blue:['أزرق','#3577d5'],green:['أخضر','#169771'],orange:['برتقالي','#f48c26'],purple:['بنفسجي','#8858cc'],pink:['وردي','#ec6ca3'],yellow:['أصفر','#f2c32b'],turquoise:['فيروزي','#18bac4'],brown:['بني','#885537'],black:['أسود','#222']}
const color=c=>{
 const name=String(c??'').trim()
 const known=palette[name.toLowerCase()]||Object.values(palette).find(([label])=>label===name)
 if(known)return known
 const extra={'بمبي':'#ec6ca3','لبني':'#59bee9'}
 return [esc(name),extra[name]||(/^#[0-9a-f]{6}$/i.test(name)?name:'#999')]
}
let controller,urls=[],pending=token(location.href),profile
function token(raw){
 try{
  if(!/^(https?:\/\/|\/scan[/?])/i.test(raw))return ''
  const url=new URL(raw,location.protocol==='file:'?'http://localhost':location.origin)
  if(!/^\/scan(?:\/|$)/.test(url.pathname))return ''
  return url.searchParams.get('code')||decodeURIComponent(url.pathname.match(/^\/scan\/([^/]+)\/?$/)?.[1]||'')
 }catch{return ''}
}
if(pending)history.replaceState(null,'','/')
const alertBox='<p role="alert" id="error"></p>'
function warn(e){
 if(e.status===401&&get('token')){set('token',null);profile=null;auth();e='انتهت الجلسة، سجّل دخولك تاني'}
 $('#error').textContent=typeof e==='string'?e:errors[e.code]||e.message&&e.code&&e.message||'تعذّر الاتصال، جرّب تاني'
}
function page(html,entry=false,section=''){
 controller?.abort()
 controller=new AbortController()
 urls.forEach(URL.revokeObjectURL);urls=[]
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
  $('#main').onclick=()=>home()
  $('#group').onclick=()=>home('team')
  $('#account').onclick=()=>profile&&showProfile(me(profile))
 }
 if(!entry)$('#logout').onclick=()=>{set('token',null);pending='';profile=null;auth()}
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
 <p>${register?'سجّل بياناتك عشان تنضم لفريقك.':'سجّل دخولك وكمّل رحلة البحث عن الكنز.'}</p>
 <nav><button class="${register?'':'selected'}">تسجيل الدخول</button><button class="${register?'selected':''}">إنشاء حساب</button></nav>
 <form>
 ${register?`<div class="row"><label>الاسم الثنائي<input name="fullName" required placeholder="الاسم الأول واسم العائلة" autocomplete="name"></label><label>السن<input name="age" required type="number" min="1" max="120" placeholder="١٨"></label></div>`:''}
 <label>رقم الموبايل<div class="field">${icon('phone')}<input type="tel" inputmode="tel" name="phone" dir="ltr" autocomplete="tel" required placeholder="01X XXXX XXXX"></div></label>
 ${register?`<label class="upload">${icon('camera')}<span>اختار صورة شخصية</span><input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required></label>
 <label>لون الفريق <small>(اختياري)</small></label><div id="colors">بنحمّل الفرق…</div>` :''}
 ${alertBox}<button class="primary">${register?'إنشاء حساب':'دخول'} ${icon('arrow')}</button>
 </form>

 <small id="connection" role="status">بنتأكد من الاتصال بالسيرفر…</small>
 `,true)
 $('nav button').onclick=()=>auth()
 $('nav button+button').onclick=()=>auth(true)
 const form=$('form')
 api('/health').then(data=>{
  if(!signal.aborted)$('#connection').textContent=data.status==='Healthy'?'● النسخة المتصلة بالسيرفر':'السيرفر مش جاهز حاليًا'
 }).catch(()=>{if(!signal.aborted)$('#connection').textContent='تعذّر التأكد من حالة السيرفر. جرّب تحديث الصفحة.'})
 if(register){
  const photo=form.elements.photo
  photo.onchange=()=>{
   const file=photo.files[0]
   $('.upload span').textContent=file?.name||'اختار صورة شخصية'
   if(file?.size>5242880){photo.value='';$('.upload span').textContent='اختار صورة أصغر من ٥ ميجا'}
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
  }
  if($('.primary').disabled)return
  $('.primary').disabled=true
  try{await authenticate(form);landing()}catch(e){
   if(signal.aborted)return
   $('.primary').disabled=false

   warn(e)
  }
 }
}

const back='<button class="link back">→ رجوع للرئيسية</button>'
const avatar=x=>`<span class="avatar" data-photo="${esc(x.photoUrl)}">${esc(x.fullName[0])}</span>`
const me=m=>({...m,id:m.userId})
function loadPhotos(active){
 const photos=new Map()
 for(const el of document.querySelectorAll('[data-photo]')){
  const path=el.dataset.photo
  if(!path.startsWith('/api/me/'))continue
  if(!photos.has(path))photos.set(path,api(path.slice(4),null,true).then(url=>{
   if(active.aborted)URL.revokeObjectURL(url)
   else urls.push(url)
   return url
  }))
  photos.get(path).then(url=>{if(!active.aborted)el.innerHTML=`<img src="${url}" alt="">`}).catch(()=>{})
 }
}
function teamBadge(m){
 const [name,hex]=color(m.teamColor)
 return `<span class="badge"><b style="background:${hex}"></b>فريق ${num(m.teamId)} <span>·</span> ${name}</span>`
}
function showProfile(x){
 const own=x.id===profile.userId
 const signal=page(`${back}<div class="profileCard"><div class="profileTop">${sky()}</div>
 ${avatar(x)}<h2>${esc(x.fullName)}</h2>${teamBadge(profile)}
 </div>
 ${own?`<form class="edit">
 <label class="upload">${icon('camera')}<span>تغيير صورتي</span><input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
 <small>لتعديل اسمك أو سنك، تواصل مع الأدمن.</small>
 ${alertBox}<button class="primary">حفظ التغييرات ${icon('check')}</button></form>`:`<button class="secondary" id="team">عرض باقي الفريق</button>`}`,false,own?'account':'team')
 $('.back').onclick=home
 loadPhotos(signal)
 if(!own){$('#team').onclick=()=>home('team');return}
 const form=$('.edit'),photo=form.elements.photo
 photo.onchange=()=>{
  const f=photo.files[0]
  if(!f)return
  if(f.size>5242880||!['image/jpeg','image/png','image/webp'].includes(f.type)){
   photo.value=''
   return warn('اختار صورة JPG أو PNG أو WebP بحجم لحد ٥ ميجا')
  }
  $('#error').textContent=''
  const url=URL.createObjectURL(f)
  urls.push(url)
  $('.profileCard .avatar').innerHTML=`<img src="${url}" alt="">`
  $('.upload span').textContent='اختار صورة تانية'
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const f=photo.files[0]


  if(!f)return warn('اختار صورة جديدة الأول')
  $('.primary').disabled=true
  try{
   if(f){
    const data=new FormData()
    data.set('photo',f)
    await api('/me/photo',data)
   }

   if(!signal.aborted)home('main',true)
  }catch(e){if(!signal.aborted){$('.primary').disabled=false;warn(e)}}
 }
}
function landing(){return home()}
async function home(section='main',saved=false,updated=null){
 if(!['team','wall'].includes(section))section='main'
 const signal=page('<p>بنحمّل بيانات فريقك…</p>'+alertBox+'<button class="link" id="reload">تحديث</button>')
 $('#reload').onclick=home
 try{
  const m=updated||await api('/me')
  if(signal.aborted)return
  profile=m
  if(pending){const code=pending;pending='';return scan(code)}
  if(section==='wall')return memories()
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
  </div></section>`:`<div class="greeting"><h1>فريقي</h1>${teamBadge(m)}</div>`}
  ${alertBox}<h3><span>${icon('team')} أعضاء الفريق <small>${num(m.memberCount)}</small></span> <button id="refresh" class="link">${icon('refresh')} تحديث</button></h3>
  <div class="members">${m.members.map(x=>`<button>${avatar(x)}<span>${esc(x.fullName)}${x.id===m.userId?'<small>أنا</small>':''}</span>${icon('left')}</button>`).join('')}</div>`,false,section)
  if($('#scan'))$('#scan').onclick=scanner
  if($('#self'))$('#self').onclick=()=>showProfile(me(m))
  document.querySelectorAll('.members button').forEach((button,i)=>button.onclick=()=>{
   const x=m.members[i]
   showProfile(x.id===m.userId?me(m):x)
  })
  $('#refresh').onclick=()=>home(section)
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
      await home(section,false,latest)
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
 $('.back').onclick=home
 $('#retry').onclick=scanner

 function receive(raw){
  if(signal.aborted)return
  const code=raw&&(token(raw)||(/^[\w.~-]+$/.test(raw)?raw:''))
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
   $('#checking').remove()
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
 const choice=q.type==='Choice',servant=q.type==='ServantCode'
 const [title,bank]=q.question.split(/\r?\n\[ترتيب\]\s*/)
 const words=q.type==='Text'&&bank?.split('|').map(w=>w.trim()).filter(Boolean)
 const puzzle=words?.length>1
 const signal=page(`<div class="quest"><i></i><small>فريق ${num(profile.teamId)} · ${choice?'اختيار من متعدد':servant?'مهمة الفريق':puzzle?'ترتيب كلمات':'سؤال'}</small>
 <h2>${esc(puzzle?title:q.question)}</h2></div>
 <form>${puzzle?`<input type="hidden" name="answer"><div class="slots" aria-live="polite"></div><div class="tiles"></div><small>دوس على الكلمات بالترتيب. دوس على كلمة فوق عشان ترجعها.</small>`:choice?q.options.map((x,i)=>`<label class="option"><input required type="radio" name="answer" value="${esc(x)}"><b>${num(i+1)}</b>${esc(x)}${icon("check")}</label>`).join(''):`<label>${servant?'كود الخادم':'إجابتك'}<input required name="answer" autocomplete="off"></label>`}
 <div class="cool"><span></span></div>${alertBox}<button class="primary">تأكيد الإجابة</button></form>${back}`)
 $('.back').onclick=home
 awake(signal)
 let until=Date.parse(q.retryAt)||0,sending=false,expired=false
 const btn=$('.primary'),form=$('form'),cool=$('.cool')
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
  btn.disabled=expired||sending||left>0||!form.elements.answer.value.trim()
  cool.hidden=left<=0
  cool.style.setProperty('--left',Math.max(0,Math.min(100,(until-Date.now())/200))+'%')
  btn.textContent=left>0?'إجابة غلط، جرّب بعد '+num(left)+' ثانية':sending?'بنراجع إجابتك…':'تأكيد الإجابة'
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
  const raw=new FormData(e.target).get('answer')
  const answer=choice?raw:ascii(raw.trim())
  if(!answer)return warn('اكتب إجابتك')
  sending=true;tick();$('#error').textContent=''
  try{
   const r=await api('/answer',{...id,answer})
   if(signal.aborted)return
   if(!r.correct){form.reset();until=Date.parse(r.retryAt)||Date.now()+20000}
   else{
    page(`<div class="win"><div class="burst">${Array.from({length:18},(_,i)=>`<span style="--a:${20*i}deg">✦</span>`).join('')}</div><i></i><h1>مبروك!</h1><p>فتحت رقم جديد لفريقك</p><strong>${num(r.digit)}</strong><h2>الخانة رقم ${num(r.position)}</h2><button class="primary">رجوع للرئيسية</button></div>`)
    $('.primary').onclick=home
   }
  }catch(e){error(e)}finally{sending=false;tick()}
 }
}
window.addEventListener('pagehide',()=>controller?.abort())
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(get('token'))landing()
else auth()


async function memories(){
 if(!profile||!get('token'))return
 const m={...profile,wallKey:'player-'+profile.userId}
 const signal=page(`<div class="wall">
 <section class="stream"><h1>ذكرياتنا <span>✦</span></h1>
 <p>احتفظ بلحظاتك على الجهاز ده.</p>
 <form id="composer" class="paper">
 <div class="author">${avatar(me(m))}<strong>${esc(m.fullName)}</strong>${teamBadge(m)}</div>
 <textarea aria-label="نص الذكرى" maxlength="1500" rows="3" placeholder="إيه أجمل لحظة عشتها النهارده؟"></textarea>
 <div id="previewPic" hidden><img alt="معاينة الصورة"><button type="button" aria-label="إزالة الصورة">×</button></div>
 <div class="actions"><label class="attach">${icon('image')} إضافة صورة<input type="file" accept="image/jpeg,image/png,image/webp"></label>
 <button class="primary" id="publish" disabled>حفظ ${icon('arrow')}</button></div>
 </form>
 <small class="localNote">محفوظة في المتصفح ده بس ومش ظاهرة للاعبين التانيين.</small>
 ${alertBox}
 <div class="wallTitle"><h3>آخر الذكريات</h3><button class="link" id="updateWall">${icon('refresh')} تحديث</button></div>
 <div id="posts" aria-live="polite"></div></section>
 <div class="playPanel">${sky()}<h2>رحلة الكنز</h2><p>فريق ${num(m.teamId)} حلّ ${num(m.solvedCount)} من ${num(m.totalChallenges)} تحديات</p><button id="toGame">افتح اللعبة ${icon('arrow')}</button></div>
 </div>`,false,'wall')
 $('.game article').classList.add('wallPage')
 $('#toGame').onclick=()=>home()
 loadPhotos(signal)
 const db=wallStore(m.wallKey)
 const form=$('#composer'),area=$('textarea'),file=$('.attach input'),preview=$('#previewPic'),publish=$('#publish')
 let attachment,previewUrl,postUrls=[],generation=0,busy=false
 const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('on-time-wall'):null
 signal.addEventListener('abort',()=>{
  channel?.close()
  db.close()
  if(previewUrl)URL.revokeObjectURL(previewUrl)
  postUrls.forEach(URL.revokeObjectURL)
 },{once:true})
 const fail=()=>{if(!signal.aborted)warn('تعذّر الوصول لذكريات المتصفح. تأكّد إن التخزين متاح وفيه مساحة كفاية.')}
 async function render(){
  const version=++generation
  try{
   const posts=await db.list()
   if(signal.aborted||version!==generation)return
   const top=window.scrollY
   postUrls.forEach(URL.revokeObjectURL);postUrls=[]
   const container=$('#posts')
   container.innerHTML=posts.reverse().map(post=>{
    const own=post.owner===m.wallKey,liked=post.likes.includes(m.wallKey)
    const stamp=new Date(post.time).toLocaleString('ar-EG',{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'})
    let picture=''
    if(post.photo){
     const url=URL.createObjectURL(post.photo);postUrls.push(url)
     picture=`<img class="memoryPhoto" src="${url}" loading="lazy" alt="صورة من ${esc(post.name)}">`
    }
    return `<div class="paper post" data-id="${post.id}">
     <div class="author"><span class="avatar">${esc(post.name[0])}</span><div><strong>${esc(post.name)}</strong><small>فريق ${num(post.team)} · ${stamp}</small></div></div>
     ${post.text?`<p dir="auto">${esc(post.text)}</p>`:''}${picture}
     <div class="actions"><button class="like link" aria-pressed="${liked}">${icon('heart')} ${liked?'حبيت الذكرى':'أحببت'} ${post.likes.length?num(post.likes.length):''}</button>
     ${own?'<button class="remove link">حذف</button>':''}</div></div>`
   }).join('')||`<div class="empty">${icon('image')}<strong>لسّه مفيش ذكريات</strong><p>احفظ أول صورة أو اكتب موقف من يومك.</p></div>`
   window.scrollTo(0,top)
  }catch{fail()}
 }
 $('#posts').onclick=async e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const remove=btn.classList.contains('remove')
  if(remove&&!confirm('تحب تحذف الذكرى دي؟'))return
  btn.disabled=true
  try{
   await db.change(Number(btn.closest('.post').dataset.id),remove?'delete':'like')
   if(!signal.aborted){channel?.postMessage('refresh');render()}
  }catch{btn.disabled=false;fail()}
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
  if(f.size>5242880||!['image/jpeg','image/png','image/webp'].includes(f.type))return warn('اختار صورة JPG أو PNG أو WebP لحد ٥ ميجا.')
  const img=preview.querySelector('img')
  const url=previewUrl=URL.createObjectURL(f)
  img.src=url
  try{
   await img.decode()
   if(signal.aborted||url!==previewUrl)return
   attachment=f;preview.hidden=false;update()
  }catch{if(!signal.aborted&&url===previewUrl){clearPhoto();warn('الصورة دي مش بتفتح. اختار صورة تانية.')}}
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(publish.disabled)return
  busy=true;update()
  $('#error').textContent=''
  try{
   await db.publish({text:area.value.trim(),photo:attachment,name:m.fullName,team:m.teamId})
   if(signal.aborted)return
   area.value='';clearPhoto()
   channel?.postMessage('refresh')
   await render()
   if(!signal.aborted)$('#posts').scrollIntoView({block:'nearest'})
  }catch{fail()}finally{busy=false;update()}
 }
 if(channel)channel.onmessage=render
 $('#updateWall').onclick=render
 await render()
}
