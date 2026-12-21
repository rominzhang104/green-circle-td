// Orders emitted by map actions. The engine spell effect is a separate step.
const silenceTargets=new Set('njga nskg nvdg nelb nchw nanm nbal nlkl njgb njg1 nsoc nsko nslm n070 n071 n074 n073 n072 n075 ndrd ndmu ndrh nsgt nchg'.split(' '))
function enemyOrders(event,id,ctx,roll=n=>pick(n)+1){
 const out=[]
 const emit=(fn,k,life,order='',place='unit')=>out.push([fn,k,life,order,place])
 const move=()=>{
  for(let i=0;i<7;i++)if(roll(8-i)===8-i&&i<ctx.size)return i
  return ctx.size===8?7:-1
 }
 if(event==='entry'&&id==='Udea'&&roll(8)===6){
  ctx.move=move()
  if(ctx.move<0)emit('Bbj','h07K',2,'silence')
 }
 if(event==='death'){
  if(ctx.hs===ctx.wave){
   emit('Ba1','Udre',22,'','BB')
   const next=ctx.wave>=30?41:ctx.wave>=20?31:ctx.wave>=10?21:11
   ctx.hs=ctx.wave>=40?-1:next+roll(next===41?7:9)-1
  }
  if(id==='ushd')emit('BbE','u000',null)
  if(id==='hsor')emit('BbE','nscb',60)
  if(id==='n08L')emit('BbE','n08M',15)
  if(id==='o009')emit('BbE','o00A',15)
  if(id==='hmtt'||id==='h07B')for(let n=roll(5);n>0;n--)emit('BbE','nsc2',null)
  if(['nfor','nerw','nfod','nfot'].includes(id))emit('Bbp','ndtr',6,'cripple')
 }
 if(event!=='attack')return out
 if(id==='Udea'&&ctx.dragons){
  if(roll(1600)===90)ctx.move=move()
  if(roll(180)===178)emit('zl','nbwm',60,'','lane')
  if(roll(10)===9)emit('zl','n06W',10)
 }
 if(silenceTargets.has(id)||id==='nscb'&&ctx.je>=12){
  ctx.je=0
  emit('Baw','n06X',1.5,'silence')
 }
 if(id==='nsqt'&&roll(4)===1&&ctx.dp>=1){
  ctx.dp=0
  if(roll(7)<=6)emit('BbH','nsqo',60,'','lane')
  else emit('BbH','hdhw',2,'waterelemental')
 }
 if(id==='n09B'&&roll(100)===88){ctx.dp=0;emit('BbK','hdhw',2,'waterelemental')}
 if((id==='nsko'&&roll(10)===8||id==='nsoc'||id==='nslm')&&ctx.dp>=1){
  ctx.dp=0;emit('BbT','nslf',60,'move')
 }
 if(['nerw','nfor','nfot','nfod','ndrj','n06Y'].includes(id)&&ctx.dp>=2){
  ctx.dp=0;ctx.rank=roll(4)
  emit('BbY','ndtr',6,roll(2)===1?'healingwave':'bloodlust')
 }
 if(id==='Udea'){
  if(ctx.dp>=2){
   ctx.dp=0
   emit('Bbb','n06U',20,roll(25)===4?'frostarmor':roll(6)===3?'curse':roll(4)===2?'silence':'healingwave')
  }
  if(!ctx.jc&&ctx.hp<=250000){ctx.jc=1;emit('Bbb','n06U',15,'healingwave')}
 }
 return out
}
// Bas operates on the dying unit, the killer's slot and live stream counters.
const deathIds=new Set(D.deathProgram.flatMap(([op,groups])=>op==='if'?groups.flat().filter(a=>a[0]==='id').map(a=>a[2]):[]))
function deathActions(id,owner,DB,JI,counters){
 if(!deathIds.has(id))return []
 const stack=[true],out=[]
 function matches([key,op,b]){
  if(key==='id')return id===b
  const a=key==='owner'?owner:key==='DB'?DB:key==='JI'?JI:key.startsWith('roll')?1+pick(+key.slice(4)):counters[+key[3]]
  return op==='=='?a===+b:op==='>'?a>+b:op==='>='?a>=+b:a<=+b
 }
 for(const [op,value,atLane] of D.deathProgram){
  if(op==='if')stack.push(stack.at(-1)&&value.some(group=>group.every(matches)))
  else if(op==='else')stack[stack.length-1]=stack.at(-2)&&!stack.at(-1)
  else if(op==='end')stack.pop()
  else if(stack.at(-1)){
   if(op==='spawn')out.push([value,atLane,null,null])
   if(op==='life')out.at(-1)[2]=value
   if(op==='move')out.at(-1)[3]=value
  }
 }
 return out
}
// Each web participant represents an occupied user slot, including simulated players.
function slotRules(occupied,limits){
 return Array.from({length:8},(_,i)=>{
  const remove=!occupied[i]
  return {remove,cap:remove?0:limits[i]}
 })
}
function countEnemies(mobs,initial){
 let count=0
 for(const e of mobs){
  const alive=e.hp>0&&(e.owner??11)===11
  e.counted=alive&&(initial||e.id!=='h08S'||!!e.counted)
  if(e.counted)count++
 }
 return count
}
function registerEnemyDeath(g,e){
 if((e.owner??11)===11&&!e.summoned)g.count--
 e.counted=false
}
function overLimit(count,cap,participants,ended){
 return count>cap&&participants!==0&&!ended
}
// Empty-slot entry triggers tj, tp, tv, t1, t7, uE, uK and uQ.
const keepOnEmpty=new Set('nrdk nrdr nbzd ngrd Ofar otbk nkob nkot nkog ngst Udea Udre'.split(' '))
function keepSpawn(occupied,owner,id,buffs=[]){
 return occupied||owner!==11||keepOnEmpty.has(id)||buffs.some(k=>k==='BNsi'||k==='B009'||k==='B01I')
}
// Original trigger names correspond to war3map.j. Only declarative branches are imported.
function installWaves(g){
 const occupied=Array.from({length:8},(_,i)=>!!g.players[i])
 const slots=slotRules(occupied,Array(8).fill(40))
 const endlessSlots=slotRules(occupied,Array(8).fill(15))
 const events=[]
 const later=(seconds,fn)=>events.push({at:g.time+seconds,fn})
 const streams=new Map()
 let delay=0
 const stream=(mode,id,boss=false)=>{
  const [period,limit]={RT:[.25,62],RU:[.6,g.endless?15:32],RV:[1,15]}[mode]
  g.type=id
  if(!streams.has(mode))streams.set(mode,{period,limit,id,boss,next:g.time+period,sent:0})
 }
 function batch(id,boss=false,one=false,site=null,parent=null){
  const u=U[id]
  if(!u)throw Error('Missing unit '+id)
  const lanes=site?[0]:one?[pick(g.players.length)]:D.spawn.map((_,i)=>i)
  for(const slot of lanes){
   g.onCreate?.(id)
   const key=site??D.spawn[slot]
   const lane=D.spawn.indexOf(key)
   if(!parent&&lane>=0&&!keepSpawn(!slots[lane].remove,11,id))continue
   const [x,y,X,Y]=D.rects[key]
   const hp=u.HP
   const e={id,boss,wave:g.wave,x:x+Math.random()*(X-x),y:y+Math.random()*(Y-y),hp,max:hp,state:'Cv',stun:0,ice:0,corrosion:0,blade:0}
   e.lane=lane
   if(parent){
    e.x=parent.x;e.y=parent.y
    if(parent.deathPoint)Object.assign(e,{next:parent.next,tx:parent.tx,ty:parent.ty,state:parent.state})
    else turn(e,key)
   }else turn(e,key)
   if(id==='n071')vf[lane]=e
   if(D.spawn.includes(key)&&g.time>=1)rollElite(e,g.wave)
   g.mobs.push(e);g.total++
  }
  return g.mobs.at(-1)
 }
 function interpret(plan,index){
  for(const [op,arg,yes,no] of plan){
   if(op==='repeat'){for(let i=1;i<=arg;i++)interpret(yes,i)}else if(op==='if'){
    const [test,n,k]=arg
    const ok=test==='random'?pick(n)+1===k:test==='var'?g.vars[n]===k:test==='always'||!g.mobs.length
    interpret(ok?yes:no,index)
   }else if(op==='set')g.vars[arg]=yes
   else if(op==='unit')g.type=arg
   else if(op==='spawn')g.stream=arg
   else if(op==='boss')g.branch=arg
   else if(op==='label')g.label=arg
   else if(op==='delay')delay=arg
   else if(op==='extra'&&!(g.wave===34&&D.dragonOpening.includes(arg))){
    const spawn=()=>{
     const m=/^GetRandomInt\((\d+),(\d+)\)$/.exec(yes)
     const slot=m?+m[1]+pick(m[2]-m[1]+1):yes==='GetForLoopIndexA()'?index:Number(yes)
     if(!D.spawn[slot-1])throw Error('Invalid spawn slot '+yes)
     batch(arg,false,true,D.spawn[slot-1])
    }
    if(delay)later(delay,spawn)
    else spawn()
   }
  }
 }
 function finish(reason){g.done=true;g.reason=reason;streams.clear();events.length=0}
 function lost(){return g.mobs.some(e=>e.boss&&e.wave===g.wave&&e.hp>0)}
 g.neutrals=[]
 const checkPerfect=()=>{if(g.count===0)g.perfect++}
 function boss10(){
  later(36,checkPerfect)
  later(60,()=>{
   const region=drawBranch(['y','z','BB','BC'])
   const [x,y,X,Y]={y:[-6016,-2720,-4096,2432],z:[4064,-2336,5984,3040],BB:[-3392,4096,2336,5984],BC:[-2304,-5984,2688,-4096]}[region]
   const id=pick(4)===2?'n08F':pick(2)===0?'n086':'n085'
   g.neutrals.push({id,region,x:x+Math.random()*(X-x),y:y+Math.random()*(Y-y),ability:'Awan',at:g.time})
  })
  g.end=g.time+60
  if(g.branch==='xH'){
   stream('RU','nsqo');batch('nsqt',true)
   for(const sec of [8,16,24])later(sec,()=>batch('nsqt',true))
  }else{
   stream('RV',pick(4)===0?'n09B':'nsqa',true)
   later(16,()=>stream('RT','nsty'))
  }
 }
 const timers=g.players.map(()=>({dp:0,je:0}))
 let hs, jc=0
 const entryRects=[[-64,3840,64,3936],[-64,2720,64,2816],[2720,-64,2816,64],[3840,-32,3936,64],[-64,-2816,32,-2720],[-64,-3936,64,-3840],[-3936,-64,-3840,64],[-2816,-64,-2720,64]]
 g.checkBossEntry=e=>{
  if(e.id!=='Udea')return
  const region=entryRects.findIndex(([x,y,X,Y])=>e.x>=x&&e.y>=y&&e.x<=X&&e.y<=Y)
  if(region>=0&&region!==e.region)g.enemyEvent('entry',e,0)
  e.region=region
 }
 g.enemyEvent=(event,e,owner)=>{
  const now=Math.floor(g.time+1e-6),timer=timers[owner]
  if(!timer)return
  const ctx={hp:e.hp,size:g.players.length,dragons:g.wave===49,wave:g.wave,hs,jc,dp:now-timer.dp,je:now-timer.je}
  const orders=enemyOrders(event,e.id,ctx)
  if(!ctx.dp)timer.dp=now
  if(!ctx.je)timer.je=now
  hs=ctx.hs;jc=ctx.jc
  for(const [fn,id,life,order,place] of orders){
   const lane=D.spawn[owner]
   const unit=batch(id,false,true,lane,place==='lane'?null:{...e,deathPoint:true})
   if(place==='lane')[unit.x,unit.y]=center(lane)
   if(place==='BB'){unit.x=-3392+5728*Math.random();unit.y=4096+1888*Math.random()}
   if(life)unit.expires=g.time+life
   unit.trigger=fn;unit.order=order
   if(fn==='BbY')unit.orderLevel=ctx.rank
   if(order==='move'){
    unit.next='LYjORVfb'[owner]
    ;[unit.tx,unit.ty]=center(unit.next)
   }
  }
  if(ctx.move>=0){
   const lane=D.spawn[ctx.move]
   ;[e.x,e.y]=center(lane)
   turn(e,lane)
  }
 }
 const vf=[]
 const split20={n071:'n070',n070:'n074',n074:'n073',n073:'n072',n072:'n075',n075:'n076'}
 g.enemyDeath=(e,owner)=>{
  if(g.rushKills&&D.rush.includes(e.id))g.rushKills[owner]++
  g.enemyEvent("death",e,owner)
  const counters=[0,...['RT','RU','RV'].map(k=>streams.get(k)?.sent||0)]
  for(const [id,atLane,life,destination] of deathActions(e.id,owner,g.wave,g.vars.JI??0,counters)){
   const child=batch(id,false,true,D.spawn[owner],atLane?null:{...e,deathPoint:true})
   if(life)child.expires=g.time+life
   if(destination){
    child.next=destination
    ;[child.tx,child.ty]=center(destination)
   }
  }
  if(e.id==='nsko'||e.id==='nsoc'){
   const child=batch(e.id==='nsko'?'nsoc':'nslm',true,true,D.spawn[e.lane],{...e,deathPoint:true})
   if(e.id==='nsoc'){
    child.next='LYjORVfb'[owner]
    ;[child.tx,child.ty]=center(child.next)
   }
  }
  if(vf[e.lane]!==e||!split20[e.id])return
  if(['n073','n072','n075'].includes(e.id)&&pick(2)!==0)return
  const next=split20[e.id]
  vf[e.lane]=batch(next,next!=='n076',true,D.spawn[e.lane])
 }
 function boss20(){
  g.end=g.time+101
  const solo=g.branch==='xi'
  later(solo?70:75,checkPerfect)
  batch(solo?'n071':'nsko',true)
  const id=solo?'n06Z':'nsog'
  stream('RV',id)
  later(20,()=>stream(solo?'RU':'RV',id))
  later(40,()=>stream(solo?'RT':'RV',id))
 }
 function boss30(){
  g.end=g.time+83
  g.rushKills=Array(8).fill(0)
  later(58,checkPerfect)
  later(63,()=>{
   const scores=g.rushKills
   const high=Math.max(...scores),leader=scores.indexOf(high)
   if(leader===scores.lastIndexOf(high)&&g.players[leader])g.players[leader].wood+=20
   g.rushKills=null
  })
  const offset=pick(2)*4
  const modes={3:'RV',19:'RU',36:'RT'}
  for(let sec=1;sec<=63;sec++)later(sec,()=>{
   const id=drawBranch(D.rush.slice(offset,offset+4))
   for(const s of streams.values())s.id=id
   if(modes[sec])stream(modes[sec],id)
  })
 }
 // yO: sequential mutually exclusive GetRandomInt(1,n)==n tests.
 function drawBranch(options){
  for(let i=0;i<options.length-1;i++){
   const n=options.length-i
   if(pick(n)===n-1)return options[i]
  }
  return options.at(-1)
 }
 const army40=['nerw','nfor','nfod','nfot']
 const goal40=new Set([...army40,...Object.keys(D.bossSites)])
 function boss40(){
  g.end=g.time+3+8+9+17+24+30
  for(const [id,sites] of Object.entries(D.bossSites)){
   const unit=batch(id,true,true,drawBranch(sites))
   if(id==='n06Y'){
    unit.bonusAbility=drawBranch(D.bossBonuses)
    unit.manaMax=(U[id].manaN||0)+Number(A[unit.bonusAbility].DataA1)
   }
  }
  const initial=choose(army40)
  later(3,()=>stream('RV',initial))
  later(11,()=>{
   // The original changes Ul while RV remains active. Its counter is not reset.
   g.type=choose(army40)
   const active=streams.get('RV')
   if(active)active.id=g.type
  })
  later(20,()=>stream('RT','ndtr'))
  later(37,()=>{g.vars.DC=pick(2)===0?1:0})
 }
 function endless(){
  g.endless++;g.start=g.time;g.end=g.time+20
  const id=D.endless[pick(D.endless.length)]
  stream('RU',id)
  const n=g.players.length,ops=D.scoreOps
  if(!g.scoreContext){
   const [size,bonus]=ops.mode
   g.triggers.registry.get('qv').enabled=true
   const period=timerPeriod(g,'qu')
   // SG is registered at map initialization, then enabled during endless.
   g.nextPerfectScore=(Math.floor((g.time+1e-6)/period)+1)*period
   g.scoreContext={NM:n===size?bonus:0,NN:0,NO:pointValue(ops.empty,{'CountPlayersInForceBJ(M6)':n})}
  }
  if(!g.scoreContext.NM)g.score=pointValue(ops.zd[n===8?0:1],{...g.scoreContext,Ds:g.score})
  g.triggers.registry.get('zj').enabled=true
  g.label='無盡 '+g.endless
 }
 function wave(n){
  if(n===50)return endless()
  g.wave=n;g.start=g.time;g.end=g.time+33;g.stream=null;g.label='';delay=0
  if(n===10)return boss10()
  if(n===20)return boss20()
  if(n===30)return boss30()
  if(n===40)return boss40()
  if(n===48){
   g.end=g.time+150
   const id=D.panda[g.vars.HI-1]
   batch('Udre',true,true).expires=g.time+60;later(38,()=>batch(id,true));stream('RV',id)
   return
  }
  if(n===49){
   // yo reuses HI from yC, including the opening RV stream before the dragons.
   stream('RV',D.dragonOpening[g.vars.HI-1])
   g.end=g.time+304.9
   function dragon(id,slot){
    const site=D.spawn[slot]
    const unit=batch(id,true,true,site)
    unit.guards=['nkob','nkot','nkog','ngst'].map(k=>batch(k,false,true,site,unit))
   }
   later(20,()=>g.cap<=50?dragon(drawBranch(['nbzd','nrdr','nrdk','ngrd']),0):dragon('nbzd',pick(2)))
   later(20.3,()=>{if(g.cap>50)dragon('nrdr',1+pick(3))})
   later(20.6,()=>{if(g.cap>200)dragon('ngrd',6+pick(2))})
   later(20.9,()=>{if(g.cap>300)dragon('nrdk',4+pick(2))})
   later(59.9,()=>{
    const boss=batch('Udea',true,true,D.spawn[pick(8)])
    boss.bonusSkills=g.vars.JI===1?[]:[['A0EO'],['A0CO','A0EM'],['A0EK','A0EN'],['A0EL','A0DO']][Math.floor((g.players.length-1)/2)]
    batch('njga');stream('RV','nndr')
   })
   later(114.9,()=>{batch('n07W');stream('RV','nndr')})
   later(169.9,()=>{batch('n07V');stream('RV','nndr')})
   return
  }
  if(n===33){
   later(15,()=>{
    g.vars.HI=pick(4)+1
    batch(D.dragonOpening[g.vars.HI-1])
   })
  }
  interpret(D.plans[n-1])
  if(g.stream)stream(g.stream,g.type)
  if(n===22)g.end+=15
  if(n===33)g.end+=7

 }
 function settle(){
  const n=g.wave
  if(n<48&&![10,20,40].includes(n)&&!g.endless)checkPerfect()
  if(g.endless)return endless()
  if(n===10){
   if(g.branch==='xH')g.mobs=g.mobs.filter(e=>e.id!=='nsqt')
   const bull=g.branch==='xH',value=bull?100*g.bossKills:Math.floor(g.bossKills/7)
   for(const p of g.players)p[bull?'gold':'wood']+=value
   g.reward=(bull?'金幣 +':'木材 +')+value
   g.note='Boss 擊殺 '+g.bossKills+' · '+g.reward
  }
  if(!g.practice&&((n===20&&lost())||(n===40&&g.mobs.some(e=>e.hp>0&&goal40.has(e.id)))||([48,49].includes(n)&&lost())))return finish('第 '+n+' 波限時結束，仍有未消滅的敵人')
  if(n===49){
   const elapsed=g.time-g.start+31
   g.perfect+=elapsed<=150?3:elapsed<=250?2:elapsed<=350?1:0
   if(g.perfect<10&&!g.practice)return finish('通關 · Perfect 未達 10，無盡模式未開啟')
   g.wave=50;g.start=g.time;g.end=g.time+180;g.note='通關 · 180 秒後進入無盡'
   return
  }
  if(n===50)return endless()
  if(n===47){streams.clear();g.rest=true;g.start=g.time;g.end=g.time+31;return}
  const wait={10:20,20:20,40:20,48:31}[n]
  if(wait){g.rest=true;g.end=g.time+wait;g.start=g.time}
  else wave(n+1)
 }
 g.begin=()=>{
  if(g.wave||g.endless||g.done)return
  hs=1+pick(10)
  if(g.entry===50){g.wave=50;endless()}
  else wave(g.entry)
 }
 g.finish=finish
 g.tickWave=()=>{
  if(!g.wave&&g.time>=60-1e-6)g.begin()
  if(!g.wave)return
  if(g.scoreContext&&!g.done){
   const period=timerPeriod(g,'qu')
   while(Number.isFinite(period)&&period>0&&g.nextPerfectScore<=g.time+1e-6){
    if(mixedGate('qs',{'CountPlayersInForceBJ(M6)':g.players.length}))
     g.score=Math.trunc(pointValue(D.scoreOps.qu,{Ds:g.score,Df:g.perfect}))
    g.nextPerfectScore+=period
   }
  }
  for(const mob of g.mobs)if(mob.expires<=g.time+1e-6)mob.hp=0
  if(g.mobs.some(m=>m.expires<=g.time+1e-6))g.mobs=g.mobs.filter(m=>!(m.expires<=g.time+1e-6))
  for(let i=0;i<events.length;){
   if(events[i].at<=g.time+1e-6)events.splice(i,1)[0].fn()
   else i++
  }
  for(const [mode,s] of streams){
   if(s.next>g.time+1e-6)continue
   batch(s.id,s.boss)
   s.next+=s.period
   if(++s.sent>=s.limit)streams.delete(mode)
  }
  if(g.time>=g.end-1e-6||g.wave===49&&g.time-g.start>=59.9&&!lost()){
   if(g.rest){if(g.wave===20||g.wave===40)checkPerfect();g.rest=false;wave(g.wave===47?49:g.wave+1)}
   else settle()
  }
 }
 g.judge=()=>{
  if(!g.initialCount&&g.time+1e-6>=.01){
   g.initialCount=true
   g.count=countEnemies(g.mobs,true)
  }
  if(g.time+1e-6>=g.recount){
   g.recount=Math.floor(g.time+1e-6)+1
   g.count=countEnemies(g.mobs,false)
  }
  if(g.time+1e-6<g.check)return
  advanceSlotTimers(g,g.endless?endlessSlots:slots,g.time)
  g.check+=.2;g.cap=(g.endless?endlessSlots:slots).reduce((sum,s)=>sum+s.cap,0)
  if(!g.practice&&overLimit(g.count,g.cap,g.players.length,g.done))finish((g.endless?'無盡結算 · '+g.score+' 分':'防守失敗')+' · 場上 '+g.count+' / '+g.cap)
 }
}
// wl runs on entry to each of the eight spawn rectangles. wm assigns HK.
function rollElite(e,wave){
 const rules=D.elite,[faces,value]=rules.roll
 if(pick(faces)+1!==value||rules.exclude.includes(e.id))return
 const life=rules.life[Math.floor(wave/10)]
 e.elite=rules.auras[pick(rules.auras.length)]
 e.eliteRank=pick(5)===1?3:pick(3)===2?2:1
 e.max+=Number(A[life]?.DataA1||0);e.hp=e.max
}
function mapSetup(){
 const slots={},starts={},priorities={}
 const setup={slots,starts,priorities}
 const id=x=>Number(x.match(/\d+/)[0])
 for(const [op,a,b,c,d] of D.setup){
  if(op==='SetPlayers')setup.players=Number(a)
  else if(op==='SetTeams')setup.teams=Number(a)
  else if(op==='SetGamePlacement')setup.placement=a
  else if(op==='DefineStartLocation')starts[a]=[+b,+c]
  else if(op==='SetStartLocPrioCount')priorities[a]=Array(+b)
  else if(op==='SetStartLocPrio')priorities[a][+b]=[+c,d]
  else{
   const slot=slots[id(a)]??={allies:[],vision:[]}
   switch(op){
    case 'SetPlayerStartLocation':slot.start=+b;break
    case 'ForcePlayerStartLocation':slot.forced=+b;break
    case 'SetPlayerColor':slot.color=id(b);break
    case 'SetPlayerRacePreference':slot.race=b;break
    case 'SetPlayerRaceSelectable':slot.selectable=b==='true';break
    case 'SetPlayerController':slot.controller=b;break
    case 'SetPlayerTeam':slot.team=+b;break
    case 'SetPlayerState':slot[b]=+c;break
    case 'SetPlayerAllianceStateAllyBJ':if(c==='true')slot.allies.push(id(b));break
    case 'SetPlayerAllianceStateVisionBJ':if(c==='true')slot.vision.push(id(b));break
    default:throw Error('Unknown setup '+op)
   }
  }
 }
 return setup
}
const mapConfig=mapSetup()
function advanceSlotTimers(g,slots,now){
 const tick=Math.floor(now+1e-7)
 if(tick===(g.lastSlotTick||0))return
 const elapsed=tick-(g.lastSlotTick||0)
 g.lastSlotTick=tick
 for(const [action,lane] of Object.entries(D.capTimer)){
  const tr=g.triggers.actions.get(action)[0]
  if(!tr.enabled)continue
  const s=slots[lane],key='C9['+(lane+1)+']'
  for(let i=0;i<elapsed&&tr.enabled;i++){
   if(!comparison(tr.guards[0],{[key]:s.cap}))break
   s.cap--
   if(s.cap<=0)tr.enabled=false
  }
 }
}
