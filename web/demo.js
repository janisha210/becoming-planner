// A sample workspace that needs no account. Everything lives in memory: nothing is written
// to browser storage, Supabase is never contacted, and a reload starts again from the sample.
const day=(offset=0)=>new Date(Date.now()+19800000+offset*86400000).toISOString().slice(0,10)
const task=(i,title,m,done,extra={})=>({i,title,m,done:!!done,custom:true,...extra})
const days=[
 ['High',180,[task(0,'Practise two array problems',30,1),task(1,'Review statistics notes',35,1),task(4,'Set up the project folder',40,1),task(13,'Read a short article',10,1)]],
 ['Regular',150,[task(1,'Quiz yourself on probability',35,1),task(2,'Easy walk',20,1),task(4,'Build the upload page',40,0),task(13,'Summarise a key idea',10,1)]],
 ['Light',90,[task(2,'Mobility',10,1),task(0,'Review a past mistake',30,0),task(3,'Log spending',5,1)]],
 ['Regular',160,[task(4,'Build the upload page',40,1),task(0,'Review a past mistake',30,1),task(9,'Update your resume',25,1),task(2,'Beginner strength',20,0)]],
 ['High',200,[task(4,'Connect the database',40,1),task(1,'Finish the lab report',45,1),task(11,'Shortlist two internships',15,1),task(13,'Read about binary search',10,1)]],
 ['Regular',150,[task(0,'Practise a graph problem',30,1),task(3,'Review your savings',5,1),task(4,'Test with one friend',40,1),task(2,'Easy walk',20,1)]],
 ['Regular',160,[task(1,'Review lecture notes',35,1),task(4,'Fix the date bug',40,0),task(12,'Message a senior about their internship',10,1),task(13,'Read a short article',10,1)]]]
export function sample(){
 const db={},today=day(),month=today.slice(0,7)
 days.forEach(([energy,time,tasks],j)=>{db[day(j-days.length)]={tasks:structuredClone(tasks),time,energy,notes:{},next:{},initialized:true,checked:true}})
 const first=db[day(-days.length)],last=db[day(-1)]
 last.notes={4:'Dates before the 10th are read the wrong way round.'}
 last.next={4:'Fix the date bug and add a test'}
 first.life={settings:{start:day(-60),days:[1,2,3,4,5],duration:15,food:'Indian vegetarian',from:'09:00',until:'12:00',trip:25}}
 first.fundNames={a:'New laptop',b:'Goa trip'}
 first.flex={[month]:{opening:9000,travel:60,bar:25,meal:120,meals:6,other:1500,target:3000,fundA:45000,fundB:12000,savedC:18000,savedS:4000}}
 first.expenses=Object.fromEntries([['received',4000],['travel',360],['food',540],['other',650],['fundA',1000],['fundB',500]].map(([kind,value])=>['demo-'+kind,{month,kind,value}]))
 db[today]={tasks:[
  task(1,'Review lecture notes',35,1),task(3,'Log spending',5,1),
  task(4,'Fix the date bug and add a test',40,0,{active:true}),
  task(0,'Practise one problem',30,0),task(9,'Practise an interview answer',25,0),task(13,'Read a short article',10,0)],
  time:160,energy:'Regular',notes:{},next:{},initialized:true,checked:true,profile:{labels:[],nickname:'Sam',hidden:[5,6,7,8,10,14]}}
 return db
}
export async function startDemo(openWorkspace){
 let rev=1,data=sample()
 const start=JSON.stringify(data)
 window.storeUser={becoming:start,lastCloud:start,nickname:'Sam',hidden:JSON.stringify([5,6,7,8,10,14])}
 window.accountFetch=async(path,opts={})=>{
  if(opts.method==='POST'){data=JSON.parse(opts.body).data;return Response.json({rev:++rev})}
  return Response.json({rev,data})
 }
 window.alertAPI=async()=>{throw Error('Alerts need an account.')}
 await openWorkspace()
 window.statusCloud=()=>{const el=document.querySelector('#cloud');if(el)el.textContent='Demo · nothing is saved'}
 window.loadAlerts=()=>{const el=document.querySelector('#alerts');if(el)el.innerHTML='<div class="card"><h2>Internship alerts</h2><p>Alerts need an account, so they are off in the demo.</p></div>'}
 document.querySelector('.profile small').textContent='Sample workspace'
 const bar=document.createElement('div')
 bar.className='demoBar'
 bar.innerHTML='<span>This is Sam’s sample planner. Change anything you like. It resets when you reload.</span><a href="/">Sign in or create an account</a>'
 document.querySelector('#login').prepend(bar)
 window.statusCloud()
}
