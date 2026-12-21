const abyssTypes={h037:'pierce',h03O:'chaos',h032:'magic',h03J:'normal'}
function supportHit(g,t,e){
 if(t.root==='h05L')e.stun=Math.max(e.stun||0,g.time+Number(A.A0L8.Dur1))
 if(t.root==='n084'&&e.elite)damage(g,t,e,e.hp,true)
 if(t.root==='n08X'&&!(t.spy>g.time)){
  const k=D.spawn[pick(g.players.length)],[x,y]=center(k)
  g.mobs.push({id:'h08S',x,y,spy:true,hp:U.h08S.HP,max:U.h08S.HP,stun:0,state:'Cv'})
  turn(g.mobs.at(-1),k);t.spy=g.time+3
 }
 if(e.frozen>g.time&&!(e.crack>g.time)){
  e.crack=g.time+.2
  around(g,e,500,x=>damage(g,t,x,500,true))
 }
 if(t.k==='h05H'){
  const a=A.A0KA
  e.stun=Math.max(e.stun||0,g.time+Number(a.Dur1))
  if(t.mana>=1){t.mana--;fogZone(g,e,3)}
 }
 if(t.k==='h00L')fogZone(g,e,t.talent?2:1)
 const type=abyssTypes[t.root]
 if(!type)return
 const abyss=g.towers.find(x=>x.owner===t.owner&&x.root==='n015'&&x.ready<=g.time)
 if(!abyss)return
 const spot={x:e.x,y:e.y},level=t.talent?5:t.level
 if(t.root==='h03J'&&(abyss.k==='n002'||(abyss.k==='n02Q'&&t.mana>=1&&pick(20)===0))){
  const full=['h000','h002','h003','h03H'].every(k=>g.towers.some(v=>v.k===k&&v.owner===t.owner&&v.ready<=g.time))
  const power=80000*(full?(abyss.talent?3:2):1)
  const kind=abyss.talent?'hero':'normal'
  g.events.push({at:g.time+.1,fn:()=>{
   around(g,spot,300,v=>damage(g,t,v,power,kind))
   burst(g,spot,300,'#ffce53')
  }})
 }
 const raw=90*level*abyss.level*2
 const pierce=level>=5&&pick(5)===4
 g.events.push({at:g.time+.4,fn:()=>{
  around(g,spot,100,x=>damage(g,t,x,raw,pierce||type))
  burst(g,spot,100,'#9a8ff5')
 }})
}
function supportTick(g,t){
 if(t.nextAid>g.time)return
 if(t.root==='n02S'){
  g.players[t.owner].gold+=1+pick(10)
  t.ticks=(t.ticks||0)+1
  if(t.ticks%90===0)for(const p of g.players)p.wood+=1+pick(2)
  t.nextAid=g.time+1;return
 }
 if(t.root==='n03V'){t.mana+=.7;t.nextAid=g.time+1;return}
 if(!g.mobs.length)return
 const ids=U[t.k].skills
 const target=r=>g.mobs.find(e=>e.hp>0&&distance(t,e)<=r*r)
 function buff(key,field,area,all,value){
  const a=ranked(t,key),r=area||+a.Rng1
  const allies=g.towers.filter(v=>v!==t&&v.ready<=g.time&&+body(v.k).enabled&&distance(v,t)<=r*r)
  allies.sort((x,y)=>Number(y.kind==='hero')-Number(x.kind==='hero'))
  if(!allies.length)return
  for(const v of all?allies:[allies[0]]){
   v[field]=g.time+Number(a.Dur1)
   v[field+'Power']=value||+a.DataA1
  }
  t.nextAid=g.time+Number(a.Cool1)
  burst(g,t,r,'#ffde88')
 }
 t.nextAid=g.time+.2
 if(['n06F','n06I','h04S','h080'].includes(t.root)){
  const a=ranked(t,ids[0]),e=target(+a.Rng1)
  if(!e)return
  t.casts=(t.casts||0)+1
  if(t.root==='n06F'){
   e.stun=g.time+6
   if(t.casts>1){const key=D.spawn[pick(g.players.length)];[e.x,e.y]=center(key);turn(e,key)}
  }else if(t.root==='n06I'){
   e.ice=g.time+6;e.chill=.6
   if(t.casts>8)damage(g,t,e,e.max*.12,true)
  }else if(t.root==='h04S'){
   const spot={x:e.x,y:e.y}
   if(t.levels.A0CH>=2)around(g,spot,200,v=>damage(g,t,v,t.levels.A0CH>=3?10000:800,'normal'))
   g.events.push({at:g.time+1,fn:()=>around(g,spot,+a.Area1,v=>damage(g,t,v,v.max*Number(a.DataA1),true))})
  }else if(!e.boss&&!g.summons.some(s=>s.source===t)){
   summon(g,t,e.id,600);e.hp=0;if(e.counted)g.count--
  }else return
  t.nextAid=g.time+Number(a.Cool1)
 }
 if(t.root==='h00E')buff('A074','blood',0,false)
 if(t.root==='h00J')buff('A079','roar',+ranked(t,'A079').Area1,true)
 if(t.root==='n00L')buff('A01I','divine',0,false)
 if(t.root==='n01B')buff('A07Z','fire',+ranked(t,'A07Z').Area1,true,+ranked(t,'A07Z').DataD1||1.7)
 if(t.root==='n029'&&target(600)){
  const a=ranked(t,'A091')
  around(g,t,+a.Area1,v=>{v.fear=g.time+Number(a.Dur1);v.fearLoss=+a.DataB1})
  t.nextAid=g.time+Number(a.Cool1);burst(g,t,600,'#a477d6')
 }
 if(t.root==='n02A'&&target(+ranked(t,'A0K6').Area1)){
  around(g,t,+ranked(t,'A0K6').Area1,v=>{v.frozen=g.time+Number(ranked(t,'A0K6').Dur1);v.stun=Math.max(v.stun,v.frozen)})
  t.nextAid=g.time+Number(ranked(t,'A0K6').Cool1);burst(g,t,+ranked(t,'A0K6').Area1,'#74dcff')
 }
 if(t.k==='h05G'){
  const a=A.A0KB,e=target(+a.Rng1)
  if(e){around(g,e,+a.Area1,v=>v.lightRush=g.time+Number(a.Dur1));t.nextAid=g.time+Number(a.Cool1)}
 }
 if(t.k==='h014'){
  const a=ranked(t,'A07E'),e=target(+a.Rng1)
  if(e){around(g,e,+a.Area1,v=>{v.banish=g.time+Number(a.Dur1);v.banishPower=+a.DataC1});t.nextAid=g.time+Number(a.Cool1)}
 }
 if(t.root==='h00V'||t.root==='h03Y'||t.root==='h042'){
  const a=A[ids[0]],e=target(+a.Rng1)
  if(e){
   if(t.root==='h00V')around(g,e,+a.DataC1,x=>x.stun=Math.max(g.time+Number(a.DataD1),x.stun||0))
   if(t.root==='h03Y')around(g,e,200,x=>{x.fear=g.time+Number(a.Dur1);x.fearLoss=100})
   if(t.root==='h042'){
    if(t.talent){
     const at={x:e.x,y:e.y},ward=A.A0C7
     for(let i=0;i<+a.Dur1;i+=Number(ward.Dur1))delayedArea(g,t,at,i,+ward.Area1,+ward.DataA1,'magic')
    }else around(g,e,200,x=>damage(g,t,x,300,'magic'))
   }
   t.nextAid=g.time+Number(a.Cool1);burst(g,e,200,'#76c9b2')
  }
 }
 if(t.root==='n00Z'){
  const a=ids.map(k=>A[k]).find(a=>a?.code==='ANpi')
  if(a){around(g,t,+a.Area1,v=>damage(g,t,v,+a.DataA1,'magic'));t.nextAid=g.time+Number(a.Dur1)}
 }
}
const witchRecipes={h014:['h03H','h05G'],h00L:['h002','h05H']}
function makeWizard(g,t,p){
 if(!witchRecipes[t.k]||t.owner!==p.id||g.done||p.gold<8000||t.ready>g.time||!g.towers.includes(t))return false
 const [ingredient,unit]=witchRecipes[t.k]
 const same=v=>v.owner===t.owner&&v.k===t.k
 if(g.towers.filter(same).length>=2)return false
 const choices=g.towers.filter(v=>v.owner===p.id&&v.k===ingredient&&v.ready<=g.time)
 if(!choices.length)return false
 const material=choices[pick(choices.length)]
 g.towers.splice(g.towers.indexOf(material),1)
 p.gold-=8000;t.k=unit;t.root=unit;t.paid=U[unit].goldcost;t.mana=U[unit].mana0;t.nextAid=0
 return true
}
function fogZone(g,at,rank){
 const a=A.Aclf
 g.zones.push({x:at.x,y:at.y,until:g.time+Number(a['Dur'+rank]),slow:-a['DataC'+rank],radius:+a['Area'+rank]})
}
// BIP/BIQ and BIV have independent global timer phases.
function beastTick(g,t,dt){
 const tick=Math.floor(g.time+1e-7)
 if(t.petTick==null)t.petTick=tick
 while(t.petTick<tick){
  t.petTick++
  if(t.petTick%timerPeriod(g,'BIQ')===0&&comparison('BIP',{'GetUnitStateSwap(UNIT_STATE_MANA,If)':t.mana}))for(const s of t.pets)if(s&&['A0MR','A0JN','A0MK','A0ML'].includes(s.skill))petSpell(g,s,t)
  if(t.petTick%timerPeriod(g,'BIV')===0){
   const active=t.mana>=1
   for(const s of t.pets)if(s){
    if(Math.abs(s.x-t.x)>=2000||Math.abs(s.y-t.y)>=2000){s.x=t.x;s.y=t.y}
    if(active){
     const a=Math.random()*Math.PI*2
     s.goal={x:t.x+256*Math.cos(a),y:t.y+256*Math.sin(a)}
     t.mana-=.1
    }
   }
  }
 }
 for(const s of t.pets)if(s&&s.goal){
  const u=U[s.k],d=Math.sqrt(distance(s,s.goal))
  if(!d||g.mobs.some(e=>e.hp>0&&distance(e,s)<=u.rangeN1**2))continue
  const part=Math.min(1,u.spd*dt/d)
  s.x+=(s.goal.x-s.x)*part;s.y+=(s.goal.y-s.y)*part
 }
}
function petSpell(g,s,e,rand=Math.random){
 const t=s.source,key=s.skill,r=s.rank
 if(!unitGate(g,'BIY','SPELL_EFFECT',beastInputs(t,s))||s.spellUntil>g.time)return false
 const a=ranked({levels:{[key]:s.spellRank||1}},key)
 if(a.Rng1&&distance(s,e)>a.Rng1**2)return false
 const range=(lo,hi)=>()=>lo+rand()*(hi-lo)
 const hit=(at,index)=>mapHit(g,t,at,'BIY',index,{
  'GetUnitUserData(GetTriggerUnit())':r,
  'GetUnitStateSwap(UNIT_STATE_MANA,If)':t.mana,
  'GetRandomReal(30.,90.)':range(30,90),'GetRandomReal(20.,40.)':range(20,40),
  'GetRandomReal(10.,30.)':range(10,30),'GetRandomReal(5.,15.)':range(5,15)
 })
 // BIY reads user data for damage, then raises the native ability level.
 switch(key){
 case 'A0R7':
  hit(e,0)
  if(e.haze>g.time)hit(e,1)
  e.stun=Math.max(e.stun||0,g.time+Number(a.Dur1));break
 case 'A0ML':hit(t,2);break
 case 'A0MM':hit(e,3);break
 case 'A0MK':
  hit(s,4)
  around(g,s,+a.Area1,v=>{v.ice=g.time+Number(a.Dur1);v.chill=+a.DataC1});break
 case 'A0MW':
  hit(e,5)
  if(e.haze>g.time)hit(e,6)
  break
 case 'A0U7':
  hit(e,7)
  around(g,e,+a.Area1,v=>{v.haze=g.time+Number(a.Dur1)});break
 case 'A0JN':
  hit(s,8)
  around(g,s,+a.Area1,v=>v.stun=Math.max(v.stun||0,g.time+Number(a.Dur1)));break
 case 'A0MR':
  for(const q of g.towers)if(q.ready<=g.time&&distance(q,s)<=a.Area1**2){
   q.roar=g.time+Number(a.Dur1);q.roarPower=+a.DataA1
  }
  break
 case 'A0MT':case 'A0MU':
  mapLine(g,s,s,Math.atan2(e.y-s.y,e.x-s.x),+a.DataC1,+a.Area1,+a.DataD1,+a.DataA1,'magic',+a.DataB1)
  break
 case 'A01K':{
  const trap=summon(g,t,a.UnitID1,+a.Dur1,e)
  trap.armedAt=g.time+Number(a.DataA1);trap.trapSpell=a
  break
 }
 case 'A0PG':{
  const spot={x:e.x,y:e.y}
  for(let i=1;i<=+a.Dur1;i++)g.events.push({at:g.time+i,fn:()=>around(g,spot,+a.Area1,v=>damage(g,s,v,v.max*Number(a.DataA1),true))})
  break
 }
 case 'A0SO':
  if(e.boss||/^[A-Z]/.test(e.id)||baseField('Units\\UnitBalance.slk',e.id,'level')>+a.DataC1)return false
  g.players[s.owner].gold+=Math.floor(U[e.id].goldcost*Number(a.DataA1))
  damage(g,s,e,e.hp,true)
  break
 case 'A0MV':{
  const seen=new Set()
  let target=e,amount=+a.DataA1
  while(target&&seen.size<+a.DataB1){
   seen.add(target);damage(g,s,target,amount,'magic')
   amount*=1-Number(a.DataC1)
   target=g.mobs.find(v=>v.hp>0&&!seen.has(v)&&distance(target,v)<=a.Area1**2)
  }
  break
 }
 default:return false
 }
 s.spellUntil=g.time+Number(a.Cool1||0)
 s.spellRank=Math.min(r,Number(a.levels))
 return true
}
function petAttack(g,s,e,raw){
 const a=A[s.skill]
 switch(s.skill){
 case 'A0MY':return raw+Number(a.DataA1)
 case 'A05Q':return pick(100)<+a.DataA1?raw*Number(a.DataB1):raw
 case 'A0K9':
  if(pick(100)<+a.DataA1){
   e.stun=Math.max(e.stun||0,g.time+Number(a.Dur1));return raw+Number(a.DataC1)
  }
  break
 case 'A0N1':e.corrosion=g.time+Number(a.Dur1);e.loss=+a.DataB1;break
 case 'A0MT':case 'A0MU':case 'A01K':case 'A0PG':case 'A0SO':
 case 'A0MM':case 'A0R7':case 'A0MW':case 'A0U7':case 'A0MV':petSpell(g,s,e);break
 }
 return raw
}
function beastAttack(g,t,e){
 for(const s of t.pets)if(s&&t.training[s.slot]&&Math.floor(g.time)>(s.resetTick||0)&&!pick(10)){
  s.resetTick=Math.floor(g.time);s.spellUntil=g.time
  delayedArea(g,t,e,.2,130,body(t.k).dmgplus1*3,'hero')
 }
}
function pandaPoint(t,r){
 const a=Math.random()*2*Math.PI
 return {x:t.x+r*Math.cos(a),y:t.y+r*Math.sin(a)}
}
function pandaOrders(g,t,dt){
 const p=g.players[t.owner]
 const cycle=Math.floor((g.time+1e-7)/timerPeriod(g,'BGk'))
 while((p.pandaCycle||0)<cycle){
  p.pandaCycle=(p.pandaCycle||0)+1
  const phase=p.pandaPhase=p.pandaPhase>12?3:(p.pandaPhase||0)+1
  if(phase<4||phase>12)continue
  const dest=phase<=6?t:g.towers.find(q=>q.owner===t.owner&&q.k===(phase<=9?'h03D':'h039')&&q.ready<=g.time)
  for(const s of g.summons)if(s.source===t){
   if([4,7,10].includes(phase)){
    const base=s.k==='n068'?t:dest
    if(base)Object.assign(s,pandaPoint(base,150))
   }
   if(s.k==='n054'&&dest)s.goal=pandaPoint(dest,200)
  }
 }
 for(const s of g.summons)if(s.source===t&&s.goal){
  const d=Math.sqrt(distance(s,s.goal)),u=U[s.k]
  if(!d||g.mobs.some(e=>e.hp>0&&distance(e,s)<=u.rangeN1**2))continue
  const f=Math.min(1,u.spd*dt/d)
  s.x+=(s.goal.x-s.x)*f;s.y+=(s.goal.y-s.y)*f
 }
}
function pandaBreath(g,s,e){
 const p=g.players[s.owner]
 if(unitGate(g,'BBj','ATTACKED',{'GetUnitTypeId(GetAttacker())':s.k,'Gb[GetConvertedPlayerId(GetOwningPlayer(GetAttacker()))]':p.pandaPhase||0}))p.pandaPhase=2
 if(s.breath>g.time||!unitGate(g,'BBg','ATTACKED','GetUnitTypeId(GetAttacker())',s.k)||!unitGate(g,'BGi','SPELL_EFFECT','GetSpellAbilityId()','A0DQ'))return
 const index=1+g.players.slice().sort((a,b)=>b.kills-a.kills).indexOf(p)
 s.breath=g.time+Number(A.A0DQ.Cool1)
 mapHit(g,s,e,'BGi',0,{Gc:(21-index+s.source.levels.A0GQ-1)*2000})
}
function pointValue(expr,env){
 if(typeof expr==='number')return expr
 if(typeof expr==='string'){
  if(!Object.hasOwn(env,expr))throw Error('Missing damage operand '+expr)
  const x=env[expr],v=typeof x==='function'?x():x
  if(!Number.isFinite(v))throw Error('Invalid damage operand '+expr)
  return v
 }
 const [op,l,r]=expr
 const a=pointValue(l,env)
 if(op==='R2I')return Math.trunc(a)
 if(op==='I2R')return Number(a)
 const b=pointValue(r,env)
 switch(op){
  case '+':return a+b
  case '-':return a-b
  case '*':return a*b
  case '/':return a/b
  default:throw Error('Unknown damage operation')
 }
}
function pointCall(name,index,env){
 const [caster,loc,attack,kind,delay,radius,power]=D.pointCalls[name][index]
 return [caster,loc,attack,kind,pointValue(delay,env),pointValue(radius,env),pointValue(power,env)]
}
function mapHit(g,t,at,name,index,env){
 const [,,attack,,delay,radius,power]=pointCall(name,index,env)
 const type={ATTACK_TYPE_HERO:'hero',ATTACK_TYPE_PIERCE:'pierce',ATTACK_TYPE_MAGIC:'magic',ATTACK_TYPE_CHAOS:'chaos',ATTACK_TYPE_MELEE:'normal',ATTACK_TYPE_NORMAL:'spells'}[attack]
 if(!type||![delay,radius,power].every(Number.isFinite))throw Error('Unresolved point damage '+name+' '+index)
 if(delay===0)around(g,at,radius,v=>damage(g,t,v,power,type))
 else delayedArea(g,t,at,delay,radius,power,type)
}
// Evaluate a single requested JASS mutation before engine caps and coercions.
function stateCall(n,index,env,before){
 const [op,who,key,method,expr]=D.stateCalls[n][index]
 const amount=pointValue(expr,env)
 const after=method==='set'?amount:method==='add'?before+amount:method==='sub'?before-amount:method==='grant'?Math.max(1,before):0
 if(!Number.isFinite(after))throw Error('Invalid state mutation '+n+' '+index)
 return [op,who,key,method,amount,after]
}
// Commit all effects of a validated player command together, including costs.
function applyTowerCosts(t,p,n,indices){
 const draft={gold:p.gold,wood:p.wood,mana:t.mana},levels={...t.levels}
 const refs={PLAYER_STATE_RESOURCE_GOLD:'gold',PLAYER_STATE_RESOURCE_LUMBER:'wood',UNIT_STATE_MANA:'mana'}
 const env={
  'GetPlayerState(GetTriggerPlayer(),PLAYER_STATE_RESOURCE_GOLD)':()=>draft.gold,
  'GetPlayerState(GetTriggerPlayer(),PLAYER_STATE_RESOURCE_LUMBER)':()=>draft.wood,
  'GetPlayerState(GetOwningPlayer(GetTriggerUnit()),PLAYER_STATE_RESOURCE_LUMBER)':()=>draft.wood,
  'GetUnitStateSwap(UNIT_STATE_MANA,GetTriggerUnit())':()=>draft.mana,
  'GetUnitAbilityLevelSwapped($41304238,GetTriggerUnit())':()=>levels.A0B8,
  'GetUnitAbilityLevelSwapped($41304341,GetTriggerUnit())':()=>levels.A0CA
 }
 for(const [i,k] of ['IX','IW','IV'].entries())env['GetUnitUserData('+k+')']=t.pets?.[i]?.rank
 for(const index of indices){
  const [,who,key]=D.stateCalls[n][index]
  if(!['GetTriggerPlayer()','GetTriggerUnit()','GetOwningPlayer(GetTriggerUnit())'].includes(who))throw Error('Unbound command target '+who)
  const obj=refs[key]?draft:levels,field=refs[key]||key
  const next=stateCall(n,index,env,obj[field])[5]
  if(next<0)return false
  obj[field]=next
 }
 p.gold=draft.gold;p.wood=draft.wood;t.mana=draft.mana;Object.assign(t.levels,levels)
 return true
}
function unitCall(name,index,env){
 const [op,...parts]=D.unitCalls[name][index]
 return [op,...parts.map(([mode,value])=>{
  if(mode===0)return value
  if(mode===2)return pointValue(value,env)
  if(!Object.hasOwn(env,value))throw Error('Unbound unit input '+name+' '+value)
  return env[value]
 })]
}
function mapSummon(g,t,name,index,at=t){
 const env={'GetOwningPlayer(GetTriggerUnit())':t.owner,'GetTriggerPlayer()':t.owner,
  'GetRandomDirectionDeg()':()=>Math.random()*360,bj_UNIT_FACING:270,'Rn[1]':at,Qr:at,Xk:at,Xv:at}
 const [op,count,k,owner,position,facing]=unitCall(name,index,env)
 if(op!=='CreateNUnitsAtLoc'||owner!==t.owner)throw Error('Invalid summon request')
 let last
 for(let i=0;i<count;i++){
  last=summon(g,t,k,Infinity,position)
  if(last)last.facing=facing
 }
 if(last){
  const [timed,duration,buff,unit]=unitCall(name,index+1,{'GetLastCreatedUnit()':last})
  if(timed!=='UnitApplyTimedLifeBJ'||unit!==last)throw Error('Invalid lifespan')
  unit.until=g.time+duration;unit.lifeBuff=buff
 }
 return last
}
function dryadFinish(g,t){
 if(t.arrowBuilt||!unitGate(g,'BH1','CONSTRUCT_FINISH','GetUnitTypeId(GetTriggerUnit())',t.k))return
 const [,count,k,owner,at,facing]=unitCall('BH1',0,{'GetOwningPlayer(GetTriggerUnit())':t.owner,ZE:t,bj_UNIT_FACING:270})
 for(let i=0;i<count;i++){
  const s=summon(g,t,k,Infinity,at)
  s.facing=facing;s.owner=owner
 }
 t.arrowBuilt=true
}
function dryadHit(g,s,e){
 if(!unitGate(g,'BH7','ATTACKED','GetUnitTypeId(GetAttacker())',s.k))return
 applyMapArmor(e,'BH7','dryadLoss',0)
 e.corrosion=g.time+Number(A.A0L9.Dur1)
 e.loss=Number(A.A0L9.DataB1)
}
function applyMapArmor(e,name,field,ff){
 const base=U[e.id].def
 const current=base-(e.dryadLoss||0)-(e.horseArmorLoss||0)
 const record=stateCall(name,0,{
  'GetUnitStateSwap(ConvertUnitState(32),GetAttackedUnitBJ())':current,
  'GetUnitStateSwap(ConvertUnitState(32),GetEnumUnit())':current,
  'FF[GetConvertedPlayerId(GetTriggerPlayer())]':ff
 },current)
 if(record[2]!=='ConvertUnitState(32)')throw Error('Invalid armor field')
 e[field]=(e[field]||0)+(current-record[5])
}
function mixedGate(name,inputs){
 const resolve=([mode,key])=>{
  if(mode===0)return key
  if(mode===2)return pointValue(key,inputs)
  if(!Object.hasOwn(inputs,key))throw Error('Missing '+name+' operand '+key)
  const v=inputs[key]
  return typeof v==='function'?v():v
 }
 function visit([mode,a,op,b]){
  if(mode==='and')return a.every(visit)
  if(mode==='or')return a.some(visit)
  const x=resolve(a),y=resolve(b)
  switch(op){
   case '==':return x===y
   case '!=':return x!==y
   case '>=':return x>=y
   case '<=':return x<=y
   case '>':return x>y
   case '<':return x<y
   default:throw Error('Unknown mixed comparison '+op)
  }
 }
 return visit(D.mixed[name])
}
function beastGate(g,t,target,level,roll){
 const p=g.players[t.owner]
 return unitGate(g,'BIT','SPELL_EFFECT',{
  'GetRandomInt(1,110)':roll,
  'GetPlayerTechCountSimple($5230305A,GetTriggerPlayer())':p.R00Z||0,
  'Iy[GetConvertedPlayerId(GetTriggerPlayer())]':Number(!!t.tamed),
  'GetSpellAbilityId()':'A0MN','GetUnitLevel(GetSpellTargetUnit())':level,
  'GetUnitTypeId(GetSpellTargetUnit())':target.id,
  'IsUnitType(GetSpellTargetUnit(),UNIT_TYPE_HERO)':/^[A-Z]/.test(target.id),
  'GetUnitStateSwap(UNIT_STATE_MANA,GetTriggerUnit())':t.mana,
  IN:Number(!!t.pets[0]),IL:Number(!!t.pets[1]),IM:Number(!!t.pets[2])
 })
}
function skeletonCredit(g,main,k){
 const args={
  'GetUnitTypeId(GetKillingUnitBJ())':k,
  'GetUnitStateSwap(UNIT_STATE_MANA,W2[GetConvertedPlayerId(GetOwningPlayer(GetKillingUnitBJ()))])':main.mana
 }
 for(const [code,id] of [['6E303154','n01T'],['6E303230','n020'],['6E30315A','n01Z'],['6E303159','n01Y']])
  args['mw($'+code+',GetOwningPlayer(GetKillingUnitBJ()))']=Number(main.k===id)
 return unitGate(g,'BEC','DEATH',args)
}
function windLockCast(g,t,e,rank,roll){
 const ability='GetUnitAbilityLevelSwapped($41303634,GetAttacker())'
 if(!unitGate(g,'BMl','ATTACKED',{[ability]:rank,'GetRandomInt(1,100)':roll}))return false
 const env={'GetOwningPlayer(GetAttacker())':t.owner,'GetAttackedUnitBJ()':e,Ri:e,bj_UNIT_FACING:270}
 const [,count,k,owner,spot,facing]=unitCall('BMl',0,env)
 let caster
 for(let i=0;i<count;i++)caster=summon(g,t,k,Infinity,spot)
 if(!caster)return false
 caster.owner=owner;caster.facing=facing
 const [,,id,,,level]=stateCall('BMl',0,{[ability]:rank},1)
 env['GetLastCreatedUnit()']=caster
 const [,source,order,target]=unitCall('BMl',1,env)
 const [,life,buff]=unitCall('BMl',2,env)
 source.cast=id;source.rank=level;source.lifeBuff=buff;source.until=g.time+life
 if(order==='cripple')target.windLock=g.time+Number(A[id]['Dur'+level])
 return true
}

