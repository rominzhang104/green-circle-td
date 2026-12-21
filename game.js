function baseField(table,id,field){
 const grid=D.slk[table]
 const col=grid[0].indexOf('"'+field+'"')
 const row=grid.find(v=>v[0]==='"'+id+'"')
 if(!row||col<0)throw Error('Missing base field '+table+' '+id+' '+field)
 const value=row[col]
 return value===null?null:value.startsWith('"')?value.slice(1,-1):Number(value)
}
const workerSpeed=baseField('Units\\UnitBalance.slk','u001','spd')
if(workerSpeed!==D.workerSpeed)throw Error('Worker speed mismatch')
const U=D.units, mask=atob(D.mask),pick=n=>Math.floor(Math.random()*n)
const die=(n,d)=>{let sum=0;for(let i=0;i<n;i++)sum+=1+pick(d);return sum}
const center=k=>{let [x,y,X,Y]=D.rects[k];return [(x+X)/2,(y+Y)/2]}
const body=k=>U[D.transform[k]||k]
// war3map.j uT..wF. Keep movement state across inner/outer crossings.
function turn(e,key,coin){
 if(e.owner!=null&&e.owner!==11)return
 if(D.spawn.includes(key))e.entryAbility='Aeth'
 const [targets,states,checks]=D.routes[key]
 let index=0
 if(targets.length===1){if(states.length)e.state='Cv'}
 else if(targets.length===2){
  if(states.length&&e.state==='Cv')e.state=states[coin??(pick(100)>=50?0:1)]
  else if(states.length&&checks.length===1)return
  index=e.state===checks.at(-1)?0:1
  if(checks.length===1&&states.length)index=states.indexOf(e.state)
 }else{
  const row=checks.slice(0,3).indexOf(e.state)
  if(row>=0)e.state=states[row*2+(coin??(pick(100)>=50?0:1))]
  index=checks.slice(3).indexOf(e.state)
 }
 if(index<0)return
 e.next=targets[index]
 ;[e.tx,e.ty]=center(e.next)
}
function can(x,y){
 if(Math.abs(x)>6080||Math.abs(y)>6080)return false
 for(let i=-2;i<2;i++)for(let j=-2;j<2;j++)
  if(mask.charCodeAt((192+y/32+j)*384+192+x/32+i)!==64)return false
 return true
}
const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2
const choose=arr=>arr[pick(arr.length)]
const group=k=>Object.keys(D.groups).find(g=>D.groups[g].includes(k))||'hero'
function sample(pool,n){
 const a=pool.slice(),res=[]
 while(a.length&&res.length<n)res.push(a.splice(pick(a.length),1)[0])
 return res
}
function match({size=8,practice=false,entry=1}={}){
 const g={time:0,practice,entry:practice?entry:1,payday:5,wave:0,total:0,bossKills:0,kills:0,mobs:[],shots:[],done:false,perfect:0,score:0,endless:0,
  count:0,recount:1,check:.2,cap:size*40,towers:[],vars:{DC:0,HI:1+pick(4)},branch:pick(2)?'xH':'xK',note:'',events:[],effects:[],summons:[],zones:[]}
 Object.defineProperty(g,'triggers',{configurable:true,get(){const value=makeTriggers();Object.defineProperty(g,'triggers',{value});return value}})
 g.unique=new Set()
 g.roll=p=>{
  const q=D.pools
  const available=g.towers.some(t=>t.k==="n03C"&&t.owner===p.id&&t.ready<=g.time)?q.Hc:q.Hc.slice(0,17)
  p.choices=[choose(available),choose(q.Qf),choose(q.Hd),choose(q.He),choose(q.Hf),choose(q.Hh),choose(q.Hg),choose(q.H7),choose(q.H8)]
 }
 g.players=Array.from({length:size},(_,id)=>({
  id,team:mapConfig.slots[id].team,petBoost:0,main:null,gold:2000,wood:5,kills:0,merits:{},next:.15*id,
  choices:[],worker:{x:mapConfig.starts[mapConfig.slots[id].forced][0],y:mapConfig.starts[mapConfig.slots[id].forced][1],queue:[]}
 }))
 for(const p of g.players)g.roll(p)
 g.me=g.players[0]
 g.order=(key,point)=>orderWorker(g,g.me,key,point)
 // Direct selection is only available in practice. Values follow qa's LW table.
 g.previewPet=(t)=>{
  const boost={H033:9,H03I:8,Hpal:4,H05A:2}[heroForm(t.k)]
  if(!practice||g.done||!boost||t.owner!==g.me.id||!g.towers.includes(t))return false
  g.me.petBoost=g.me.petBoost===boost?0:boost
  return true
 }
 g.exchange=()=>{if(g.done||!g.wood)return false;g.me.wood--;g.me.gold+=300;return true}
 Object.defineProperties(g,{tower:{get:()=>g.me.main},gold:{get:()=>g.me.gold},wood:{get:()=>g.me.wood}})
 g.open=(x,y)=>can(x,y)&&!g.towers.some(t=>Math.abs(t.x-x)<128&&Math.abs(t.y-y)<128)
 g.allowed=(p,k)=>{
  if(k==='h09A')return !g.done&&heroForm(p.main?.k)==='H099'&&p.main.ready<=g.time&&p.gold>=U[k].goldcost&&!g.towers.some(v=>v.twin===p.main)
  if(k==='h06R'||k==='h06Y'){
   const t=p.main
   return !g.done&&t&&heroForm(t.k)==='H05Q'&&t.ready<=g.time&&p.gold>=U[k].goldcost&&
    k===(t.treeType||'h06R')&&g.towers.filter(v=>v.tree===t).length<t.learned.length
  }
  const u=U[k],kind=group(k)
  if(!u||g.done||g.unique.has(k)||(!practice&&!p.choices.includes(k)))return false
  if(kind==='hero'&&(!D.heroes.includes(k)||p.main))return false
  if(kind==='special'&&g.towers.some(t=>t.root===k))return false
  if(!practice&&g.towers.some(t=>t.root===k&&(['n01B','n029','n00L','n02A','n02S','n03V'].includes(k)||u.req.includes('hhou')||u.req.includes('h06O')||k==='h05I')))return false
  return p.gold>=u.goldcost&&p.wood>=u.lumbercost
 }
 g.build=(k,x,y,p=g.me)=>{
  if(x%64||y%64||!g.allowed(p,k)||!g.open(x,y))return false
  const tree=k==='h06R'||k==='h06Y'
  const actual=qualifiedForm(k,p)
  const u=U[k],v=body(actual),kind=tree?'tree':k==='h09A'?'twin':group(k)
  p.gold-=u.goldcost;p.wood-=u.lumbercost
  const t={k:actual,root:k,kind,x,y,owner:p.id,ready:Infinity,cd:0,level:1,paid:u.goldcost,kills:0,attacks:0,skills:{},mana:u.mana0,merit:p.merits[k]||0,mode:0,talent:false}
  prepareTower(t,v)
  prepareSpecialTower(t,p)
  if(k==='h03U')Object.assign(t.levels,{A00K:1,A07H:1,A08E:1},p.barrage)
  if(D.transform[k]==='H05O')t.flockTech=g.flockTech??={hx:1+pick(10),hz:pick(3)}
  if(tree)t.tree=p.main
  if(k==='h09A')t.twin=p.main
  if(D.transform[k]==='H09F')danceRoll(t,true)
  if(D.transform[k]==='H095')elfDraw(t)
  g.towers.push(t);p.worker.queue.push({x,y,t})
  if(kind==='hero')p.main=t
  return true
 }
 g.move=(x,y,append=false,p=g.me)=>{
  if(g.done||Math.abs(x)>6144||Math.abs(y)>6144)return
  if(!append){
   for(const q of p.worker.queue.slice())if(q.t)g.sell(q.t,p)
   p.worker.queue=[]
  }
  p.worker.queue.push({x,y})
 }
 g.sell=(t,p=g.me)=>{
  if(!t||t.owner!==p.id||g.done||!g.towers.includes(t)||t.root==='h05I'&&t.ready!==Infinity)return false
  p.worker.queue=p.worker.queue.filter(q=>q.t!==t)
  if(t.levels.A0B8&&t.ready<=g.time){
   p.horseLevels={...t.levels};p.horseMana=t.mana
  }
  if(t.k==='h03C'){p.pandaLevels={...t.levels};p.pandaMana=t.mana}
  for(const pet of t.pets||[])if(pet)p.wood+=(pet.rank-1)*14
  p.gold+=t.paid
  if(t.ready===Infinity)p.wood+=U[t.root].lumbercost
  if(t.meritKey==='A035')p.merits[t.root]=t.merit
  if(['A05G','A0L5'].includes(t.meritKey))p.wood+=t.meritSpent||0
  if(t.k==='h05L')g.summons=g.summons.filter(s=>s.source!==t||s.k!=='n06H')
  if(p.main===t)p.main=null
  g.towers.splice(g.towers.indexOf(t),1);return true
 }
 g.evolve=(t,p=g.me)=>{
  if(g.done||t?.k!=='n002'||t.ready>g.time||p.main||t.owner!==p.id||p.gold<11400)return false
  if(!['h037','h032','h03J','h03O'].every(root=>g.towers.some(a=>a.owner===p.id&&a.root===root&&!D.upgrades[a.k]&&a.ready<=g.time)))return false
  p.gold-=11400;t.paid+=11400;t.k='n02Q';t.kind='hero';t.level=5;p.main=t
  return true
 }
 g.upgrade=(t=g.me.main,p=g.me,branch)=>{
  const k=t?.k==='h01Y'&&D.forks.includes(branch)?branch:t&&D.upgrades[t.k],u=U[k]
  if(!u||g.done||t.owner!==p.id||!g.towers.includes(t)||g.time+1e-6<t.ready||p.gold<u.goldcost||p.wood<u.lumbercost)return false
  p.gold-=u.goldcost;p.wood-=u.lumbercost;t.paid+=u.goldcost
  if(['h000','h002','h03H'].includes(k)&&!g.towers.some(a=>a.k===k&&a.owner===p.id))t.mana=1
  t.k=k;t.ready=g.time+u.bldtm;t.cd=t.ready;t.level++
  return true
 }
 function worker(p,dt){
  const b=p.worker,q=b.queue[0]
  if(!q)return
  const d=Math.sqrt(distance(b,q)),step=workerSpeed*dt
  if(d<=step){b.x=q.x;b.y=q.y;b.queue.shift();if(q.t){q.t.ready=g.time+U[q.t.root].bldtm;if(q.t.kind==='special')g.unique.add(q.t.root)}}
  else{b.x+=(q.x-b.x)*step/d;b.y+=(q.y-b.y)*step/d}
 }
 function bot(p){
  if(g.time<p.next)return
  p.next=g.time+1
  const t=p.main
  if(t&&t.ready<=g.time){
   if(t.points)assign(t,0)
   if(t.elf)learn(g,t,elfKeys[pick(3)],p)
   else if(t.growth&&body(t.k).learn?.length)learn(g,t,body(t.k).learn.find(k=>activeLearning.has(k)&&(k==='A0AJ'?t.learned.length<4:!t.learned.includes(k))),p)
   if(t.growth)levelHero(g,t,p)
   for(const k of t.learned)if(ascensionCost[k]||thunderUpgrades.has(k))learn(g,t,k,p)
   for(const k of t.learned)if(k==='A0BK'||k==='A0BO')cast(g,t,k)
   if(t.root==='n069'){cast(g,t,'A0KZ');cast(g,t,'A0L1')}
   if(t.root==='n01T')for(const k of t.modeKeys)cast(g,t,k)
   if(t.modeKeys.length)cast(g,t,t.modeKeys[t.mode%t.modeKeys.length])
   if(t.meritKey&&p.wood>=10)merit(g,t,p)
   if(g.towers.some(a=>a.owner===p.id&&a.root==='h004')&&g.upgrade(t,p))return
  }
  if(p.worker.queue.length)return
  const own=g.towers.filter(t=>t.owner===p.id)
  let k
  if(!t)k=p.choices.filter(k=>group(k)==='hero'&&g.allowed(p,k)).sort((a,b)=>['h02S','h046'].includes(a)?-1:['h02S','h046'].includes(b)?1:U[a].goldcost-U[b].goldcost)[0]
  else{
   k=(practice?['h004','h01P','h037','h01V','h01W','h00I','h00G','h032','h03O','h03J']:p.choices.filter(k=>!['hero','special'].includes(group(k)))).find(k=>!own.some(t=>t.root===k)&&U[k].goldcost<=p.gold+p.wood*300)
   if(own.length>=3)for(const a of own)if(a!==t&&g.upgrade(a,p))return
  }
  if(k&&!g.allowed(p,k)&&p.wood>0&&p.gold<U[k].goldcost&&p.wood>U[k].lumbercost){p.wood--;p.gold+=300}
  if(!k||!g.allowed(p,k))return
  const rect=D.routes[D.spawn[p.id]][0][0]
  const [x,y]=center(rect).map(v=>Math.round(v/64)*64)
  for(let r=0;r<=640;r+=64)for(let i=-r;i<=r;i+=64)for(let j=-r;j<=r;j+=64){
   if(Math.max(Math.abs(i),Math.abs(j))===r&&g.build(k,x+i,y+j,p))return
  }
 }
 installWaves(g)
 g.step=dt=>{
  if(g.done)return
  g.time+=dt
  if(g.time>=g.payday-1e-6){
   const ranking=g.players.slice().sort((a,b)=>b.kills-a.kills)
   ranking.forEach((p,i)=>p.gold+=(i+1)*8+g.wave*2)
   g.payday+=5
  }
  for(const p of g.players){if(p.id)bot(p);worker(p,dt)}
  periodicCleanup(g)
  g.tickWave()
  if(g.done)return
  battle(g,dt)
  g.judge()
 }
 return g
}
const formAliases=Object.fromEntries(Object.entries(D.qualified).map(([k,[alt]])=>[alt,D.transform[k]]))
const heroForm=k=>formAliases[k]||D.transform[k]
function qualifiedForm(k,p){
 const rule=D.qualified[k]
 if(!rule)return k
 const [alt,amount]=rule
 const unlock=(p.Kk??0)===0
 const eligible=(p.IU>=1||p.sponsor>=amount)&&unlock
 return eligible?alt:k
}
function familyCredit(g,t){
 const main=g.players[t.owner]?.main
 if(!main||main===t||main.ready>g.time)return
 const sources=D.credit[main.root]
 const trigger=main.root==='h03C'?'BGn':main.root==='n05Q'?'BEN':null
 if(trigger?!unitGate(g,trigger,'DEATH','GetUnitTypeId(GetKillingUnitBJ())',t.k):!sources?.includes(t.k))return
 if(main.root==='n01T'&&!skeletonCredit(g,main,t.k))return
 main.mana=Math.min(body(main.k).manaN,main.mana+1)
}
const horseCosts={A0BA:[10,300,0],A0BB:[11,30,2],A0BC:[11,50,2],A0QZ:[11,0,4]}
const soulIds={h00V:'A01K',h042:'A0C1',h03Y:'A0C3',h04S:'A0CH'}
const pandaRecipes={A0GT:['h000','h03D'],A0GU:['h003','h039']}
const schoolIds=['A0IZ','A0J2','A0J3','A0J4','A0J5']
function prepareSpecialTower(t,p){
 const l=t.levels
 if(t.k==='h03C'){
  Object.assign(l,{A0GL:1,A0GO:1,A0GQ:1},p.pandaLevels)
  t.mana=p.pandaMana??t.mana
 }
 if(t.k==='h039')l.A0GM=p.windRank||1
 if(t.k==='h03D')l.A0GN=p.main?.levels.A0GQ||1
 if(t.k==='h043')Object.assign(l,{A0CA:1,A0CB:1})
 if(t.k==='n05Q'){
  l.A0J6=1
  for(const id of schoolIds)l[id]=1
 }
 if(['n02F','n07H'].includes(t.k)){
  Object.assign(l,{A0B8:1,A0BA:1,A0BB:1,A0BC:1,A0QZ:1,A0UI:2},p.horseLevels)
  t.mana=p.horseMana??t.mana
  t.cool.A0UI=p.destroyUntil||0
 }
 if(['n06T','n06N'].includes(t.k)){
  l.A0MO=1;t.pets=[null,null,null];t.training=[false,false,false]
 }
}
function specialCommand(g,t,id,target){
 const p=g.players[t.owner],l=t.levels
 if(g.done||!g.towers.includes(t)||t.ready>g.time||t.cool[id]>g.time||!body(t.k).skills.includes(id))return false
 const gate={A0GP:'BGq',A0GO:'BGq',A0GQ:'BGq',A0GR:'BGq',A0GT:'BGt',A0GU:'BGt',A0C5:'BEt',A0J6:'BEK'}[id]
 if(gate&&!unitGate(g,gate,'SPELL_EFFECT','GetSpellAbilityId()',id))return false
 if(id==='A0CA'&&!unitGate(g,'BEz','SPELL_EFFECT',{'GetSpellAbilityId()':id,'GetUnitTypeId(GetTriggerUnit())':t.k}))return false
 const pay=(mp=0,gold=0,wood=0)=>{
  if(t.mana<mp||p.gold<gold||p.wood<wood)return false
  t.mana-=mp;p.gold-=gold;p.wood-=wood
  return true
 }
 const apply=(n,...ids)=>applyTowerCosts(t,p,n,ids)
 const allied=q=>g.towers.includes(q)&&q.owner===t.owner&&q.ready<=g.time&&distance(t,q)<=A[id].Rng1**2
 const slot=l.A0MO-1,pet=t.pets?.[slot]
 switch(id){
 case 'A0GP':
  if(l.A0GL>=6||!apply("BGq",0,1,2))return false
  break
 case 'A0GO':
  if(l.A0GO>=10||!apply("BGq",3,4,5))return false
  p.pandaTech=l.A0GO-1;break
 case 'A0GQ':
  if(l.A0GQ>=8||!apply("BGq",6,8))return false
  for(const q of g.towers)if(q.owner===p.id&&q.k==='h03D')q.levels.A0GN=l.A0GQ
  break
 case 'A0GR':
  if(l.A0GM>=4||!apply("BGq",9,10))return false
  p.windRank=l.A0GM;break
 case 'A0GT':case 'A0GU':{
  const [material,result]=pandaRecipes[id]
  if(!allied(target)||target.k!==material||g.towers.some(q=>q.owner===p.id&&q.k===result)||!pay(0,8000))return false
  g.towers.splice(g.towers.indexOf(target),1)
  t.k=t.root=result;prepareTower(t,U[result]);prepareSpecialTower(t,p);break
 }
 case 'A0BA':case 'A0BB':case 'A0BC':case 'A0QZ':{
  const ops={A0BA:[6,7],A0BB:[8,9,10],A0QZ:[11,12],A0BC:[13,14,15]}
  if(l[id]>=horseCosts[id][0]||!apply('BEb',...ops[id]))return false
  break
 }
 case 'A0UI':{
  const caster=mapSummon(g,t,'BEb',6)
  caster.cast='A0UJ'
  t.destroy=g.time+Number(A.A0UJ.Dur1)
  p.destroyUntil=t.cool[id]=g.time+Number(A.A0UI.Cool2)
  return true
 }
 case 'A0B9':
  if(l.A0B8>=11||!apply("BEb",4,5))return false
  break
 case 'A0CA':
  if(l.A0CA>=8||!apply('BEz',...(l.A0CB<14?[0,1,2,3]:[1,2,3])))return false
  t.witchPower=l.A0CA**2*(500+(p.Gr||0));break
 case 'A0C5':{
  if(target===t){
   if(!merit(g,t,p))return false
   l.A0C9=t.merit+1;break
  }
  if(!allied(target))return false
  const key=soulIds[target.k]
  if(!key||t.soul&&t.soul!==key||l[key]>=3||!pay(350,0,5))return false
  t.soul=key;l[key]=l[key]?l[key]+2:key==='A0CH'?2:1
  g.towers.splice(g.towers.indexOf(target),1)
  summon(g,t,'n02R',Infinity,target);break
 }
 case 'A0J6':
  if(!pay(+A[id].Cost1))return false
  l.A0J6=l.A0J6%5+1;break
 case 'A0J1':
  if((p.R00K||0)>=50||!apply("BEH",0,1))return false
  p.R00J=p.R00K=(p.R00K||0)+1;break
 case 'A0MO':
  if(!pay(+A[id].Cost1))return false
  l.A0MO=l.A0MO%3+1;break
 case 'A0MS':
  if(p.R00Z>=20||!apply("BIb",2))return false
  p.R00Z=(p.R00Z||0)+1;break
 case 'A0MQ':
  if(!pet||pet.rank>=5||!apply("BIb",3+slot))return false
  pet.rank++;break
 case 'A0MP':
  if(!pet)return false
  apply("BIb",6+slot);pet.until=g.time;t.pets[slot]=null;break
 case 'A0OG':
  if(t.training[slot]||!apply("BIb",9+slot*2,10+slot*2))return false
  t.training[slot]=true;break
 case 'A0MN':{
  const i=t.pets.indexOf(null)
  if(i<0||!g.mobs.includes(target)||target.hp<=0||!U[target.id]||/^[A-Z]/.test(target.id)||distance(t,target)>A[id].Rng1**2)return false
  const level=baseField('Units\\UnitBalance.slk',target.id,'level')
  if(level>12||!pay(+A[id].Cost1))return false
  if(!beastGate(g,t,target,level,1+pick(110)))break
  const s=summon(g,t,target.id,Infinity,target)
  if(!s)break
  if(t.tamed)pay(70)
  else p.R00Z=Math.max(1,p.R00Z||0)
  t.tamed=true;if(target.counted)g.count--;target.counted=false;g.mobs.splice(g.mobs.indexOf(target),1)
  t.pets[i]=s;s.rank=1;s.skill=D.beastSkills[pick(D.beastSkills.length)];s.slot=i;break
 }
 default:return false
 }
 t.cool[id]=g.time+Number(A[id].Cool1)
 return true
}
function schoolAttack(t){
 const i=t.levels.A0J6-1,key=schoolIds[i],rank=t.levels[key]
 const cost=[120,90,170,150,230][i]+rank*[80,90,50,60,30][i]
 if(rank<=4&&t.mana>=cost){t.mana-=cost;t.levels[key]++}
}
function pandaField(a,field,rank){
 // SLK stores four base levels. Later object levels override individual fields.
 return Number(a[field+rank]??a[field+Math.min(rank,4)])
}
function pandaStomp(g,t,id,rank,ordered=false){
 const a=A[id],r=pandaField(a,'Area',rank)
 if(t.stomp>g.time||!ordered&&!g.mobs.some(e=>e.hp>0&&distance(t,e)<=r*r))return
 t.stomp=g.time+pandaField(a,'Cool',rank)
 around(g,t,r,e=>{
  e.stun=Math.max(e.stun||0,g.time+pandaField(a,'Dur',rank))
  damage(g,t,e,+a['DataA'+rank],true)
 })
 burst(g,t,r,'#deb474')
}
function pandaTick(g,t){
 if(t.k==='h03C'){
  if(t.stomp>g.time||!unitGate(g,'BGf','SPELL_EFFECT',{'GetSpellAbilityId()':'A0GL','GetUnitTypeId(GetTriggerUnit())':t.k}))return
  pandaStomp(g,t,'A0GL',t.levels.A0GL,true)
  const pet=g.summons.find(s=>s.source===t&&s.k==='n054'&&s.until>g.time)
  if(pet)pandaStomp(g,pet,'A0GV',t.levels.A0GL,true)
  const has=k=>g.towers.some(q=>q.k===k&&q.owner===t.owner&&q.ready<=g.time)
  const fire=has('h03D'),wind=has('h039')
  for(const [k,active,index] of [['n054',fire&&wind,0],['n068',fire||wind,3]]){
   if(active&&!g.summons.some(s=>s.k===k&&s.source===t&&s.until>g.time))mapSummon(g,t,'BGf',index,pandaPoint(t,200))
  }
 }else{
  const fire=t.k==='h03D',id=fire?'A0GN':'A0GM',a=A[id],rank=t.levels[id]
  if(t.cool[id]>g.time)return
  const key=fire?'roar':'blood',r=pandaField(a,fire?'Area':'Rng',rank)
  for(const q of g.towers)if(q.owner===t.owner&&q.ready<=g.time&&distance(t,q)<=r*r){
   q[key]=g.time+pandaField(a,'Dur',rank);q[key+'Power']=+a['DataA'+rank]
   t.cool[id]=g.time+pandaField(a,'Cool',rank)
   if(!fire)break
  }
 }
}
function soulTick(g,t){
 const id=t.soul
 if(t.cool[id]>g.time)return
 const a=ranked(t,id),e=g.mobs.find(q=>q.hp>0&&distance(q,t)<=a.Rng1**2)
 if(!e)return
 t.cool[id]=g.time+Number(a.Cool1)
 const index={A0C3:0,A0C1:2,A01K:4,A0CH:6}[id]+(pick(100)<t.merit+4?0:1)
 const spot={x:e.x,y:e.y}
 mapHit(g,t,spot,'BEw',index,{'FP[GetConvertedPlayerId(GetTriggerPlayer())]':t.witchPower??500})
 if(!pick(20)||id!=='A0C3'){
  const u=body(t.k),min=u.dmgplus1+u.dice1,max=u.dmgplus1+u.dice1*u.sides1
  mapHit(g,t,spot,'BEw',8,{'Ky[GetConvertedPlayerId(GetTriggerPlayer())]':(min+max)*t.levels.A0CB**2})
 }
 if(id==='A01K')around(g,spot,+a.DataC1,v=>v.stun=Math.max(v.stun||0,g.time+Number(a.DataD1)))
 if(id==='A0C3')around(g,spot,200,v=>{v.fear=g.time+Number(a.Dur1);v.fearLoss=100})
 burst(g,spot,400,'#98ced9')
}
// Event predicates take one native result. Reject mismatched event inputs.
function eventTest(name,input,value){
 const rule=D.eventTests[name]
 if(!rule||rule[0]!==input)return false
 const [,op,rhs]=rule
 if(op==='in')return rhs.includes(value)
 if(op==='ge')return typeof value==='number'&&value>=rhs
 return op==='eq'&&value===rhs
}
function schoolCast(g,t){
 const selected=t.levels.A0J6-1
 for(const [i,id] of schoolIds.entries()){
  const rank=t.levels[id]
  if((i!==selected&&rank<4)||t.cool[id]>g.time)continue
  const a=ranked(t,id)
  t.cool[id]=g.time+Number(a.Cool1)
  if(id==='A0J2'){
   for(let j=0;j<+a.DataA1;j++)summon(g,t,a.UnitID1,+a.Dur1)
  }else if(id==='A0J4'){
   mapSummon(g,t,'BEH',11,{x:t.x+50,y:t.y})
  }else if(id==='A0J3'){
   const ship=mapSummon(g,t,'BEH',2)
   ship.cast='A0JA';ship.rank=rank;ship.angle=Math.random()*2*Math.PI
  }else{
   const group=g.mobs.filter(e=>e.hp>0&&distance(t,e)<=900**2&&eventTest(i===0?'BEF':'BEG','GetOwningPlayer(GetFilterUnit())',e.owner??11))
   if(!group.length)continue
   const spot=group[pick(group.length)]
   if(id==='A0IZ'){
    const caster=mapSummon(g,t,'BEH',5,spot)
    caster.cast='A0J7';caster.rank=rank
    const troop=A.A0J7
    for(let j=0;j<pandaField(troop,'DataA',rank);j++)
     summon(g,t,troop['UnitID'+rank],pandaField(troop,'Dur',rank),spot)
   }else{
    const elephant=mapSummon(g,t,'BEH',8,spot)
    elephant.cast='A0J8';elephant.rank=rank
   }
  }
 }
}
// BgB runs once per match. Only bound JS handlers may execute.
function makeTriggers(){
 const registry=new Map(),events=new Map(),actions=new Map()
 for(const [name,[tag,ops]] of Object.entries(D.initializers)){
  const tr={tag,enabled:true,subscriptions:[],guards:[],handlers:[]}
  registry.set(name,tr)
  for(const [op,arg] of ops){
   if(op==='DisableTrigger')tr.enabled=false
   else if(op==='TriggerAddCondition')tr.guards.push(arg)
   else if(op==='TriggerAddAction'){
    tr.handlers.push(arg)
    if(!actions.has(arg))actions.set(arg,[])
    actions.get(arg).push(tr)
   }else{
    const key=op+':'+arg
    tr.subscriptions.push(key)
    if(!events.has(key))events.set(key,[])
    events.get(key).push(name)
   }
  }
 }
 return {registry,events,actions}
}
function unitGate(g,action,event,input,value){
 const routes=g.triggers.actions.get(action)
 return !!routes?.some(tr=>tr.enabled&&tr.subscriptions.includes('TriggerRegisterAnyUnitEventBJ:EVENT_PLAYER_UNIT_'+event)&&tr.guards.every(n=>D.mixed[n]?mixedGate(n,input):D.comparisons[n]?comparison(n,input):eventTest(n,input,value)))
}
function timerPeriod(g,action){
 const routes=g.triggers.actions.get(action)
 const subscription=routes?.find(tr=>tr.enabled)?.subscriptions.find(v=>v.startsWith('TriggerRegisterTimerEventPeriodic:'))
 return subscription?Number(subscription.split(':')[1]):Infinity
}
// Enumerated actions use identity, never rawcode, to remove the selected handle.
function enumCallback(name,group,unit,owner,point,random=Math.random){
 const [op,k,location]=D.callbacks[name]
 if(op==='create'){
  let {x,y}=point||{}
  if(location!=='Qr'){
   const [a,b,c,d]=D.callbackRect
   x=a+(c-a)*random();y=b+(d-b)*random()
  }
  const created={k,owner,x,y,hp:U[k].HP,max:U[k].HP,mana:U[k].mana0,maxMana:U[k].manaN}
  group.push(created)
  return created
 }
 const i=group.indexOf(unit)
 if(i<0)return null
 if(op==='remove'){group.splice(i,1);return null}
 const u=U[k],max=unit.max??U[unit.k].HP,maxMana=unit.maxMana??U[unit.k].manaN
 const next={k,owner:unit.owner,x:unit.x,y:unit.y,facing:unit.facing,resources:unit.resources,
  hp:max>0?unit.hp/max*u.HP:u.HP,max:u.HP,mana:maxMana>0&&u.manaN>0?unit.mana/maxMana*u.manaN:u.mana0,maxMana:u.manaN}
 group[i]=next
 return next
}
function periodicCleanup(g){
 const cycle=Math.floor((g.time+1e-7)/timerPeriod(g,'pe'))
 if(cycle<=(g.cleanupCycle||0))return
 g.cleanupCycle=cycle
 for(const group of [g.summons,g.towers,g.mobs]){
  for(const unit of group.slice()){
   const cb=D.cleanup[unit.k||unit.id]
   if(!cb)continue
   enumCallback(cb,group,unit)
   if(unit.counted){unit.counted=false;g.count--}
   const p=g.players[unit.owner]
   if(p?.main===unit)p.main=null
   if(unit.source?.pets?.includes(unit))unit.source.pets[unit.slot]=null
  }
 }
}
function comparison(name,inputs){
 const [mode,terms]=D.comparisons[name]
 const resolve=([native,key])=>{
  if(!native)return key
  if(!Object.hasOwn(inputs,key))throw Error('Missing event input '+name+' '+key)
  return inputs[key]
 }
 const test=([a,op,b])=>{
  const left=resolve(a),right=resolve(b)
  switch(op){
   case '==':return left===right
   case '!=':return left!==right
   case '<':return left<right
   case '>':return left>right
   case '<=':return left<=right
   case '>=':return left>=right
   default:throw Error('Invalid predicate operator')
  }
 }
 return mode==='and'?terms.every(test):terms.some(test)
}
function beastInputs(t,s){
 const [IX,IW,IV]=t.pets
 return {IX,IW,IV,If:t,'GetTriggerUnit()':s,'GetKillingUnitBJ()':s}
}
