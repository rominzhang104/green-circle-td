const activeLearning=new Set('A0HU A0HW A0JR A0P3 A0H5 A0H2 A0UC A0EH A0EA A0EB A0EJ A0FV A0G3 A0FZ A0G9 A0GD A0D5 A0D6 A0DD A0FJ A061 A062 A063 A0F9 A0IL A0IM A0IN A0IY A0FR A0BS A0BK A0BO A0FN A0CU A0CW A0CZ A0D2 A0F5 A0F4 A0F3 A0F6 A0GF A0B4 A0D7 A0G7 A0H1 A0H4 A0HV A0I5 A0BM A0IK A0JD A0JC A0JB A0JE A0JS A0JT A0KD A0LF A0LH A0LI A0KG A0M8 A0MA A0M9 A0MB A0O3 A0P8 A0UE A0QJ A0SK A0WF'.split(' '))
const activeTalents=new Set(['h01K','n02Q','n01Y','n01J','h02V','h00R','n000','n03X','h002'])
const activeModes=new Set('A01R A01H A03O A038 A032 A037 A050 A05E A05F A08G A08L A08M A08K A08J A08I A0EV A0ET A0EU A0KY A0L1 A0KZ A0L3 A06W'.split(' '))
const A=D.abilities
const growthModes={
 h02S:['A01R','A01H','A03O'],h046:['A038','A032','A037'],n009:['A050','A05E','A05F'],
 n01T:['A08G','A08L','A08M','A08K','A08I','A08J'],n041:['A0EU','A0EV','A0ET'],
 n069:['A0KY','A0KZ','A0L1','A0L3'],n00W:['A06W']
}
const meritCosts={A035:[5,8,11,14,17],A03R:[8,8,8,8,8],A05G:[2,3,4,5,6,7,8,9,10,0],A0C9:Array(10).fill(2),A0L5:Array(5).fill(5)}
const entries=k=>(A[k]?.tip||'').split(/,(?=[^0-9])/)
function amount(k,level,pattern,otherwise=0){
 const line=entries(k)[level-1]||''
 const m=line.match(pattern)
 return m?Number(m[1]):otherwise
}
function prepareTower(t,u){
 t.learned=[];t.modeKeys=growthModes[t.k]||[]
 t.meritKey=u.skills.find(k=>meritCosts[k])
 t.levels=Object.fromEntries(t.modeKeys.map(k=>[k,1]))
 t.cool={};t.rapid=0;t.rage=0;t.multi=0;t.heroLevel=1
 if(heroForm(t.k)){
  let a=pick(8),b=pick(8-a)
  t.growth=[a,b,7-a-b];t.stats=[u.STR,u.AGI,u.INT];t.points=3
 }
}
function assign(t,i){
 if(!t.points||i<0||i>2)return false
 t.stats[i]+=2;t.points--;return true
}
function levelHero(g,t,p){
 if(!t.growth||t.owner!==p.id||t.ready>g.time||g.done)return false
 if(t.heroLevel>=D.maxHero){
  if(t.mana<400||p.gold<500)return false
  p.gold-=500;t.mana-=400;t.stats[t.attribute||0]+=3;return true
 }
 const cost=t.heroLevel*100
 if(p.gold<cost||t.mana<200)return false
 p.gold-=cost;t.mana-=200;t.heroLevel++
 if(t.dance&&[10,20,30].includes(t.heroLevel))danceRoll(t)
 // BMR runs on hero level; BaJ grants separate bonuses after SetHeroLevel.
 const tier=D.pointTiers.find(([op,limit])=>op==='=='?t.heroLevel===limit:t.heroLevel<=limit)
 if(tier)t.points+=tier[2]
 if(heroForm(t.k)==='H05J'){
  const has=id=>t.learned.includes(id)
  if(has('A0KD'))t.points++
  else if(has('A0KE'))t.stats[1]++
  else if(has('A0KF'))t.stats[2]++
  else if(has('A0KO'))t.stats[0]++
  if(t.heroLevel<30){
   if(has('A0KD'))t.points+=2
   if(has('A0KE'))t.stats[2]++
   if(has('A0KF'))t.stats[2]++
  }
 }
 t.stats=t.stats.map((v,i)=>v+t.growth[i])
 return true
}
function merit(g,t,p){
 const cost=meritCosts[t.meritKey]?.[t.merit]
 if(t.meritKey==='A0C9'&&t.mana<100)return false
 if(!cost||p.wood<cost||t.owner!==p.id||t.ready>g.time||g.done)return false
 if(t.meritKey==='A0C9')t.mana-=100
 p.wood-=cost;t.merit++;t.meritSpent=(t.meritSpent||0)+cost;return true
}
function talent(g,t,p){
 const rule=D.talents[t.k]
 if(!activeTalents.has(t.k)||!rule||t.talent||g.done||t.owner!==p.id||t.ready>g.time||p.wood<rule[0])return false
 p.wood-=rule[0];t.talent=true
 applyTalent(g,t)
 if(t.k==='h01K'){
  if(t.levels.A07H===8)t.levels.A07H=9
  else if(t.levels.A08E===8)t.levels.A08E=9
  else t.rocket=true
 }
 return true
}
const chessCosts={A08G:[120,80],A08L:[90,90],A08M:[170,50],A08K:[150,60],A08I:[230,30],A08J:[250,40]}
function chessGrowth(g,t){
 const k=t.modeKeys[t.mode],n=t.levels[k],p=g.players[t.owner]
 if(!chessCosts[k]||n>=5||!activeModes.has(k))return
 const [base,step]=chessCosts[k],cost=base+n*step
 if(t.mana<cost||n===4&&p.wood<20)return
 t.mana-=cost;if(n===4)p.wood-=20
 t.levels[k]++
}
function wolfTraining(g,t,p){
 if(g.done||t.ready>g.time||t.owner!==p.id||t.root!=='n069'||p.gold<4000||p.wolfTech>=10)return false
 p.gold-=4000;p.wolfTech=(p.wolfTech||0)+1
 t.levels.A0KY=Math.min(20,t.levels.A0KY+1)
 return true
}
// BRU checks the accumulated fraction before adding this kill.
function ascensionKill(t,p){
 const pool=t.ascensionPool??=[0,0,0]
 if(t.primaryStat==null){
  const i=t.stats.findIndex(v=>v>=1000)
  if(i>=0)t.primaryStat=i
 }
 for(const [i,k] of ['A0IL','A0IM','A0IN'].entries()){
  const step=i===2?2:1
  if(pool[i]>=step){
   t.stats[i]+=step*(t.primaryStat===i?2:1)
   pool[i]--
  }
  pool[i]+=(t.levels[k]||0)*(i===2?.25:.15)+(i===0?.2:p.petBoost===2?.03:0)
 }
}
function gain(g,t){
 if(heroForm(t.k)==='H05A')ascensionKill(t,g.players[t.owner])
 const key=t.modeKeys[t.mode]
 if(t.root==='n069'){
  const [cap,need,cost,wood,gold]=[[20,100,100,0,0],[4,50,50,10,0],[9,150,150,0,1000],[9,250,200,0,0]][t.mode]
  const p=g.players[t.owner]
  if(t.levels[key]<cap&&t.mana>=need&&p.wood>=wood&&p.gold>=gold){
   t.mana-=cost;p.wood-=wood;p.gold-=gold;t.levels[key]++;return
  }
 }
 const bonus=t.meritKey==='A03R'||t.meritKey==='A035'?.3:['A05G','A0L5'].includes(t.meritKey)?.2:.1
 t.mana=Math.min((body(t.k).manaN||1000)+(t.manaBonus||0),t.mana+1+t.merit*bonus+Number(t.learned.includes("A0O3")))
 if(t.root==='h02S'){
  if(t.mana>=200&&t.levels[key]<=9){t.levels[key]++;t.mana-=200}
  if(t.levels[key]===10&&t.mana>=500&&g.players[t.owner].wood>=20){
   g.players[t.owner].wood-=20;t.levels[key]++;t.mana-=500
  }
 }
}
function around(g,o,r,fn){
 for(const e of g.mobs)if(e.hp>0&&distance(o,e)<=r*r)fn(e)
}
function burst(g,o,r,color){
 if(g.effects.length<60)g.effects.push({x:o.x,y:o.y,r,color,start:g.time,until:g.time+.38})
}
function cast(g,t,key){
 if(g.done||t.ready>g.time||t.cool[key]>g.time)return false
 const v=body(t.k),lv=t.levels[key]||1
 const e=g.mobs.find(e=>e.hp>0&&distance(e,t)<=v.rangeN1**2)
 if(!e)return false
 if(chessCosts[key]&&key!=='A08I'){
  if(!t.levels[key])return false
  const ids={A08G:['nskm','n025','n026','n027','n028'],A08L:['nvdl','n022','n023','n024','n021'],A08K:['h04G','h04I','h04J','h04L','h04K']}
  const targets=g.mobs.filter(v=>v.hp>0&&distance(t,v)<=(key==='A08G'?900:800)**2)
  if((key==='A08G'||key==='A08J')&&!targets.length)return false
  const at=targets[pick(targets.length)]
  if(key==='A08G')summon(g,t,ids[key][lv-1],+A.A08O['Dur'+Math.min(4,lv)],at)
  if(key==='A08L')summon(g,t,ids[key][lv-1],+A.A08L['Dur'+lv])
  if(key==='A08J')summon(g,t,'nskf',7,at)
  if(key==='A08K')summon(g,t,ids[key][lv-1],3)
  if(key==='A08M')summon(g,t,'h04F',5)
  Object.assign(g.summons.at(-1),{chess:key,rank:lv})
  t.cool[key]=g.time+Number(A[key]['Cool'+lv]||A[key].Cool4)
  chessGrowth(g,t)
 }else if(key==='A0BK'||key==='A0BO'){
  if(!t.learned.includes(key))return false
  const [,agi,int]=t.stats,boost=t.learned.includes('A0FN')
  if(key==='A0BK'){
   const rank=boost&&int>=380?11:Math.max(1,Math.min(10,Math.floor(int/20)))
   summon(g,t,'n02I',4)
   g.summons.at(-1).rank=rank
   t.cool[key]=g.time+Number(A.A0BJ.Cool1)
  }else{
   const raw=int*[40,60,80,150,300,600][Math.min(5,Math.floor(agi/80))]
   around(g,t,400,x=>{
    damage(g,t,x,raw,true)
    if(boost)damage(g,t,x,raw,true)
    x.shocked=g.time+8
   })
   burst(g,t,400,'#a2ecff')
   t.cool[key]=g.time+Number(A.A0BP.Cool1)
  }
 }else if(key==='A0KZ'&&t.levels.A0KZ){
  if(g.time>=36){
   const power=t.levels.A0KY+1000
   g.events.push({at:g.time+.1,fn:()=>around(g,t,900,v=>damage(g,t,v,power,'hero'))})
  }
  t.wildUntil=g.time+8
  t.cool[key]=g.time+amount(key,lv,/CD(\d+)/,36)
  burst(g,t,120,'#ffbe50')
 }else if(key==='A0L1'&&t.levels.A0L1){
  t.packUntil=g.time+2
  t.cool[key]=g.time+amount(key,lv,/CD(\d+)/,15)
  burst(g,t,120,'#ff9154')
 }else if(key==='A08I'){
  const a=A[key],n=Math.min(5,lv),r=+a['Area'+n]||800
  around(g,t,r,x=>{damage(g,t,x,+a['DataA'+n]||200,true);x.stun=g.time+2})
  g.events.push({at:g.time+2,fn:()=>{
   around(g,t,r,x=>{damage(g,t,x,amount(key,lv,/过2秒后使周围敌人造成(\d+)/,1000),true);x.stun=g.time+1.5})
   burst(g,t,r,'#ffcd7b')
  }})
  burst(g,t,r,'#fff1a0');t.cool[key]=g.time+(+a["Cool"+n]||11);chessGrowth(g,t)
 }else if(key==='A0ET'){
  const power=+A[key]['DataA'+lv]||amount(key,lv,/造成(\d+)点/,10)
  const loss=amount(key,lv,/下降(\d+)点/,30),duration=amount(key,lv,/(\d+)秒内/,5)
  around(g,t,1000,x=>{x.arrow=g.time+duration;x.arrowLoss=loss;damage(g,t,x,power,true)})
  burst(g,t,1000,'#7fffd8');t.cool[key]=g.time+amount(key,lv,/CD(\d+)/,14);t.multi+=2
 }else if(key==='A0EU'){
  t.ragePower=amount(key,lv,/提升(\d+)%/,200)/100
  t.rage=g.time+amount(key,lv,/持续([\d.]+)秒/,2);t.cool[key]=g.time+8;t.multi+=2
 }else if(key==='A06W'){
  const a=A[key]
  around(g,t,900,x=>{x.ice=g.time+10;x.chill=.8;damage(g,t,x,pick(Math.max(1,(v.dmgplus1+v.dice1)*8))+1,true)})
  burst(g,t,900,'#92ccff');t.cool[key]=g.time+(+a.Cool1||1)
 }else return false
 return true
}
function onAttack(g,t,e,raw){
 if(t.root==='h00Z'){
  raw+=t.mana
  const a=U[t.k].skills.map(k=>A[k]).find(a=>a?.tip?.includes('范围的所有敌人造成'))
  const hit=a?.tip.match(/(\d+)范围的所有敌人造成(\d+)点/)
  if(hit)around(g,e,+hit[1],x=>damage(g,t,x,+hit[2],['normal','pierce','magic','chaos'][t.mode]))
 }
 specialtyHit(g,t,e)
 talentHit(g,t,e,raw)
 alternateHit(g,t,e,raw)
 if(t.root==='n03I')elementHit(g,t,e)
 supportHit(g,t,e)
 const w=U[t.k]
 if(w.weapon==='msplash'||t.root==='n02B'){
  const r=t.root==='n02B'?500:w.Farea1
  around(g,e,r,v=>{if(v!==e)damage(g,t,v,raw)})
  burst(g,e,r,'#ffc665')
 }
 if(w.weapon==='mbounce'||t.root==='h01P'||t.root==='n019'&&t.attacks%3===0){
  let left=t.root==='n019'?Infinity:t.root==='h01P'?(t.talent?+A.A06U.DataC2:3):w.targCount1-1+(t.talent&&['h021','h06J'].includes(t.k)?2:0)
  around(g,w.weapon==='mbounce'?e:t,w.weapon==='mbounce'?w.Farea1:w.rangeN1,v=>{if(v!==e&&left-->0)damage(g,t,v,raw)})
 }
 if(t.root==='n01D'){
  const rank=t.talent?2:1
  if(++t.mana>=(t.talent?8:10)){t.mana=0;t.frenzy=g.time+Number(A.A0OZ['Dur'+rank])}
  if(t.frenzy>g.time)raw*=1+Number(A.A0OZ['DataA'+rank])
 }
 const key=t.modeKeys[t.mode],lv=t.levels[key]||1
 const active=k=>key===k||t.levels[k]>=5
 if(t.stats)raw=heroAttack(g,t,e,raw)
 if(t.root==='h02S'){
  if(active('A01R')){
   const dmg=amount('A01R',t.levels.A01R,/造成(\d+)点/,60)
   around(g,e,250,x=>{x.blade=g.time+.7;x.cut=[10,20,30,40,50,60,80,110][t.level-1];damage(g,t,x,dmg,"magic")})
   burst(g,e,250,'#d2f6ad')
  }
  if(active('A03O')){
   const n=t.levels.A03O
   if(pick(100)<15)raw*=amount('A03O',n,/造成(\d+)倍/,8)
   raw+=amount('A03O',n,/额外给予敌人(\d+)/,20)
   if(pick(100)<25)raw+=amount('A03O',n,/造成(\d+)点普通/,200)
  }
  const tech=g.towers.find(x=>x.owner===t.owner&&x.root==='h02P'&&x.ready<=g.time)?.level||0
  if(active('A01H')&&t.attacks%Math.max(1,5-tech)===0){
   const stone=g.towers.find(x=>x.owner===t.owner&&x.root==='n00Z'&&x.ready<=g.time)?.level||0
   const dmg=amount('A01H',t.levels.A01H,/造成(\d+)混乱/,200)+30*stone*t.levels.A01H
   around(g,t,700,x=>damage(g,t,x,dmg,"chaos"));burst(g,t,700,'#99d9ff')
  }
  if(t.talent)around(g,e,150,x=>{if(x!==e)damage(g,t,x,raw)})
 }
 if(key==='A038'){
  around(g,e,300,x=>damage(g,t,x,amount(key,lv,/受到(\d+)点/,250),"chaos"))
  around(g,e,350,x=>{x.ice=g.time+6;x.chill=.3});burst(g,e,350,'#8cddff')
 }
 if(key==='A032'){e.hail=g.time+5;raw+=100}
 if(key==='A050'||t.multi>0){
  let left=key==='A050'?2:Infinity
  around(g,t,body(t.k).rangeN1,x=>{if(x!==e&&left-->0)damage(g,t,x,raw)})
  if(t.multi)t.multi--
 }
 if(key==='A05E'&&pick(100)<13){e.stun=g.time+.3;damage(g,t,e,60,true)}
 if(key==='A05F')damage(g,t,e,30,true)
 if(t.root==='n041'){
  cast(g,t,'A0ET');cast(g,t,'A0EU')
  if(t.mana>=200&&t.levels[key]<10){t.levels[key]++;t.mana-=200}
 }
 if(t.levels.A0EV&&!(t.cool.A0EV>g.time)&&pick(100)<10){
  t.rapidPower=amount("A0EV",t.levels.A0EV,/增加(\d+)%/,60)/100
  t.rapid=g.time+3;t.cool.A0EV=g.time+4;t.multi+=2
  around(g,t,body(t.k).rangeN1,x=>damage(g,t,x,amount('A0EV',t.levels.A0EV,/造成(\d+)点/,200),'pierce'));burst(g,t,body(t.k).rangeN1,'#7fffd8')
 }
 if(t.levels.A0L1>1){
  const power=amount('A0L1',t.levels.A0L1,/范围(\d+)点/)
  around(g,e,360,v=>damage(g,t,v,power,'pierce'))
 }
 if(t.levels.A0L3>1)damage(g,t,e,amount('A0L3',t.levels.A0L3,/造成(\d+)点混乱/),'chaos')
 if(t.levels.A0KY&&pick(100)<15)raw*=+A.A0KY['DataB'+t.levels.A0KY]
 if(t.meritKey==='A0C9')raw+=150*t.merit
 for(const id of U[t.k].skills){
  const a=A[id];if(!a||t.modeKeys.includes(id))continue
  if(a.code==='AIcb'){e.corrosion=g.time+Number(a.Dur1);e.loss=+a.DataB1}
  if(a.code==='Aven'){e.ice=g.time+Number(a.Dur1);e.chill=+a.DataB1}
  if(a.code==='AHbh'){
   const rank=t.levels[id]||1
   if(pick(100)<+a['DataA'+rank]){e.stun=Math.max(e.stun||0,g.time+(+a['Dur'+rank]||0));raw+=+a['DataC'+rank]||0}
  }
  if(a.code==='AOcr'){
   const crit=ranked(t,id)
   if(pick(100)<+crit.DataA1)raw=raw*(+crit.DataB1||1)+(+crit.DataC1||0)
  }
 }
 return raw
}
const ascensionCost={A0IK:[1000,120],A0IL:[1500,80],A0IM:[2000,40],A0IN:[2500,0],A0IY:[500,20]}
const thunderUpgrades=new Set(['A0JD',...Object.values(D.thunder).map(v=>v.skill)])
function learn(g,t,k,p){
 if(giantKeys.includes(k)&&t.learned.includes(k))return giantUpgrade(g,t,k,p)
 if(['A0K2','A0PL'].includes(k)&&t.learned.includes(k)){
  if(g.done||t.ready>g.time||t.owner!==p.id)return false
  t.wardAuto=!t.wardAuto;return true
 }
 if(kobKeys.includes(k)&&t.learned.includes(k))return kobUpgrade(g,t,k,p)
 if(danceKeys.includes(k))return danceAction(g,t,k,p)
 if(elfKeys.includes(k)||k==='A0V8')return elfLearn(g,t,k,p)
 if(hawkSkills.includes(k)){
  if(t.learned.includes(k)){
   const [gold,mana]=hawkCost(t,k),n=t.levels[k]
   if(g.done||t.owner!==p.id||t.ready>g.time||n>=10||t.heroLevel<n*3||p.gold<gold||t.mana<mana)return false
   p.gold-=gold;t.mana-=mana;t.levels[k]++
   return true
  }
  if(t.learned.length>=3)return false
 }
 if(k==='A0AJ'||k==='A0AK')return learnStyle(g,t,k,p)
 if(demonRanks.has(k)&&t.learned.includes(k)){
  if(g.done||t.ready>g.time||t.owner!==p.id||t.levels[k]!==1||p.wood<30)return false
  p.wood-=30;t.levels[k]=2
  if(k==='A0O3'){t.form=2;if(!(t.formUntil>g.time))t.formUntil=Infinity}
  return true
 }
 if(goldRanks.has(k)&&t.learned.includes(k)){
  if(g.done||t.ready>g.time||t.owner!==p.id||t.levels[k]!==1||p.gold<10000)return false
  p.gold-=10000;t.levels[k]=2
  return true
 }
 if(thunderUpgrades.has(k)&&t.learned.includes(k)){
  if(g.done||t.ready>g.time||t.owner!==p.id||t.levels[k]!==1||p.gold<5000||t.mana<500)return false
  p.gold-=5000;t.mana-=500;t.levels[k]=2
  if(k==='A0JD')p.R00L=1
  return true
 }
 if(ascensionCost[k]&&t.learned.includes(k)){
  const [gold,mana]=ascensionCost[k],rank=t.levels[k]
  if(g.done||t.ready>g.time||t.owner!==p.id||rank>=10||t.heroLevel<3*(rank+1)||p.gold<gold||t.mana<mana)return false
  p.gold-=gold;t.mana-=mana;t.levels[k]++
  return true
 }
 if(!activeLearning.has(k))return false
 if(!t.growth||t.owner!==p.id||t.ready>g.time||g.done||!body(t.k).learn.includes(k)||t.learned.includes(k))return false
 const n=t.learned.length
 if(k==='A0GD'&&t.stats.reduce((sum,v)=>sum+v,0)<750)return false
 if(k==='A0FV'&&(!t.learned.includes('A0EJ')||t.stats[0]<180))return false
 if(k==='A0GF'&&(t.heroLevel<30||!['A0F5','A0F4','A0F3'].every(s=>t.learned.includes(s))))return false
 if(n>=4||t.stats[0]<80*n||p.wood<18*n)return false
 if(offerings[k]){
  const target=g.towers.find(v=>v.owner===p.id&&v.k===offerings[k]&&v.ready<=g.time)
  if(!target)return false
  g.towers.splice(g.towers.indexOf(target),1)
 }
 p.wood-=18*n;t.learned.push(k)
 if(giantKeys.includes(k))giantLearn(g,t,k)
 if(k==='A0K2'||k==='A0PL')t.wardAuto=true
 if(bugSkills.includes(k))initBugs(g,t,k)
 if(kobKeys.includes(k)){t.levels[k]=1;t.kobTime??=Math.floor(g.time/3)}
 if(hawkSkills.includes(k)){
  t.levels[k]=1
  if(k==='A0UR')t.cool[k]=(Math.floor(g.time*2)+1)/2
 }
 if(sealKeys[k])seal(g,t,sealKeys[k][0],k==='A0RB'?randomOffset(t,800):t)
 if(heroForm(t.k)==='H07D')tankLearn(g,t,k)
 if(k==='A0GD'||k==='A0EA')summon(g,t,k==='A0GD'?'n050':'h04X',Infinity)
 if(demonRanks.has(k)||goldRanks.has(k)||ascensionCost[k]||thunderUpgrades.has(k))t.levels[k]=1
 if(k==='A0P3')t.thunderKills={n063:0,n064:0,n065:0}
 if(k==='A0G7')t.stats=t.stats.map((a,i)=>a+[20,30,40][i])
 if(k==='A0F6')t.points+=30
 return true
}
const iceSummons=[['A0G3','h036',3,3],['A0FZ','n04Z',2,4],['A0G9','h038',4.2,5]]
function heroAttack(g,t,e,raw){
 extraHeroHit(g,t,e)
 if(heroForm(t.k)==='H07Z')kobHit(g,t,e)
 if(t.dance)danceHit(g,t,e)
 if(t.elf)elfHit(g,t,e,raw)
 const [str,agi,int]=t.stats
 const has=k=>t.learned.includes(k)
 const range=body(t.k).rangeN1
 function multi(count){
  for(const v of g.mobs)if(v!==e&&v.hp>0&&distance(t,v)<=range**2){
   damage(g,t,v,raw)
   if(!--count)break
  }
 }
 if(has('A0FR')&&pick(10)===0)summon(g,t,'n04T',2.1)
 if(has('A0BS')&&pick(10)===0){
  summon(g,t,'n02K',3,e)
  g.summons.at(-1).power=agi*int
 }
 if(has('A0CW')&&pick(10)===1&&waterUnits.every(k=>g.summons.filter(s=>s.k===k&&s.owner===t.owner).length<5)){
  summon(g,t,waterUnits[agi>=400?4:agi>300?3:agi>200?2:agi>100?1:0],8,e)
 }
 if(has('A0CU')&&g.time>=5&&!(g.blizzardNext>g.time)){
  g.blizzardNext=5*(Math.floor(g.time/5)+1)
  const rank=Math.max(1,Math.min(6,Math.floor(int/60)))
  g.events.push({at:g.time+.7,fn:()=>{
   around(g,t,1000,v=>{
    v.frostUntil=g.time+2.5;v.frostCut=-A.A0CR['DataA'+rank]
    damage(g,t,v,Math.floor(agi/3)*agi,true)
   })
   burst(g,t,1000,'#bcfaff')
  }})
 }
 if(has('A0CZ')){
  if(!(t.waterNext>g.time)){
   t.waterNext=g.time+8;t.waterEnd=g.time+(str>200?5:str>100?4:3)
   const rank=Math.min(10,Math.max(1,Math.floor(str/25)))
   t.surgePower=+A.A0D0['DataA'+rank];t.surge=g.time+(+A.A0D0['Dur'+rank]||2)
  }
  if(t.waterEnd>g.time)multi(Infinity)
 }
 if(has('A0D2')&&e.waterSlow){
  const at={x:e.x,y:e.y}
  g.events.push({at:g.time+.25,fn:()=>around(g,at,200,v=>damage(g,t,v,int*50,'normal'))})
 }
 if(has('A0GF')){
  if(!(t.cool.soul>g.time)){summon(g,t,'n051',4);t.cool.soul=g.time+4}
 }else{
  if(has('A0F5')&&pick(10)===5){
   const rank=[320,260,220,180,140,80,0].findIndex(n=>int>=n)
   summon(g,t,['n04G','n04D','n04H','n04C','n04F','n04E','n043'][rank],has('A0F6')?6:3)
  }
  if(has('A0F4')&&!(t.cool.flame>g.time)){
   summon(g,t,'n046',has('A0F6')?6:3);t.cool.flame=g.time+6
  }
  if(has('A0F3'))multi(3)
 }
 if(has('A0B4'))multi(2)
 if(heroForm(t.k)==='H05S')mammoth(g,t,t,e)
 if(has('A0K2')&&t.wardAuto)castWard(g,t,'A0K2',e)
 if(has('A0M9')&&pick(100)<20){damage(g,t,e,20*raw);e.stun=g.time+2}
 if(t.root==='h05X'){
  damage(g,t,e,str*12*(str>=450?2:1),true)
  if(pick(100)<16)around(g,e,range,v=>damage(g,t,v,int*24*(int>=450?2:1),true))
 }
 const maxed=root=>g.towers.some(a=>a.owner===t.owner&&a.root===root&&!D.upgrades[a.k]&&a.ready<=g.time)
 function splash(origin,r,amount,type){
  around(g,origin,r,v=>damage(g,t,v,amount,type));burst(g,origin,r,'#95e6fc')
 }
 // BPw resets integer countdowns on the map's one-second timer.
 for(const [id,unit,duration,seconds] of iceSummons){
  if(!has(id)||Math.floor(g.time)<(t.cool[id]??1))continue
  summon(g,t,unit,duration,id==='A0G3'?e:t)
  if(unit==='h038')g.summons.at(-1).rank=Math.max(1,Math.min(10,Math.floor(int/32)))
  t.cool[id]=Math.floor(g.time)+seconds
 }
 if(has('A0EH')){
  const rank=Math.min(10,Math.max(1,Math.floor(str/35)))
  e.burns??=new Map()
  const next=e.burns.get(t)?.next??g.time+1
  e.burns.set(t,{next,until:g.time+Number(A.A0EG.Dur1),power:+A.A0EG['DataA'+rank]})
 }
 if(has('A0EB')&&!(t.cool.A0EB>g.time)){
  summon(g,t,'n03P',5)
  g.summons.at(-1).rank=Math.max(1,Math.min(10,Math.floor(int/28)))
  t.cool.A0EB=g.time+Number(A.A0EE.Cool1)
 }
 if(has('A0EJ')&&!(t.cool.A0EJ>g.time)){
  const rank=Math.max(1,Math.min(6,Math.floor(str/30)))
  summon(g,t,A.A0EI['UnitID'+rank],Number(A.A0EI.Dur1))
  Object.assign(g.summons.at(-1),{lava:rank,generation:0,hits:0})
  t.cool.A0EJ=g.time+Number(A.A0EI.Cool1)
 }
 if(has('A0FV')&&!(t.cool.A0FV>g.time)){
  const rank=Math.min(5,Math.floor(int/100)+1)
  summon(g,t,['n04W','n04X','n04Y','n04V','n04U'][rank-1],6)
  around(g,t,+A.A0FW.Area1,v=>{
   v.stun=Math.max(v.stun||0,g.time+Number(A.A0FW.Dur1))
   damage(g,t,v,+A.A0FW['DataA'+rank],true)
  })
  burst(g,t,+A.A0FW.Area1,'#ff7633')
  t.cool.A0FV=g.time+Number(A.A0FW.Cool1)
 }
 if(has('A0D5')&&!(t.cool.A0D5>g.time)){
  const rank=Math.max(1,Math.min(10,Math.floor(agi/35)))
  const a=A.A0D3
  for(const v of g.towers)if(distance(t,v)<=A.A0D9.Area1**2){
   v.berserk=g.time+Number(A.A0D9.Dur1);v.berserkPower=+A.A0D9['DataD'+rank]
  }
  around(g,t,+a.Area1,v=>{
   v.clap=g.time+Number(a.Dur1);v.clapSlow=+a['DataC'+rank]
   damage(g,t,v,+a['DataA'+rank],true)
  })
  t.cool.A0D5=g.time+Number(a.Cool1)
  burst(g,t,+a.Area1,'#ffa465')
 }
 if(has('A0D6')&&!(t.cool.A0D6>g.time)){
  const rank=Math.max(1,Math.min(10,Math.floor(str/20)))
  for(const v of g.towers)if(distance(t,v)<=A.A0D4.Area1**2){
   v.holy=g.time+Number(A.A0D4.Dur1);v.holyPower=+A.A0D4['DataA'+rank]
  }
  around(g,t,+A.A0DA.Area1,v=>{
   v.holyStun=g.time+Number(A.A0DA.Dur1)
   v.stun=Math.max(v.stun||0,v.holyStun)
  })
  t.cool.A0D6=g.time+Number(A.A0DA.Cool1)
  burst(g,t,+A.A0DA.Area1,'#fcf899')
 }
 if(has('A0D7')){
  const at={x:e.x,y:e.y},pure=e.holyStun>g.time
  g.events.push({at:g.time+.2,fn:()=>{
   splash(at,350,agi*30,pure||'pierce')
   splash(at,150,int*70,pure||'chaos')
  }})
 }
 // BOM/BOO arm a shared shot on each timer tick. BOJ consumes it on attack.
 const period=g.players[t.owner].petBoost===4?1:2
 const tick=Math.floor(g.time/period)*period
 if(has('A0DD')&&tick>(g.lastSniperTick||0)){
  const target=g.mobs.find(v=>v.hp>0&&distance(t,v)<=A.A0E7.Rng1**2)
  if(target){
   const rank=Math.min(10,Math.max(1,Math.floor(int/25)))
   target.stun=Math.max(target.stun||0,g.time+Number(A.A0E7.Dur1))
   damage(g,t,target,+A.A0E7['DataA'+rank],true)
   g.lastSniperTick=tick;t.cool.A0DD=tick+period
  }
 }
 if(has('A0FJ')&&g.time>=(t.nextClone??8)&&g.summons.filter(s=>s.source===t&&s.k==='n04N').length<2){
  const angle=Math.random()*Math.PI*2
  summon(g,t,'n04N',5,{x:t.x+256*Math.cos(angle),y:t.y+256*Math.sin(angle)})
  t.nextClone=(t.nextClone??8)+4
 }
 if(has('A0HV')){
  for(const [chance,r,d,type] of [[15,120,str*960,'pierce'],[30,240,agi*300,'magic'],[60,360,int*120,'chaos']]){
   if(Math.random()*100<chance*(int>=400?.33:1))splash(e,r,d,int>=400||type)
  }
 }
 if(has('A0I5')&&pick(100)<5)raw*=50
 if(heroForm(t.k)==='H03I'){
  const ranged=has('A0UC')
  const spawnShadow=(target,life)=>{
   const s=summon(g,t,ranged&&pick(2)===0?'n08Y':'n055',life,target)
   if(!s)return
   s.crit=has('A0H1')?(maxed('h03J')?3:2):0
   s.bash=has('A0H4')?(maxed('h03O')?1.5:1):0
  }
  if(has('A0H5')&&!(t.cool.A0H5>g.time)){
   const targets=g.mobs.filter(v=>v.hp>0&&distance(t,v)<=1000**2)
   if(targets.length){
    spawnShadow(targets[pick(targets.length)],16)
    t.cool.A0H5=g.time+Number(A.A0H3.Cool1)
   }
  }
  const chance=Number(has('A0H1'))+Number(has('A0H4'))+2*Number(has('A0H5'))
  const limit=6+Number(ranged)+(has('A0H2')&&g.towers.some(v=>v.owner===t.owner&&v.k==='h003'&&v.ready<=g.time)?2:0)
  if(chance&&pick(25)<chance&&g.summons.filter(v=>v.source===t&&v.until>g.time&&['n055','n08Y'].includes(v.k)).length<limit)spawnShadow(e,8)
 }
 if(has('A0H1')){
  raw+=Math.floor(str/50)*600
  if(pick(100)<25)raw*=maxed('h03J')?5:4
 }
 if(has('A0H4')&&pick(100)<15)e.stun=g.time+(maxed('h03O')?1.5:1)
 if(has('A0G7')&&pick(100)<20)raw*=40
 if(has('A0JT')){e.stun=g.time+8;damage(g,t,e,str*480,true)}
 if(has('A0SK'))e.stun=Math.max(e.stun,g.time+.2)
 if(has('A0WF'))giantStomp(g,t,t)
 if(heroForm(t.k)==='H05K')raw=criticalAttack(g,t,e,raw)
 if(has('A0BM')){
  const factor=[5,10,20,40,80,160][[50,130,210,290,370,Infinity].findIndex(a=>agi<a)]
  splash(e,250,str*factor,'pierce')
 }
 if(has('A0QJ'))multi(3)
 if(has('A0KG'))multi(Infinity)
 if(has('A0IK'))multi(+A.A0IF['DataC'+t.levels.A0IK])
 if(has('A0IN')){
  const at={x:e.x,y:e.y},power=int*(int>=3000?5:2.5)
  g.events.push({at:g.time+.3,fn:()=>around(g,at,50,v=>damage(g,t,v,power,true))})
 }
 if(has('A0IY')){
  const power=agi*((agi>=3000?8:4)+t.levels.A0IY)
  g.events.push({at:g.time+.3,fn:()=>around(g,t,400,v=>damage(g,t,v,power,'pierce'))})
 }
 if(has('A061')&&pick(10)===0){
  const id=['nass','n04R','n04Q','n04P','n04S'][Math.min(4,Math.floor(int/80))]
  summon(g,t,id,3,e)
 }
 if(has('A062')&&!(t.cool.A062>g.time)){
  const rank=Math.min(8,Math.max(1,Math.floor(agi/30)))
  summon(g,t,'nbrg',5)
  g.summons.at(-1).rank=Math.min(10,Math.max(1,Math.floor(int/32)))
  t.cool.A062=g.time+Number(A.A068['Cool'+rank])
 }
 if(has('A063')){
  const rank=Math.min(10,Math.max(1,Math.floor(agi/30)))
  if(e.windLock>g.time)around(g,e,600,v=>damage(g,t,v,int*65,'chaos'))
  windLockCast(g,t,e,rank,1+pick(100))
 }
 if(has('A0F9')&&g.time>=4&&!(t.cool.A0F9>g.time)){
  const id=['n04K','n04O','n04L','n04M','n04J','n04I'][Math.min(5,Math.floor(str/40))]
  summon(g,t,id,1.2)
  t.cool.A0F9=g.time+4
 }
 if(has('A0UE')&&!(t.cool.A0UE>g.time)){
  let left=16
  around(g,t,range,x=>{if(left-->0)damage(g,t,x,2000,'hero')})
  t.cool.A0UE=g.time+4
 }
 if(heroForm(t.k)==='H05C'){
  let levels=0
  for(const [unit,rule] of Object.entries(D.thunder)){
   const cap=t.levels[rule.skill]||0
   levels+=cap
   if(!cap)continue
   const full=()=>g.summons.filter(s=>s.k===unit&&s.owner===t.owner&&s.until>g.time).length>=cap
   if(unit==='n065'?pick(100)<rule.chance&&!full():!full()&&pick(100)<rule.chance)summon(g,t,unit,rule.life,e)
  }
  if(has('A0JD')){
   const r=+A.A0JG['Area'+t.levels.A0JD]
   around(g,t,r,x=>{if(x!==e)damage(g,t,x,raw)})
  }
  // BRu checks R00L > 1 independently from the multishot ability.
  if(levels){
   const boosted=g.players[t.owner].R00L>1,at={x:e.x,y:e.y}
   const power=t.heroLevel*levels*(boosted?30:20)
   g.events.push({at:g.time+.3,fn:()=>around(g,at,boosted?1000:700,x=>damage(g,t,x,power,true))})
  }
 }
 return raw
}
