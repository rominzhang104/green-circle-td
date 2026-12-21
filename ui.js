const $=id=>document.getElementById(id),cv=$('map'),c=cv.getContext('2d')
const pics={},field=new Image()
field.src=D.field
for(const k in U)if(U[k].pic){pics[k]=new Image();pics[k].src=U[k].pic}
const board=document.createElement('canvas');board.width=board.height=1152
const pen=board.getContext('2d')
function paint(){
 pen.fillStyle='#1c402a';pen.fillRect(0,0,1152,1152)
 pen.globalAlpha=.42;pen.drawImage(field,0,0,1152,1152);pen.globalAlpha=1
 let seed=13
 for(let i=0;i<mask.length;i++){
  const f=mask.charCodeAt(i),x=i%384,y=383-Math.floor(i/384)
  seed=seed*16807%2147483647
  pen.fillStyle=f===72?'rgba(189,158,104,.66)':f===64?'rgba(40,81,49,.44)':'#0d261d'
  pen.fillRect(x*3,y*3,3,3)
  pen.fillStyle='rgba(0,12,7,'+(seed%16/100)+')';pen.fillRect(x*3,y*3,3,3)
 }
}
field.decode().then(paint)
let g=match(),key='h02S',armed=false,playing=false,rate=1,z=1,x0=0,y0=0,hover=null,down,drag,acc=0,last=0
const msg=s=>$('status').textContent=s
const pairs='靈灵風风戰战聖圣劍剑塔塔貓猫漁渔師师煉炼電电槍枪靈灵惡恶魔魔圖图騰腾樹树蟲虫鳳凤龍龙將将軍军馬马馴驯頭头獵猎獁犸獸兽揮挥級级瘋疯騎骑鷹鹰喚唤巨巨毀毁滅灭個个強强盜盗術术鳳凤'
const trad=s=>[...s].map(ch=>{let i=pairs.indexOf(ch);return i>0&&i%2===1?pairs[i-1]:ch}).join('')
function list(){
 const q=trad($('filter').value.trim()).toLowerCase()
 $('grid').replaceChildren()
 for(const k of options()){
  const u=U[k],name=trad(u.name)
  if(!(name+k).toLowerCase().includes(q))continue
  const b=document.createElement('button')
  b.dataset.id=k;b.title=name;b.setAttribute('aria-label',name)
  if(u.pic){const img=new Image();img.src=u.pic;img.alt='';b.append(img)}else b.textContent=name
  b.onclick=()=>{armed=false;current=null;order='';key=k;panel();msg('已選取 '+name+' · 點下方按鈕進入選址')}
  $('grid').append(b)
 }
 $('total').textContent=$('grid').childElementCount+' / '+options().length
}
let current=null,category='hero',order='',lastNote=''
const workerButtons=[...document.querySelectorAll('[data-order]')]
function options(){const pool=category==='hero'?D.heroes:D.groups[category];return g.practice?pool:pool.filter(k=>g.me.choices.includes(k))}
for(let n=8;n>=1;n--)$('players').add(new Option(n===1?'單人':'你 + '+(n-1)+' 電腦',n))
for(let i=1;i<=50;i++)$('entry').add(new Option(i===50?'無盡模式':'第 '+i+' 波',i))
for(const id of ['players','rules','entry'])$(id).onchange=reset
function cancel(){order='';armed=false;panel()}
function categoryChange(cat){
 category=cat;current=null;key=options()[0];$('filter').value='';list();cancel()
}
for(const b of $('types').children)b.onclick=()=>categoryChange(b.dataset.type)
function action(label,fn){
 const b=document.createElement('button');b.textContent=label
 b.onclick=()=>{if(g.done)return;if(fn()===false)msg('尚未就緒或資源不足');panel();hud()}
 $('actions').append(b);return b
}
function panel(){
 const u=U[key],v=body(key),t=current
 for(const b of $('types').children)b.hidden=!g.practice&&!g.me.choices.some(k=>group(k)===b.dataset.type)
 for(const b of $('types').children)b.className=b.dataset.type===category?'on':''
 for(const b of $('grid').children)b.className=b.dataset.id===(t?.root||key)?'on':''
 $('name').textContent=trad(u.name)
 $('code').textContent=key+(D.transform[key]?' → '+D.transform[key]:'')
 $('meta').textContent='金幣 '+u.goldcost+'　木材 '+u.lumbercost+(u.req.includes('n03C')?'　英雄贊助條件':'')
 $('chips').replaceChildren()
 for(const s of ['射程 '+v.rangeN1,'間隔 '+v.cool1+' 秒','施工 '+u.bldtm+' 秒']){const el=document.createElement('span');el.textContent=s;$('chips').append(el)}
 $('desc').textContent=u.tip;$('desc').scrollTop=0
 $('slot').textContent=g.tower?'主塔 1 / 1':'主塔 0 / 1'
 $('build').hidden=!!t
 $('build').textContent=armed?'取消選址':'選址建造 · '+trad(u.name)
 cv.style.cursor=armed||order?'crosshair':'grab'
 $('commands').hidden=!t;$('upgradeBox').hidden=!t
 if(t){
  $('actions').replaceChildren()
  $('active').textContent=trad(U[t.k].name)
  specialButtons(t)
  if(t.growth){
   const pet={H033:[9,'綿羊'],H03I:[8,'鷹'],Hpal:[4,'小狼'],H05A:[2,'小牛']}[heroForm(t.k)]
   if(g.practice&&pet)action('練習 · '+pet[1]+'強化 '+(g.me.petBoost===pet[0]?'開':'關'),()=>g.previewPet(t))
   for(const [i,name] of ['力量','敏捷','智力'].entries())action(name+' +2',()=>assign(t,i))
   if(t.tank)for(const [mode,title] of [['cannon','巨型火炮'],['bomb','混亂轟炸']]){
    const state=t.tank
    if(mode in state)action(title+' · '+(state[mode]?'開':'關')+' · 能量 '+state.charge,()=>{
     state[mode]=!state[mode];if(mode==='bomb'&&state.bomb)state.tail=0;panel()
    })
   }
   if(t.hive)action('移動蟲巢',()=>{order='hive';msg('點擊蟲巢目的地')})
   if(t.learned.includes('A0UO'))g.summons.filter(s=>s.source===t&&['ucs2','ucs3'].includes(s.k)).forEach((s,i)=>{
    action('甲蟲 '+(i+1)+(s.k==='ucs3'?' · 鑽地':' · 出土'),()=>{s.k=s.k==='ucs3'?'ucs2':'ucs3';panel()})
    if(s.k==='ucs3')action('移動甲蟲 '+(i+1),()=>{order=s;msg('點擊甲蟲目的地')})
   })
   if(t.styles)styleKeys.forEach((id,i)=>{
    const s=t.styles
    if(s.caps[i]<2)return
    const b=action((s.current===i?'✓ ':'')+A[id].name+' '+s.ranks[i]+'/'+s.caps[i],()=>switchStyle(g,t,i))
    b.title=A[id].tip
   })
   if(heroForm(t.k)==='H05Q'&&t.learned.length){
    const id=t.treeType||'h06R'
    action('建造古樹 '+g.towers.filter(v=>v.tree===t).length+'/'+t.learned.length+' · '+U[id].goldcost+' 金',()=>{order='tree';msg('選擇古樹位置')})
   }
   if(heroForm(t.k)==='H099')action('建造巨人 · '+U.h09A.goldcost+' 金',()=>{order='twin';msg('點擊建造位置')})
   if(t.dance){
    for(const k of ['A0X0','A0WX','A0WW','A0WY'])action(A[k].name+' '+(k==='A0X0'?t.dance.mode:k==='A0WY'?t.dance.rank:t.dance.boost[k==='A0WX'?0:1]),()=>danceAction(g,t,k,g.me))
   }
   if(t.elf){
    const b=t.elf
    action('天賦上限 '+b.spent+'/'+(t.heroLevel+b.extra)+(b.extra>=5?'':' ↑ '+(2000+1500*b.extra)+' 金'),()=>learn(g,t,'A0V8',g.me))
    if(b.groups.has(3))action('指定精靈守衛位置',()=>{order='ward';msg('點擊指定位置')})
   }
   for(const k of body(t.k).learn||[]){
    const done=t.learned.includes(k),n=t.learned.length
    const b=action((done?'✓ ':activeLearning.has(k)?'學習 · 部分效果 ':'待移植 · ')+A[k].name.replace(/^xx /,''),()=>learn(g,t,k,g.me))
    b.title=(done?'已學習':'力量 '+80*n+' · 木材 '+18*n)+'\n'+A[k].tip
    if(!done&&offerings[k])b.textContent='獻祭 '+U[offerings[k]].name+' → '+A[k].name
    if(k==='A0GD')b.title+='\n'+(g.me.petBoost===9?'綿羊強化 · 7 個目標，每個 70,000':'一般 · 5 個目標，每個 55,000')
    if(k==='A0DD')b.title+='\n計時器每 '+(g.me.petBoost===4?1:2)+' 秒準備一次，攻擊時觸發。與說明差異待實測。'
    if(done&&sealKeys[k])action('施放 '+A[sealKeys[k][1]].name,()=>{
     if(k==='A0RB'){if(!castSeal(g,t,k))msg('冷卻中');return}
     order=k;msg(k==='A0RC'?'選擇敵人':'選擇印記位置')
    })
    if(done&&['A0BK','A0BO'].includes(k))action('施放 '+A[k].name.replace(/^xx /,''),()=>cast(g,t,k))
    if(t.dance){
     const i=danceKeys.indexOf(k),v=t.dance.pair[i%2],n=1+t.dance.locked.length
     b.textContent=(i%2?'舞':'殤')+' · '+(i<2?['普通','穿刺','魔法','混亂'][v.type]+' / 公式 '+(v.formula+1)+' · '+150*n+' 金 '+15*n+' 魔':(v.pure?'無視護甲':'計算護甲')+' ×'+v.power.toFixed(2)+' · '+20*n+' 魔')
     continue
    }
    if(t.elf){
     b.textContent=k==='A0VQ'?'重抽 · '+(200+t.heroLevel*10)+' 金 / '+(10+t.heroLevel*4)+' 魔':D.elfOptions[t.elf.cards[elfKeys.indexOf(k)]]+' · 3 木'
     b.title=b.textContent
     continue
    }
    if(done&&giantKeys.includes(k)){
     b.textContent=A[k].name+' · '+(t.levels[k]===2?'已強化':'↑ 6000 金')
     b.disabled=t.levels[k]>=2||t.giant.up>=3
     if(k==='A0WH')action('腐蝕之雨',()=>{order='rain';msg('點擊目標位置')})
     if(k==='A0WG'){
      action('近戰出擊 · '+(t.giant.control?'可控':'不可控'),()=>{t.giant.control=!t.giant.control})
      if(t.giant.control&&t.giant.melee?.until>g.time)action('移動巨人',()=>{order=t.giant.melee})
     }
    }else if(done&&['A0PL','A0K2'].includes(k)){
     b.textContent=A[k].name+' · 自動'+(t.wardAuto?'開':'關')
     action('指定施放位置',()=>{order=k;msg('點擊目標位置')})
    }else if(done&&kobKeys.includes(k)){
     if(k==='A0RU')action('放置陷阱',()=>{order='trap';msg('點擊放置位置')})
     if(k==='A0RS')action(t.reverse?'逆向':'正向',()=>{if(!(t.cool.A0RY>g.time)){t.reverse=!t.reverse;t.cool.A0RY=g.time+Number(A.A0RY.Cool1)}})
     if(k==='A0RR')action(t.wide?'9 秒 / 350':'3 秒 / 150',()=>{if(!(t.cool.A0RX>g.time)){t.wide=!t.wide;t.cool.A0RX=g.time+Number(A.A0RX.Cool1)}})
     b.disabled=!['A0RS','A0RU','A0RT'].includes(k)||t.levels[k]>=4
     if(!b.disabled)b.textContent=A[k].name+(k==='A0RS'?' · 屬性轉換 2 木':k==='A0RU'?' ↑ 12 木':' ↑ 6000 金')
    }else if(hawkSkills.includes(k)&&done){
     const [gold,mana]=hawkCost(t,k),rank=t.levels[k]
     b.textContent=A[k].name+' Lv.'+rank+(rank>=10?' · 已滿級':' ↑ Lv.'+rank*3+' / '+gold+' 金 / '+mana+' 魔')
     b.disabled=rank>=10
     if(k==='A0UV')action('指定幻雲位置',()=>{order='cloud';msg('點擊指定幻雲位置')})
    }else if(k==='A0AJ'||k==='A0AK'){
     b.disabled=k==='A0AJ'?n>=4:!t.styles||!t.styles.caps.some(v=>v===2||v===3)
     b.textContent=k==='A0AJ'?'學習切換 '+n+'/4 · '+18*n+' 木':'隨機升上限 · 12 木 / 300 魔起'
     b.title=A[k].tip
    }else if(done&&(goldRanks.has(k)||demonRanks.has(k))){
     b.disabled=t.levels[k]===2
     b.textContent=A[k].name+' Lv.'+t.levels[k]+(b.disabled?' · 已滿級':demonRanks.has(k)?' ↑ 30 木':' ↑ 10000 金')
    }else if(done&&thunderUpgrades.has(k)){
     b.textContent=A[k].name+' Lv.'+t.levels[k]+(t.levels[k]===2?' · 已滿級':' ↑ 5000 金 / 500 魔')
     b.disabled=t.levels[k]===2
    }else if(done&&ascensionCost[k]){
     const rank=t.levels[k],[gold,mana]=ascensionCost[k]
     b.textContent=A[k].name.replace(/^xx /,'')+' Lv.'+rank+(rank===10?' · 已滿級':' ↑ 英雄 Lv.'+(3*rank+3)+' · '+gold+' 金 / '+mana+' 魔')
     b.disabled=rank===10
    }else b.disabled=!activeLearning.has(k)||done||n>=(hawkSkills.includes(k)?3:4)
   }
   action('成長 · '+['力量','敏捷','智力'][t.attribute||0],()=>{t.attribute=((t.attribute||0)+1)%3})
   action(t.heroLevel>=D.maxHero?'滿級強化 500 金 / 400 魔':'英雄升級 '+t.heroLevel*100+' 金 / 200 魔',()=>levelHero(g,t,g.me))
  }
  if(t.root==='h03U'){
   action('掃射方向 '+t.levels.A00K,()=>{t.levels.A00K=t.levels.A00K%14+1})
   for(const id of ['A07H','A08E']){
    const [gold,mana]=barrageCost(t,id)
    const b=action(A[id].name+' '+t.levels[id]+(t.levels[id]<8?' ↑ '+gold+' 金 / '+mana+' 魔':''),()=>barrageUpgrade(g,t,id,g.me))
    b.disabled=t.levels[id]>=8
   }
  }
  if(witchRecipes[t.k]){
   const [id,result]=witchRecipes[t.k]
   action('合成 '+U[result].name+' · '+U[id].name+' + 8000 金',()=>{
    if(!makeWizard(g,t,g.me))return false
    key=t.k
   })
  }
  if(t.modeKeys.length>1)action('切換成長 C',()=>{t.mode=(t.mode+1)%t.modeKeys.length})
  const mode=t.modeKeys[t.mode]
  if(t.root==='n01T'){
   for(const k of t.modeKeys)action(A[k].name+' Lv.'+t.levels[k],()=>cast(g,t,k))
  }
  if(['A0ET','A0EU','A06W'].includes(mode))action('施放技能',()=>cast(g,t,mode))
  if(t.root==='n069'){
   for(const k of ['A0KZ','A0L1'])action(A[k].name,()=>cast(g,t,k))
   action(A.A0L6.name+' · 4000 金 ('+(g.me.wolfTech||0)+'/10)',()=>wolfTraining(g,t,g.me))
  }
  const cost=meritCosts[t.meritKey]?.[t.merit]
  if(cost&&t.k!=='h043')action('功勳 +1 · '+cost+' 木',()=>merit(g,t,g.me))
  if(t.k==='h01Y')for(const k of D.forks)action(trad(U[k].name)+' '+U[k].goldcost+' 金',()=>{if(!g.upgrade(t,g.me,k))return false;key=t.k})
  if(t.root==='h00Z')action('切換傷害 · '+['普通','穿刺','魔法','混亂'][t.mode],()=>{if(t.switchTime>g.time)return false;t.mode=(t.mode+1)%4;t.switchTime=g.time+(t.talent?0:120)})
  if(t.k==='n002')action('進化超級深淵 · 11,400 金',()=>{if(!g.evolve(t))return false;key=t.k})
  if(t.root==='n03I'){
   const mode=t.levels.A0E1||1
   action('五行 · '+['金','木','水','火','土'][mode-1]+' → 切換',()=>{t.levels.A0E1=mode%5+1})
   for(const recipe of elementRecipes.filter(v=>v[0]===mode)){
    const [,unit,id]=recipe
    const b=action(A[id].name+' · '+(unit?U[unit].name:'自身')+' '+(t.levels[id]?'Lv.'+t.levels[id]:500*(t.elements||1)**2+' 金'),()=>activateElement(g,t,g.me,recipe))
    b.disabled=!!t.levels[id]
   }
  }
  if(t.talent&&t.k==='n06D')action('瘋狂之狼',()=>talentCast(g,t,'A0OR',g.me))
  if(t.strategy)action('戰略',()=>talentCast(g,t,'A00X',g.me))
  if(t.k==='n078')action('寧靜',()=>talentCast(g,t,'A0OS',g.me))
  if(t.k==='n05H'){
   action('雙刃箭等級 '+(t.levels.A0IB||1)+' ↑ 2 木',()=>talentCast(g,t,'A0IB',g.me))
   action(t.levels.A0I8===2?'範圍 → 單體':'單體 → 範圍',()=>talentCast(g,t,'A0IA',g.me))
  }
  if(bouncers.includes(t.k))action('合成彈跳塔MAX · 10000 金',()=>{
   if(!combineBounce(g,t,g.me))return false
   key=t.k
  })
  if(D.talents[t.k]&&!t.talent){
   const available=activeTalents.has(t.k)
   const b=action((available?'天賦 · ':'待移植 · ')+D.talents[t.k][1]+' '+D.talents[t.k][0]+' 木',()=>talent(g,t,g.me))
   b.disabled=!available
  }
  action('回收 +'+t.paid+' 金',()=>{
   if(!g.sell(t))return false
   categoryChange(category)
  })
  $('skillText').textContent=[...new Set([...U[t.k].skills,...body(t.k).skills,...(body(t.k).learn||[])])].map(k=>A[k]).filter(a=>a?.tip).map(a=>a.name+'\n'+a.tip.split(',')[0]).join('\n\n')
 }
 commands()
}
function commands(){
 $('build').disabled=!armed&&!g.allowed(g.me,key)
 const t=current;if(!t)return
 const next=D.upgrades[t.k],u=U[next],wait=Math.ceil(t.ready-g.time-1e-6)
 $('nextStats').textContent=t.ready===Infinity?'工人前往中':wait>0?'施工中 · '+wait+' 秒':u?'下一級 · '+trad(u.name):'沒有後續直接升級'
 $('upgrade').hidden=!u
 if(u){
  $('upgrade').disabled=g.done||wait>0||g.gold<u.goldcost||g.wood<u.lumbercost
  $('upgrade').textContent='升級 · '+u.goldcost+' 金幣'+(u.lumbercost?' / '+u.lumbercost+' 木材':'')
 }
 const mode=t.modeKeys[t.mode]
 $('growth').textContent='擊殺 '+t.kills+'　魔力 '+Math.floor(t.mana)+'　功勳 '+t.merit+
 (t.stats?'\n等級 '+t.heroLevel+'　力 / 敏 / 智　'+t.stats.join(' / ')+'　剩 '+t.points+' 點\n成長　'+t.growth.join(' / '):'')+
 (mode?'\n'+(activeModes.has(mode)?'':'待移植 · ')+(A[mode]?.name||mode).replace(/^[*/-]+/,'')+' Lv.'+t.levels[mode]+(t.cool[mode]>g.time?'　'+Math.ceil(t.cool[mode]-g.time)+'s':''):'')+
 (t.talent?'\n天賦 · '+D.talents[t.k][1]:'')
}
function select(t){
 current=t;category=t.tree||t.twin?'hero':t.kind;key=t.k;armed=false;order='';$('filter').value='';list();panel()
}
$('upgrade').onclick=()=>{if(g.upgrade(current))select(current)}
$('roll').onclick=()=>{
 if(g.me.rolls>=2){if(g.wood<6)return;g.me.wood-=6}
 g.me.rolls=(g.me.rolls||0)+1;g.roll(g.me);categoryChange('hero');hud()
}
$('trade').onclick=()=>{if(g.exchange())hud()}
$('worker').onclick=()=>{categoryChange('hero');focusUnit(g.me.worker);msg('右鍵移動 · Shift 追加 · V 閃爍')}
for(const b of workerButtons)b.onclick=()=>{
 cancel();order=b.dataset.order
 if(order==='A03W'){g.order(order);order='';hud()}
 else msg('點擊'+(order==='A00D'?'閃爍目的地':'射程內的敵人')+'，右鍵取消')
}
function hud(){
 commands()
 const n=g.wave,start=Math.min(41,Math.floor(Math.max(0,n-1)/10)*10+1)
 for(const [i,m] of [...$('timeline').children].entries()){
  const w=start+i;m.textContent=w===50?'無盡':w===49?'龍':w===48?'支線':w%10===0?'BOSS':w
  m.className=w===n?'now':w<n?'past':''
 }
 for(const [i,b] of [...$('seats').children].entries()){
  const p=g.players[i]
  b.textContent='P'+(i+1)+' '+(p.main?trad(U[p.main.root].name.replace('1级','')):'待建')+' · '+p.kills
 }
 for(const b of workerButtons){
  const k=b.dataset.order,cd=Math.ceil((g.me.worker[k]||0)-g.time-1e-6)
  b.disabled=cd>0||g.done;b.textContent=({A00D:'閃爍 V',A03W:'震地',A04W:'死亡之指'})[k]+(cd>0?' '+cd+'s':'')
 }
 $('roll').hidden=g.practice
 $('roll').textContent=g.me.rolls>=2?'隨機建造 · 6 木':'隨機建造'
 $('roll').disabled=g.done||g.me.rolls>=2&&g.wood<6
 $('trade').disabled=!g.wood||g.done
 $('clock').textContent=g.done?'結算':!n?'準備 '+Math.ceil(60-g.time)+'s':(g.endless?'無盡 '+g.endless+' · '+g.score+'分':n===50?'無盡準備':'第 '+n+' 波 · '+(g.rest?'休整':n===49?'龍':n===48?'熊貓':n%10===0?'BOSS':trad(U[g.type]?.name||'')))+' '+Math.ceil(g.end-g.time)+'s'
 $('counts').textContent='場上 '+g.mobs.length+' / '+g.cap+'　PF '+g.perfect
 $('money').textContent='金 '+g.gold+'　木 '+g.wood
 $('progress').style.width=(n?(g.time-g.start)/(g.end-g.start)*100:g.time/60*100)+'%'
 $('skip').disabled=!!n
 $('go').textContent=g.done?'再試一次':playing?'暫停':g.time?'繼續':'開始準備'
 for(const id of ['players','rules','entry'])$(id).disabled=!g.done&&(g.time>0||g.towers.length>0||!!g.wave)
 if(g.note!==lastNote){msg(g.note);lastNote=g.note}
}
function focusUnit(t){z=3;x0=600-z*(600+t.x/10.24);y0=600-z*(600-t.y/10.24)}
function reset(){
 const practice=$('rules').value==='practice'
 g=match({practice,size:+$('players').value,entry:+$('entry').value})
 $('entry').hidden=!practice;$('result').hidden=true
 $('seats').replaceChildren();$('timeline').replaceChildren()
 for(let i=0;i<10;i++)$('timeline').append(document.createElement('span'))
 for(const p of g.players){
  const b=document.createElement('button');b.onclick=()=>focusUnit(p.main||p.worker);$('seats').append(b)
 }
 playing=false;acc=0;hover=null;lastNote='';home();categoryChange('hero');hud()
 msg(practice?'練習模式 · 不判定超量失敗，可自由選塔及波次':'選主塔後在草地放置 · 右鍵移動工人，點席位查看防線')
}
function home(){z=1;x0=y0=0}
function point(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*1200/r.width,(e.clientY-r.top)*1200/r.height]}
function snap(e){const [x,y]=point(e);return {x:Math.round(((x-x0)/z-600)*.16)*64,y:Math.round((600-(y-y0)/z)*.16)*64}}
$('build').onclick=()=>{armed=!armed;panel();msg(armed?'綠色可建，紅色不可建 · 左鍵放置，右鍵取消':'選址已取消')}
$('filter').oninput=()=>{list();panel()}
$('reset').onclick=reset
$('go').onclick=()=>{if(g.done)return reset();playing=!playing;hud()}
$('skip').onclick=()=>{g.begin();playing=true;hud()}
$('speed').onclick=()=>{rate=rate===8?1:rate*2;$('speed').textContent=rate+'×'}
$('focus').onclick=()=>{let [x,y]=g.tower?[g.tower.x,g.tower.y]:D.starts[0];z=3;x0=600-z*(600+x/10.24);y0=600-z*(600-y/10.24)}
cv.onwheel=e=>{e.preventDefault();const [x,y]=point(e),n=Math.min(8,Math.max(1,z*(e.deltaY>0?.8:1.25)));x0=x-(x-x0)*n/z;y0=y-(y-y0)*n/z;z=n;hover=snap(e)}
cv.ondblclick=home
cv.oncontextmenu=e=>{
 e.preventDefault()
 if(armed||order)return cancel()
 const {x,y}=snap(e);g.move(x,y,e.shiftKey)
 if(current&&!g.towers.includes(current))categoryChange(category)
 msg('工人移動中')
}
cv.onpointerdown=e=>{if(e.button)return;down=point(e);drag=false;cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{
 const [x,y]=point(e)
 if(down&&(drag||Math.hypot(x-down[0],y-down[1])>5)){drag=true;x0+=x-down[0];y0+=y-down[1];down=[x,y]}
 hover=snap(e)
}
cv.onpointercancel=()=>down=null
cv.onpointerleave=()=>hover=null
cv.onpointerup=e=>{
 if(!down||e.button)return
 down=null;if(drag||g.done)return
 const p=snap(e)
 if(order==='ward'&&current?.elf){
  if(current.cool.A0W0>g.time)return msg('冷卻中')
  current.elf.ward=p;current.cool.A0W0=g.time+Number(A.A0W0.Cool1);cancel();return
 }
 if(['A0PL','A0K2'].includes(order)&&current){
  if(castWard(g,current,order,p))cancel()
  else msg('暫時無法施放')
  return
 }
 if(order==='twin'||order==='rain'){
  if(order==='twin'?g.build('h09A',p.x,p.y):giantRain(g,current,p))cancel()
  else msg('位置、冷卻或資源不符')
  return
 }
 if(order==='tree'&&current){
  if(g.build(current.treeType||'h06R',p.x,p.y))cancel()
  else msg('位置、名額或資源不足')
  return
 }
 if(order==='tame'&&current){
  const e=g.mobs.filter(e=>e.hp>0).sort((a,b)=>distance(a,p)-distance(b,p))[0]
  if(e&&distance(e,p)<=64**2&&specialCommand(g,current,'A0MN',e))cancel()
  else msg('請點選射程內可馴化的敵人，並確認魔法與冷卻')
  return
 }
 if(order==='trap'&&current){
  if(kobTrap(g,current,p))cancel()
  else msg('冷卻中、位置過遠或陷阱相距過近')
  return
 }
 if(order==='cloud'&&current){
  if(current.cool.A0UP>g.time)return msg('冷卻中')
  current.cloud=p;current.cool.A0UP=g.time+Number(A.A0UP.Cool1);cancel();return
 }
 if(sealKeys[order]&&current){
  if(castSeal(g,current,order,p))cancel()
  else msg('冷卻中或目標無效')
  return
 }
 if(order==='hive'&&current?.hive){
  if(current.cool.A0Q9>g.time)return msg('技能冷卻中')
  Object.assign(current.hive,{x:p.x,y:p.y});current.cool.A0Q9=g.time+Number(A.A0Q9.Cool1);cancel();return
 }
 if(order?.k==='ucs3'||order?.k==='n09E'){order.destination=p;cancel();return}
 if(order){
  if(g.order(order,p)){order='';hud();msg('已施放')}else msg('無效目標或距離太遠')
  return
 }
 if(armed){
  if(!g.build(key,p.x,p.y))return msg('無法建造，請確認位置、主塔名額和資源。')
  if(!e.shiftKey||group(key)==='hero')select(g.towers.at(-1))
  hud();msg('已下達建造指令');return
 }
 const t=g.towers.find(t=>distance(t,p)<100**2)
 if(t){if(!t.owner)select(t);else msg('P'+(t.owner+1)+' · '+trad(U[t.k].name)+' · 擊殺 '+t.kills)}
 else if(distance(g.me.worker,p)<160**2)categoryChange('hero')
}
onkeydown=e=>{
 if(['INPUT','SELECT'].includes(e.target.tagName)||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
 if(e.key==='Escape')cancel()
 if(e.code==='KeyV')workerButtons[0].click()
 if(e.code==='KeyB')categoryChange('hero')
 if(e.code==='KeyC'&&current?.modeKeys.length>1){current.mode=(current.mode+1)%current.modeKeys.length;panel()}
 if(e.code==='Space'){e.preventDefault();$('go').click()}
}
function circle(x,y,r,fill,stroke){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()
 if(stroke){c.strokeStyle=stroke;c.lineWidth=12/z;c.stroke()}
}
function portrait(k,x,y,r){
 if(pics[k]?.naturalWidth)c.drawImage(pics[k],x-r,-y-r,2*r,2*r)
 else circle(x,-y,r,'#dfb758')
}
const dotSprite=document.createElement('canvas')
dotSprite.width=dotSprite.height=24
const brush=dotSprite.getContext('2d')
brush.arc(12,12,10,0,2*Math.PI)
brush.fillStyle='#ff9a65';brush.fill()
brush.lineWidth=3;brush.strokeStyle='#642f1c';brush.stroke()
function draw(){
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#081713';c.fillRect(0,0,1200,1200)
 c.setTransform(z,0,0,z,x0,y0);c.drawImage(board,0,0,1200,1200)
 c.translate(600,600);c.scale(1/10.24,1/10.24)
 c.textAlign='center';c.font='bold '+(190/Math.sqrt(z))+'px Arial'
 for(let [i,k] of D.spawn.entries()){
  const [x,y]=center(k);c.fillStyle=i?'#d7e2be':'#ffe690';c.fillText('P'+(i+1),x,-y)
 }
 const t=current,p=armed?hover:t
 if(p){
  const ok=!armed||g.open(p.x,p.y),col=ok?'#b4fc81':'#ff7463'
  const v=body(armed?key:t.k)
  circle(p.x,-p.y,v.rangeN1||Math.max(0,...v.skills.map(a=>+A[a]?.Area1||0)),col+'18',col)
  if(armed){c.globalAlpha=.7;c.fillStyle=col;c.fillRect(p.x-75,-p.y-75,150,150);portrait(key,p.x,p.y,65);c.globalAlpha=1}
 }
 for(const a of g.towers){
  const half=Math.max(67,147/z)
  if(a.hiddenUntil>g.time)continue
  c.fillStyle=a===t?'#fff492':a.owner?'#a1ddff':'#79ff90'
  c.globalAlpha=a.ready>g.time?.5:1
  c.fillRect(a.x-half,-a.y-half,half*2,half*2)
  portrait(a.k,a.x,a.y,half-9/z);c.globalAlpha=1
 }
 for(const player of g.players){
  const b=player.worker
  if(b.queue.length){c.beginPath();c.moveTo(b.x,-b.y);for(const q of b.queue)c.lineTo(q.x,-q.y);c.strokeStyle='#ffdf8c99';c.lineWidth=10;c.stroke()}
  if(!g.towers.some(a=>distance(a,b)<60**2))portrait('u001',b.x,b.y,Math.max(62,125/z))
 }
 for(const e of g.neutrals)portrait(e.id,e.x,e.y,65)
 for(const s of g.summons)portrait(s.k,s.x+68,s.y+72,65)
 for(const fx of g.effects){
  circle(fx.x,-fx.y,fx.r*Math.min(1,(g.time-fx.start)/.38),fx.color+'1a',fx.color+'88')
 }
 const left=(-x0/z-600)*10.24-120,right=((1200-x0)/z-600)*10.24+120
 const top=(600+y0/z)*10.24+120,bottom=(600-(1200-y0)/z)*10.24-120
 const visible=e=>e.x>=left&&e.x<=right&&e.y>=bottom&&e.y<=top
 for(const e of g.mobs){
  if(e.boss||!visible(e))continue
  if(e.elite)circle(e.x,-e.y,73,'#b95716','#ffe9a1')
  if(z>=2)portrait(e.id,e.x,e.y,56)
  else c.drawImage(dotSprite,e.x-44,-e.y-44,88,88)
 }
 for(const e of g.mobs){
  if(e.boss&&visible(e)){circle(e.x,-e.y,105,'#983842','#ffd97a');portrait(e.id,e.x,e.y,69)}

 }
 for(const s of g.shots){
  c.strokeStyle='#ffdf84';c.lineWidth=20;c.beginPath();c.moveTo(s.from.x,-s.from.y);c.lineTo(s.x,-s.y);c.stroke()
 }
}
let updated=0
function frame(now){
 if(playing){
  acc+=Math.min(.2,(now-last)/1000)*rate
  while(acc>=.025&&!g.done){g.step(.025);acc-=.025}
  if(g.done){playing=armed=false;panel();hud();$('result').hidden=false;$('result').textContent=g.reason+' · 擊殺 '+g.kills;msg('按重開重新選擇席位')}
 }
 if(now-updated>100){hud();updated=now}
 last=now;draw();requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)
function specialButtons(t){
 const l=t.levels
 const add=(id,label,target)=>{
  const name=trad(A[id].name.replace(/^[*0-9-]+|[0-9]+$/g,''))
  action(name+' · '+label,()=>{
   if(id==='A0MN'){armed=false;order='tame';msg('點選要馴化的敵人');return}
   const ok=specialCommand(g,t,id,target)
   if(ok&&pandaRecipes[id])select(t)
   return ok
  })
 }
 if(t.k==='h03C'){
  add('A0GP',l.A0GL+'/6　3000 金 80 魔')
  add('A0GO',l.A0GO+'/10　6 木 110 魔')
  add('A0GQ',l.A0GQ+'/8　200 魔')
 }
 if(t.k==='h039')add('A0GR',l.A0GM+'/4　5 木')
 for(const [id,[material]] of Object.entries(pandaRecipes))if(U[t.k].skills.includes(id)){
  const q=g.towers.find(q=>q.owner===t.owner&&q.k===material&&q.ready<=g.time&&distance(t,q)<=A[id].Rng1**2)
  add(id,'8000 金 + '+trad(U[material].name),q)
 }
 if(l.A0B8)add('A0B9',l.A0B8+'/11　'+600*l.A0B8+' 金')
 if(l.A0B8){
  for(const [id,[cap,mp,wood]] of Object.entries(horseCosts))
   add(id,l[id]+'/'+cap+'　'+mp+' 魔 '+wood+' 木')
  add('A0UI',Math.max(0,Math.ceil((t.cool.A0UI||0)-g.time))+' 秒')
 }
 if(t.k==='h043'){
  add('A0CA',l.A0CA+'/8　'+2000*l.A0CA+' 金 80 魔')
  add('A0C5','自身 功勳 '+t.merit+'　2 木 100 魔',t)
  for(const q of g.towers)if(q.owner===t.owner&&soulIds[q.k]&&distance(t,q)<=A.A0C5.Rng1**2)add('A0C5',trad(U[q.k].name)+'　5 木 350 魔',q)
 }
 if(t.k==='n05Q'){
  const k=schoolIds[l.A0J6-1]
  add('A0J6',l.A0J6+'/5 '+trad(A[k].name)+' Lv.'+l[k]+'　3 魔')
  add('A0J1',(g.me.R00K||0)+'/50　2000 金 20 魔')
 }
 if(t.pets){
  const pet=t.pets[l.A0MO-1]
  add('A0MO',l.A0MO+'/3 '+(pet?trad(U[pet.k].name)+' '+trad(A[pet.skill].name)+' Lv.'+pet.rank:'空位')+'　1 魔')
  add('A0MN','指定敵人')
  add('A0MQ','14 木')
  add('A0MS',(g.me.R00Z||0)+'/20　5000 金')
  add('A0MP','退還 '+(pet?(pet.rank-1)*14:0)+' 木')
  add('A0OG',t.training[l.A0MO-1]?'已精訓':'10000 金 400 魔')
 }
}
