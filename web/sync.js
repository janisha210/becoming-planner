if(log.fresh){plan();delete log.fresh}
const stringify=JSON.stringify
function identify(data){
 for(const [date,l] of Object.entries(data)){
  let indexes={}
  for(const t of l.tasks){
   let k=t.i
   indexes[k]=(indexes[k]||0)+1
   t.uid??=t.custom?'legacy-'+date+'-'+k+'-'+t.title+'-'+indexes[k]:date+'-'+k+'-'+indexes[k]
  }
 }
 return data
}
function merge(base,local,remote,key=''){
 const eq=(a,b)=>stringify(a)===stringify(b)
 if(eq(base,local))return remote
 if(eq(base,remote)||eq(local,remote))return local
 if(local===undefined)return remote
 if(remote===undefined)return local
 if(key==='tasks'){
  const map=ts=>Object.fromEntries((ts||[]).map(t=>[t.uid,t]))
  return Object.values(merge(map(base),map(local),map(remote)))
 }
 if(Array.isArray(local)&&Array.isArray(remote))return local
 if(local&&remote&&typeof local==='object'&&typeof remote==='object'){
  let result={}
  for(let k of new Set([...Object.keys(remote),...Object.keys(local)])){
   let v=merge(base?.[k],local[k],remote[k],k)
   if(v!==undefined)result[k]=v
  }
  return result
 }
 if(typeof local==='string'&&typeof remote==='string'&&/^\d+$/.test(key)&&local&&remote)return [...new Set([remote,local])].join(' / ')
 return local
}
let snapshot=JSON.parse(storeUser.lastCloud||'{}'),busy=false,pending,cloudText='Connecting…',editing=()=>dlg.open||document.activeElement.matches('input:not([type=checkbox]),textarea,select')
if(!storeUser.beforeSync)storeUser.beforeSync=storeUser.becoming
const priorSave=save
identify(db)
function statusCloud(s){cloudText=s;let el=$('#cloud');if(el)el.textContent='☁  '+s}
function queue(){clearTimeout(pending);pending=setTimeout(syncNow,750)}
save=function(){
 for(const t of log.tasks)if(!t.uid)t.uid=crypto.randomUUID()
 let dirty=stringify(db)!==storeUser.becoming
 priorSave()
 if(dirty){statusCloud('Saving…');queue()}
}
const preSyncRender=render
render=function(){
 preSyncRender()
 let foot=$('main > small:last-child')
 if(foot)foot.outerHTML='<button id="cloud" class="link" onclick="syncNow()"></button><small> · India time</small>'
 statusCloud(cloudText)
}
async function syncNow(){
 if(busy)return
 busy=true
 try{
  let r=await (window.accountFetch||fetch)('/api/state',{cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!r.ok){statusCloud(r.status===401?'Sign in to sync':'Offline · retry');return}
  let {rev,data}=await r.json()
  identify(data)
  let local=JSON.parse(stringify(db))
  if(!snapshot[today]&&data[today]&&!log.checked&&!log.tasks.some(t=>t.done||t.custom||t.active)&&!Object.keys(log.notes).length&&!Object.keys(log.next).length)delete local[today]
  let merged=merge(snapshot,local,data)
  if(!merged[today])merged[today]=db[today]
  if(stringify(merged)!==stringify(db)){
   if(editing()){queue();return}
   let hist=Object.keys(merged).filter(d=>d<today).sort().reverse()
   let recalc=!data[today]&&!log.checked&&!log.tasks.some(t=>t.done||t.custom)&&hist[0]!==past[0]
   db=merged;past=hist;prev=db[past[0]];log=db[today]
   if(recalc)plan()
   priorSave();render()
  }
  let payload=stringify(merged)
  if(payload!==stringify(data)){
   let w=await (window.accountFetch||fetch)('/api/state',{method:'POST',headers:{'Content-Type':'application/json','X-Becoming':'1'},body:stringify({rev,data:merged}),signal:AbortSignal.timeout(12000)})
   if(w.status===409){queue();return}
   if(!w.ok){statusCloud('Local only · retry');return}
  }
  storeUser.lastCloud=payload;snapshot=JSON.parse(payload)
  if(stringify(db)!==payload){queue();return}
  statusCloud('Synced · refresh');window.restoreProfile?.()
 }catch{statusCloud('Offline · retry')}finally{busy=false}
}
window.addEventListener('online',syncNow)
window.addEventListener('focus',syncNow)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncNow()})
setInterval(()=>{if(!document.hidden)syncNow()},30000)
render();syncNow()

