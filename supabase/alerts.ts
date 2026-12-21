import push from 'npm:web-push@3.6.7'
import {createClient} from 'npm:@supabase/supabase-js@2'
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const headers={'Access-Control-Allow-Origin':Deno.env.get('APP_ORIGIN')!,'Access-Control-Allow-Headers':'authorization,content-type,apikey'}
const reply=(o,status=200)=>Response.json(o,{headers,status})
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers})
 const scheduled=req.headers.get('x-schedule')
 let user=null
 if(!scheduled){
  const token=req.headers.get('authorization')?.replace(/^Bearer /,'')
  if(!token)return reply({},401)
  user=(await db.auth.getUser(token)).data.user
  if(!user?.email_confirmed_at)return reply({},403)
 }
 const settings=db.from('alert_settings')
 let {data:s}=await settings.select('*').eq('id',1).single()
 if(!s||scheduled&&scheduled!==s.token)return reply({},403)
 if(!s.keys){
  await settings.update({keys:push.generateVAPIDKeys()}).eq('id',1).is('keys',null)
  s=(await settings.select('*').eq('id',1).single()).data
 }
 const devices=db.from('alert_devices')
 if(user){
  const {subscription,remove}=await req.json()
  if(subscription){
   const endpoint=subscription.endpoint
   const u=new URL(endpoint)
   if(u.protocol!=='https:'||u.port||u.username||u.password||! /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/.test(u.hostname))return reply({},400)
   let result=remove?await devices.delete().eq('owner',user.id).eq('endpoint',endpoint):await devices.upsert({owner:user.id,endpoint,subscription,seen:s.feed.map(j=>j.url)})
   if(result.error)return reply({},500)
   if(!remove)try{await push.sendNotification(subscription,JSON.stringify({title:'Internship alerts enabled',body:'Checking for new matches hourly.'}),{vapidDetails:{subject:Deno.env.get('APP_ORIGIN')!,...s.keys}})}catch{return reply({},502)}
  }
  return reply({key:s.keys.publicKey,feed:s.feed,checked:s.checked})
 }
 const sources=['https://remotive.com/api/remote-jobs?search=intern','https://boards-api.greenhouse.io/v1/boards/stripe/jobs?content=true','https://boards-api.greenhouse.io/v1/boards/databricks/jobs?content=true','https://boards-api.greenhouse.io/v1/boards/cloudflare/jobs?content=true','https://boards-api.greenhouse.io/v1/boards/figma/jobs?content=true']
 const results=await Promise.allSettled(sources.map(async(url,i)=>{
  const r=await fetch(url,{signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error()
  const {jobs}=await r.json()
  return jobs.flatMap(j=>{
   const area=j.location?.name||j.candidate_required_location||'',link=j.url||j.absolute_url
   if(!/\bintern(ship)?\b/i.test(j.title)||!/india|worldwide|bangalore|bengaluru|mumbai|hyderabad|pune/i.test(area)||!link?.startsWith('https://'))return []
   const summer=/summer|may 2027/i.test(j.title)&&!/2026/.test(j.title)
   const remote=!i||/remote/i.test(area+j.title)
   if(!summer&&(!remote||!/[0-9]/.test(j.salary||'')||/unpaid/i.test(j.salary)))return []
   return [{title:j.title,company:j.company_name||url.split('/')[5],area,url:link,summer,salary:j.salary||'Confirm pay',source:i}]
  })
 }))
 if(!results.some(r=>r.status==='fulfilled'))return reply({},502)
 const feed=results.flatMap((r,i)=>r.status==='fulfilled'?r.value:s.feed.filter(j=>j.source===i)).slice(0,80)
 await settings.update({feed,checked:new Date().toISOString()}).eq('id',1)
 const {data:rows}=await devices.select('*')
 for(const row of rows||[]){
  const fresh=feed.filter(j=>!row.seen.includes(j.url))
  if(!fresh.length)continue
  try{
   await push.sendNotification(row.subscription,JSON.stringify({title:fresh.length+' new internship matches',body:fresh[0].company+' · '+fresh[0].title}),{vapidDetails:{subject:Deno.env.get('APP_ORIGIN')!,...s.keys}})
   await devices.update({seen:[...fresh.map(j=>j.url),...row.seen].slice(0,500)}).eq('endpoint',row.endpoint)
  }catch(e){if([404,410].includes(e.statusCode))await devices.delete().eq('endpoint',row.endpoint)}
 }
 return reply({count:feed.length})
})

