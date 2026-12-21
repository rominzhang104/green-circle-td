const elfKeys=['A0VC','A0VD','A0VP','A0VQ']
for(const k of elfKeys)activeLearning.add(k)
function elfDraw(t){
 const b=t.elf??={values:Array(31).fill(0),groups:new Set(),extra:0,spent:0,count:0}
 b.cards=[]
 for(let i=0;i<30&&b.cards.length<3;i++){
  const id=pick(30)+1
  if(!b.cards.includes(id))b.cards.push(id)
 }
}
function elfLearn(g,t,k,p){
 if(!t.elf||g.done||t.owner!==p.id||t.ready>g.time||t.cool[k]>g.time)return false
 const b=t.elf
 if(k==='A0V8'){
  const gold=500+(b.extra+1)*1500
  if(p.gold<gold||b.extra>=5)return false
  p.gold-=gold;b.extra++
 }else if(k==='A0VQ'){
  const gold=200+t.heroLevel*10,mana=10+t.heroLevel*4
  if(p.gold<gold||t.mana<mana)return false
  p.gold-=gold;t.mana-=mana;elfDraw(t)
 }else{
  const id=b.cards[elfKeys.indexOf(k)],group=Math.ceil(id/5)
  if(!id||p.wood<3||b.spent>=t.heroLevel+b.extra||(!b.groups.has(group)&&b.groups.size>=3))return false
  const cap={6:8,8:6,13:9,5:7,17:7,20:3,21:5,12:8,25:5,14:5,15:1,29:1,28:5}
  if(b.values[id]>=cap[id]||b.values.slice(group*5-4,group*5+1).reduce((a,v)=>a+v)>=20)return false
  b.groups.add(group);b.values[id]++;b.spent++;p.wood-=3
  elfDraw(t)
 }
 t.cool[k]=g.time+Number(A[k].Cool1)
 return true
}
function elfHit(g,t,e,raw){
 const b=t.elf,a=b.values,has=i=>b.groups.has(i),[str,agi,int]=t.stats
 if(has(1)&&!(t.cool.strike>g.time)){
  t.cool.strike=g.time+.6
  const power=raw*(1+.12*a[2])*2+str*(25+5*a[1])
  delayedArea(g,t,e,.8,200,power,true)
  if(pick(100)<a[4]*12)delayedArea(g,t,e,.8,200,power,true)
  if(has(2)&&pick(100)<a[5]*8)t.cool.meteor=0
 }
 if(has(2)&&!(t.cool.meteor>g.time)){
  t.cool.meteor=g.time+Number(A.A0VR.Cool1)-a[6]*.5
  summon(g,t,'u00D',+A.A0VR.Dur1)
 }
 if(has(4)&&pick(100)<30+10*a[18]&&!(t.cool.arrow>g.time)){
  t.cool.arrow=g.time+.2*(20-2*a[17])
  delayedArea(g,t,t,.15,600,str*(60+a[16]*30)+a[20]*((e.max||0)*.01+6000),true)
 }
 if(has(5)&&b.count>=5){
  b.count=0
  const dir=Math.random()*Math.PI*2,power=(str+agi+int)*75*(1+a[24]*.18+a[23]*.12),pure=pick(100)<4*a[25]
  for(let i=-3;i<=3;i++)delayedArea(g,t,{x:e.x+150*i*Math.cos(dir),y:e.y+150*i*Math.sin(dir)},.15,100+12*a[22],power,pure||'hero')
 }else b.count++
 if(has(6)&&pick(100)<12+a[28]*4+a[27]&&!(t.cool.swarm>g.time)){
  t.cool.swarm=g.time+.4
  const v=A.A0VU,dir=Math.atan2(e.y-t.y,e.x-t.x)
  const power=(a[30]?int:agi)*80*(1+(agi>=500?a[29]:0)+.15*a[26]+.24*a[30])
  for(const offset of [-200,0,200]){
   const x=e.x+Math.sin(dir)*offset,y=e.y-Math.cos(dir)*offset
   mapLine(g,t,t,Math.atan2(y-t.y,x-t.x),+v.DataC1,+v.Area1,+v.DataD1,power,true,+v.DataB1)
  }
 }
}
function elfTick(g,t){
 const b=t.elf,a=b.values
 if(!b.groups.has(3)||!b.ward)return
 for(const [k,cd] of [['u00E',3.1],['u00J',10.1]]){
  if(t.cool[k]>g.time)continue
  t.cool[k]=g.time+cd
  summon(g,t,k,3,b.ward)
  const s=g.summons.at(-1)
  s.power=(t.stats[a[15]?1:2]*60+body(t.k).dmgplus1)*(1+(k==='u00J'?.25*a[12]:.15*a[11]))
  s.interval=1-a[13]*.09
 }
}
function meteorTick(g,s){
 const t=s.source,a=t.elf.values,e=g.mobs.find(v=>v.hp>0&&distance(v,s)<=U[s.k].rangeN1**2)
 if(!e)return
 const hit=p=>delayedArea(g,t,p,.8,150+15*a[10],t.stats[2]*30*(1+.17*a[7]+.1*a[9]),true)
 hit(e)
 if(!s.hits)for(let i=1;i<=6;i++){
  const d=400-50*a[8]
  hit({x:e.x+d*Math.cos(i*Math.PI/3),y:e.y+d*Math.sin(i*Math.PI/3)})
 }
 s.hits=1;s.cd=g.time+U[s.k].cool1
}
const danceKeys=['A0WS','A0WT','A0WU','A0WV']
for(const k of danceKeys)activeLearning.add(k)
function danceRoll(t,initial=false){
 const b=t.dance??={locked:[],mode:1,count:0,boost:[0,0],rank:1}
 if(!initial)b.locked.push(b.pair)
 b.pair=[0,1].map(()=>{
  const type=pick(4),formula=pick(7),power=initial?1+Math.random()*.2:.7+Math.random()*(.3+.1*b.locked.length)
  const pure=pick(2)===0
  return {type,formula,power:pure?power:power*4,pure}
 })
}
function danceAction(g,t,k,p){
 const b=t.dance
 if(!b||g.done||t.ready>g.time||t.owner!==p.id||t.cool[k]>g.time)return false
 const idx=danceKeys.indexOf(k),cost=1+b.locked.length
 if(idx>=0){
  const mana=cost*(idx<2?15:20),gold=idx<2?cost*150:0
  if(p.gold<gold||t.mana<mana)return false
  p.gold-=gold;t.mana-=mana
  const v=b.pair[idx%2]
  if(idx<2){v.type=pick(4);v.formula=pick(7)}
  else{
   v.power=.7+Math.random()*(.3+.1*b.locked.length)
   v.pure=!pick(2)
   if(!v.pure)v.power*=idx===2?3:4
  }
 }else if(k==='A0X0')b.mode=b.mode%4+1
 else if(k==='A0WY'){
  if(b.rank>=5||p.wood<b.rank*8)return false
  p.wood-=b.rank*8;b.rank++
 }else{
  const i=k==='A0WX'?0:1,gold=b.boost[i]*500+1500
  if(b.boost[i]>=8||p.gold<gold)return false
  p.gold-=gold;b.boost[i]++
 }
 t.cool[k]=g.time+Number(A[k].Cool1||0)
 return true
}
function danceHit(g,t,e){
 const b=t.dance,[x,y,z]=t.stats
 const proc=b.count>=8-b.rank
 b.count=proc?0:b.count+1
 const formulas=[x*x/12,y*y/18,z*z/20,x*y/12,x*z/14,y*z/16,(x+y+z)*t.heroLevel/4]
 for(const pair of [b.pair,...b.locked])for(let i=0;i<=Number(proc);i++){
  const v=pair[i],mult=1+.1*b.boost[i]+(i&&b.mode===3?[.1,.2,.25,.3][Math.min(3,Math.floor(x/100))]:0)
  const power=Math.floor(formulas[v.formula]*(i+1))*v.power*mult
  delayedArea(g,t,e,.15,i?600:150,power,v.pure||['normal','pierce','magic','chaos'][v.type])
  if(!i&&pick(100)<2*b.rank)delayedArea(g,t,e,.15,150,power,v.pure||'hero')
 }
 if(proc&&b.mode===2)e.stun=Math.max(e.stun||0,g.time+1)
 if(proc&&b.mode===4){
  const a=A.A0X1
  around(g,e,+a.Area1,v=>{v.fear=g.time+Number(a.Dur1);v.fearLoss=+a['DataB'+b.rank]})
 }
}
const kobKeys=['A0RR','A0RS','A0RT','A0RU','A0WN']
for(const k of kobKeys)activeLearning.add(k)
function kobUpgrade(g,t,k,p){
 if(g.done||t.ready>g.time||t.owner!==p.id)return false
 if(k==='A0RS'){
  const chosen=t.attribute||0
  if(p.wood<2||t.stats.some((x,i)=>i!==chosen&&x<21))return false
  p.wood-=2;t.stats=t.stats.map((x,i)=>x+(i===chosen?40:-20));return true
 }
 if(t.levels[k]>=4)return false
 if(k==='A0RT'&&p.gold>=6000)p.gold-=6000
 else if(k==='A0RU'&&p.wood>=12)p.wood-=12
 else return false
 t.levels[k]++
 return true
}
function kobHit(g,t,e){
 const stat=t.stats[t.attribute||0],speed=e.currentSpeed??U[e.id].spd
 t.kobPower=stat*(t.reverse?550-speed:100+speed)/(21-3*Math.min(4,Math.floor(stat/200))-(t.levels.A0RS||0))
 const empowered=t.levels.A0WN
 if(empowered&&pick(100)<+A.A0SL.DataA1)e.stun=Math.max(e.stun||0,g.time+Number(A.A0SL.Dur1))
 if(t.levels.A0RR&&t.kobActive)delayedArea(g,t,e,.2,t.wide?350:150,t.kobPower/(empowered?3:1),!!empowered||'hero')
}
function kobTick(g,t){
 const tick=Math.floor(g.time/3)
 if(t.kobTime===tick)return
 t.kobTime=tick
 if(!t.wide||tick%3===0)t.kobActive=!t.kobActive
 if(t.levels.A0RT&&t.kobPower)delayedArea(g,t,t,.1,1000,t.kobPower*t.levels.A0RT,'hero')
}
function kobTrap(g,t,p){
 const a=A.A0RZ,traps=t.traps??=[]
 if(!t.levels.A0RU||t.cool.A0RZ>g.time||distance(p,t)>a.Rng1**2||traps.some(v=>distance(p,v)<=150**2))return false
 t.cool.A0RZ=g.time+Number(a.Cool1)
 summon(g,t,t.levels.A0WN?'n08I':'n08B',Infinity,p)
 const i=(t.trapSlot||0)%t.levels.A0RU
 if(traps[i])traps[i].until=g.time
 traps[i]=g.summons.at(-1);t.trapSlot=i+1
 return true
}
function trapHit(g,s){
 const t=s.source,u=U[s.k],e=g.mobs.find(v=>v.hp>0&&distance(v,s)<=u.rangeN1**2)
 if(!e)return
 if(s.k==='n08I'){
  delayedArea(g,t,e,.1,100,(t.kobPower||0)/6,true)
  s.cd=g.time+u.cool1
 }else{
  around(g,s,+A.A0S0.Area1,v=>v.stun=Math.max(v.stun||0,g.time+Number(A.A0S0.Dur1)))
  delayedArea(g,t,s,.1,160,t.kobPower||0,'hero')
  s.cd=g.time+Number(A.A0S0.Cool1)
 }
}
for(const k of ['A0K2','A0PL'])activeLearning.add(k)
function castWard(g,t,id,p){
 if(g.done||t.cool[id]>g.time||!t.learned.includes(id)||t.ready>g.time)return false
 if(id==='A0PL'){
  t.cool[id]=g.time+Number(A.A0PM.Cool1)
  summon(g,t,'n07D',+A.A0PM.Dur1,p)
  g.summons.at(-1).cool={}
  return true
 }
 if(t.lockedUntil>g.time)return false
 if(!(t.awayUntil>g.time)){
  const home={x:t.x,y:t.y}
  t.awayUntil=g.time+40
  g.events.push({at:t.awayUntil,fn:()=>{
   Object.assign(t,home);t.lockedUntil=g.time+12
  }})
 }
 t.cool[id]=g.time+Number(A.A0JY.Cool1)
 summon(g,t,'osp1',+A.A0JY.Dur1,p)
 const ward=g.summons.at(-1)
 ward.cd=Infinity
 g.events.push({at:ward.until,fn:()=>{
  if(t.lockedUntil>g.time||!g.towers.includes(t))return
  t.x=ward.x;t.y=ward.y
  around(g,t,+A.A0U8.Area1,v=>v.stun=Math.max(v.stun||0,g.time+Number(A.A0U8.Dur1)))
  delayedArea(g,t,t,.3,350,t.stats[0]*300,true)
 }})
 return true
}
function mammoth(g,t,unit,e){
 const hero=unit===t,has=k=>t.learned.includes(k),[str,agi,int]=t.stats
 for(const [key,id] of [['A0MA','A0ME'],['A0M8','A0MD']]){
  if(!has(key)||unit.cool[key]>g.time)continue
  const rank=hero&&has('A0M9')?2:1,a=A[id]
  unit.cool[key]=g.time+Number(a['Cool'+rank])
  if(hero){
   const count=kind=>Math.min(10,g.towers.filter(s=>s.owner===t.owner&&s.kind===kind&&!D.upgrades[s.k]&&s.ready<=g.time).length)
   const bonus=t.mammothBonus||0,high=40*(agi+bonus)*count('original')+100
   const other=210*(int+bonus)*count('alternate')+200
   t.rolls=[high,high*(.5+Math.random()*.5),1+Math.random()*(other-1)]
   if(has('A0MB'))t.mammothBonus=str
  }
  const [high,first,second]=t.rolls||[0,0,0],clap=id==='A0MD'
  const scale=!hero&&distance(t,unit)>=1000**2?3:1
  const power=clap?(pick(100)<15?high*12:first):second
  delayedArea(g,unit,unit,.2,900,power/scale,clap||'hero')
  around(g,unit,+a.Area1,v=>{
   const until=g.time+Number(a['Dur'+rank])
   if(clap){v.clap=until;v.clapSlow=+a['DataC'+rank]}
   else v.stun=Math.max(v.stun||0,until)
  })
  if(has('A0M9')&&pick(10)<4)unit.cool.A0M8=unit.cool.A0MA=unit.cool.A0PL=0
 }
 if(hero&&t.wardAuto&&has('A0PL'))castWard(g,t,'A0PL',e)
}
function spiritTick(g,s){
 const u=U[s.k],e=g.mobs.find(v=>v.hp>0&&distance(s,v)<=u.rangeN1**2)
 if(!e)return
 mammoth(g,s.source,s,e)
 damage(g,s,e,u.dmgplus1+die(u.dice1,u.sides1))
 s.cd=g.time+u.cool1
}
for(const k of ['A0P6','A0P7','A0PK'])activeLearning.add(k)
function treeNodes(g,t){return [t,...g.towers.filter(s=>s.tree===t&&s.ready<=g.time)]}
function treeSpeed(t){return t.learned.includes('A0PK')?.1*Math.min(40,Math.floor(t.stats[1]/15)):0}
function treeDamage(t){return Math.min(40,Math.floor(t.stats[0]/20))*100}
function treeTick(g,t){
 if(!t.learned.includes('A0P6')||t.cool.A0PI>g.time)return
 t.cool.A0PI=(Math.floor(g.time*2)+1)/2
 const nodes=treeNodes(g,t),a=A.A0PI
 if(nodes.length<2)return
 const rank=Math.max(1,Math.min(t.learned.includes('A0UE')?12:10,Math.floor(t.stats[2]/20)))
 for(let i=0;i<nodes.length;i++){
  const p=nodes[i],q=nodes[i+1]||t
  if(!nodes[i+1]&&nodes.length<5)continue
  mapLine(g,t,p,Math.atan2(q.y-p.y,q.x-p.x),+a.DataC1,+a.Area1,+a.DataD1,+a['DataA'+rank],true,+a.DataB1)
 }
}
function treeAttack(g,t){
 const has=k=>t.learned.includes(k),agi=t.stats[1],nodes=treeNodes(g,t)
 function slime(v){
  if(v.cool.A0P9>g.time)return
  const a=A.A0P9
  v.cool.A0P9=g.time+Number(a.Cool1)
  v.slime=agi>=400&&v.slime===10?11:Math.max(v.slime||1,Math.min(10,Math.floor(agi/26)))
  around(g,v,600,x=>{x.ice=g.time+Number(a.Dur1);x.chill=-a['DataC'+v.slime]})
  delayedArea(g,t,v,.1,600,agi*(v.slime===11?200:140),'chaos')
 }
 function spirit(v){
  if(v.cool.A0PH>g.time)return
  v.cool.A0PH=g.time+Number(A.A0PH.Cool1)
  summon(g,t,'n07B',+A.A0PH.Dur1,v)
 }
 if(t.spiritCount>=12&&has('A0PK')){
  t.spiritCount=0;t.slimeCount=(t.slimeCount||0)+5;nodes.forEach(slime)
 }
 if(has('A0P7')&&!pick(8)){slime(t);t.slimeCount=(t.slimeCount||0)+1}
 if(has('A0P8')&&pick(10)<2)spirit(t)
 if(t.slimeCount>=8&&has('A0PK')){t.slimeCount=0;nodes.forEach(spirit)}
}
function treeSpirit(g,s){
 const t=s.source
 if(!g.mobs.some(v=>v.hp>0&&distance(v,s)<=U.n07B.rangeN1**2))return
 around(g,s,+A.A0PA.Area1,v=>{
  v.stun=Math.max(v.stun||0,g.time+Number(A.A0PA.Dur1))
  damage(g,t,v,120*t.stats[2],'normal')
 })
 t.spiritCount=(t.spiritCount||0)+1
 s.cd=g.time+U.n07B.cool1
}
const giantKeys=['A0WE','A0WF','A0WG','A0WH']
for(const k of giantKeys)activeLearning.add(k)
function giantUpgrade(g,t,k,p){
 const b=t.giant
 if(g.done||t.ready>g.time||p.id!==t.owner||t.levels[k]!==1||p.gold<6000||b.up>=3)return false
 p.gold-=6000;b.up++;t.levels[k]++
 if(k==='A0WF'){
  const [x,y,z]=t.stats
  b.stat=z>x&&z>y?2:y>x&&y>z?1:0
 }
 return true
}
function giantLearn(g,t,k){
 const b=t.giant??={up:0,phase:0,flashes:0,last:g.time,meleeAt:Math.floor(g.time)+15}
 t.levels[k]=1
 if(k==='A0WG'){b.random=pick(3);b.meleeAt=Math.floor(g.time)+15}
}
function giantRain(g,t,p){
 if(!t.levels.A0WH||t.cool.A0SI>g.time||distance(t,p)>A.A0SI.Rng1**2)return false
 t.cool.A0SI=g.time+Number(A.A0SI.Cool1)
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4
  summon(g,t,'n09D',2+t.levels.A0WH,{x:p.x+300*Math.cos(a),y:p.y+300*Math.sin(a)})
  g.summons.at(-1).power=(body(t.k).dmgplus1+giantBonus(t))*(1+t.stats[2]*.01)
 }
 return true
}
function giantBonus(t){
 const n=Math.min(6,t.learned.length+t.giant.up)
 return n?100+300*(n*n-1):0
}
function giantSpeed(t){
 return t.giant?.2*(t.learned.length+Number(!!t.levels.A0WE)):0
}
function giantTick(g,t){
 const b=t.giant,w=g.towers.find(v=>v.twin===t&&v.ready<=g.time)
 if(!w)return
 if(t.levels.A0WG&&g.time>=b.meleeAt){
  b.meleeAt+=15
  w.hiddenUntil=g.time+7
  summon(g,t,b.control?'n09E':'n09C',7,w)
  b.melee=g.summons.at(-1)
  b.melee.power=(body(t.k).dmgplus1+giantBonus(t))*(4+t.stats[b.random]/(b.random===0?150:200))
  summon(g,t,'h09B',7,w)
 }
 if(!t.levels.A0WE||g.time<b.last+.3)return
 b.last=g.time
 const other=b.melee?.until>g.time?b.melee:w
 if(b.phase>20){b.phase=0;return}
 const step=30*t.levels.A0WE,d=(++b.phase)*step+30
 const angle=Math.atan2(other.y-t.y,other.x-t.x),x=d*Math.cos(angle),y=d*Math.sin(angle)
 const p={x:t.x+x,y:t.y+y},q={x:other.x-x,y:other.y-y},power=t.stats[1]**2/2
 for(const at of [p,q]){delayedArea(g,t,at,.01,100,power,'pierce');burst(g,at,100,'#ffe28a')}
 if(distance(p,q)>step**2)return
 b.phase=0
 if(!b.control)delayedArea(g,t,p,.01,150,power,true)
 if(b.flashes>=12){
  b.flashes=0
  for(let i=1;i<=6;i++)delayedArea(g,t,{x:p.x+250*Math.cos(i*Math.PI/3),y:p.y+250*Math.sin(i*Math.PI/3)},.01,150,power,true)
 }
 b.flashes++
}
function moveCompanions(g,dt){
 for(const s of g.summons){
  if(!['u00D','n07B','nbds','h077','n09C','n09E'].includes(s.k))continue
  const u=U[s.k]
  const target=s.destination||g.mobs.find(v=>v.hp>0&&distance(v,s)<=u.rangeN1**2)||g.mobs.find(v=>v.hp>0&&distance(v,s)<=u.acquire**2)
  if(!target)continue
  const d=Math.sqrt(distance(target,s)),amount=Math.min(d,u.spd*dt)
  if(!s.destination&&d<=u.rangeN1)continue
  if(d>0){s.x+=(target.x-s.x)*amount/d;s.y+=(target.y-s.y)*amount/d}
  if(amount>=d)s.destination=null
 }
}
