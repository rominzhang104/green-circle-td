const abilityRanks={
 h024:{A04Q:2,A0V7:2},n00X:{A0S3:2},n00I:{A06B:2},h00J:{A079:2},h00L:{A07G:2},
 h00E:{A074:2},h014:{A07E:2},h042:{A0C1:2},h00V:{A01K:2},h03Y:{A0C3:2},h04S:{A0CH:3},
 n01J:{A0BD:2},n01N:{A089:2},h01T:{A06U:2},h00K:{A0A8:2},n02E:{A0A9:2}
}
const upgradedAids={n029:'A091',n01B:'A07Z',n00L:'A01I',n02A:'A0K6'}
const fixedHaste={h002:'A085',h003:'A085',h000:'A085',h03H:'A08V',n00S:'A059'}
const bouncers=['h022','h01C','h00A','h04E']
function applyTalent(g,t){
 const k=t.k
 Object.assign(t.levels,abilityRanks[k])
 if(upgradedAids[k]){
  const id=upgradedAids[k]
  t.levels[id]=Math.min(k==='n02A'?13:10,(t.levels[id]||1)+3)
 }
 if(fixedHaste[k])t.talentSpeed=+A[fixedHaste[k]].DataA1
 if(k==='h04A'){
  if(!g.iceTeam&&g.towers.some(v=>heroForm(v.k)==='H033')){
   g.iceTeam=true
   for(const v of g.towers)if(v.k==='h04A'||heroForm(v.k)==='H033')v.iceTeam=.5
  }
  const id=pick(4)===3?'A059':pick(3)===2?'A083':pick(2)===1?'A084':'A085'
  t.talentSpeed=+A[id].DataA1
 }
 if(k==='h019')t.levels.A00I=t.levels.A00I===2?2:3+pick(2)
 if(k==='h01J'){
  if(pick(3)===1)t.levels.A03Q=2
  else if(pick(2)===1)t.levels.A03Q=3
  else t.strategy=true
 }
 if(k==='n00T')t.upper=3+pick(4)
 if(k==='n03L')t.element=pick(3)===0?1:pick(2)===1?2:3
 if(k==='h043'){
  const n=t.levels.A0CB||1
  t.levels.A0CB=n<=11?n+3:n===14||!pick(15-n)?15:14
 }
 if(k==='n000'){
  if(t.levels.A04I===10)t.levels.A04I=11
  else if(t.levels.A03G===10)t.levels.A03G=11
  else t.storm=true
 }
 if(k==='h040'||k==='n00P')t.manaBonus=+A[k==='h040'?'A0E9':'A0HA'].DataA1
}
function ranked(t,id){
 const a=A[id],n=t.levels[id]||1
 if(n===1)return a
 const cache=t.ranked??={}
 if(cache[id]?.rank===n)return cache[id]
 const v=cache[id]={...a,rank:n}
 for(const f of ['Cool','Area','Dur','Rng','DataA','DataB','DataC','DataD','UnitID'])v[f+'1']=a[f+n]??a[f+'1']
 return v
}
function talentCast(g,t,id){
 if(!g.towers.includes(t)||g.done||t.ready>g.time||t.cool[id]>g.time)return false
 if(id==='A0OR'&&t.k==='n06D'&&t.talent){
  summon(g,t,'nmsh',10)
  g.summons.at(-1).wolfRank=t.levels.A0KY||1
 }else if(id==='A0OS'&&t.k==='n078'){
  const rank=t.talent?2:1
  for(let i=0;i<4;i++)g.events.push({at:g.time+i,fn:()=>{
   for(const x of g.towers)if(distance(t,x)<=A.A0OO['Area'+rank]**2){
    x.fire=g.time+Number(A.A0OO['Dur'+rank]);x.firePower=+A.A0OO['DataD'+rank]
   }
   around(g,t,+A.A0OQ['Area'+rank],v=>{
    v.fear=g.time+Number(A.A0OQ['Dur'+rank]);v.fearLoss=+A.A0OQ['DataB'+rank]
    v.clap=g.time+Number(A.A0OP['Dur'+rank]);v.clapSlow=+A.A0OP['DataC'+rank]
   })
  }})
 }else if(id==='A00X'&&t.strategy){
  t.roar=g.time+Number(A.A00X.Dur1);t.roarPower=+A.A00X.DataA1
 }else if(id==='A0IB'&&t.k==='n05H'){
  const p=g.players[t.owner]
  if(p.wood<2||t.levels.A0IB>=11)return false
  p.wood-=2;t.levels.A0IB=(t.levels.A0IB||1)+1
 }else if(id==='A0IA'&&t.k==='n05H')t.levels.A0I8=t.levels.A0I8===2?1:2
 else return false
 t.cool[id]=g.time+Number(A[id].Cool1)
 return true
}
function combineBounce(g,t,p){
 if(!bouncers.includes(t.k)||t.owner!==p.id||p.gold<10000||g.done||t.ready>g.time||!g.towers.includes(t))return false
 const set=g.towers.filter(v=>v.owner===t.owner&&bouncers.includes(v.k)&&v.ready<=g.time)
 if(set.length!==3||g.towers.some(v=>['h021','h06J'].includes(v.k)))return false
 for(const v of set)if(v!==t)g.towers.splice(g.towers.indexOf(v),1)
 p.gold-=10000;t.k=p.sponsor>=2400||p.IU>=1?'h06J':'h021';t.paid=U[t.k].goldcost
 return true
}

function talentHit(g,t,e,raw){
 const k=t.k
 if(k==='n05H'&&t.levels.A0IB>=2&&t.mana>=2){
  t.mana-=2
  const n=t.levels.A0IB-1
  if(t.levels.A0I8===2)delayedArea(g,t,e,.3,t.talent?250:200,n*(t.talent?400:250),true)
  else damage(g,t,e,n*(t.talent?3000:1500),true)
 }
 if(k==='n00X'&&!(t.cool.A0S3>g.time)){
  const a=ranked(t,'A0S3')
  damage(g,t,e,40000,'magic')
  e.ignoreArmor=g.time+Number(a.Dur1);t.cool.A0S3=g.time+Number(a.Cool1)
 }
 if(k==='n00I'&&!(t.cool.A06B>g.time)){
  const a=ranked(t,'A06B')
  for(let i=0;i<+a.DataA1;i++)summon(g,t,a.UnitID1,+a.Dur1)
  t.cool.A06B=g.time+Number(a.Cool1)
 }
 if(k==='h024'){
  for(const id of ['A04Q','A0V7']){
   const a=ranked(t,id)
   if(t.cool[id]>g.time)continue
   around(g,t,+a.Area1,v=>{
    if(id==='A04Q'){v.clap=g.time+Number(a.Dur1);v.clapSlow=+a.DataC1}
    else {v.fear=g.time+Number(a.Dur1);v.fearLoss=+a.DataB1}
   })
   t.cool[id]=g.time+Number(a.Cool1)
  }
 }
 if(k==='n00T'){
  const u=U[k],low=Math.floor(t.mana)
  const high=(t.levels.A06X||1)*40*(10+(t.upper||0))+u.dmgplus1+u.dice1*u.sides1
  delayedArea(g,t,e,.05,300,low+pick(Math.max(1,high-low+1)),pick(2)?'pierce':'magic')
  t.mana=Math.min(u.manaN,t.mana+4)
 }
 if(k==='n02F'||k==='n07H'){
  if(!(t.cool.A0B8>g.time)){
   t.quakes=((t.quakes||0)+1)%10
   const rank=t.talent&&t.quakes>=6?12:(t.levels.A0B8||1)
   t.cool.A0B8=g.time+Number(A.A0B8['Cool'+rank])
   horseQuake(g,t,1+pick(180))
  }
 }
 if(k==='h01J'){
  const poison=ranked(t,'A03Q')
  e.ice=g.time+Number(poison.Dur1);e.chill=+poison.DataB1
  e.burns??=new Map()
  const previous=e.burns.get(t)
  e.burns.set(t,{until:e.ice,next:previous?.next??g.time+1,power:+poison.DataA1})
 }
 if(!t.talent)return
 if(k==='h00K')damage(g,t,e,raw*.2,true)
 if(k==='n02E')around(g,e,+A.A0A9.Area2,v=>damage(g,t,v,raw*.2,true))
 if(k==='n01G'&&t.attacks%3===0)around(g,t,U[k].rangeN1,v=>damage(g,t,v,raw*.4,true))
 if(k==='n000'&&t.storm&&!(t.cool.A08A>g.time)){
  damage(g,t,e,20000,true);t.cool.A08A=g.time+4
 }
}
function talentTick(g,t,dt){
 if(['n05H','n05J','h05H'].includes(t.k)){
  const rate=U[t.k].regenMana+(t.k==='n05J'&&t.talent?Number(A.A0ID.DataA1):0)
  t.mana=Math.min(U[t.k].manaN,t.mana+dt*rate)
 }
 if(t.k==='n00Y'&&t.talent&&!(t.cool.A0FU>g.time)){
  const a=A.A0FU
  around(g,t,+a.Area1,e=>damage(g,t,e,+a.DataA1,'magic'))
  t.cool.A0FU=g.time+Number(a.Dur1)
 }
}
function treeWisp(g,s){
 const a=A.A06F
 if(!g.mobs.some(e=>e.hp>0&&distance(e,s)<=U[s.k].rangeN1**2))return
 around(g,s,+a.Area1,e=>{
  damage(g,s,e,+a.DataA1,true)
  e.stun=Math.max(e.stun||0,g.time+Number(a.Dur1))
 })
 s.until=g.time
}
const elementRecipes=[
 [1,'h00I','A0DT',['A0DZ','A0E3']],[2,'h01W','A0DS',['A0E2','A0DY']],
 [3,'h01W','A0DY',['A0DS','A0DW']],[3,'h01V','A0DW',['A0DY','A0DV']],
 [4,'h00G','A0DX',['A0DU','A0DV']],[4,'h01V','A0DV',['A0DX','A0DW']],
 [5,'h00G','A0DU',['A0DX','A0DZ']],[5,'h00I','A0DZ',['A0DT','A0DU']],
 [1,null,'A0E3',['A0DT','A0E2']],[2,null,'A0E2',['A0DS','A0E3']]
]
function activateElement(g,t,p,recipe){
 const [mode,unit,id,blocked]=recipe,r=t.levels,cost=500*(t.elements||1)**2
 if(g.done||t.owner!==p.id||t.ready>g.time||t.root!=='n03I'||(r.A0E1||1)!==mode||r[id]||blocked.some(k=>r[k])||p.gold<cost)return false
 if(unit){
  const v=g.towers.find(s=>s.owner===p.id&&s.k===unit&&s.ready<=g.time)
  if(!v)return false
  g.towers.splice(g.towers.indexOf(v),1)
 }
 p.gold-=cost;r[id]=1;t.elements=(t.elements||1)+1
 return true
}
function elementKill(g,t,p){
 const r=t.levels
 const recipe=elementRecipes.find(([mode,,id])=>r[id]&&mode===(r.A0E1||1))
 if(!recipe||r[recipe[2]]>=(t.k==='n03L'?10:8)||t.mana<200||p.wood<3)return
 p.wood-=3;t.mana-=200;r[recipe[2]]++
}
function elementHit(g,t,e){
 const r=t.levels
 if(r.A0DS&&pick(100)<10+2*r.A0DS){
  delayedArea(g,t,e,.3,250,r.A0DS**2*300,'normal')
  if(t.element===2)delayedArea(g,t,e,.3,250,r.A0DS**2*300,true)
 }
 if(r.A0E2&&pick(100)<10+2*r.A0E2){
  damage(g,t,e,80+r.A0E2**2,true)
  if(t.element===2)damage(g,t,e,80+r.A0E2**2,true)
 }
 const earth=r.A0DU||r.A0DZ
 if(earth&&!(t.cool.earth>g.time)){
  const power=earth**2*(r.A0DU?80:120)
  delayedArea(g,t,e,.28,200,power,'hero')
  if(t.element===1)delayedArea(g,t,e,.28,200,power,true)
  t.cool.earth=(Math.floor(g.time/2.5)+1)*2.5
 }
 if(r.A0DV&&t.flameCount>=24){
  delayedArea(g,t,t,.5,800,r.A0DV**2*900,'magic')
  if(t.element===3)delayedArea(g,t,t,.5,800,r.A0DV**2*600,true)
  t.flameCount=0
 }
 if(r.A0DX&&t.flameCount>=16){
  delayedArea(g,t,t,.5,800,r.A0DX**2*350,true)
  if(t.element===3)delayedArea(g,t,t,.5,800,r.A0DX**2*350,true)
  t.flameCount=0
 }
 t.flameCount=(t.flameCount||0)+1
}
function alternateHit(g,t,e,raw){
 if(t.k==='n05J'){
  if(t.levels.A0IC===2&&t.mana<10){
   if(t.icCount>=3){t.levels.A0IC=1;t.icCount=0}
   else t.icCount=(t.icCount||0)+1
  }
  if(t.mana>=10){t.levels.A0IC=2;t.mana-=10}
  if(t.levels.A0IC===2)around(g,t,U[t.k].rangeN1,v=>{if(v!==e)damage(g,t,v,raw)})
 }
 if(t.k==='h040'){
  t.levels.A02V=Math.max(1,Math.floor(t.mana/40))
  const a=ranked(t,'A02V')
  around(g,e,+a.Area1,v=>{
   v.burns??=new Map()
   v.burns.set(t,{next:v.burns.get(t)?.next??g.time+Number(a.DataB1),until:g.time+Number(a.Dur1),power:+a.DataA1,interval:+a.DataB1})
  })
 }
 if(t.k==='n00P'&&!(t.cool.A01Q>g.time)){
  const a=A.A01Q,seen=new Set()
  let v=e,power=+a.DataA1
  while(v&&seen.size<+a.DataB1){
   seen.add(v);damage(g,t,v,power,true)
   power*=1-Number(a.DataC1)
   v=g.mobs.find(x=>x.hp>0&&!seen.has(x)&&distance(v,x)<=a.Area1**2)
  }
  t.cool.A01Q=g.time+Number(a.Cool1)
 }
}

for(const k of 'h024 h040 n00P n00Y n00X n00I n00S h00J h00L h00E h014 h042 h00V h03Y h04S n05J n05H h04A h021 h06J n029 n01B n00L n02A n00T h043 n078 n02F n07H n01G n01N h01T h00K h01J h019 n02E h000 h003 h03H n06D n03L'.split(' '))activeTalents.add(k)
// BEV / BEW count completed upgrades. BEa precedes both BEb damage events.
function horseQuake(g,t,roll){
 const p=g.players[t.owner],l=t.levels
 const ff=g.towers.filter(q=>q.owner===t.owner&&q.level>1&&q.ready<=g.time&&unitGate(g,'BEW','UPGRADE_FINISH','GetUnitTypeId(GetTriggerUnit())',q.k)).length
 const extra=l.A0BC-1,r=500+50*extra
 const hj=g.players.some(q=>q.petBoost===12)?1:0
 around(g,t,r,e=>{
  if(eventTest('BEZ','GetOwningPlayer(GetFilterUnit())',e.owner??11))
   applyMapArmor(e,'BEa','horseArmorLoss',ff)
 })
 const destroy=t.destroy>g.time
 const env={Hj:hj,
  'GetUnitAbilityLevelSwapped($41304243,GetTriggerUnit())':l.A0BC,
  'GetUnitAbilityLevelSwapped($41304242,GetTriggerUnit())':l.A0BB,
  'FF[GetConvertedPlayerId(GetTriggerPlayer())]':ff,
  'K1[GetConvertedPlayerId(GetTriggerPlayer())]':(l.A0QZ-1)*(destroy?600:200)*ff*(p.petBoost===12?1.1:1)}
 if(l.A0QZ>=2)mapHit(g,t,t,'BEb',0,env)
 const crit=roll<=l.A0BA*2+4||destroy
 mapHit(g,t,t,'BEb',(ff<=9?1:3)+(crit?0:1),env)
 if(crit){
  const s=mapSummon(g,t,'BEb',ff<=9?0:3)
  s.cast='A0PN';s.rank=l.A0BC
  const a=ranked({levels:{A0PN:s.rank}},'A0PN')
  around(g,t,+a.Area1,e=>e.stun=Math.max(e.stun||0,g.time+Number(a.Dur1)))
 }
}
