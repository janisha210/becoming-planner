function personal(first=false){
 modal(first?'Make Becoming yours':'My preferences','<p>Rename a category and tick it to include its suggested tasks. You can change these choices in Preferences.</p><label>Display name (optional)</label><input id="nickname" maxlength="30" placeholder="First name" value="'+esc(storeUser.nickname)+'">'+goals.map((g,i)=>'<label class="row" style="padding:7px"><input class="includeGoal" type="checkbox" '+((first?![0,1,2,4,13].includes(i):hiddenGoals().includes(i))?'':'checked')+'><input class="goalLabel" aria-label="'+templates[i]+' name" maxlength="40" style="min-width:0;width:80%" value="'+g+'"></label>').join('')+btn(first?'Build my first plan':'Save preferences','setPrefs()','primary'))
}
function setPrefs(){
 storeUser.nickname=$('#nickname').value.trim()
 storeUser.hidden=JSON.stringify([...document.querySelectorAll('.includeGoal')].flatMap((el,i)=>el.checked?[]:[i]))
 log.profile={labels:[...document.querySelectorAll('.goalLabel')].map(e=>e.value.trim()),nickname:storeUser.nickname,hidden:JSON.parse(storeUser.hidden)};loadLabels();plan();dlg.close();go(0)
}
function currentLeads(){
 return '<div class="card"><h2>Find opportunities</h2>'+link('Browse internships','https://unstop.com/internships')+'</div>'
}
let alertKey
async function loadAlerts(){
 const el=$('#alerts');if(!el)return
 el.innerHTML='<div class="card"><h2>Internship alerts</h2><p>Hourly checks of Remotive and selected Greenhouse boards for paid remote or summer leads in India. Verify start dates and eligibility.</p>'+btn('Enable & test','notifyMe(true)','primary')+btn('Disable','notifyMe(false)')+'<p id="pushmsg" role="status"></p><div id="feed"></div></div>'
 try{
 const a=await alertAPI({});alertKey=a.key
 el.querySelector('#feed').innerHTML='<small>'+(a.checked?'Checked '+new Date(a.checked).toLocaleString():'First scan pending')+'</small>'+a.feed.map(j=>'<div class="choice">'+link(esc(j.company+' · '+j.title),j.url)+'<p>'+esc(j.area+' · '+j.salary)+' · '+(j.summer?'Summer':'Remote')+'</p></div>').join('')
 }catch{el.querySelector('#feed').textContent='Feed offline. Try again later.'}
}
async function notifyMe(enable){
 const m=$('#pushmsg')
 try{
 if(!('serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window))throw Error('Use a supported browser. On iPhone add Becoming to your Home Screen and open it there.')
 if(enable&&await Notification.requestPermission()!=='granted')throw Error('Notifications are blocked in your browser settings.')
 await navigator.serviceWorker.register('/sw.js')
 const pm=(await navigator.serviceWorker.ready).pushManager
 let subscription=await pm.getSubscription()
 if(enable&&!subscription)subscription=await pm.subscribe({userVisibleOnly:true,applicationServerKey:alertKey||(await alertAPI({})).key})
 if(subscription){await alertAPI({subscription,remove:!enable});if(!enable)await subscription.unsubscribe()}
 m.textContent=enable?'Test sent. Alerts are enabled for this browser.':'Alerts disabled on this browser.'
 }catch(e){m.textContent=e.message}
}
const origRender=render
render=function(){origRender();$('nav').insertAdjacentHTML('beforeend',btn(ic(2)+'Preferences','personal()'));$('.profile div b').textContent=storeUser.nickname||'My profile'}
const oldMore=moreMenu
moreMenu=function(){oldMore();dlg.insertAdjacentHTML('beforeend',btn('Preferences','personal()'))}
render()
if(location.search.includes('opportunities=1'))go(5)


let welcomed=false
window.restoreProfile=()=>{
 const p=[today,...past].map(d=>db[d]?.profile).find(Boolean)
 if(p){
  const before=goals.join();loadLabels();if(storeUser.nickname!==p.nickname||before!==goals.join()){storeUser.nickname=p.nickname;render()}
  welcomed=true
 }else if(!welcomed&&!dlg.open){
  welcomed=true
  personal(!storeUser.hidden&&!past.length&&!log.checked&&!log.tasks.some(t=>t.done||t.custom))
 }
}
if(cloudText.startsWith('Synced'))window.restoreProfile()
