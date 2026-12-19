const {units:U,abilities:A,waves:W,rect:R,routes,roots}=MAP,mask=atob(MAP.mask),rules=MAP.rules,starts=rules.slots
const dist=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const skills=u=>(u.abilList||'').split(',').map(k=>A[k]).filter(Boolean)
const die=(n,s)=>{let v=0;for(let i=0;i<+n;i++)v+=1+Math.floor(Math.random()*(+s||1));return v}
const types=['small','medium','large','fort','normal','hero','divine','none']
const cfg=CLIENT.cfg
MAP.damage.chaos??=cfg.chaos
function unitStats(u,handicap=1){
 const hero=!!u.Primary&&u.Primary!=='_'
 const strength=hero?Number(u.STR||0):0
 const hp=Number(u.HP)+strength*cfg.StrHitPointBonus
 const defense=Number(u.def||0)+(hero?cfg.AgiDefenseBase+Number(u.AGI||0)*cfg.AgiDefenseBonus:0)
 const regen=(u.regenType==='always'?Number(u.regenHP||0):0)+strength*cfg.StrRegenBonus
 return {base:hp,max:hp*handicap,armor:defense,regen}
}
function moveSpeed(u,slow=0){
 const min=Number(u.minSpd)||cfg.MinUnitSpeed,max=Number(u.maxSpd)||cfg.MaxUnitSpeed
 return Math.max(min,Math.min(max,Number(u.spd)*(1-slow)))
}
function game(slot=0,hp=1){
let g={slot,hp,gold:rules.gold,score:0,wave:0,timer:W[0].wait,mobs:[],towers:[],shots:[],over:'',ticks:0,flip:false}
Object.assign(g,{elapsed:0,counter:0,board:0,check:rules.period.Ko,recount:rules.period.Go,lost:'',won:'',tech:false,pending:[]})
g.players=[slot]
g.hint='';g.hintUntil=0
g.kick=id=>{
 if(g.over||g.lost||g.slot!==0||!rules.kick.includes(id)||!g.players.includes(id))return false
 g.towers=g.towers.filter(t=>t.owner!==id)
 g.pending=g.pending.filter(p=>p.t.owner!==id)
 g.players=g.players.filter(n=>n!==id)
 return true
}
g.accounts=Array.from({length:8},()=>({gold:rules.gold,score:0}))
for(let field of ['gold','score'])Object.defineProperty(g,field,{get(){return g.accounts[g.slot][field]},set(v){g.accounts[g.slot][field]=v}})
g.can=(x,y)=>{
 if(g.towers.some(t=>Math.abs(x-t.x)<128&&Math.abs(y-t.y)<128))return false
 for(let a=-2;a<2;a++)for(let b=-2;b<2;b++)if(mask.charCodeAt((192+y/32+b)*384+192+x/32+a)!==64)return false
 return Math.abs(x)<6144&&Math.abs(y)<6144
}
g.build=(k,x,y,t,append=false)=>{
 let u=U[k]
 if(!u||g.gold<Number(u.goldcost||0)||u.Requires==='R000'&&!g.tech||g.lost||g.over)return
 if(t?(t.planned||t.selling||t.work>1e-7||t.owner!==g.slot||!g.towers.includes(t)||!U[t.id].Upgrade?.split(',').includes(k)):(!roots.includes(k)||!g.can(x,y)))return
 g.gold-=Number(u.goldcost||0)
 if(!t){
  t={x,y,owner:g.slot,kills:0,planned:true};g.towers.push(t)
  const b=g.workers[g.slot]
  if(!append){b.channel=null;b.queue=b.queue.filter(q=>q.build)}
  b.queue.push({x,y,build:t})
 }else t.previous=t.id
 Object.assign(t,{id:k,cd:0,work:+u.bldtm||0,reload:0,duration:0,skills:skills(u)})
 return t
}
g.workers=MAP.start.map((p,owner)=>({...p,owner,cd:{},queue:[],id:rules.builder}))
g.order=(k,x,y,append=false)=>{
 let b=g.workers[g.slot],a=A[k]
 if(g.over||g.lost||!b)return false
 if(k==='move'){
  if(!append){
   b.channel=null
   // Only queued foundations are refundable. Active construction is independent.
   for(const q of b.queue)if(q.build?.planned)g.sell(q.build)
   b.queue=[]
  }
  b.queue.push({x,y})
  return true
 }
 if(!U[b.id].abilList.split(',').includes(k)||!a||b.cd[k]>0)return false
 const point={x,y}
 if(dist(b,point)>a.Rng1**2)return false
 if(a.code==='AEbl'){
  b.x=x;b.y=y;b.queue=b.queue.filter(q=>q.build)
 }else if(a.code==='AHtb'){
  const v=g.mobs.filter(e=>!e.immune&&e.hp>0&&dist(e,b)<=a.Rng1**2&&dist(e,point)<=128**2).sort((e,f)=>dist(e,point)-dist(f,point))[0]
  if(!v)return false
  g.pending.push({t:b,spell:a,target:v,x:b.x,y:b.y,delay:0,velocity:+a.Missilespeed})
 }else if(a.code==='AUdd'){
  b.channel={...point,a,time:+a.Dur1,tick:+a.DataB1}
 }else return false
 if(a.code!=='AUdd')b.channel=null
 b.cd[k]=+a.Cool1
 return true
}
function worker(b,dt){
 for(let k of Object.keys(b.cd))b.cd[k]=Math.max(0,b.cd[k]-dt)
 if(b.channel){
  const p=b.channel,a=p.a
  p.time-=dt;p.tick-=dt
  if(p.tick<1e-7){
   p.tick+=+a.DataB1
   for(const e of g.mobs)if(e.hp>0&&!e.air&&!e.immune&&dist(p,e)<=a.Area1**2){
    e.hp-=e.base*a.DataA1;if(e.hp<=0)e.killer=b
   }
  }
  if(p.time<1e-7)b.channel=null
  return
 }
 advanceWorker(b,dt)
}
function advanceWorker(b,dt){
 const q=b.queue[0]
 if(!q)return
 const d=Math.sqrt(dist(b,q)),s=dt*moveSpeed(U[b.id])
 if(d<=s){b.x=q.x;b.y=q.y;b.queue.shift();if(q.build)q.build.planned=false}
 else{b.x+=(q.x-b.x)*s/d;b.y+=(q.y-b.y)*s/d}
}
// Before the match, only explicit movement runs. No construction or cooldown ticks.
g.moveBeforeStart=dt=>{
 if(g.elapsed||g.lost||g.over)return
 for(const id of g.players){
  const b=g.workers[id]
  if(!b.channel&&b.queue.length&&!b.queue[0].build)advanceWorker(b,dt)
 }
}
g.sell=t=>{
 if(g.lost||g.over||t.owner!==g.slot||!g.towers.includes(t)||t.selling)return false
 if(t.planned||t.work>1e-7){
  g.gold+=Number(U[t.id].goldcost||0)
  if(t.previous){Object.assign(t,{id:t.previous,skills:skills(U[t.previous]),previous:null,work:0});return true}
  const b=g.workers[t.owner];b.queue=b.queue.filter(q=>q.build!==t)
  g.towers.splice(g.towers.indexOf(t),1)
 }else{
  if(!U[t.id].Trains?.split(',').includes(rules.sell))return false
  t.selling=+U[rules.sell].bldtm
 }
 return true
}
function turn(e,k){
 let [to,v]=routes[k][e.state][Math.random()<.5?0:1],r=R[to]
 e.to=to;e.state=v;e.tx=(r[0]+r[2])/2;e.ty=(r[1]+r[3])/2
}
function spawn(i){
 let k=starts[i],r=R[k],w=W[g.wave-1],u=U[w.id],stats=unitStats(u,g.hp),max=stats.max
 let e={x:r[0]+Math.random()*(r[2]-r[0]),y:r[1]+Math.random()*(r[3]-r[1]),state:0,u,...stats,id:w.id,hp:max,air:u.targType==='air',boss:w.kind.includes('Boss'),immune:skills(u).some(a=>a.code==='Amim'),evade:+skills(u).find(a=>a.code==='AEev')?.DataA1||0,slow:0,cor:0,poison:0}
 turn(e,k);g.mobs.push(e);g.counter++
}
function attack(t){
 let u=U[t.id],rad=+u.rangeN1
 if(!+u.weapsOn||!rad)return
 let e=g.mobs.find(e=>eligible(u,e)&&dist(e,t)<=rad*rad&&dist(e,t)>=(+u.minRange||0)**2)
 if(!e)return
 let speed=0,power=0
 for(let p of g.buffs)if(dist(p,t)<=p.r){
 if(p.code==='AEar')power=Math.max(power,p.value)
 if(p.code==='AOae')speed=Math.max(speed,p.value)
 }
 if(t.duration>0){speed+=t.fury||0;power+=t.boost||0}
 t.cd=Math.max(-.024,t.cd)+(+u.cool1||1)/(1+speed)
 let dmg=(die(u.dice1,u.sides1)+(+u.dmgplus1||0))*(1+power)
 fire(t,u,e,dmg,1+speed)
}
function fire(t,u,e,raw,speed){
 const count=+u.targCount1||1
 const arc=parseFloat(u.Missilearc)||0
 const project=(target)=>g.pending.push({t,u,skills:t.skills,raw,target,x:t.x,y:t.y,startX:t.x,startY:t.y,velocity:parseFloat(u.Missilespeed)||0,arc,delay:(+u.dmgpt1||0)/speed,visited:new Set(),remaining:count})
 project(e)
 if(u.weapTp1==='missile'&&count>1){
  let left=count-1
  for(const v of g.mobs)if(v!==e&&eligible(u,v)&&dist(v,t)<=u.rangeN1**2){project(v);if(!--left)break}
 }
}
function eligible(u,e){
 return e.hp>0&&(u.targs1==='enemies'||u.targs1.includes(e.air&&!(e.web>0)?'air':'ground'))
}
function travel(p,dt){
 let v=p.target,u=p.u
 if(v.hp<=0)return false
 if(p.delay>0){
  if(!g.towers.includes(p.t)||U[p.t.id]!==u)return false
  p.delay-=dt
  if(p.delay>1e-8)return true
  dt=Math.max(0,-p.delay)
 }
 let d=Math.sqrt(dist(p,v)),step=p.velocity*dt
 if(step<d&&p.velocity>0){
  p.x+=step*(v.x-p.x)/d;p.y+=step*(v.y-p.y)/d
  return true
 }
 if(p.spell){
  v.hp-=+p.spell.DataA1;v.stun=+p.spell.Dur1
  if(v.hp<=0)v.killer=p.t
  return false
 }
 hit(p,v,1)
 if(u.weapTp1==='msplash'){
  for(const other of g.mobs)if(other!==v&&eligible(u,other)){
   let r=dist(v,other)
   const factor=r<=u.Farea1**2?1:r<=u.Harea1**2?+u.Hfact1:r<=u.Qarea1**2?+u.Qfact1:0
   if(factor)hit(p,other,factor)
  }
 }
 if(u.weapTp1==='mbounce'&&--p.remaining>0){
  p.visited.add(v)
  let next=g.mobs.find(a=>!p.visited.has(a)&&eligible(u,a)&&dist(a,v)<=u.Farea1**2)
  if(next){
   p.raw*=1-(+u.damageLoss1||0)
   p.target=next;p.startX=p.x=v.x;p.startY=p.y=v.y
   return true
  }
 }
 return false
}
function hit(p,v,f){
 let {t,u}=p
 if(v.evade&&Math.random()<v.evade)return
 let raw=p.raw*f,armor=v.armor
 for(let a of p.skills){
 let n=+a.DataA1,b=+a.DataB1
 if(a.code==='AIcb'){v.cor=+a.Dur1;v.minus=b}
 if(a.code==='AHbh'&&Math.random()*100<n){raw+=+a.DataC1;v.stun=+a.Dur1}
 if(['ANdb','AOcr'].includes(a.code)&&Math.random()*100<n)raw=raw*b+(+a.DataC1||0)
 if(a.code==='Aven'&&!v.immune){v.poison=+a.Dur1;v.dot=n;v.poisoner=t;v.slow=v.poison;v.snare=b}
 if(a.code==='Alit'&&!v.immune){v.slow=+a.Dur1||1;v.snare=n}
 }
 if(v.cor>0)armor-=v.minus
 let reduction=0
 for(let p of g.buffs)if(p.code==='AHad'&&dist(p,v)<=p.r)reduction=Math.min(reduction,p.value)
 armor+=reduction
 let ratio=MAP.damage[u.atkType1]?.[types.indexOf(v.u.defType)]??1
 v.hp-=raw*ratio*(armor>=0?1/(1+cfg.DefenseArmor*armor):2-Math.pow(1-cfg.DefenseArmor,-armor))
 if(v.hp<=0)v.killer=t
 if(g.shots.length<300&&f===1)g.shots.push({x:v.x,y:v.y,b:v.x,c:v.y,life:.14,type:u.atkType1})
}
g.cast=(t,k,target)=>{
 const a=t?.skills.find(a=>a.alias===k)
 if(!a||g.over||g.lost||t.planned||t.selling||t.work>1e-7||t.reload>0||t.owner!==g.slot||!g.towers.includes(t))return false
 if(a.code==='Ainf'||a.code==='Afzy'){
  if(!target||!g.towers.includes(target)||dist(t,target)>a.Rng1**2)return false
  target.duration=+a.Dur1;target.fury=a.code==='Afzy'?+a.DataA1:0;target.boost=a.code==='Ainf'?+a.DataA1:0
 }else if(a.code==='AEsf'){t.storm=+a.Dur1;t.pulse=0}
 else return false
 t.reload=+a.Cool1
 return true
}
g.clear=()=>{
 if(g.slot!==0||g.over||g.lost)return false
 g.gold+=rules.clear
 g.mobs=[];g.pending=[]
 // JASS lV uses RemoveUnit, not the death trigger. Go recounts every 30 s.
 return true
}
g.step=dt=>{
 if(g.over)return
 g.elapsed=Math.round((g.elapsed+dt)*1e8)/1e8
 for(const [first,period,text] of rules.hints){
  const passed=g.elapsed-dt
  if((passed<first-1e-8&&g.elapsed>=first)||(period&&Math.floor((passed+1e-8)/period)<Math.floor(g.elapsed/period))){
   g.hint=text;g.hintUntil=g.elapsed+10
  }
 }
 if(g.elapsed>=g.hintUntil)g.hint=''
 if(g.lost){
  g.retry=Math.max(0,g.retry-dt)
  if(g.retry<1e-7){g.over=rules.retry;return}
 }
 if(!g.won){
  g.timer-=dt
  if(g.timer<1e-7){
   if(g.wave===W.length){g.won=rules.win;g.timer=0}
   else {
    const w=W[g.wave++]
    g.timer+=W[g.wave]?.wait??rules.victoryDelay
    g.c=0;g.limit=0;g.dd=0
    if(w.tech)g.tech=true
   }
  }
 }
 if(g.elapsed+1e-7>=g.recount){
  g.counter=g.mobs.length;g.recount+=rules.period.Go
 }
 if(!g.lost&&g.elapsed+1e-7>=g.check){
  g.check+=rules.period.Ko
  g.board=g.counter
  if(g.counter>rules.defeatAt){
   g.lost=rules.loss;g.retry=rules.defeatDelay
   g.towers=[];g.pending=[];g.workers=[];g.hint=''
  }
 }
 g.ticks+=dt
 while(g.ticks+1e-8>=rules.period.sV){
  g.ticks-=rules.period.sV
  if(g.lost||g.won||!g.wave)continue
  if(g.c++>=Math.trunc(g.limit)){
   g.flip=!g.flip
   for(let id of g.players)if(rules.first.includes(id)===g.flip)spawn(id)
   if(!g.flip){
    const wave=W[g.wave-1]
    g.limit=Math.fround(g.limit+Math.fround(wave.interval/wave.df))
   }
   if(g.dd++%rules.every===0)for(let i=0;i<8;i++)if(!g.players.includes(i))spawn(i)
  }
 }
 g.shots=g.shots.filter(s=>(s.life-=dt)>0)
 if(!g.lost&&!g.won)g.botStep?.()
 if(!g.lost)for(const id of g.players)worker(g.workers[id],dt)
 g.towers=g.towers.filter(t=>{
  if(!t.selling)return true
  t.selling-=dt
  if(t.selling>1e-7)return true
  g.accounts[t.owner].gold+=+U[t.id].points||0
  return false
 })
 g.buffs=[]
 for(let t of g.towers){
 if(t.planned)continue
 t.work=Math.max(0,t.work-dt);if(t.work<1e-7)t.work=0;t.reload-=dt;t.duration-=dt
 if(t.work>0)continue
 for(let a of t.skills){
 if(a.code==='Aweb'&&t.reload<=0){
 let v=g.mobs.find(e=>e.air&&!(e.web>0)&&dist(e,t)<=a.Rng1**2)
 if(v&&(!cfg.WebIsMagic||!v.immune)){v.web=+a.Dur1;t.reload=+a.Cool1}
 }
 if(a.code==='Atdg'||(a.code==='AEsf'&&t.storm>0)){
 t.pulse=(t.pulse||0)-dt
 if(t.pulse<=0){
 t.pulse+=a.code==='AEsf'?+a.DataB1:1
 for(let v of g.mobs)if(v.hp>0&&dist(t,v)<=a.Area1**2&&!v.immune){
 v.hp-=+a.DataA1;if(v.hp<=0)v.killer=t
 }
 }
 }
 if(['AOae','AEar','AHad','Aasl'].includes(a.code))g.buffs.push({x:t.x,y:t.y,code:a.code,r:a.Area1**2,value:+(a.code==='AOae'?a.DataB1:a.DataA1)})
 }
 t.storm=(t.storm||0)-dt
 }
 for(let e of g.mobs){
 if(e.hp>0&&e.regen)e.hp=Math.min(e.max,e.hp+dt*e.regen)
 let x=e.tx-e.x,y=e.ty-e.y,d=Math.hypot(x,y),slow=e.slow>0?e.snare:0
 for(let p of g.buffs)if(p.code==='Aasl'&&dist(e,p)<=p.r&&!e.immune)slow=Math.max(slow,Math.abs(p.value))
 if(e.poison>0&&e.hp>0){e.hp-=dt*e.dot;if(e.hp<=0)e.killer=e.poisoner}
 e.poison-=dt;e.slow-=dt;e.cor-=dt
 if(e.web>0)e.web-=dt
 if(e.stun>0){e.stun-=dt;continue}
 let s=dt*moveSpeed(e.u,slow)
 if(d<=s){e.x=e.tx;e.y=e.ty}else{e.x+=s*x/d;e.y+=s*y/d}
 // TriggerRegisterEnterRectSimple acts on entry, before reaching the center.
 const area=R[e.to]
 if(e.x>=area[0]&&e.y>=area[1]&&e.x<=area[2]&&e.y<=area[3])turn(e,e.to)
 }
 for(let t of g.towers)if(!t.planned&&t.work<=0&&(t.cd-=dt)<=0)attack(t)
 g.pending=g.pending.filter(p=>travel(p,dt))
 g.mobs=g.mobs.filter(e=>{if(e.hp>0)return true;let account=g.accounts[e.killer?.owner??g.slot];if(e.killer)e.killer.kills=(e.killer.kills||0)+1;g.counter--;account.score+=rules.score;account.gold+=(+e.u.bountyplus||0)+die(e.u.bountydice,e.u.bountysides);return false})

}
return g
}
