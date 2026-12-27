const root=document.querySelector('#login')
root.innerHTML=`<section class="card" style="max-width:440px;margin:7vh auto;padding:28px">
<h1>Becoming</h1><p id="intro">Your personal workspace</p>
<form hidden id="auth">
<button type="button" id="google" class="sel" style="width:100%;justify-content:center" disabled>Continue with Google</button>
<small id="provider"></small>
<label for="mail">Personal email</label><input id="mail" style="width:100%" type="email" autocomplete="username" required>
<label for="pass">Password</label><input id="pass" style="width:100%" type="password" required autocomplete="current-password">
<label class="row"><input type="checkbox" id="remember"> Remember me on this device</label>
<button class="primary">Sign in</button><button type="button" id="signup">Create account</button><br>
<button type="button" class="link" id="forgot">Forgot password?</button>
</form>
<form hidden id="reset"><label for="newpw">New password · 10+ characters</label><input type="password" id="newpw" required minlength="10" autocomplete="new-password" style="width:100%">
<label for="confirm">Confirm password</label><input type="password" id="confirm" required minlength="10" autocomplete="new-password" style="width:100%"><p></p><button class="primary">Save password</button></form>
<p role="status" id="notice">Connecting…</p>
<a class="sel" href="/?demo=1" style="width:100%;justify-content:center">Try the demo, no account needed</a></section>`
const el=id=>document.getElementById(id),msg=el('notice'),form=el('auth'),email=el('mail'),pw=el('pass'),remember=el('remember')
async function openWorkspace(){
 root.innerHTML=await (await fetch('/workspace.html')).text()
 for(const name of ['app','studio','coach','sync','community','life']){
  await new Promise((resolve,reject)=>{const script=document.createElement('script');script.onload=resolve;script.onerror=reject;script.src='/'+name+'.js';document.body.append(script)})
 }
}
if(new URLSearchParams(location.search).has('demo'))await (await import('/demo.js')).startDemo(openWorkspace)
else try{
 const config=await fetch('/api/state?config=1')
 if(!config.ok)throw Error()
 const {url,apikey}=await config.json()
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
 const fragment=new URLSearchParams(location.hash.slice(1))
 const recovery=fragment.get('type')==='recovery'
 remember.checked=localStorage.getItem('keep-session')==='yes'
 let storage=remember.checked?localStorage:sessionStorage
 const adapter={getItem:k=>storage.getItem(k),setItem:(k,v)=>storage.setItem(k,v),removeItem:k=>storage.removeItem(k)}
 function choose(){
  storage=remember.checked?localStorage:sessionStorage
  localStorage.setItem('keep-session',remember.checked?'yes':'no')
 }
 const client=createClient(url,apikey,{auth:{storage:adapter}})
 let recovering=recovery
 client.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY')recovering=true})
 let activeId
 window.accountFetch=async(path,opts={})=>{
  const {data:{session}}=await client.auth.getSession()
  if(!session||session.user.id!==activeId)return new Response(null,{status:401})
  return fetch(path,{...opts,headers:{...opts.headers,Authorization:'Bearer '+(session?.access_token||'')}})
 }
 async function enter(){
  activeId=(await client.auth.getSession()).data.session.user.id
  const prefix='becoming:'+activeId+':'
  window.storeUser=new Proxy({},{get:(_,key)=>storage.getItem(prefix+key),set:(_,key,value)=>{storage.setItem(prefix+key,value);return true}})
  client.auth.onAuthStateChange((event,s)=>{if(!s||s.user.id!==activeId)location.replace('/')})
  window.alertAPI=async data=>{
   const r=await window.accountFetch(url+'/functions/v1/intern-alert',{method:'POST',headers:{'Content-Type':'application/json',apikey},body:JSON.stringify(data)})
   if(!r.ok)throw Error('Could not reach the notification service.')
   return r.json()
  }

  const initial=await window.accountFetch('/api/state')
  if(!initial.ok){await client.auth.signOut({scope:'local'});msg.textContent='Unable to open your workspace. Please check your email confirmation and retry.';form.hidden=false;return}
  if(!storeUser.becoming){const {data}=await initial.json();storeUser.lastCloud=storeUser.becoming=JSON.stringify(data)}
  await openWorkspace()
  const logout=document.createElement('button')
  logout.textContent='Sign out'
  logout.onclick=async()=>{await client.auth.signOut({scope:'local'});location.reload()}
  document.querySelector('.profile').before(logout)
  const menu=window.moreMenu
  window.moreMenu=()=>{menu();document.querySelector('dialog').append(logout.cloneNode(true));document.querySelector('dialog > button:last-child').onclick=logout.onclick}
 }

 const run=fn=>async e=>{
  e.preventDefault()
  const b=e.submitter||e.currentTarget
  b.disabled=true
  try{await fn()}catch{msg.textContent='Connection failed. Please try again.'}finally{b.disabled=false}
 }
 el('signup').onclick=run(async()=>{
  if(!form.reportValidity())return
  if(pw.value.length<10){msg.textContent='Choose at least 10 characters.';return}
  choose()
  msg.textContent='Requesting a confirmation email…'
  const {data,error}=await client.auth.signUp({email:email.value.trim(),password:pw.value,options:{emailRedirectTo:location.origin+'/'}})
  pw.value=''
  if(error){msg.textContent=error.message;return}
  if(data.session)return enter()
  msg.textContent='Check your inbox and spam folder for a confirmation link.'
 })
 form.onsubmit=run(async()=>{
  choose()
  const {error}=await client.auth.signInWithPassword({email:email.value.trim(),password:pw.value})
  pw.value=''
  if(error){msg.textContent='Sign-in failed. Check your email and password.';return}
  await enter()
 })
 el('forgot').onclick=run(async()=>{
  if(!email.reportValidity())return
  pw.value=''
  const {error}=await client.auth.resetPasswordForEmail(email.value.trim(),{redirectTo:location.origin+'/'})
  msg.textContent=error?'Unable to send a reset link. Please try again later.':'If your account exists, check your email for a reset link.'
 })
 el('reset').onsubmit=run(async()=>{
  if(el('newpw').value!==el('confirm').value){msg.textContent='Passwords do not match.';return}
  const {error}=await client.auth.updateUser({password:el('newpw').value})
  if(error){msg.textContent=error.message;return}
  await client.auth.signOut({scope:'local'})
  location.replace('/?updated=1')
 })
 el('google').onclick=run(async()=>{
  choose()
  const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+'/'}})
  if(error)msg.textContent='Google sign-in is unavailable.'
 })
 const {data:{session}}=await client.auth.getSession()
 if(recovering&&session){el('reset').hidden=false;msg.textContent='';el('intro').textContent='Reset your password'}
 else if(session)await enter()
 else{
  form.hidden=false
  msg.textContent=fragment.has('error')?'Link invalid or expired. Request another link.':location.search.includes('updated=1')?'Password updated. Sign in with your new password.':''
  const settings=await fetch(url+'/auth/v1/settings',{headers:{apikey}}).then(r=>r.json()).catch(()=>null)
  if(settings?.external?.google)el('google').disabled=false
  else el('provider').textContent='Google sign-in is currently unavailable.'
 }
}catch{msg.textContent='Workspace unavailable. Check the connection and try again.'}

