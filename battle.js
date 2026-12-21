const armorTypes=['small','medium','large','fort','normal','hero','divine','none']
function damage(g,t,e,raw,pure=false){
 if(e.hp<=0||!(raw>0))return
 const u=U[e.id]
 let defense=u.def-(e.horseArmorLoss||0)+(e.elite?Number(A[D.elite.armor].DataA1):0)+(e.eliteDefense||0)-(e.honor||0)*100
 const cut=e.blade>g.time?e.cut:0
 const aura=e.armorAura||0,frost=e.frostUntil>g.time?e.frostCut:0
 const debuff=aura&&frost?Math.min(aura,frost):aura||frost
 defense-=cut&&debuff?Math.min(cut,debuff):Math.max(cut,debuff)
 if(e.corrosion>g.time)defense-=e.loss
 defense-=Math.max(e.arrow>g.time?(e.arrowLoss||30):0,e.fear>g.time?e.fearLoss:0)
 defense-=e.dryadLoss||0
 if(e.hail>g.time)defense-=8
 if(e.ignoreArmor>g.time)defense=0
 const type=typeof pure==='string'?pure:t.k&&body(t.k).atk
 const factor=D.damage[type]?.[armorTypes.indexOf(u.armorType)]??1
 e.hp-=raw*(pure===true?1:factor*(defense<0?2-Math.pow(1-D.armor,-defense):1/(1+D.armor*defense)))
 if(e.hp>0)return
 if(e.spy){around(g,e,300,v=>v.stun=Math.max(v.stun,g.time+3));return}
 const p=g.players[t.owner]
 g.enemyDeath(e,t.owner)
 p.kills++;t.kills++;g.kills++
 if(e.elite||u.skills.some(k=>D.elite.auras.includes(k))){
  p.wood+=1+pick(3)
  const hero=t.source||t
  if(heroForm(hero.k)==='H07D'&&(t===hero||hero.tank?.gun===t)){
   hero.stats[0]+=3;hero.stats[hero.attribute||0]++
  }
 }
 if(D.thunder[t.k]&&t.source?.thunderKills)t.source.thunderKills[t.k]++
 registerEnemyDeath(g,e)
 if(g.scoreContext&&unitGate(g,'zi','DEATH',{
  'GetOwningPlayer(GetDyingUnit())':e.owner??11,'GetUnitTypeId(GetDyingUnit())':e.id
 }))g.score=pointValue(D.scoreOps.zi[0],{...g.scoreContext,Ds:g.score})
 if(['nsqt','nsqa','n09B'].includes(e.id))g.bossKills++
 p.gold+=u.bountyplus+die(u.bountydice,u.bountysides)
 p.wood+=u.lumberbountyplus+die(u.lumberbountydice,u.lumberbountysides)
 if(t.source?.pets&&unitGate(g,'BIe','DEATH',beastInputs(t.source,t)))t.source.mana=Math.min(body(t.source.k).manaN,t.source.mana+1)
 familyCredit(g,t)
 if(t.kind==='hero')gain(g,t)
 if(t.root==='n03I')elementKill(g,t,p)
 if(['h040','n00P','n05J'].includes(t.k))t.mana=Math.min(U[t.k].manaN+(t.manaBonus||0),t.mana+1)
 if(t.root==='h00Z')t.mana=Math.min(200,t.mana+1.5)
 if(t.root==='h01Y'&&!t.talent)t.mana++
 if(t.learned?.includes('A0F3')&&!t.learned.includes('A0GF')&&g.summons.filter(s=>s.source===t&&s.skeleton).length<(t.learned.includes('A0F6')?7:4)){
  const k=['n048','n04A','n04B','n047'][[240,160,80,0].findIndex(v=>t.stats[0]>=v)]
  summon(g,t,k,5,e,true)
 }
}
const waterUnits=['h04U','h04V','h04W','h04T','h04Y']
function blockShadow(k,x,y){
 return (k==='n055'||k==='n08Y')&&x>=-288&&x<=448&&y>=-288&&y<=288
}
function summon(g,t,k,life,at=t,skeleton=false){
 if(blockShadow(k,at.x,at.y))return
 g.summons.push({k,x:at.x,y:at.y,owner:t.owner,kind:'summon',cd:g.time,source:t,until:g.time+life,skeleton,kills:0})
 return g.summons.at(-1)
}
function elementalAttack(g,s){
 const k=s.k
 if(k==='h038'){
  const a=A.A0G8
  around(g,s,+a.Area1,v=>damage(g,s,v,+a['DataA'+s.rank],true))
  s.cd=g.time+Number(a.DataB1)
  return true
 }
 if(k==='n050'){
  // BPt checks Kx at creation. Bfl also upgrades an existing n050.
  const rank=g.players[s.owner].petBoost===9?2:1
  const a=A.A0GC,seen=new Set()
  let from=s
  for(let i=0;i<+a['DataB'+rank];i++){
   const v=g.mobs.find(v=>v.hp>0&&!seen.has(v)&&distance(from,v)<=(i?a['Area'+rank]:U[k].rangeN1)**2)
   if(!v)break
   seen.add(v)
   damage(g,s,v,+a["DataA"+rank],true)
   g.shots.push({from,x:v.x,y:v.y,until:g.time+.12})
   from=v
  }
  if(seen.size)s.cd=g.time+U[k].cool1
  return true
 }
 if(k!=='h036'&&k!=='n04Z'&&k!=='h04X')return false
 const targets=g.mobs.filter(v=>v.hp>0&&distance(s,v)<=U[k].rangeN1**2)
 if(!targets.length)return true
 const e=targets[pick(targets.length)],at={x:e.x,y:e.y}
 const [str,agi]=s.source.stats
 const hail=k==='h036',fire=k==='h04X'
 const stat=hail?str:agi
 const factors=fire?[10,30,60,120,250,420]:hail?[10,40,80,160,60]:[15,60,120,240,90]
 const power=stat*factors[Math.min(factors.length-1,Math.floor(stat/100))]
 const radius=fire?200:hail?150:300
 const type=fire?'pierce':stat>=400?true:hail?'normal':'chaos'
 g.events.push({at:g.time+((hail||fire) ? .3 : .1),fn:()=>{
  if(hail&&(!(e.corrosion>g.time)||e.loss<=+A.A0G5.DataB1)){
   e.corrosion=g.time+Number(A.A0G5.Dur1);e.loss=+A.A0G5.DataB1
  }
  around(g,at,radius,v=>{
   if(!fire&&!hail){v.novaUntil=g.time+Number(A.A0FY.Dur1)}
   damage(g,s,v,power,type)
  })
  burst(g,at,radius,fire?'#ff9050':'#9feafe')
 }})
 s.cd=g.time+U[k].cool1
 return true
}
function attackSummons(g){
 for(const s of g.summons)if(s.until<=g.time&&['n05F','n05E'].includes(s.k)&&g.towers.includes(s.source))swordSpirit(g,s,true)
 for(const s of g.summons)if(s.k==='h077'&&s.until<=g.time&&g.towers.includes(s.source))bugDeath(g,s)
 g.summons=g.summons.filter(s=>s.until>g.time&&g.towers.includes(s.source))
 for(const s of g.summons){

  if(s.chess==='A08K'&&!(s.missile>g.time)){
   const missile=U[s.k].skills.map(k=>A[k]).find(a=>a?.code==='Apxf')
   const target=g.mobs.find(v=>v.hp>0&&distance(s,v)<=missile.Area1**2)
   if(target){
    damage(g,s,target,+missile.DataA1,true)
    s.missile=g.time+Number(missile.Cool1)
    g.shots.push({from:s,x:target.x,y:target.y,until:g.time+.15})
   }
  }
  if(s.trapSpell){
   const a=s.trapSpell
   if(s.armedAt<=g.time&&g.mobs.some(v=>v.hp>0&&distance(s,v)<=a.DataB1**2)){
    around(g,s,+a.DataC1,v=>v.stun=Math.max(v.stun||0,g.time+Number(a.DataD1)))
    s.until=g.time
   }
   continue
  }
  if(s.k==='n07E')continue
  if(s.cast==='A0J8'){pandaStomp(g,s,s.cast,s.rank);continue}
  if(s.cast==='A0J7'||s.cast==='A0I9')continue
  if(g.time<s.cd)continue
  if(s.k==='o00D'){cloudTick(g,s);continue}
  if(s.k==='u00D'){meteorTick(g,s);continue}
  if(s.k==='n08B'||s.k==='n08I'){trapHit(g,s);continue}
  if(s.k==='n07D'){spiritTick(g,s);continue}
  if(s.k==='n07B'){treeSpirit(g,s);continue}
  if(s.k==='nbds'){treeWisp(g,s);continue}
  if(s.seal){sealAttack(g,s);continue}
  if(bugTick(g,s))continue
  if(['nass','n04R','n04Q','n04P','n04S'].includes(s.k)){
   const burn=U[s.k].skills.map(k=>A[k]).find(a=>a?.code==='Apig')
   around(g,s,+burn.Area1,v=>damage(g,s,v,+burn.DataA1,true))
   s.cd=g.time+Number(burn.Dur1)
   continue
  }
  if(U[s.k].weapon==='mbounce'){
   const u=U[s.k],seen=new Set()
   const fish=heroForm(s.source.k)==='H03M',bird=heroForm(s.source.k)==='H05O'
   const bonus=fish?200*Math.min(50,Math.max(0,Math.floor(s.source.stats[2]/20)-2)):bird?birdDamage(s):0
   const rate=fish?.15*Math.min(50,Math.floor(s.source.stats[1]/10)):bird&&s.source.learned.includes('A0SE')?.4:0
   let from=s
   for(let i=0;i<u.targCount1;i++){
    const e=g.mobs.find(v=>v.hp>0&&!seen.has(v)&&distance(v,from)<=(i?u.Farea1:u.rangeN1)**2)
    if(!e)break
    seen.add(e)
    g.shots.push({from,x:e.x,y:e.y,until:g.time+.15})
    damage(g,s,e,bonus+u.dmgplus1+die(u.dice1,u.sides1))
    from=e
   }
   if(seen.size)s.cd=g.time+u.cool1/(1+rate)
   continue
  }
  if(s.k==='n05F'||s.k==='n05E'){swordSpirit(g,s,false);continue}
  if(elementalAttack(g,s))continue
  if(s.chess==='A08J'){
   const target=g.mobs.find(v=>v.hp>0&&distance(s,v)<=700**2)
   if(!target)continue
   const len=Math.sqrt(distance(s,target))||1
   const dx=len===1&&target.x===s.x&&target.y===s.y?1:(target.x-s.x)/len,dy=(target.y-s.y)/len
   for(const v of g.mobs){
    const x=v.x-s.x,y=v.y-s.y,d=x*dx+y*dy
    if(d>=0&&d<=800&&Math.abs(x*dy-y*dx)<=125)damage(g,s,v,+A.A097['DataA'+s.rank],true)
   }
   g.shots.push({from:s,x:s.x+dx*800,y:s.y+dy*800,until:g.time+.18})
   s.cd=g.time+.3
   continue
  }
  if(s.chess==='A08M'||s.k==='n03P'||s.cast==='A0JA'){
   const a=s.cast==='A0JA'?A.A0JA:s.k==='n03P'?A.A0E8:A.ANst,rank=s.rank
   const radius=+a.Area1
   for(let i=0;i<+(a['DataA'+rank]||a.DataA4);i++){
    const u=pick(radius*2+1)-radius,v=pick(radius*2+1)-radius
    const angle=s.angle||0
    const x=s.x+u*Math.cos(angle)-v*Math.sin(angle),y=s.y+u*Math.sin(angle)+v*Math.cos(angle)
    const victim=g.mobs.find(v=>v.hp>0&&distance(v,{x,y})<=(a['DataB'+rank]||a.DataB4)**2)
    if(victim){
     around(g,victim,+a.DataD1,v=>damage(g,s,v,+a['DataC'+rank],s.cast==='A0JA'?'magic':true))
     burst(g,victim,+a.DataD1,'#ffc890')
    }
   }
   s.cd=g.time+Number(a.DataE1)
   continue
  }
  const u=U[s.k],multi=u.skills.map(k=>A[k]).find(a=>a?.code==='Aroc')
  if(s.k==='n02I'){
   let from=s
   const hit=new Set()
   const count=+(A.A0BI['DataB'+s.rank]||A.A0BI.DataB4)
   for(let i=0;i<count;i++){
    const target=g.mobs.find(x=>x.hp>0&&!hit.has(x)&&distance(x,from)<=(i?700:u.rangeN1)**2)
    if(!target)break
    hit.add(target)
    g.shots.push({from,x:target.x,y:target.y,until:g.time+.1})
    damage(g,s,target,+A.A0BI['DataA'+s.rank],true)
    from=target
   }
   if(hit.size)s.cd=g.time+u.cool1
   continue
  }
  let count=waterUnits.includes(s.k)?4:1+Number(multi?.DataC1||0)
  if(s.chess==='A08L')count=3
  if(s.k==='n02K')count=4
  for(const e of g.mobs){
   if(e.hp<=0||distance(e,s)>(s.chess==='A08K'?600:u.rangeN1)**2)continue
   if(s.k==='n06H')dryadHit(g,s,e)
   if(s.k==='n054'&&s.source.k==='h03C')pandaBreath(g,s,e)
   let raw=u.dmgplus1+die(u.dice1,u.sides1)
   if(s.skill&&s.source.pets?.includes(s))raw=petAttack(g,s,e,raw)
   if(s.wolfRank&&pick(100)<+A.A0KY['DataA'+s.wolfRank])raw*=+A.A0KY['DataB'+s.wolfRank]
   if(s.k==='n00F'||s.k==='n06J')raw+=birdDamage(s)
   if(s.source.levels.A0WF&&['n09C','n09E'].includes(s.k))giantStomp(g,s.source,s)
   if(D.thunder[s.k]){
    const rule=D.thunder[s.k],stats=s.source.stats
    const index=rule.checks.findIndex(([i,min])=>stats[i]>=min)
    const power=stats[rule.attr]*rule.scale.at(index)
    const bonus=(s.source.thunderKills?.[s.k]||0)*50
    const at={x:e.x,y:e.y}
    if(s.k==='n063'&&(!(e.corrosion>g.time)||e.loss<=+A.A0JM.DataB1)){
     e.corrosion=g.time+Number(A.A0JM.Dur1);e.loss=+A.A0JM.DataB1
    }
    if(s.k==='n064'&&pick(100)<+A.A0JL.DataA1)e.stun=Math.max(e.stun||0,g.time+Number(A.A0JL.Dur1))
    g.events.push({at:g.time+rule.delay,fn:()=>{
     around(g,at,rule.radius,v=>{damage(g,s,v,power,rule.kind);if(bonus)damage(g,s,v,bonus,true)})
     burst(g,at,rule.radius,'#adafff')
    }})
   }
   if(s.k==='nbrg')raw*=1+Number(A.A067['DataA'+s.rank]||0)
   if(s.chess==='A08G'){
    const debuff=u.skills.map(k=>A[k]).find(a=>a?.code==='AIcb')
    if(debuff&&(!(e.corrosion>g.time)||e.loss<=+debuff.DataB1)){
     e.corrosion=g.time+Number(debuff.Dur1);e.loss=+debuff.DataB1
    }
   }
   if(s.chess==='A08L')raw*=1+(s.source.atk||0)
   if(s.k==='n046'){
    const level=Math.max(1,Math.min(10,Math.floor(s.source.stats[1]/25)))
    raw+=Number(A.A0FC['DataA'+level]||0)
    e.corrosion=g.time+Number(A.A0FC.Dur1);e.loss=Number(A.A0FC['DataB'+level]||0)
   }
   if(s.k==='n055'||s.k==='n08Y'){
    const [str,agi,int]=s.source.stats
    const melee=s.k==='n055',radius=melee?60:120
    if(s.crit){
     raw+=Math.floor(str/50)*600
     if(pick(100)<25)raw*=s.crit
    }
    if(s.bash&&pick(100)<15)e.stun=Math.max(e.stun||0,g.time+s.bash)
    const magic=s.source.learned.includes('A0H2')
    if(melee||magic){
     const at={x:e.x,y:e.y}
     g.events.push({at:g.time+(melee?.1:.15),fn:()=>around(g,at,radius,v=>damage(g,s,v,int*(g.players[s.owner].petBoost===8?3:1.5),true))})
    }
    damage(g,s,e,raw)
    s.cd=g.time+u.cool1/(1+(s.bash?Math.floor(agi/20)*.25:0))
    break
   }
   if(s.k==='n04N'){
    const [str,agi,int]=s.source.stats
    damage(g,s,e,(str+agi)*[1,3,9,36,72][Math.min(4,Math.floor(int/50))],true)
   }
   if(s.k==='n04T'){
    const at={x:e.x,y:e.y},power=s.source.stats[0]*35
    g.events.push({at:g.time+.1,fn:()=>{
     around(g,at,150,v=>damage(g,s,v,power,'hero'))
     burst(g,at,150,'#cdb2ff')
    }})
    s.hits=(s.hits||0)+1
    if(s.hits>=10)s.until=g.time
   }else {
    if(s.k==='n09D'){e.corrosion=g.time+Number(A.A0WO.Dur1);e.loss=+A.A0WO.DataB1}
    if(D.credit.h03C.includes(s.k))raw+=(g.players[s.owner].pandaTech||0)*360
    if(s.source.k==='n05Q'&&u.weapon==='msplash'&&u.Farea1)
     around(g,e,u.Farea1,v=>damage(g,s,v,raw))
    else damage(g,s,e,s.power??raw)
   }
   s.cd=g.time+(s.interval??u.cool1)/(D.credit.h03C.includes(s.k)?1+(g.players[s.owner].pandaTech||0)*.3:s.k==='n09D'?1+giantSpeed(s.source):s.source.learned?.includes('A0SE')?1.4:s.chess==='A08L'?1+(s.source.haste||0):1)
   if(s.lava&&++s.hits>=Number(A.A0EI['DataC'+s.lava])&&s.generation<+A.A0EI.DataF1){
    s.until=g.time
    for(const dir of [-1,1]){
     summon(g,s.source,s.k,+A.A0EI.DataE1,{x:s.x+dir*32,y:s.y})
     Object.assign(g.summons.at(-1),{lava:s.lava,generation:s.generation+1,hits:0,cd:g.time+u.cool1})
    }
    break
   }
   if(!--count)break
  }
 }
}
function refreshAuras(g){
 const allies=[],foes=[]
 for(const t of g.towers){
  if(t.ready>g.time)continue
  if(t.levels.A0IY)allies.push({t,r:A.A0J0.Area1**2,shield:+A.A0J0['DataA'+t.levels.A0IY]})
  if(t.wildUntil>g.time)allies.push({t,r:120**2,wild:1})
  if(t.packUntil>g.time)allies.push({t,r:120**2,pack:+A.A0L1.DataD1})
  if(t.root==='h08M'){
   allies.push({t,r:500**2,boost:.06});foes.push({t,r:500**2,bonus:.06})
   continue
  }
  if(t.kind==='aura')for(const k of U[t.k].skills){
   const a=A[k];if(!a?.Area1)continue
   const zone={t,r:Number(a.Area1)**2}
   if(a.code==='AEar')allies.push({...zone,atk:+a.DataA1})
   if(a.code==='AOae'&&+a.DataB1>0)allies.push({...zone,speed:+a.DataB1})
   if(a.code==='AOae'&&+a.DataA1<0)foes.push({...zone,slow:-a.DataA1})
   if(a.code==='AHad'&&+a.DataA1<0)foes.push({...zone,cut:-a.DataA1})
  }
  if(t.learned.includes('A0D2')){
   const rank=Math.min(10,Math.max(1,Math.floor(t.stats[1]/25)))
   foes.push({t,r:A.A0D1['Area'+rank]**2,water:-A.A0D1['DataA'+rank]})
  }
  if(t.levels.A0RT)foes.push({t,r:1000**2,rush:+A.A0S1['DataA'+t.levels.A0RT]})
  if(t.learned.includes('A0JS'))foes.push({t,r:800**2,extra:.5})
  if(t.modeKeys[t.mode]==='A037')foes.push({t,r:600**2,slow:.05})
 }
 for(const s of g.summons)for(const id of U[s.k].skills){
  const a=A[id]
  if(a?.code==='AEar')allies.push({t:s,r:Number(a.Area1)**2,atk:+a.DataA1})
  if(a?.code==='AOae'&&+a.DataB1>0)allies.push({t:s,r:Number(a.Area1)**2,speed:+a.DataB1})
 }
 for(const t of g.towers){
  t.weakness=t.speedLoss=0
  t.shield=t.packSpeed=t.wild=t.haste=t.atk=t.honor=0
  for(const a of allies)if(distance(t,a.t)<=a.r){
   if(a.t!==t&&a.pack)t.packSpeed=a.pack
   if(a.shield)t.shield=Math.max(a.shield,t.shield)
   if(a.wild)t.wild=a.wild
   t.honor=Math.max(t.honor,a.boost||0);t.haste=Math.max(t.haste,a.speed||0);t.atk=Math.max(t.atk,a.atk||0)
  }
 }
 for(const s of g.summons)for(const id of U[s.k].skills){
  const a=A[id]
  if(id==='A0SM')foes.push({t:s,r:Number(a.Area1)**2,rush:+a.DataA1})
  if(id==='A0UN')foes.push({t:s,r:Number(a.Area1)**2,extra:-a.DataA1})
  if(a?.code==='AOae'||s.k==='h038'&&id==='A0GB')foes.push({t:s,r:Number(a.Area1)**2,slow:-a.DataA1})
  if(a?.code==='AHad')foes.push({t:s,r:Number(a.Area1)**2,cut:-a.DataA1})
 }
 g.zones=g.zones.filter(zone=>zone.until>g.time)
 for(const zone of g.zones)foes.push({t:zone,r:(zone.radius||200)**2,slow:zone.slow})
 for(const e of g.mobs){
  e.eliteDefense=e.eliteRegen=e.eliteRush=0
  e.rush=e.waterSlow=e.armorAura=e.slow=e.extra=e.honor=0
  for(const a of foes)if(distance(e,a.t)<=a.r){
   e.rush=Math.max(e.rush,a.rush||0)
   e.waterSlow=Math.max(e.waterSlow,a.water||0)
   e.honor=Math.max(e.honor,a.bonus||0);e.extra=Math.max(e.extra,a.extra||0);e.slow=Math.max(e.slow,a.slow||0);e.armorAura=Math.max(e.armorAura,a.cut||0)
  }
 }
 for(const source of g.mobs){
  if(!source.elite||source.hp<=0)continue
  const a=A[source.elite],rank=source.eliteRank,r=a['Area'+rank]**2
  if(source.elite==='A040'||source.elite==='A042'){
   for(const t of g.towers)if(distance(t,source)<=r){
    if(source.elite==='A040')t.speedLoss=Math.max(t.speedLoss,-a['DataB'+rank])
    else t.weakness=Math.max(t.weakness,-a['DataA'+rank])
   }
  }else for(const e of g.mobs)if(distance(e,source)<=r){
   if(source.elite==='A041')e.eliteDefense=Math.max(e.eliteDefense,+a['DataA'+rank])
   if(source.elite==='A044')e.eliteRush=Math.max(e.eliteRush,+a['DataA'+rank])
   if(source.elite==='A043')e.eliteRegen=Math.max(e.eliteRegen,+a['DataB'+rank])
  }
 }
}
function battle(g,dt){
 moveBeetles(g,dt);moveCompanions(g,dt)
 g.shots=g.shots.filter(s=>s.until>g.time)
 g.effects=g.effects.filter(s=>s.until>g.time)
 for(let i=g.events.length-1;i>=0;i--)if(g.events[i].at<=g.time)g.events.splice(i,1)[0].fn()
 if(!g.auraTick||g.time>=g.auraTick){refreshAuras(g);g.auraTick=g.time+.2}
 for(const e of g.mobs){
  if(e.id==='Udea')g.checkBossEntry(e)
  if(e.eliteRegen&&e.hp>0&&e.hp<e.max)e.hp=Math.min(e.max,e.hp+e.max*e.eliteRegen*dt)
  if(e.burns)for(const [t,b] of e.burns){
   if(b.until<=g.time){e.burns.delete(t);continue}
   if(b.next<=g.time){b.next+=b.interval||1;damage(g,t,e,b.power,true)}
  }
  if(e.hp<=0||e.windLock>g.time||e.stun>g.time)continue
  const slow=-(e.eliteRush||0)-(e.lightRush>g.time?+A.A0KB.DataC1:0)-(e.rush||0)+(e.witchRush>g.time?-Number(A.A0KC.DataC1):0)+(e.novaUntil>g.time?.3:0)+(e.clap>g.time?e.clapSlow:0)+(e.waterSlow||0)+(e.shocked>g.time?1:0)+(e.honor||0)+(e.banish>g.time?-(e.banishPower??.5):0)+(e.extra||0)+Math.max(e.slow||0,e.ice>g.time?e.chill:0)
  const dx=e.tx-e.x,dy=e.ty-e.y,d=Math.hypot(dx,dy),step=Math.max(D.minSpeed,Math.min(D.maxSpeed,U[e.id].spd*(1-slow)))*dt
  const [left,bottom,right,top]=D.rects[e.next]
  e.currentSpeed=step/dt
  if(d<=step){e.x=e.tx;e.y=e.ty}
  else{e.x+=dx*step/d;e.y+=dy*step/d}
  if(e.x>=left&&e.x<=right&&e.y>=bottom&&e.y<=top)turn(e,e.next)
 }
 for(const t of g.towers){
  if(t.ready>g.time)continue
  if(!t.qualificationChecked&&(t.k==='n06N'||t.k==='n02F'&&unitGate(g,'BEh','CONSTRUCT_FINISH','GetUnitTypeId(GetConstructedStructure())',t.k))){
   t.qualificationChecked=true
   const p=g.players[t.owner]
   if((p.sponsor>=(t.k==="n06N"?2200:1500)||p.IU>=1)&&(p.Kk??0)===0){
    t.k=t.k==='n06N'?'n06T':'n07H'
    prepareTower(t,body(t.k))
    prepareSpecialTower(t,p)
   }
  }
  const tree=t.tree||(heroForm(t.k)==='H05Q'?t:null)
  if(tree===t)treeTick(g,t)
  if(!tree&&t.kind!=='hero')supportTick(g,t)
  if(t.k==='h05L')dryadFinish(g,t)
  if(t.k==='h03C')pandaOrders(g,t,dt)
  if(t.k==='h039')pandaTick(g,t)
  if(t.k==='h03C'||t.k==='h03D'){
   const phase=Math.floor((g.time+1e-7)/timerPeriod(g,'BDi'))
   if(phase>(t.pandaTimer||0)){t.pandaTimer=phase;pandaTick(g,t)}
  }
  if(t.pets)beastTick(g,t,dt)
  if(t.soul)soulTick(g,t)
  talentTick(g,t,dt)
  if(t.tank)tankTick(g,t)
  if(t.elf)elfTick(g,t)
  if(t.giant)giantTick(g,t)
  if(t.hiddenUntil>g.time)continue
  const giant=t.twin||(t.giant?t:null)
  if(t.kobTime!=null)kobTick(g,t)
  if(heroForm(t.k)==='H092')hawkTick(g,t)
  if(t.cd>g.time)continue
  const v=body(t.k)
  if(!v.cool1||!v.rangeN1||!Number(v.enabled))continue
  const e=g.mobs.find(x=>x.hp>0&&distance(t,x)<=v.rangeN1**2)
  if(!e)continue
  const timed=k=>t[k]>g.time?t[k+'Power']:0
  if((t.k==='h03C'||t.k==='h03D')&&unitGate(g,'BBd','ATTACKED','GetUnitTypeId(GetAttacker())',t.k))pandaTick(g,t)
  if(t.pets)beastAttack(g,t,e)
  if(unitGate(g,'BBF','ATTACKED','GetUnitTypeId(GetAttacker())',t.k))schoolCast(g,t)
  if(unitGate(g,'BBI','ATTACKED','GetUnitTypeId(GetAttacker())',t.k))schoolAttack(t)
  const family=D.credit.h03C.includes(t.k)?g.players[t.owner].pandaTech||0:0
  const speed=1+family*.3-(t.speedLoss||0)+(tree?treeSpeed(tree):0)+(t.elf?.extra||0)*.1+(t.learned.includes('A0SE')?.4:0)+(t.learned.includes('A0H4')?Math.floor(t.stats[1]/20)*.25:0)+(t.honor||0)+Math.max(timed('blood'),timed('surge'))+Math.max(timed('fire'),timed('berserk'),t.rapid>g.time?(t.rapidPower||.6):0,t.packSpeed||0)+(t.learned.includes("A0LI")?.8:0)+(t.learned.includes("A0KD")?.6:0)+(giant?giantSpeed(giant):0)+(t.talentSpeed||0)+(t.iceTeam||0)+(t.talent&&t.k==='h00R'?.8:0)+(t.haste||0)+(t.stats?t.stats[1]*D.agiSpeed:0)-(t.root==='h02S'&&t.talent?.8:0)
  t.cd=g.time+v.cool1/Math.max(.2,speed)
  const stat=t.stats?t.stats[0]*D.strDamage:v.bonus
  const atk=(v.dmgplus1+family*360+(giant?.giant?giantBonus(giant):0)+(tree?treeDamage(tree):0)+(t.elf?.extra||0)*500+(t.tank?.bonus||0)+die(v.dice1,v.sides1)+stat)*(1-(t.weakness||0)+(t.honor||0)+(t.atk||0)+(t.wild||0)+(t.shield||0)+Math.max(timed('roar'),timed('holy'))+Math.max(timed('divine'),t.rage>g.time?(t.ragePower||2):0))
  if(tree)treeAttack(g,tree)
  if(t.twin?.levels.A0WF)giantStomp(g,t.twin,t)
  t.attacks++
  g.enemyEvent("attack",e,t.owner)
  g.shots.push({from:t,x:e.x,y:e.y,until:g.time+.13})
  damage(g,t,e,onAttack(g,t,e,atk),t.talent&&t.k==='n03X')
 }
 attackSummons(g)
 g.mobs=g.mobs.filter(e=>e.hp>0)
}
function orderWorker(g,p,key,point){
 if(g.done)return false
 const b=p.worker,a=A[key]
 if(!a||b[key]>g.time)return false
 if(key==='A00D'){
  if(Math.abs(point.x)>6144||Math.abs(point.y)>6144)return false
  b.x=point.x;b.y=point.y;b.queue=b.queue.filter(q=>q.t);burst(g,b,150,'#80bfff')
 }else if(key==='A03W'){
  around(g,b,900,e=>e.stun=g.time+3);burst(g,b,900,'#a8ddff')
 }else if(key==='A04W'){
  const e=g.mobs.filter(e=>e.hp>0&&!e.boss&&distance(b,e)<=800**2&&distance(point,e)<128**2).sort((a,b)=>distance(point,a)-distance(point,b))[0]
  if(!e)return false
  damage(g,{owner:p.id,kills:0,kind:'worker'},e,e.hp,true);burst(g,e,140,'#fd8599')
 }else return false
 b[key]=g.time+Number(a.Cool1||0);return true
}
