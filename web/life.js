let dateLife=today,monthLife=today.slice(0,7),tabLife=0
const lifeTabs=['Schedule','Meals','Exercise','Budget']
function latest(field,key){for(const d of [today,...past]){let x=db[d]?.[field]?.[key];if(x!==undefined)return x}}
const settings=()=>latest('life','settings')||{start:today,days:[],duration:10,food:'Standard'}
const weekday=d=>new Date(d+'T12:00Z').getUTCDay()
function college(d){return latest('attendance',d)??(d>=settings().start&&settings().days.includes(weekday(d)))}
function amount(n){return '₹'+Math.round(n).toLocaleString('en-IN')}
function putLife(k,id,v){log[k]??={};log[k][id]=v;save()}
function monthDays(m){return Array.from({length:new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).getUTCDate()},(_,i)=>m+'-'+String(i+1).padStart(2,'0'))}
function breakdown(b,days){
 const travel=days*b.fare*2,food=days*b.lunch+b.home,other=b.other
 const spare=b.total-food-travel-other,available=Math.max(0,spare)
 const a=Math.max(0,b.fundA-b.savedC),z=Math.max(0,b.fundB-b.savedS),pot=Math.min(a+z,Math.floor(available*b.share/100))
 const fundA=Math.round(pot*a/(a+z||1))
 return {food,travel,other,fundA,fundB:pot-fundA,free:spare-pot}
}
const meals=[
 ['Vegetable poha with peanuts','Dal, rice and cucumber','Banana and roasted chana','Moong khichdi with curd'],
 ['Besan chilla and chutney','Chana masala and roti','Guava and peanuts','Vegetable pulao with soya chunks'],
 ['Vegetable upma with curd','Masoor dal, rice and cabbage','Banana and chana','Roti and mixed bean sabzi'],
 ['Idli with sambar','Rajma rice with cucumber','Seasonal fruit and peanuts','Besan chilla with tomato chutney'],
 ['Peanut chutney roti roll','Moong dal, rice and greens','Curd and banana','Chana and vegetable khichdi'],
 ['Dalia with peanuts and banana','Soya bhurji and roti','Seasonal fruit and roasted chana','Dal and vegetable rice'],
 ['Aloo paratha and curd','Rice, sambar and seasonal vegetables','Peanut chaat','Roti and masoor dal']]
function menu(d){return meals[weekday(d)].map(t=>settings().food==='Dairy-free'?t.replace(/curd/ig,'cooked moong'):t)}
function workout(d){
 const m=latest('minutes',d)??(weekday(d)===0?0:settings().duration),w=weekday(d),strength=[1,4].includes(w)
 let clips=[],label='Rest'
 if(m>=5){
 clips=[['5 min · Mobility','zMn1zMviQUE']]
 if(strength&&m>=15)clips.push(['10 min · Beginner strength','EMU5ERi3gg0'])
 if(w===6&&m>=15)clips.push(['10 min · Standing cardio','DWen1FGLoxc'])
 if(m>=25&&w===6)clips=[clips[0],['20 min · Low-impact workout','x3aogIZfVUI']]
 const extra=m-clips.reduce((s,c)=>s+parseInt(c[0]),0)
 label=clips.map(c=>c[0].split(' · ')[1]).join(' + ')+(extra?' + '+extra+' min easy walk':'')
 }
 return {m,clips,label}
}
function lifeRows(d){
 const c=college(d),w=weekday(d),a=menu(d),move=workout(d)
 const focus='Independent study'
 const todo=(db[d]?.tasks||[]).filter(t=>!t.done&&![2,13].includes(t.i))
 let slots=[45,60,30],list=slots.map((n,i)=>{let j=todo.findIndex(t=>t.m<=n);return j<0?['Review notes',focus,'Personal time'][i]:todo.splice(j,1)[0].title})
 const p=settings(),start=p.from||'09:00',end=p.until||'12:00',trip=p.trip??20
 const clock=(t,n)=>new Date(Date.parse('2000-01-01T'+t+'Z')+n*60000).toISOString().slice(11,16)
 const morning=c?[[clock(start,-trip-45),'Get ready'],[clock(start,-trip-25),a[0]],...(trip?[[clock(start,-trip),'Travel to class']]:[]),[start,'Class until '+end],...(trip?[[end,'Travel home']]:[])]:[['07:00','Wake up'],['07:30',a[0]],['09:00',focus]]
 const free=[['13:30',a[1]],['14:00','Rest'],['14:30',list[0]],['15:15','Break'],['15:30',list[1]],['16:30',a[2]],['17:00',move.label],['17:35','Shower and downtime'],['18:00',list[2]],['18:30','College work or catch-up'],['19:30',a[3]],['20:00','Reading'],['20:15','Log spending and check in'],['20:30','Pack for tomorrow & unwind'],['21:30','Sleep']]
 return morning.concat(free.filter(([t])=>!c||t>=clock(end,trip)))
}
function timeline(rows){return rows.map(([t,s])=>'<div class="lifeRow"><strong>'+t+'</strong><span>'+esc(s)+'</span></div>').join('')}
function lifePanel(i=0){
 tabLife=i
 const d=dateLife,c=college(d),a=menu(d),move=workout(d)
 let body='<div class="row wrap">'+lifeTabs.map((t,k)=>btn(t,'lifePanel('+k+')',i===k?'sel':'link')).join('')+'</div>'
 if(i!==3)body+='<div class="row wrap lifeDate"><input aria-label="Plan date" type="date" value="'+d+'" onchange="if(this.value){dateLife=this.value;lifePanel(tabLife)}">'+btn(c?'College day':'Day off','putLife(&quot;attendance&quot;,dateLife,!college(dateLife));lifePanel(tabLife)','sel')+'</div>'
 if(i===0)body+='<p>Tap the day type to switch for holidays. Your existing tasks fill the study blocks when they fit.</p>'+timeline(lifeRows(d))
 if(i===1)body+=timeline([[c?lifeRows(d)[1][0]:'07:30',a[0]],['10:30',c?'Packed snack or fruit and roasted chana':'Seasonal fruit'],['13:30',a[1]],['16:30',a[2]],['19:30',a[3]]])+'<p>Keep costs low with rice, atta, pulses, besan, peanuts and seasonal produce. Swap expensive vegetables for what’s available. Adjust portions to your hunger.</p><h3>Prep tonight</h3><p>Tomorrow’s lunch · '+menu(new Date(Date.parse(d)+86400000).toISOString().slice(0,10))[1]+'. Check if beans need soaking.</p>'
 if(i===2)body+='<h3>17:00 · Time available</h3><div class="row wrap">'+[0,5,10,15,20,25,30].map(n=>btn(n?n+' min':'Rest','putLife(&quot;minutes&quot;,dateLife,'+n+');lifePanel(2)',n===move.m?'sel':'link')).join('')+'<p>'+move.label+'</p>'+move.clips.map(([t,id])=>'<div>'+link(t,'https://www.youtube.com/watch?v='+id)+'</div>').join('')+(move.clips.length>1?link('Play today’s sequence','https://www.youtube.com/watch_videos?video_ids='+move.clips.map(x=>x[1]).join(',')):'')+'<p>Beginner · mat only. Mon & Thu: easy strength. Tue, Wed & Fri: mobility and walking. Sat: low-impact cardio. Sun: rest. Start with 5–15 minutes and take breaks. Pause as needed and skip painful movements.</p>'+(d===today&&move.m?btn(log.tasks.some(t=>t.i===2&&t.done)?'✓ Logged':'Log movement','if(!log.tasks.some(t=>t.i===2&&t.done))finish(2,workout(today).label);lifePanel(2)','primary'):'')
 if(i===3)body+=budgetPanel()
 modal('My day',body+'<hr>'+btn('Edit routine & food preferences','routineForm()'))
 dlg.scrollTop=0
}
function routineForm(){
 const p=settings()
 modal('Routine preferences','<form id="routine"><label>College starts</label><input type="date" required name="start" value="'+p.start+'"><label>Regular class days</label><div class="row wrap">'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((n,i)=>'<label><input name="days" value="'+i+'" type="checkbox" '+(p.days.includes(i)?'checked':'')+'> '+n+'</label>').join('')+'</div><label>Usual workout time in minutes</label><select name="duration">'+[0,5,10,15,20,25,30].map(n=>'<option '+(n===p.duration?'selected':'')+'>'+n+'</option>').join('')+'</select><label>Vegetarian menu</label><select name="food"><option>Indian vegetarian</option><option '+(p.food==='Dairy-free'?'selected':'')+'>Dairy-free</option></select><p></p><label>Class starts<input required type="time" name="from" min="05:00" value="'+(p.from||'09:00')+'"></label><label>Class ends<input required type="time" name="until" max="20:00" value="'+(p.until||'12:00')+'"></label><label>Travel minutes each way<input required type="number" min="0" max="180" name="trip" value="'+(p.trip??20)+'"></label><p></p><button class="primary">Save routine</button></form>')
 $('#routine').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);if(f.get('until')<=f.get('from'))return alert('End time must follow start time.');putLife('life','settings',{from:f.get('from'),until:f.get('until'),trip:+f.get('trip'),start:f.get('start'),days:f.getAll('days').map(Number),duration:+f.get('duration'),food:f.get('food')});lifePanel(tabLife)}
}
const fields={total:'Money available this month',fare:'One-way fare',lunch:'College-day food cost',home:'Other monthly food costs',other:'Other expenses',fundA:'Fund A target',savedC:'Already saved for fund A',fundB:'Fund B target',savedS:'Already saved for fund B',share:'% of surplus to save'}
function budgetPanel(){
 if(latest('flex',monthLife)||!latest('budget',monthLife))return flexPanel();const m=monthLife,b=latest('budget',m),n=monthDays(m).filter(college).length
 let html='<input type="month" aria-label="Budget month" value="'+m+'" onchange="if(this.value){monthLife=this.value;lifePanel(3)}"><p>'+n+' class days · '+2*n+' one-way trips. Use zero for costs paid by family. Include a travel pass in other expenses instead of entering a fare.</p>'
 html+=btn('Use flexible income plan','startFlex()');if(b){
 const r=breakdown(b,n)
 html+='<h3>Available · '+amount(b.total)+'</h3>'+timeline(Object.entries(r).map(([k,v])=>[amount(v),({food:'Food',travel:'Travel',other:'Other',fundA:'Suggested fund A savings',fundB:'Suggested fund B savings',free:v<0?'Shortfall · review expenses':'Unallocated buffer'})[k]]))
 const spent={food:0,travel:0,other:0,fundA:0,fundB:0}
 const entries=Object.values(db).flatMap(l=>Object.values(l.expenses||{})).filter(e=>e.month===m)
 entries.forEach(e=>spent[e.kind]+=e.value)
 html+='<h3>Logged this month</h3>'+timeline(Object.entries(spent).map(([k,v])=>[amount(v),k+' · '+amount(r[k]-v)+' left in plan']))+'<p>Remaining cash · '+amount(b.total-Object.values(spent).reduce((a,v)=>a+v,0))+'</p>'
 for(let [k,target,start] of [['fundA',b.fundA,b.savedC],['fundB',b.fundB,b.savedS]])if(target)html+='<label>'+k+' · '+amount(start+spent[k])+' of '+amount(target)+'</label><progress style="width:100%" max="'+target+'" value="'+(start+spent[k])+'"></progress>'
 html+='<form class="row wrap" onsubmit="event.preventDefault();putLife(&quot;expenses&quot;,crypto.randomUUID(),{month:monthLife,kind:this.kind.value,value:+this.cash.value});lifePanel(3)"><select name="kind" aria-label="Category">'+Object.keys(spent).map(k=>'<option value="'+k+'">'+k+(k==='fundA'||k==='fundB'?' savings':'')+'</option>').join('')+'</select><input name="cash" required min="1" type="number" placeholder="₹" style="width:95px"><button class="primary">Log</button></form><p>Log savings only after setting the money aside. Enter previous savings as opening balances each month.</p>'
 }
 return html+'<form onsubmit="event.preventDefault();putLife(&quot;budget&quot;,monthLife,Object.fromEntries([...new FormData(this)].map(([k,v])=>[k,+v])));lifePanel(3)"><h3>'+(b?'Edit amounts':'Set your budget')+'</h3>'+Object.entries(fields).map(([k,t])=>'<label class="lifeField">'+t+'<input name="'+k+'" type="number" min="0" '+(k==='share'?'max="100"':'')+' required value="'+(b?.[k]??(k==='share'?50:k==='total'?'':0))+'"></label>').join('')+'<p>Surplus savings are split in proportion to the amount still needed for each goal.</p><button class="primary">Calculate & save</button></form>'
}
const priorLifeRender=render
render=function(){priorLifeRender();$('nav').insertAdjacentHTML('beforeend',btn(ic(7)+'My day','lifePanel(0)'));if(page===0)$('.hero').insertAdjacentHTML('afterend','<div class="lifeTabs">'+lifeTabs.map((t,i)=>btn(t,'lifePanel('+i+')','sel')).join('')+'</div>')}
render()
function startFlex(){
 const b=latest('budget',monthLife)
 putLife('flex',monthLife,{...flexDefaults(),opening:b?.total||0,other:b?.other||0,fundA:b?.fundA||0,fundB:b?.fundB||0,savedC:b?.savedC||0,savedS:b?.savedS||0})
 lifePanel(3)
}
function flexDefaults(){return {opening:0,travel:0,bar:0,meal:0,meals:0,other:0,target:0,fundA:0,fundB:0,savedC:0,savedS:0}}
function flexCalc(b,n,s){
 const base=n*(b.travel+b.bar)+b.meals*b.meal+b.other
 const funds=b.opening+s.received,saved=s.fundA+s.fundB+s.misc
 const reserve=Math.max(n*b.travel,s.travel)+Math.max(n*b.bar+b.meals*b.meal,s.food)+Math.max(b.other,s.other)
 const safe=Math.max(0,Math.min(b.target-saved,funds-reserve-saved))
 const fundA=Math.min(Math.round(safe*.4),Math.max(0,b.fundA-b.savedC-s.fundA))
 const fundB=Math.min(Math.round(safe*.4),Math.max(0,b.fundB-b.savedS-s.fundB))
 return {base,funds,saved,safe,fundA,fundB,misc:safe-fundA-fundB,buffer:funds-reserve-saved,need:Math.max(0,reserve+Math.max(saved,b.target)-funds)}
}
function flexPanel(){
 const m=monthLife,b=latest('flex',m)||flexDefaults(),days=monthDays(m),n=days.filter(college).length
 const sat=days.filter(d=>d>=settings().start&&weekday(d)===6&&!college(d)&&latest('attendance',d)===undefined).length
 const nameA=latest('fundNames','a')||'Fund A',nameB=latest('fundNames','b')||'Fund B'
 const cats={received:'Money received',travel:'Travel',food:'Food',other:'Other spending',fundA:esc(nameA)+' savings',fundB:esc(nameB)+' savings',misc:'Other savings'}
 const s=Object.fromEntries(Object.keys(cats).map(k=>[k,0]))
 const items=Object.values(db).flatMap(l=>Object.values(l.expenses||{})).filter(e=>e.month===m)
 items.forEach(e=>{if(Object.hasOwn(s,e.kind))s[e.kind]+=e.value})
 const r=flexCalc(b,n,s)
 const fields={opening:'Opening cash (before receipts)',travel:'Daily round trip',bar:'Packed snack per class day',meal:'Extra food per purchase',meals:'Extra meals planned (count)',other:'Other monthly spending',target:'Monthly savings goal',fundA:'Fund A target',fundB:'Fund B target',savedC:'Prior fund A balance',savedS:'Prior fund B balance'}
 return '<input type="month" aria-label="Budget month" value="'+m+'" onchange="if(this.value){monthLife=this.value;lifePanel(3)}"><h3>Flexible income · '+amount(r.funds)+' available before spending</h3><p>Log money whenever you get it. Use opening cash only for money you haven’t logged.</p><form class="row wrap" onsubmit="event.preventDefault();putLife(&quot;expenses&quot;,crypto.randomUUID(),{month:monthLife,kind:this.kind.value,value:+this.cash.value});lifePanel(3)"><select aria-label="Category" name="kind">'+Object.entries(cats).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><input style="width:90px" type="number" min="1" name="cash" placeholder="₹" required><button class="primary">Log</button></form><h3>Monthly plan · '+n+' class days</h3>'+timeline([[amount(n*b.travel),'Travel'],[amount(n*b.bar),'Packed snacks'],[amount(b.meals*b.meal),'Extra meals'],[amount(b.other),'Other spending'],[amount(r.base+b.target),'Minimum funding with savings'],[amount(r.need),'Still needed after receipts and overspending']])+'<p>'+sat+' possible Saturdays excluded. Each extra class day adds '+amount(b.travel+b.bar)+' before extra food. Toggle dates under Schedule.</p><h3>Saved '+amount(r.saved)+' of '+amount(b.target)+'</h3><p>After reserving this month’s costs, you can set aside '+amount(r.safe)+' more. Suggested split</p>'+timeline([[amount(r.fundA),nameA],[amount(r.fundB),nameB],[amount(r.misc),'Other purchases']])+'<p>Log transfers only when you make them. Carry previous savings into the next month manually.</p>'+['fundA','fundB'].map(k=>{let v=s[k]+(k==='fundA'?b.savedC:b.savedS);return '<p>'+cats[k]+' · '+amount(v)+' / '+amount(b[k])+'</p><progress style="width:100%" value="'+v+'" max="'+Math.max(1,b[k])+'"></progress>'}).join('')+'<h3>Cash left · '+amount(r.funds-s.travel-s.food-s.other-r.saved)+'</h3><details><summary>Logged amounts</summary>'+timeline(items.map(e=>[amount(e.value),cats[e.kind]]))+'</details><form onsubmit="event.preventDefault();putLife(&quot;fundNames&quot;,&quot;a&quot;,this.labelA.value.trim());putLife(&quot;fundNames&quot;,&quot;b&quot;,this.labelB.value.trim());putLife(&quot;flex&quot;,monthLife,Object.fromEntries([...new FormData(this)].map(([k,v])=>[k,+v])));lifePanel(3)"><h3>Edit monthly estimates</h3><label>Fund A name<input id="labelA" maxlength="30" value="'+esc(nameA)+'"></label><label>Fund B name<input id="labelB" maxlength="30" value="'+esc(nameB)+'"></label>'+Object.entries(fields).map(([k,t])=>'<label class="lifeField">'+t+'<input type="number" required min="0" name="'+k+'" value="'+b[k]+'"></label>').join('')+'<button class="primary">Save estimates</button></form>'
}
