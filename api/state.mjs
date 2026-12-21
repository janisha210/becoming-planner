export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:apikey}=process.env
 if(!url||!apikey)return res.status(503).json({error:'Configuration required'})
 if(req.query.config)return res.json({url,apikey})
 const authorization=req.headers.authorization
 if(!authorization?.startsWith('Bearer '))return res.status(401).end()
 const headers={apikey,authorization,'Content-Type':'application/json',Prefer:'return=representation'}
 const auth=await fetch(url+'/auth/v1/user',{headers})
 if(!auth.ok)return res.status(401).end()
 const {id,email_confirmed_at}=await auth.json()
 if(!id||!email_confirmed_at)return res.status(403).end()
 const endpoint=url+'/rest/v1/becoming_days'
 const select='?owner=eq.'+encodeURIComponent(id)
 if(req.method==='GET'){
  const r=await fetch(endpoint+select,{headers})
  if(!r.ok)return res.status(502).end()
  const [row]=await r.json()
  return res.json({rev:row?.revision||0,data:row?.payload||{}})
 }
 if(req.method!=='POST')return res.status(405).end()
 const {rev,data}=req.body||{}
 if(!Number.isSafeInteger(rev)||rev<0||!data||Array.isArray(data)||typeof data!=='object'||Object.values(data).some(l=>!Array.isArray(l?.tasks)))return res.status(400).end()
 const r=await fetch(endpoint+(rev?select+'&revision=eq.'+rev:''),{headers,method:rev?'PATCH':'POST',body:JSON.stringify({revision:rev+1,payload:data})})
 if(!r.ok)return res.status(r.status===409?409:502).end()
 return (await r.json()).length?res.json({rev:rev+1}):res.status(409).end()
}

