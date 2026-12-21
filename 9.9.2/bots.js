// Local test teammates. Only issue normal player commands on simulation time.
function installBots(g,ids){
 g.bots=new Set(ids)
 const plans=ids.map((id,i)=>{
  const home=MAP.start[id],sites=[]
  for(let dx=-640;dx<=640;dx+=64)for(let dy=-640;dy<=640;dy+=64){
   const x=home.x+dx,y=home.y+dy
   if(g.can(x,y))sites.push({x,y,d:dx*dx+dy*dy})
  }
  sites.sort((a,b)=>a.d-b.d)
  const core=i%2?'h01O':'h01P'
  return {id,sites,next:.1+i*.1,order:[core,'h000','h01Z','n009','h01X','h02P',i%2?'h01P':'h01O'],built:[]}
 })
 function act(p){
  const b=g.workers[p.id]
  if(b.queue.length||b.channel)return
  const n=p.built.length
  if(n<3){
   const site=p.sites.find(s=>g.can(s.x,s.y))
   if(site){
    const t=g.build(p.order[n],site.x,site.y)
    if(t)p.built.push(t)
    return
   }
  }
  const options=p.built.flatMap(t=>t.work>1e-7||t.planned?[]:(U[t.id].Upgrade||'').split(',').filter(k=>U[k]&&(U[k].Requires!=='R000'||g.tech)).map(k=>({k,t})))
  if(n<p.order.length||!options.length)options.push({k:p.order[n]||p.order[n%2?0:6]})
  const cost=o=>Number(U[o.k].goldcost||0)
  options.sort((a,b)=>cost(a)-cost(b))
  for(const {k,t} of options){
   if(t){if(g.build(k,t.x,t.y,t))return}
   else{
    const site=p.sites.find(s=>g.can(s.x,s.y))
    if(site){
     const tower=g.build(k,site.x,site.y)
     if(tower){p.built.push(tower);return}
    }
   }
  }
  if(!b.cd.A00B||b.cd.A00B<=0){
   const e=g.mobs.find(e=>!e.immune&&e.hp>0&&dist(e,b)<=600**2)
   if(e)g.order('A00B',e.x,e.y)
  }
 }
 g.botStep=()=>{
  const human=g.slot
  try{
   for(const p of plans)if(g.elapsed>=p.next&&g.players.includes(p.id)){
    p.next=g.elapsed+.8
    g.slot=p.id
    act(p)
   }
  }finally{g.slot=human}
 }
}
