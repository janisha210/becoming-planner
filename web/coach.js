// Regularised logistic regression, trained on prior days only.
function fit(days){
 const rows=[]
 function features(t,l,d){
  const v=[1,t.m/40,Math.min(1,t.m/l.time),+(l.energy==='Light'),+(l.energy==='High'),+(new Date(d).getUTCDay()%6===0),+!!t.carry]
  return v.concat(goals.map((_,i)=>+(i===t.i)))
 }
 const w=Array(7+goals.length).fill(0)
 const predict=x=>1/(1+Math.exp(-x.reduce((s,v,j)=>s+w[j]*v,0)))
 for(const d of days.slice(0,60).reverse())for(const t of db[d].tasks)rows.push([features(t,db[d],d),+!!t.done])
 for(let pass=0;pass<18;pass++)for(const [x,y] of rows){
  const error=y-predict(x)
  x.forEach((v,j)=>w[j]+=.05*(error*v-.012*w[j]))
 }
 return {n:rows.length,rate:t=>predict(features(t,log,today))}
}
const tokens=s=>new Set(String(s).toLowerCase().match(/[a-z]{3,}/g)||[])
function suggestions(){
 const model=fit(past),week=[today,...past.slice(0,6)],left=Math.max(0,log.time-log.tasks.filter(t=>t.done).reduce((s,t)=>s+t.m,0))
 const interests=tokens(week.flatMap(d=>Object.values(db[d].notes)).join(' '))
 function relevance(s){return [...tokens(s)].filter(x=>interests.has(x)&&!['the','and','for','your','with','from','one','this','that','can'].includes(x)).length}
 const tasks=goals.map((g,i)=>{
  const t=log.tasks.find(a=>a.i===i&&!a.done)||task(i)
  const missing=!week.some(d=>db[d].tasks.some(a=>a.i===i&&a.done))
  const related=relevance(g+' '+t.title)
  let score=model.rate(t)*4+(t.carry?4:0)+(missing?1:0)+Math.min(2,related)+(t.active?5:0)+(t.m<=left?3:0)+([4,7,9,11].includes(i)?1:0)
  let reason=t.active?'Already in progress':t.carry?'From your previous log':related?'Matches your recent notes':missing&&past.length?'No recent check-in':model.n?'Based on your completion history':'Starter suggestion'
  return {t,score,reason}
 }).filter(({t})=>!hiddenGoals().includes(t.i)).filter(({t})=>!log.tasks.some(a=>a.i===t.i&&a.done)||log.tasks.includes(t)).sort((a,b)=>b.score-a.score)
 const idea=ideas.map((a,j)=>({j,rank:relevance(a.join(' '))*2+weight(a[3])+model.rate(task(a[3]))})).sort((a,b)=>b.rank-a.rank)[0].j
 const topic=reads.map((r,j)=>({j,rank:relevance(r[0]+' '+r[1]+' '+r[4])+weight([1,1,4,0,7,8,6][j])-(r.includes(log.read)?3:0)})).sort((a,b)=>b.rank-a.rank)[0].j
 return {tasks,idea,topic,model,left}
}
let picks
function coachHTML(){
 picks=suggestions()
 let {tasks,model,left,idea,topic}=picks
 return '<div class="card coach"><h2>'+ic(10)+' Your coach</h2><p>'+(model.n?'Learning from '+model.n+' past tasks.':'Check in today to start training your planner.')+'</p>'+tasks.slice(0,3).map(({t,reason},j)=>'<div class="choice"><small>'+reason+' · '+t.m+' min</small><h3>'+esc(t.title)+'</h3>'+btn(log.tasks.includes(t)?'Start focus':t.m>left?'Try a short step':'Add to today','usePick('+j+')')+'</div>').join('')+'<details><summary>Project & reading match</summary><p>'+ideas[idea][0]+'</p>'+btn('Plan first step','add(4,ideas[picks.idea][2],30)')+'<p>'+reads[topic][1]+'</p>'+btn('Explore reading','domain=picks.topic;article=0;go(3)')+'</details><details><summary>How this works</summary><p>A local model learns from task length, goal, available time, energy, weekends and carryovers. Recent notes, goals and unfinished work adjust the ranking. Early picks have little data. Your notes stay within your account and browser.</p></details></div>'
}
function usePick(j){
 const t=picks.tasks[j].t
 if(!log.tasks.includes(t))return add(t.i,t.m>picks.left?'First step · '+t.title:t.title,Math.min(t.m,Math.max(5,picks.left)))
 log.tasks.forEach(a=>a.active=a===t)
 if(!clock.end)timer(Math.min(t.m,25))
 if(!clock.end)timer()
 render();window.scrollTo(0,0)
}
const baseDashboard=dashboard
dashboard=function(){
 let box=document.createElement('div');box.innerHTML=baseDashboard()
 let old=box.querySelector('.read')?.nextElementSibling
 if(old)old.outerHTML=coachHTML()
 return box.innerHTML
}

