// Additional map triggers. All clocks use the current match time.
function mapLine(g,t,origin,angle,len,start,end,power,type,limit=Infinity){
 const dx=Math.cos(angle),dy=Math.sin(angle)
 for(const e of g.mobs){
  if(e.hp<=0)continue
  const x=e.x-origin.x,y=e.y-origin.y,d=x*dx+y*dy
  if(d<0||d>len||Math.abs(x*dy-y*dx)>start+(end-start)*d/len)continue
  damage(g,t,e,Math.min(limit,power),type)
  limit-=power
  if(limit<=0)break
 }
 g.shots.push({from:origin,x:origin.x+len*dx,y:origin.y+len*dy,until:g.time+.14})
}
function specialtyHit(g,t,e){
 if(t.root==='h03U')barrageHit(g,t,e)
 if(t.k==='n01J'&&e.id!=='Udea'&&1+pick(100)===(t.talent?12:4))damage(g,t,e,100000,'magic')
 if(t.k==='n01Y'&&t.talent){
  // BBC checks Ew before incrementing it.
  if(t.orders>=20){
   for(const key of t.modeKeys)t.cool[key]=0
   t.orders=0
  }
  t.orders=(t.orders||0)+1
 }
}
function extraHeroHit(g,t,e){
 companions(g,t,e)
 if(t.tank)tankHit(g,t,e)
 if(heroForm(t.k)==='H092')hawkHit(g,t,e)
 if(heroForm(t.k)==='H07A')bugHit(g,t,e)
 if(t.styles){
  const {ranks,current,floor}=t.styles
  const high=ranks.reduce((a,b)=>a*b,1)*t.stats.reduce((a,b)=>a+b)
  const low=Math.floor(high*floor/100)
  delayedArea(g,t,t,.1,1000,low+pick(high-low+1),styleTypes[current])
 }
 if(heroForm(t.k)==='H06B')demonHit(g,t,e)
 if(heroForm(t.k)==='H05J')witchHit(g,t,e)
 const [str,agi,int]=t.stats,has=id=>t.learned.includes(id)
 if(has('A0HW')&&!g.summons.some(v=>v.k==='n05F'&&v.owner===t.owner&&v.until>g.time)){
  summon(g,t,'n05F',5,e)
  g.summons.at(-1).rank=Math.max(1,Math.min(10,Math.floor(agi/24)))
 }
 if(has('A0HU')&&g.summons.filter(v=>v.k==='n05E'&&v.owner===t.owner&&v.until>g.time).length<5&&pick(10)<2){
  summon(g,t,'n05E',3)
  g.summons.at(-1).rank=Math.max(1,Math.min(10,Math.floor(agi/20)))
 }
 if(has('A0JR')&&!(t.cool.A0JR>g.time)){
  const a=A.A0JP,rank=Math.min(10,Math.max(1,Math.floor(int/25))),dir=Math.random()*Math.PI*2
  const from={x:e.x+400*Math.cos(dir),y:e.y+400*Math.sin(dir)}
  mapLine(g,t,from,dir+Math.PI,+a.DataC1,+a.Area1,+a.DataD1,+a['DataA'+rank],true,+a.DataB1)
  t.cool.A0JR=g.time+Number(a.Cool1)
 }
}
function swordSpirit(g,s,end){
 const storm=s.k==='n05F',a=storm?A.A0I1:A.A0I3
 const [str,agi,int]=s.source.stats
 const factor=[800,500,300,200,140,80,40,20][[400,340,280,220,160,100,40,0].findIndex(v=>str>=v)]
 const power=end?(storm?int*700:str*factor):+a['DataA'+s.rank]
 const kind=end?(storm?(agi>=400||'chaos'):'pierce'):true
 around(g,s,+a.Area1,x=>damage(g,s,x,power,kind))
 burst(g,s,+a.Area1,end?'#fff59c':'#a1e9ff')
 s.cd=g.time+1
}
const fishPairs={A0HF:['n059','n07O'],A0HG:['n056','n07P'],A0HH:['n057','n07Q'],A0HI:['n058','n07N']}
const flock={A0LP:['nanb',3],A0LQ:['nanc',2],A0LT:['n00F',4],A0KG:['n06J',1]}
for(const k of [...Object.keys(fishPairs),'A0HS',...Object.keys(flock),'A0SE'])activeLearning.add(k)
function delayedArea(g,t,e,delay,r,power,kind){
 const at={x:e.x,y:e.y}
 g.events.push({at:g.time+delay,fn:()=>around(g,at,r,v=>damage(g,t,v,power,kind))})
}
function companions(g,t,e){
 const has=k=>t.learned.includes(k)
 if(heroForm(t.k)==='H03M'){
  const count=k=>g.summons.filter(s=>s.owner===t.owner&&s.k===k&&s.until>g.time).length
  const mutant=has('A0HS')
  let chance=4*(Number(mutant)+count('n05B')),limit=1-(mutant?5:0)
  for(const [id,[a,b]] of Object.entries(fishPairs)){
   if(!has(id))continue
   chance+=t.levels[id];limit+=t.levels[id]-1
   if(!count(a)&&count(b)<=1)summon(g,t,mutant?b:a,mutant?12:8,e)
  }
  if(pick(100)<chance&&count('n05C')<limit)summon(g,t,'n05C',mutant?70:50,e)
 }
 if(heroForm(t.k)!=='H05O')return
 const bonus=has('A0LT')?2:0
 for(const [key,spell] of [['A0LQ','A0LU'],['A0LT','A0LR']]){
  if(!has(key)||t.cool[spell]>g.time)continue
  t.cool[spell]=g.time+Number(A[spell].Cool1)
  for(const [id,[unit,time]] of Object.entries(flock))if(has(id))summon(g,t,unit,time+bonus)
 }
 if(has('A0LP')){
  if(!pick(10))summon(g,t,'nanb',3+bonus)
  if(!pick(10))delayedArea(g,t,e,.1,200,t.stats[0]*100,'normal')
 }
 if(has('A0SE')){
  if(e.frostArrow>g.time&&e.hp>=e.max*.5&&g.time>=(t.cool.A0SE??4)){
   delayedArea(g,t,e,.15,200,e.max/(t.stats[2]>=400?10:20),true)
   t.cool.A0SE=g.time+4
  }
  e.ice=e.frostArrow=g.time+Number(A.A0SH.Dur1);e.chill=+A.A0SH.DataB1
 }
}
const offerings={A0KO:'h05G',A0KP:'h05H'}
for(const k of ['A0KE','A0KF',...Object.keys(offerings)])activeLearning.add(k)
function witchHit(g,t,e){
 const has=k=>t.learned.includes(k),[str,agi,int]=t.stats,full=t.learned.length>=4
 const tier=v=>[100,300,500,700].filter(x=>v>=x).length
 for(const [id,key,scale,kind] of [['A0KF','A0KI',[2,6,10,16,24],'chaos'],['A0KE','A0KH',[6,9,12,15,18],'pierce'],['A0KO','A0KC',[2,4,10,20,50,80],'hero']]){
  if(!has(id)||t.cool[key]>g.time)continue
  const light=id==='A0KO',a=A[key],rank=light?1:t.witchRank||1
  const radius=+a['Area'+rank],until=g.time+Number(a['Dur'+rank])
  t.cool[key]=g.time+Number(a['Cool'+rank])
  around(g,t,radius,v=>{
   if(light)v.witchRush=until
   else if(id==='A0KF'){v.clap=until;v.clapSlow=+a['DataC'+rank]}
   else {v.fear=until;v.fearLoss=+a['DataB'+rank]}
  })
  const stat=light?str:int
  delayedArea(g,t,t,light?.1:.05,radius,stat*t.heroLevel*scale[light&&full&&str>=1000?5:tier(stat)],kind)
  if(has('A0KP'))t.witchRank=2
  // BSo: and binds before or in the original cooldown reset.
  if((has('A0KD')&&pick(10)<3&&key==='A0KH')||key==='A0KI'||key==='A0KC')
   for(const k of ['A0KH','A0KI','A0KC'])t.cool[k]=0
 }
 if(!has('A0KP'))return
 e.stun=Math.max(e.stun||0,g.time+Number(A.A0KN.Dur1))
 if(g.summons.filter(s=>s.owner===t.owner&&s.k==='hdhw'&&s.until>g.time).length<=2){
  delayedArea(g,t,e,.1,220,agi*t.heroLevel*[1,1.5,2,2.5,3.5,5][full&&agi>=900?5:tier(agi)],true)
  fogZone(g,e,4)
  summon(g,t,'hdhw',5,e)
  g.summons.at(-1).cd=Infinity
 }
}
const goldRanks=new Set([...Object.keys(fishPairs),'A0LF','A0LG','A0LH','A0LI'])
const demonRanks=new Set(['A0O0','A0O1','A0O2','A0O3'])
for(const k of [...goldRanks,...demonRanks,'A0UA'])activeLearning.add(k)
function criticalAttack(g,t,e,raw){
 const [str,agi,int]=t.stats,l=t.heroLevel,r=t.levels
 const flags=t.criticalFlags??={}
 if(r.A0LG){
  const a=A.A0LK,rank=Math.min(10,Math.max(1,Math.floor(int/30)))+(pick(100)<3?10:0)
  mapLine(g,t,t,Math.atan2(-200,-15),+a.DataC1,+a.Area1,+a.DataD1,+a['DataA'+rank],true,+a.DataB1)
 }
 if(r.A0LF)around(g,e,150,v=>damage(g,t,v,t.mana*2,'pierce'))
 const rows=[
  ['A0LF','A0LC','pierce','magic',str,0,str>=400?18:12],
  ['A0LG','A0LB','magic','pierce',agi,3,agi>=400?12:8],
  ['A0LI','A0LD','divine','chaos',3000,0,l>=30?1.5:1],
  ['A0LH','A0LE','chaos','chaos',int,6,int>=400?15:10]
 ]
 for(const [k,id,type,prev,stat,base,mult] of rows){
  if(!r[k])continue
  const a=A[id],divine=type==='divine'
  if(pick(100)<+a['DataA'+r[k]])raw*=+a['DataB'+r[k]]
  if(pick(divine?100:150)<base+r[k]*3){
   if(divine)damage(g,t,e,l*stat,true)
   else {delayedArea(g,t,e,.1,150,l*stat,type);flags[type]=true}
  }
 }
 for(const [k,id,type,prev,stat,base,mult] of rows){
  if(r[k]&&flags[prev]&&pick(150)<base+r[k]*(type==='divine'?2:3)){
   delayedArea(g,t,e,.1,150,l*stat*mult,true)
   flags[prev]=false
  }
 }
 return raw
}
function demonHit(g,t,e){
 const [str,agi,int]=t.stats,r=t.levels,ns=Number(t.learned.includes('A0UA')),l=t.heroLevel
 const cost=ns?12:66
 t.energy??=0
 if(t.energy>=cost){
  t.energy-=cost
  const extra=(t.formUntil>g.time?t.form:0)*(r.A0O3||0)*2
  const power=Math.floor(t.mana)*l
  if(ns)delayedArea(g,t,t,.3,1000,power*(8+extra),'hero')
  else for(let i=0;i<4;i++)delayedArea(g,t,t,.15+i*.3,1000,power*(2+(i===3?extra:0)),true)
 }
 if(r.A0O3&&!(t.cool.A0NX>g.time)){
  t.form=1;t.formUntil=g.time+10;t.cool.A0NX=g.time+Number(A.A0NX.Cool1)
 }
 const form=t.formUntil>g.time?t.form:0
 if(r.A0O0&&!(t.cool.A0NV>g.time)){
  const at={x:e.x,y:e.y},up=r.A0O0===2
  t.cool.A0NV=g.time+Number(A.A0NV.Cool1)
  for(let i=0;i<(up?7:4);i++){
   const a=i?A.A0NW:A.A0NV,power=agi*l*(i?6+ns*3:5+ns*2)
   const kind=form&&(!i||up)?true:'chaos'
   t.energy++
   g.events.push({at:g.time+1+i*.1,fn:()=>around(g,at,250,v=>{
    v.stun=Math.max(v.stun||0,g.time+Number(a.Dur1))
    damage(g,t,v,power,kind)
   })})
  }
 }
 if(r.A0O1&&!(t.cool.A0O5>g.time)&&distance(t,e)<=U.h06C.rangeN1**2){
  const a=A.A0O5,rank=Math.max(1,Math.min(10,Math.floor(int/30))+(form?r.A0O3:r.A0O1-1)*2)
  t.cool.A0O5=g.time+U.h06C.cool1/(1+(r.A0O2?Number(A.A0O9.DataA1):0))
  e.corrosion=g.time+Number(a.Dur1);e.loss=+a['DataB'+rank]
  damage(g,t,e,+a['DataA'+rank],'pierce')
  t.energy+=1+ns
 }
 if(!r.A0O2||form&&r.A0O2===1||pick(!form&&r.A0O2===2?2:4))return
 t.lights=(t.lights||0)+1
 const rank=Math.max(1,Math.min(10,Math.floor(str/27))+(form?r.A0O3*2:0))
 const line=(a,inward)=>{
  const angle=Math.random()*Math.PI*2
  const start=inward?{x:t.x-1090*Math.cos(angle),y:t.y-1090*Math.sin(angle)}:t
  mapLine(g,t,start,angle,+a.DataC1,+a.Area1,+a.DataD1,+a['DataA'+rank]||+a.DataA1,true,+a.DataB1)
  t.energy++
 }
 line(A.A0OD,true)
 if(ns&&!pick(4))line(A.A0OD,true)
 if(!ns&&t.lights>=9){
  t.lights=0
  if(!(t.cool.A0O8>g.time)){line(A.A0O8,false);t.cool.A0O8=g.time+Number(A.A0O8.Cool1)}
 }
}
activeLearning.add('A0AJ')
activeLearning.add('A0AK')
const styleKeys=['A0AA','A0AB','A0AH','A0AI'],styleTypes=['pierce','normal','chaos','magic']
function learnStyle(g,t,k,p){
 if(g.done||t.owner!==p.id||t.ready>g.time||heroForm(t.k)!=='H06K'||t.cool[k]>g.time)return false
 const upgrade=k==='A0AK',n=t.learned.length,cost=upgrade?12:n*18
 if(p.wood<cost||(upgrade?t.mana<300:n>=4||t.stats[0]<80*n))return false
 const styles=t.styles||{caps:[1,1,1,1],ranks:[1,1,1,1],floor:70}
 const eligible=i=>upgrade?styles.caps[i]>=2&&styles.caps[i]<=3:styles.caps[i]===1
 const i=[0,1,2].find(i=>!pick(4-i)&&eligible(i))??[3,0,1,2].find(eligible)
 if(i===undefined)return false
 t.styles=styles;styles.caps[i]++
 if(upgrade)t.mana=Math.max(0,t.mana-(i===3?350:300))
 else {styles.current=i;t.learned.push(k)}
 p.wood-=cost;t.cool[k]=g.time+Number(A[k].Cool1)
 return true
}
function switchStyle(g,t,i){
 const s=t.styles
 if(!s||!(s.caps[i]>=2)||g.done||t.ready>g.time||s.until>g.time)return false
 s.current=i;s.ranks[i]+=s.ranks[i]>=s.caps[i]?-1:1
 s.until=g.time+20-2*[40,80,120,160,200,240,300].filter(v=>t.stats[1]>=v).length
 s.floor=Math.max(1,Math.min(70,Math.floor(t.stats[2]/40)*10))
 return true
}
const bugSkills=['A0Q6','A0Q8','A0Q5','A0Q7','A0UO']
for(const id of bugSkills)activeLearning.add(id)
function initBugs(g,t,k){
 if(k==='A0UO')for(let i=0;i<2;i++)summon(g,t,'ucs3',Infinity)
 if(k==='A0Q8'){
  summon(g,t,'h079',Infinity)
  const s=g.summons.at(-1)
  s.cd=(Math.floor(g.time/2)+1)*2;s.rank=1
 }
 if(k==='A0Q5'){
  const angle=Math.random()*2*Math.PI
  summon(g,t,'h078',Infinity,{x:t.x+200*Math.cos(angle),y:t.y+200*Math.sin(angle)})
  t.hive=g.summons.at(-1);t.hive.cd=Infinity
 }
}
function bugHit(g,t,e){
 if(t.learned.includes('A0Q6'))summon(g,t,'h076',3,e)
 if(t.hive&&!(t.cool.A0QF>g.time)){
  summon(g,t,A.A0QF.UnitID1,+A.A0QF.Dur1,t.hive)
  t.cool.A0QF=g.time+Number(A.A0QF.Cool1)
 }
}
function bugDeath(g,s){
 const t=s.source,agi=t.stats[1]
 if(t.learned.includes('A0Q7'))delayedArea(g,t,s,.1,150,agi*[10,15,30,50,80][[80,180,300,420].filter(v=>agi>v).length],true)
}
function bugTick(g,s){
 const t=s.source,k=s.k
 if(!['h076','h077','h079','ucs2','ucs3'].includes(k))return false
 const u=U[k],[str,agi,int]=t.stats
 if(k==='h079'){
  const a=A.A0QD,angle=Math.random()*2*Math.PI
  if(s.rank<8)s.rank=Math.min(8,1+Math.floor(str/50)+Number(t.learned.includes('A0Q7')))
  const r=+a['DataD'+s.rank],power=+a['DataC'+s.rank]
  s.cd+=2
  for(let i=0;i<+a.DataA1;i++){
   const offset=(Math.random()-.5)*Number(a.Area1)
   const start={x:s.x-offset*Math.sin(angle),y:s.y+offset*Math.cos(angle)}
   g.events.push({at:g.time+i*Number(a.DataE1),fn:()=>mapLine(g,t,start,angle,+a.Area1,r,r,power,true,power)})
  }
  return true
 }
 const e=g.mobs.find(v=>v.hp>0&&distance(s,v)<=u.rangeN1**2)
 if(!e)return true
 s.cd=g.time+u.cool1
 if(k==='h076')delayedArea(g,t,s,.1,100,str*[10,20,40,80,120][[100,200,300,400].filter(v=>Math.max(agi,int)>v).length],'pierce')
 else if(k==='h077')damage(g,t,e,int*[20,40,70,120][[100,200,300].filter(v=>int>v).length],'chaos')
 else {
  const underground=k==='ucs2',at=underground?s:e
  delayedArea(g,t,at,.1,underground?250:150,int*(underground?12:48),underground||'normal')
  if((s.hits||0)>=(underground?8:4)){
   summon(g,t,underground?'h077':'h076',underground?6:3,at);s.hits=0
  }
  s.hits=(s.hits||0)+1
 }
 damage(g,s,e,u.dmgplus1+die(u.dice1,u.sides1))
 return true
}
for(const k of ['A0QL','A0QI','A0QK','A0UL'])activeLearning.add(k)
function tankLearn(g,t,k){
 const state=t.tank??={charge:0,fraction:0,bonus:0,tail:0,next:0}
 if(k==='A0QI')state.bomb=true
 if(k==='A0QL')state.cannon=true
 if(k==='A0QK'){
  summon(g,t,t.learned.includes('A0UL')?'h090':'h07G',Infinity)
  state.gun=g.summons.at(-1)
 }
 if(k==='A0UL'&&state.gun)state.gun.k='h090'
}
function tankTier(t){return [70,140,210].filter(x=>t.stats[1]>=x).length}
function tankHit(g,t,e){
 const s=t.tank,has=k=>t.learned.includes(k),enhanced=has('A0UL')
 if(!s||!has('A0QL')&&!has('A0QI'))return
 if(s.charge>=100&&has('A0QI')){s.charge-=100;s.bonus+=15;return}
 if(s.cannon&&s.charge>=24-Number(enhanced)*8){
  s.charge=0;s.tail=18;s.bonus+=3
  const u=body(t.k)
  delayedArea(g,t,e,.1,400,(u.dmgplus1+s.bonus+u.dice1)*[1,3,6,9][tankTier(t)],'hero')
 }else if(!s.bomb){
  s.charge++
  const int=has('A0QJ')?t.stats[2]:0
  if(s.fraction>=1){s.charge++;s.fraction+=int/(enhanced?200:333)-1}
  else s.fraction+=int/500
 }
}
function tankTick(g,t){
 const s=t.tank
 if(!t.learned.includes('A0QI')||s.next>g.time)return
 s.next=(Math.floor(g.time*5+1e-6)+1)/5
 if(s.bomb){
  if(s.charge<2){s.bomb=false;return}
  s.charge--
 }else{
  if(s.tail<2)return
  s.tail--
  if(s.tail>=12||s.tail<2)return
 }
 const point=()=>({x:t.x+Math.random()*1400-700,y:t.y+Math.random()*1400-700})
 const u=body(t.k),power=u.dmgplus1+s.bonus+u.dice1*u.sides1+t.stats[0]*D.strDamage
 for(let i=0;i<4;i++)delayedArea(g,t,point(),.1,150,power*(18+(s.gun?3:0)),'chaos')
 if(s.bomb&&s.cannon===false){
  const multipliers=t.learned.includes('A0UL')?[2,5,8,12]:[.66,1.66,2.66,4]
  delayedArea(g,t,point(),.1,200,power*multipliers[tankTier(t)],'hero')
 }
 if(s.charge<2)s.bomb=false
}
function moveBeetles(g,dt){
 for(const s of g.summons){
  if(s.k!=='ucs3'||!s.destination)continue
  const d=Math.sqrt(distance(s,s.destination)),step=U.ucs3.spd*dt
  if(d<=step){s.x=s.destination.x;s.y=s.destination.y;s.destination=null}
  else {s.x+=(s.destination.x-s.x)*step/d;s.y+=(s.destination.y-s.y)*step/d}
 }
}
const sealKeys={A0RA:['h07Q','A0RI'],A0RC:['h07R','A0RJ'],A0R9:['h07O','A0RH'],A0RB:['h07S','A0RK']}
for(const k of Object.keys(sealKeys))activeLearning.add(k)
function randomOffset(t,r){return {x:t.x+(Math.random()*2-1)*r,y:t.y+(Math.random()*2-1)*r}}
function seal(g,t,k,at,power){
 const list=t.seals??={}
 if(!list[k]){summon(g,t,k,Infinity,at);list[k]=g.summons.at(-1)}
 Object.assign(list[k],{x:at.x,y:at.y,seal:true,sealPower:power})
 return list[k]
}
function castSeal(g,t,key,p){
 const [k,id]=sealKeys[key],a=A[id],dark=k==='h07S',double=t.learned.includes('A0SK')
 if(t.cool[id]>g.time||g.done||!t.seals?.[k])return false
 if(dark)p=randomOffset(t,800)
 else {
  if(k==='h07R')p=g.mobs.find(v=>v.hp>0&&distance(v,p)<=100**2)
  if(!p||distance(t,p)>a.Rng1**2)return false
 }
 t.cool[id]=g.time+Number(a.Cool1)
 if(double&&!dark){
  for(const v of Object.values(t.seals))if(['h07Q','h07R','h07O'].includes(v.k)&&v.k!==k&&
   (distance(v,p)<=40000||v.copy&&distance(v.copy,p)<=40000))return false
  const s=t.seals[k]
  if(!s.copy){summon(g,t,k,Infinity);s.copy=g.summons.at(-1);s.copy.seal=true}
  Object.assign(s.alternate?s.copy:s,{x:p.x,y:p.y});s.alternate=!s.alternate
  return true
 }
 seal(g,t,k,p)
 if(double)return true
 const [str,agi,int]=t.stats
 const ratio=v=>v>2*str?20:v>str?30:60
 for(const [one,two,unit,scale] of [
  ['h07Q','h07R','h07T',(str+agi)/ratio(agi)],
  ['h07Q','h07O','h07U',(str+int)/ratio(int)],
  ['h07R','h07O','h07V',(agi+int)/(agi>2*int||int>2*agi?20:40)],
  ['h07S',null,'h07W',(str+agi+int)/120]
 ]){
  if(k!==one&&k!==two)continue
  const v=t.seals[one],w=two?t.seals[two]:t
  if(v&&w)seal(g,t,unit,{x:(v.x+w.x)/2,y:(v.y+w.y)/2},Math.sqrt(distance(v,w))*scale)
 }
 return true
}
function sealAttack(g,s){
 const u=U[s.k],t=s.source,[str,agi,int]=t.stats
 if(!g.mobs.some(e=>e.hp>0&&distance(e,s)<=u.rangeN1**2))return
 const tier=x=>x>400?2:x>200?1:0
 const [r,type,factor]={
  h07Q:[350,'normal',str*[.5,1,2][tier(str)]],
  h07R:[200,'pierce',agi*[1,3,6][tier(agi)]],
  h07O:[200,'magic',int*[2,3,4][tier(int)]],
  h07S:[200,'chaos',(str+agi+int)*(t.learned.includes('A0SK')?[1,3,6]:[1/3,1,2])[tier(str)]],
  h07T:[200,'normal'],h07U:[200,'pierce'],h07V:[200,'magic'],h07W:[150,true]
 }[s.k]
 delayedArea(g,t,s,.15,r,s.sealPower??Math.floor(factor*t.heroLevel),type)
 s.cd=g.time+u.cool1
}
const hawkSkills=['A0US','A0UU','A0UR','A0UT','A0UV']
for(const id of hawkSkills)activeLearning.add(id)
function hawkCost(t,id){
 const n=t.levels[id]
 return [[1000,t.stats[2]],[200*n,20*n],[0,50*n],[300*n,0],[500*n,0]][hawkSkills.indexOf(id)]
}
function hawkHit(g,t,e){
 const r=t.levels,[str,agi,int]=t.stats
 if(r.A0US&&g.time>=(t.cool.A0US??5)){
  t.cool.A0US=Math.floor(g.time)+5
  for(let i=1;i<=4;i++)delayedArea(g,t,e,[0,.85,1.75,2.65,3.55][i],300,(str+agi+int)*r.A0US*4*i,'hero')
 }
 if(r.A0UU){
  t.bolts=(t.bolts||0)+1
  if(t.bolts===4){
   t.bolts=0
   const a=Math.atan2(e.y-t.y,e.x-t.x)
   for(const d of [100,350,600,850])delayedArea(g,t,{x:t.x+d*Math.cos(a),y:t.y+d*Math.sin(a)},.7,150,agi*6*r.A0UU,true)
  }
 }
 if(r.A0UT&&!(t.cool.A0UT>g.time)){
  t.cool.A0UT=g.time+1
  for(const delay of [.4,.6,.8,1])delayedArea(g,t,e.clap>g.time?e:t,delay,500,str*5*r.A0UT,true)
 }
}
function hawkTick(g,t){
 const r=t.levels
 if(r.A0UR&&!(t.cool.A0UR>g.time)){
  t.cool.A0UR=(Math.floor(g.time*2)+1)/2
  const enemies=g.mobs.filter(e=>e.hp>0&&e.id!=='Udre'&&distance(t,e)<=900**2)
  if(enemies.length){
   const e=enemies[pick(enemies.length)]
   around(g,e,+A.A0UQ.Area1,v=>{v.clap=g.time+Number(A.A0UQ.Dur1);v.clapSlow=+A.A0UQ.DataC1})
   delayedArea(g,t,e,.12,200,t.stats[2]*r.A0UR*(pick(100)<12?20:2),true)
  }
 }
 if(r.A0UV&&t.cloud&&!(t.cool.A0UV>g.time)){
  t.cool.A0UV=g.time+1.5
  summon(g,t,'o00D',2+t.stats[2]*.03,t.cloud)
 }
}
function cloudTick(g,s){
 if(!g.mobs.some(e=>e.hp>0&&distance(e,s)<=U.o00D.rangeN1**2))return
 s.until=g.time
 const a=A.A0V2,rank=s.source.levels.A0UV
 for(let i=1;i<=4;i++){
  const dir=i*Math.PI/2,at={x:s.x+256*Math.cos(dir),y:s.y+256*Math.sin(dir)}
  mapLine(g,s.source,at,dir+Math.PI,+a.DataC1,+a.Area1,+a.DataD1,+a['DataA'+rank],true,+a.DataB1)
 }
}
function birdDamage(s){
 const t=s.source,[str,agi,int]=t.stats,{hx,hz}=t.flockTech
 if(s.k==='n06J')return Math.min(100,Math.floor(t.stats[hz]/10))*100
 const [stat,step,bonus]={nanb:[agi,18-hx,400],nanc:[int,13-hx,200],n00F:[str,11+hx,800]}[s.k]
 return stat<60?0:Math.min(100,Math.floor(stat/step))*bonus
}
function giantStomp(g,t,at){
 const b=t.giant,key=at===t?'primaryHits':'partnerHits'
 if((b[key]||0)<5){b[key]=(b[key]||0)+1;return}
 b[key]=0
 const a=A.A0WL,boosted=t.levels.A0WF===2
 around(g,at,+a.Area1,e=>e.stun=Math.max(e.stun||0,g.time+Number(a.Dur1)))
 delayedArea(g,t,at,.1,350,t.stats[boosted?b.stat:0]**2/(boosted?4:1),boosted||'normal')
}
function barrageCost(t,id){
 const n=t.levels[id]
 if(id==='A07H')return n%2?[0,n*100]:[n*1500,0]
 return n===1?[1000,0]:n===7?[0,800]:[(n+1)*1000,150]
}
function barrageUpgrade(g,t,id,p){
 if(t.root!=='h03U'||!['A07H','A08E'].includes(id)||g.done||t.owner!==p.id||t.ready>g.time||t.levels[id]>=8)return false
 const [gold,mana]=barrageCost(t,id)
 if(p.gold<gold||t.mana<mana)return false
 p.gold-=gold;t.mana-=mana
 p.barrage??={}
 p.barrage[id]=++t.levels[id]
 return true
}
function barrageHit(g,t,e){
 const mode=t.levels.A00K,angle=t.sweep||0
 const bat=t.levels.A07H,cannon=t.levels.A08E
 if(bat>=2&&!(t.cool.A07H>g.time)){
  const unit=['nftt','n018','n012','n013','n02M','n02N','n017','n017'][bat-2]
  summon(g,t,unit,bat===9?7:4)
  t.cool.A07H=g.time+Number(A.A07H['Cool'+bat]??A.A07H.Cool4)
 }
 if(t.rocket&&!(t.cool.A04F>g.time)){
  const a=A.A04F
  mapLine(g,t,t,angle*Math.PI/180,+a.DataC1,+a.Area1,+a.DataD1,+a.DataA1,true,+a.DataB1)
  t.cool.A04F=g.time+Number(a.Cool1)
 }
 if(mode===1)t.sweep=angle>=360?30:angle+30
 else if(mode===2)t.sweep=angle<=30?360:angle-30
 else t.sweep=angle<=30*(mode-3)?30*(mode-1):angle-30
 t.mana=Math.min(U[t.k].manaN,t.mana+(mode>=3?.04:.06))
 if(t.cool.A08E>g.time)return
 const dir=(mode-2)*Math.PI/6
 const target=mode<=2?e:{x:t.x+500*Math.cos(dir),y:t.y+500*Math.sin(dir)}
 const a=A.A08E
 if(distance(t,target)>Number(a['Rng'+cannon]??a.Rng4)**2)return
 const tier=['h03U','h01S','h01R','h03W','h03V','h01M','h01L','h00B','h01K'].indexOf(t.k)+1
 around(g,target,200,v=>{
  if(cannon>1){
   v.ice=g.time+Number(a['Dur'+cannon]??a.Dur4)
   v.chill=-Number(a['DataC'+cannon]??a.DataC4)
  }
  damage(g,t,v,tier*100*cannon*cannon,'normal')
 })
 t.cool.A08E=g.time+Number(a['Cool'+cannon])
}
