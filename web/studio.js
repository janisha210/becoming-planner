let mode=storeUser.mode||'List',dragIndex,clock=JSON.parse(storeUser.clock||'{"seconds":1500}')
function tick(){
let sec=clock.end?Math.max(0,Math.ceil((clock.end-Date.now())/1000)):clock.seconds
if(!sec&&clock.end){clock={seconds:0};storeUser.clock=JSON.stringify(clock)}
if($('#clock')){$('#clock').textContent=sec?String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0'):'Done!';$('#start').textContent=clock.end?'Ⅱ Pause':'▶ Start';$('.record').classList.toggle('play',!!clock.end)}
return sec}
function timer(n){let s=tick();clock=n?{seconds:n*60}:clock.end?{seconds:s}:{end:Date.now()+(s||1500)*1000};storeUser.clock=JSON.stringify(clock);tick()}
setInterval(tick,500)
function night(){
let s='<svg viewBox="0 0 450 250" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="orb" cx=".27" cy=".19" r=".84"><stop stop-color="#fff2da"/><stop offset=".3" stop-color="#ffb591"/><stop offset=".56" stop-color="#ee8eab"/><stop offset=".83" stop-color="#9662cd"/><stop offset="1" stop-color="#522874"/></radialGradient><linearGradient id="sat"><stop stop-color="#efe3ff"/><stop offset="1" stop-color="#a179f7"/></linearGradient></defs><g transform="rotate(-22 245 125)">'
for(let i=0;i<3;i++)s+='<ellipse cx="245" cy="125" rx="'+(147+32*i)+'" ry="'+(36+25*i)+'" stroke="#e7ccff" opacity="'+(.75-.21*i)+'" fill="none"/>'
s+='<circle class="sun" cx="245" cy="125" r="89" fill="url(#orb)"/><path d="M98 125a147 36 0 0 0 294 0" fill="none" stroke="#ffecd7" stroke-width="3"/><circle cx="69" cy="115" r="15" fill="url(#sat)"/><circle cx="412" cy="182" r="8" fill="#ffb58d"/></g>'
for(let [x,y,r] of [[98,66,1],[401,155,.75],[145,201,.55],[340,32,.55],[54,129,.4],[372,207,.4]])s+='<path class="star" transform="translate('+x+' '+y+') scale('+r+')" fill="#fff2cc" d="M0 -19Q1 -1 16 0Q1 1 0 19Q-1 1 -16 0Q-1 -1 0 -19"/>'
return s+'</svg>'}
const vista=night(),oldDashboard=dashboard,base=render
function move(j,l){let t=log.tasks[j];t.done=l===2;t.active=l===1;t.custom=true;render()}
function kanban(){return '<div class="board">'+['To do','In progress','Done'].map((label,k)=>'<div class="lane" ondragover="event.preventDefault();this.classList.add(&quot;over&quot;)" ondragleave="this.classList.remove(&quot;over&quot;)" ondrop="event.preventDefault();if(Number.isInteger(dragIndex))move(dragIndex,'+k+')"><b>'+label+'</b>'+log.tasks.map((t,j)=>(t.done?2:t.active?1:0)!==k?'':'<div draggable="true" ondragstart="dragIndex='+j+';event.dataTransfer.setData(&quot;text/plain&quot;,'+j+')" ondragend="dragIndex=null" class="ticket"><small>'+goals[t.i]+' · '+t.m+' min</small><p>'+esc(t.title)+'</p><select aria-label="Task status" onchange="move('+j+',this.selectedIndex)">'+['To do','In progress','Done'].map((l,a)=>'<option '+(a===k?'selected':'')+'>'+l+'</option>').join('')+'</select></div>').join('')+'</div>').join('')+'</div>'}
function mapGoals(){modal('Your 15 goals','<p>Green means you checked in today. Pick a goal to log progress or set tomorrow’s next step.</p><div class="goalmap">'+goals.map((g,i)=>btn(ic(icons[i],16)+g,'focusGoal('+i+')',log.tasks.some(t=>t.i===i&&t.done)?'lit':'')).join('')+'</div>')}
function focusGoal(i){go(2);let target=document.querySelectorAll('details')[i];target.open=true;target.scrollIntoView({behavior:'smooth',block:'center'})}
dashboard=function(){
let box=document.createElement('div');box.innerHTML=oldDashboard()
let hero=box.querySelector('.hero'),head=hero.querySelector('h1');head.textContent=head.textContent.replace('friend!',(storeUser.nickname||'friend')+'!');hero.querySelector('svg').remove();hero.insertAdjacentHTML('afterbegin',vista)
let tasks=log.tasks,d=tasks.filter(t=>t.done).length,n=tasks.length,p=Math.round(100*d/(n||1)),left=tasks.filter(t=>!t.done).reduce((a,t)=>a+t.m,0),g=new Set(tasks.filter(t=>t.done).map(t=>t.i)).size
hero.insertAdjacentHTML('afterend','<div class="dashboard"><section><h3>Daily progress</h3><div class="big">'+d+' / '+n+' <span>tasks done</span></div><svg class="dashring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="#ffffff70" stroke-width="9"/><circle cx="50" cy="50" r="42" fill="none" stroke="#684299" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="'+p+' 100"/><text x="50" y="56" text-anchor="middle" transform="rotate(90 50 50)" font-size="19" font-weight="bold">'+p+'%</text></svg>'+btn(left+' min left ↗','go(6)')+'</section><section><h3>Focus session</h3><div class="big" id="clock"></div><button id="start" onclick="timer()"></button> '+btn('↻','timer(25)','reset')+'<div class="record"></div></section><section><h3>Goal check-ins</h3><div class="big">'+g+' / 15</div>'+btn('Goal map ↗','mapGoals()')+'<span class="flower">✿</span></section></div>')
let grid=box.querySelector('.grid'),right=grid.lastElementChild,card=grid.querySelector('.card');right.firstElementChild.remove()
let switcher='<div class="row">'+['List','Board'].map((v,i)=>btn(ic(i?1:14,15)+v,'mode=storeUser.mode=&quot;'+v+'&quot;;render()',mode===v?'sel chip':'chip')).join('')+'</div>'
card.firstElementChild.insertAdjacentHTML('afterend','<div style="margin:14px 0">'+switcher+'</div>')
if(mode==='Board'){grid.style.display='block';card.querySelector('.tabs').remove();card.querySelectorAll('.task,.card>p').forEach(t=>t.remove());card.insertAdjacentHTML('beforeend',kanban())}
right.insertAdjacentHTML('beforeend','<div class="card"><h3>Explore</h3><p>Turn your recent work into a portfolio project or an application.</p>'+btn('Project ideas ↗','go(4)')+btn('Internships ↗','go(5)')+'</div>')
return box.innerHTML}
render=function(){base();tick()}
render()
const studioRender=render
document.body.insertAdjacentHTML('beforeend','<footer id="dock" aria-label="Mobile navigation"></footer>')
render=function(){studioRender();$('#dock').innerHTML=[0,1,2,3,6].map((id,j)=>btn(ic(j===4?14:id,21)+['Today','Check-in','Goals','Read','More'][j],j===4?'moreMenu()':'go('+id+')',page===id||j===4&&[4,5].includes(page)?'sel':'')).join('')}
function moreMenu(){modal('Explore', [4,5,6].map(n=>'<div style="margin-top:16px">'+btn(ic(n)+names[n],'go('+n+')','sel')+'</div>').join(''))}
render()

