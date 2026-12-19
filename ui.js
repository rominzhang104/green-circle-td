const $=id=>document.getElementById(id),cv=$('map'),c=cv.getContext('2d'),terrain=new Image()
terrain.onload=()=>{pen.drawImage(terrain,0,0,ground.width,ground.height)};terrain.src=CLIENT.field;paintTerrain()
const pictures=new Image()
pictures.src=CLIENT.atlas
const iconStyle=document.createElement('style')
iconStyle.textContent='.portrait{background-image:url("'+CLIENT.atlas+'")}'
document.head.append(iconStyle)
function portrait(id,size=28){
 const el=document.createElement('span'),n=CLIENT.icons[id]
 if(n==null)return el
 el.className='portrait';el.style.setProperty('--sz',size+'px')
 
 el.style.backgroundPosition=-(n%16)*size+'px '+(-Math.floor(n/16)*size)+'px'
 return el
}
function badge(id,x,y,size){
 const n=CLIENT.icons[id]
 if(n==null||!pictures.naturalWidth)return
 c.save();c.translate(x,y);c.scale(1,-1)
 c.drawImage(pictures,n%16*64,Math.floor(n/16)*64,64,64,-size/2,-size/2,size,size)
 c.restore()
}
let musicEnabled=false,musicWave=0,track=null
function stopTrack(){if(track)track.pause();track=null}
function syncMusic(){
 if(!musicEnabled||!playing){track?.pause();return}
 if(musicWave!==g.wave){
  musicWave=g.wave;stopTrack()
  if(musicWave){
   const key=CLIENT.events[musicWave-1].play.at(-1),a=CLIENT.audio[key]
   if(a){track=new Audio(a.data);track.volume=a.volume;track.title=a.name}
  }
 }
 if(track&&track.paused&&!track.ended){
  track.play().catch(()=>{if(musicEnabled&&playing){musicEnabled=false;$('music').textContent='音樂 · 點擊播放'}})
 }
}
$('music').onclick=()=>{
 musicEnabled=!musicEnabled
 $('music').textContent='音樂 · '+(musicEnabled?'開':'關')
 syncMusic()
}

let order=null,casting=null,g,playing=false,started=false,rate=1,choice=null,workerSelected=false,building=false,chosen=null,hover,zoom=1,ox=0,oy=0,down,drag=false,stamp=0
const colors={hero:'#fce48b',chaos:'#e4a1ff',normal:'#9bebbb',pierce:'#91ceff',siege:'#ffad75',magic:'#a9acff',spells:'#fc80ae'}
const clean=s=>(s||'').replace(/\|c[0-9a-f]{8}|\|r|"/gi,'').replaceAll('|n',' ')
const fmt=n=>Math.round(n).toLocaleString('en-US')
for(let [i,t] of ['西北外圈','西北內圈','東北內圈','東北外圈','西南外圈','西南內圈','東南內圈','東南外圈'].entries())$('zone').add(new Option('P'+(i+1)+' · '+t,i))
function msg(s){$('notice').textContent=s}
function info(k){
 if(!k){$('details').textContent=building?'選擇塔種，移動滑鼠預覽位置。':workerSelected?'右鍵立即移動並退還未開工塔費用，Shift＋右鍵追加移動。按 B 建造。':'左鍵選取地圖上的工人或防禦塔，也可點上方的工人按鈕。';return}
 let u=U[k],d=$('details'),base=+u.dmgplus1||0
 d.replaceChildren()
 let head=document.createElement('b');head.textContent=clean(u.Name);d.append(portrait(k,34),head,document.createElement('br'))
 if(chosen?.id===k)d.append('P'+(chosen.owner+1)+' · 擊殺 '+chosen.kills,document.createElement('br'))
 d.append(+u.weapsOn&&u.rangeN1?(base+(+u.dice1||0))+'–'+(base+u.dice1*u.sides1)+' '+u.atkType1+' · 射程 '+u.rangeN1+' · '+u.cool1+'s':'輔助塔',document.createElement('br'),clean(u.Ubertip).replace(/^,$/,'')||'—')
}
const abilityNames={Afzy:'Frenzy',Ainf:'Inner Fire',AEsf:'Mutant Snowmen'}
const workerKeys=skills(U[rules.builder]).filter(a=>['AUdd','AHtb','AEbl'].includes(a.code))
const spellNames={A00D:'閃現',A00B:'風暴之鎚',A00C:'死亡凋零'}
const spellTips={
 A00D:'點地面瞬移到指定位置',
 A00B:'點敵人造成 1,000 傷害，暈眩 10 秒 · 射程 600',
 A00C:'點地面持續施法 5 秒，半徑 300 內地面敵人每秒損失基礎生命值 10% · 射程 1,000'
}
const bar=$('worker')
const workerName=document.createElement('strong');workerName.textContent=U[rules.builder].Name
const selectWorker=document.createElement('button'),buildMenu=document.createElement('button')
selectWorker.id='selectWorker';selectWorker.append(portrait(rules.builder),workerName)
buildMenu.id='buildMenu';buildMenu.textContent='建造 (B)'
bar.append(selectWorker,buildMenu)
function selectUnit(worker=false,tower=null){
 workerSelected=worker;chosen=tower;building=false;choice=null;menu()
}
selectWorker.onclick=()=>{selectUnit(true);msg('已選取工人 · 右鍵移動，B 建造')}
buildMenu.onclick=()=>{if(workerSelected){building=true;choice=null;menu();msg('請選擇塔種')}}
function cancelCommand(){
 if(casting||order){menu()}
 else if(building)selectUnit(true)
 else selectUnit()
 msg('已取消')
}
for(const key of ['move',...Object.keys(spellNames)]){
 const a=A[key],btn=document.createElement('button')
 btn.dataset.order=key
 btn.title=a?spellTips[key]+' · 冷卻 '+Number(a.Cool1)+' 秒':'點選移動目的地'
 btn.onclick=()=>{
  selectUnit(true);order=key;msg(key==='move'?'點選目的地':spellNames[key]+' · '+spellTips[key]+' · 右鍵取消')
 }
 bar.append(btn)
}
const wd=document.createElement('span');wd.id='workerData';bar.append(wd)
function menu(){
 selectWorker.className=workerSelected?'on':''
 buildMenu.disabled=!workerSelected
 buildMenu.className=building?'on':''
 cv.style.cursor=choice?'crosshair':'default'
 order=null
 casting=null
 let skill=chosen?.skills.find(a=>abilityNames[a.code])
 $('cast').hidden=!skill
 if(skill)$('cast').onclick=()=>{
 if(!playing)return msg('請先繼續遊戲')
 if(skill.code==='AEsf'){msg(g.cast(chosen,skill.alias)?'已開始施法':'尚未就緒');return}
 casting=skill.alias;msg('點選範圍內的友軍塔施放技能')
 }
 let list=chosen?U[chosen.id].Upgrade?.split(',')||[]:building?roots:[]
 $('menu').replaceChildren();$('title').textContent=chosen?'升級防禦塔':building?'建造防禦塔':workerSelected?'工人指令':'請選取單位'
 $('sell').hidden=!chosen
 if(chosen)$('sell').textContent='出售 +'+fmt(+U[chosen.id].points||0)
 for(let k of list){
 let u=U[k],b=document.createElement('button'),icon=document.createElement('i'),cost=document.createElement('b')
 icon.textContent=+u.weapsOn?'◆':'✦';icon.style.color=colors[u.atkType1];cost.textContent=fmt(u.goldcost||0)
 b.append(portrait(k),icon,clean(u.Name),cost);b.className=!chosen&&k===choice?'on':''
 b.dataset.key=k;if(u.Hotkey)icon.textContent=u.Hotkey
 b.onmouseenter=()=>info(k);b.onmouseleave=()=>info(chosen?.id||choice)
 b.onclick=()=>{
 if(chosen){
 if(!g.build(k,0,0,chosen)){msg('無法升級，請檢查金幣與條件');return}
 msg('升級完成 · '+clean(u.Name))
 }else{
 if(u.Requires==='R000'&&!g.tech)return msg('King Tower 需要第 43 波解鎖')
 if(+u.goldcost>g.gold)return msg('金幣不足')
 choice=k;msg('左鍵放置 · Shift 連續建造 · 右鍵或 Esc 取消')
 }
 menu()
 }
 $('menu').append(b)
 }
 info(chosen?.id||choice)
}
rules.difficulties.forEach((v,i)=>{const opt=$('mode').options[i];opt.textContent=v;opt.value=rules.handicap[i]})
function fresh(){
 stopTrack();musicWave=0
 $('reply').textContent=''
 g=game(+$('zone').value,+$('mode').value);acc=0;zoom=1;ox=oy=0;hover=null;roster();selectUnit();started=playing=false
 $('mode').disabled=$('zone').disabled=$('count').disabled=false;$('go').textContent='開始防守';menu();msg(g.bots.size?'你控制 P'+(g.slot+1)+'，開始後電腦會自動建塔與升級。點電腦席位查看防線。':'右鍵移動工人，選工人後按 B 建造。旗標是主要出怪點，其他七路也會出怪。')
}
$('reset').onclick=()=>{if((!started&&!g.towers.length)||g.over||confirm('重新開始這一局？'))fresh()}
for(let i=8;i>=2;i--)$('count').add(new Option(i+' 人 · 你 + '+(i-1)+' 電腦','ai'+i))
for(let i=1;i<=8;i++)$('count').add(new Option(i===1?'單人':'同機 '+i+' 人',i))
function roster(keep=false){
 const first=+$('zone').value
 if(!keep){
  g.modeChoice=$('count').value
  const ai=g.modeChoice.startsWith('ai')
  g.players=Array.from({length:Number(g.modeChoice.replace('ai',''))},(_,i)=>(first+i)%8)
  installBots(g,ai?g.players.slice(1):[])
 }
 $('teams').replaceChildren()
 if(g.players.length>1)for(let id of g.players){
 const btn=document.createElement('button');btn.onclick=()=>{if(g.bots.has(id)){
 const {x,y}=MAP.start[id]
 zoom=3.6;ox=600-zoom*(600+x/10.24);oy=600-zoom*(600-y/10.24);clamp()
 msg('查看 P'+(id+1)+' 電腦防線 · 你仍控制 P'+(g.slot+1));return
 }g.slot=id;selectUnit();hud()};$('teams').append(btn)
 }
}
$('mode').onchange=()=>g.hp=+$('mode').value
$('zone').onchange=$('count').onchange=()=>{if(!started){if(g.towers.length&&!confirm('變更席位會清除本局已建的塔，確定嗎？')){$('zone').value=g.players[0];$('count').value=g.modeChoice;return}fresh()}}
$('back').onclick=cancelCommand
$('sell').onclick=()=>{if(!g.over&&chosen){const t=chosen;if(g.sell(t)){chosen=null;menu();msg(t.selling?'出售中，完成後返還金幣':'已取消施工')}}}
$('go').onclick=()=>{if(g.over)return fresh();playing=!playing;started=true;$('mode').disabled=$('zone').disabled=$('count').disabled=true;$('go').textContent=playing?'暫停':'繼續';syncMusic()}
$('rate').onclick=()=>{rate=rate===8?1:rate*2;$('rate').textContent=rate+'×'}
onkeydown=e=>{if(e.target.tagName==='INPUT')return;if(e.code==='Space'&&e.target.tagName!=='SELECT'){e.preventDefault();$('go').click()}if(e.key==='Escape'){$('back').click();return}
 if(e.code==='KeyE'&&chosen){$('sell').click();return}
 if(!e.altKey&&!e.metaKey&&!e.ctrlKey&&!e.repeat&&e.key.length===1){
 if(e.code==='KeyB'&&workerSelected&&!building){buildMenu.click();return}
 const spell=workerKeys.find(a=>a.Hotkey===e.key.toUpperCase())
 if(spell&&!building&&!chosen){
  e.preventDefault()
  const btn=bar.querySelector('[data-order="'+spell.alias+'"]')
  if(btn.disabled)msg(spellNames[spell.alias]+' 尚未就緒')
  else btn.click()
  return
 }
 const match=[...$('menu').children].find(b=>U[b.dataset.key]?.Hotkey===e.key.toUpperCase())
 if(match)match.click()
 else if(chosen&&chosen.skills.some(a=>a.Hotkey===e.key.toUpperCase()&&abilityNames[a.code]))$('cast').click()
 }}
function pos(e){let r=cv.getBoundingClientRect();return [(e.clientX-r.left)*1200/r.width,(e.clientY-r.top)*1200/r.height]}
function moveWorker(e){
 const [x,y]=pos(e),b=g.workers[g.slot]
 const pending=b.queue.filter(q=>q.build?.planned).length
 if(!g.order('move',((x-ox)/zoom-600)*10.24,(600-(y-oy)/zoom)*10.24,e.shiftKey))return
 selectUnit(true)
 msg(e.shiftKey?'移動已加入排程':pending?'工人改道，已退還 '+pending+' 座未開工塔的費用':started&&!playing?'繼續遊戲後移動':'工人移動中')
}
function spot(e){let [x,y]=pos(e);if(order)return {x:((x-ox)/zoom-600)*10.24,y:(600-(y-oy)/zoom)*10.24};return {x:Math.round(((x-ox)/zoom-600)*.16)*64,y:Math.round((600-(y-oy)/zoom)*.16)*64}}
function clamp(){ox=Math.max(1200*(1-zoom),Math.min(0,ox));oy=Math.max(1200*(1-zoom),Math.min(0,oy))}
$('focus').onclick=()=>{
 if(zoom>1){zoom=1;ox=oy=0;return}
 let region=R[routes[starts[g.slot]][0][0][0]]
 zoom=3.6;ox=600-zoom*(600+(region[0]+region[2])/20.48);oy=600-zoom*(600-(region[1]+region[3])/20.48);clamp()
}
cv.onwheel=e=>{e.preventDefault();let [x,y]=pos(e),z=Math.min(9,Math.max(1,zoom*(e.deltaY<0?1.25:.8)));ox=x-(x-ox)*z/zoom;oy=y-(y-oy)*z/zoom;zoom=z;hover=spot(e)}
cv.ondblclick=e=>{zoom=1;ox=oy=0;hover=spot(e)}
cv.oncontextmenu=e=>e.preventDefault()
cv.onpointerdown=e=>{if(e.button!==0)return;down=pos(e);drag=false;cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{if(down){let p=pos(e),dx=p[0]-down[0],dy=p[1]-down[1];if(Math.hypot(dx,dy)>5||drag){drag=true;ox+=dx;oy+=dy;down=p}}hover=spot(e)}
cv.onpointerleave=()=>hover=null
cv.onpointercancel=()=>down=null
cv.onpointerup=e=>{
 if(g.over||g.lost)return
 let p=spot(e)
 const [sx,sy]=pos(e)
 const outside=sx<ox||sy<oy||sx>=ox+1200*zoom||sy>=oy+1200*zoom
 if(e.button===2){
  if(building||casting||order)cancelCommand()
  else if(!outside)moveWorker(e)
  return
 }
 if(e.button!==0||!down)return
 down=null;if(drag||outside)return
 if(choice){
  if(!g.build(choice,p.x,p.y,null,e.shiftKey))return msg(g.can(p.x,p.y)?'金幣不足':'這裡無法建造，請重新選擇位置')
  msg('已安排建造 '+clean(U[choice].Name))
  if(!e.shiftKey||g.gold<+U[choice].goldcost)selectUnit(true)
  return
 }
 if(order==='move')return moveWorker(e)
 if(order){
  const ok=g.order(order,p.x,p.y)
  msg(spellNames[order]+(ok?' · 已施放':' · 目標無效、距離太遠或冷卻中'))
  if(ok){order=null;hud()}
  return
 }
 let t=g.towers.find(t=>Math.abs(t.x-p.x)<64&&Math.abs(t.y-p.y)<64)??g.towers.find(t=>dist(t,p)<85**2)
 if(casting){msg(g.cast(chosen,casting,t)?'已施放':'超出距離或目標無效');casting=null;return}
 if(t&&t.owner!==g.slot){msg(g.bots.has(t.owner)?'P'+(t.owner+1)+' 電腦 · '+clean(U[t.id].Name)+' · 擊殺 '+t.kills:'請先切換至 P'+(t.owner+1));return}
 if(t){selectUnit(false,t);msg('選擇升級分支，或按出售取回金幣');return}
 if(dist(g.workers[g.slot],p)<150**2)selectWorker.click()
}
function dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()}
function draw(){
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#0b1712';c.fillRect(0,0,1200,1200)
 c.save();c.setTransform(zoom,0,0,zoom,ox,oy)
 c.beginPath();c.rect(0,0,1200,1200);c.clip()
 c.drawImage(ground,0,0,1200,1200)
 c.translate(600,600);c.scale(1/10.24,-1/10.24)
 for(let [i,k] of [...starts].entries()){
 let r=R[k],x=(r[0]+r[2])/2,y=(r[1]+r[3])/2
 c.save();c.translate(x,y);c.scale(1,-1);c.fillStyle=i===g.slot?'#ddff88':'#ede3b285';c.font='bold 180px monospace';c.textAlign='center';c.fillText((i===g.slot?'⚑ ':'')+'P'+(i+1),0,60);c.restore()
 }
 let p=order?null:chosen||(choice&&hover)
 if(p){let u=U[chosen?.id||choice],ok=chosen||g.can(p.x,p.y)
 dot(p.x,p.y,casting?+A[casting].Rng1:(+u.weapsOn&&+u.rangeN1||Math.max(0,...skills(u).map(a=>+a.Area1))||700),ok?'#b8ffc522':'#ff87661a');c.lineWidth=10;c.strokeStyle=ok?'#ceff96':'#ff835e';c.stroke();c.strokeRect(p.x-64,p.y-64,128,128)
 if(choice){c.save();c.globalAlpha=.64
 if(!drawModel({...p,id:choice,owner:g.slot},202))badge(choice,p.x,p.y,112)
 c.fillStyle=ok?'#63ff8077':'#ff3124cc';c.fillRect(p.x-64,p.y-64,128,128);c.restore()}}
 for(let t of g.towers){
 let u=U[t.id],col=colors[u.atkType1]||'#fff'
 c.globalAlpha=t.planned?.42:t.selling?.55:1
 if(!drawModel(t,202)){turret(t,u,col);badge(t.id,t.x,t.y,112)}else{c.strokeStyle=chosen===t?"#f4ffad":col;c.lineWidth=9;c.strokeRect(t.x-64,t.y-64,128,128)}c.globalAlpha=1
 if(t.duration>0||t.storm>0)dot(t.x,t.y,24,'#fff')
 if(t.work>0){c.fillStyle='#ffce72';c.fillRect(t.x-64,t.y+76,128*t.work/(+u.bldtm||1),16)}
 if(t.owner!==g.slot){c.strokeStyle='#93c6ff';c.strokeRect(t.x-80,t.y-80,160,160)}
 }
 if(!g.lost)for(let id of g.players){
  const b=g.workers[id]
  if(id===g.slot&&workerSelected){dot(b.x,b.y,110,'#76ff6740');c.strokeStyle='#8cff64';c.lineWidth=14;c.stroke()}
  if(id===g.slot&&order){
   const a=A[order]
   if(a&&a.code!=='AEbl'){dot(b.x,b.y,+a.Rng1,'#9ad5ff1c');c.strokeStyle='#bcedff';c.lineWidth=11;c.stroke()}
   if(hover){dot(hover.x,hover.y,+a?.Area1||64,'#ffc36d5a')}
  }
  if(b.channel){
   const p=b.channel
   dot(p.x,p.y,+p.a.Area1,'#b493e98c')
   dot(p.x,p.y,+p.a.Area1*(1-p.tick/p.a.DataB1),'#66388a66')
  }
  if(b.queue.length){c.beginPath();c.moveTo(b.x,b.y);for(const q of b.queue)c.lineTo(q.x,q.y);c.strokeStyle='#ffffabaf';c.lineWidth=10;c.setLineDash([45,35]);c.stroke();c.setLineDash([])}
  if(drawModel(b,196)){
   c.strokeStyle=id===g.slot?'#fff591':'#a2c9fb';c.lineWidth=9;c.beginPath();c.ellipse(b.x,b.y,78,43,0,0,Math.PI*2);c.stroke();continue
  }
  dot(b.x,b.y,67,'#182421');dot(b.x,b.y,48,id===g.slot?'#fff591':'#a2c9fb')
  c.fillStyle='#293319';c.fillRect(b.x-26,b.y-6,52,12);c.fillRect(b.x-6,b.y-26,12,52)
 }
 for(let e of g.mobs)creep(e)
 for(let shot of g.pending){
 if(shot.delay>0)continue
 if(shot.spell){
  dot(shot.x,shot.y,42,'#72bfff88');dot(shot.x,shot.y,21,'#ddf8ff')
  continue
 }
 const d=Math.sqrt(dist(shot,shot.target)),elapsed=Math.hypot(shot.x-shot.startX,shot.y-shot.startY)
 const y=shot.y+4*shot.arc*d*elapsed/(elapsed+d||1)
 dot(shot.x,y,22,colors[shot.u.atkType1]||'#fff');dot(shot.x,y,10,'white')
 }
 for(let s of g.shots){c.globalAlpha=s.life/.14;dot(s.x,s.y,80-s.life*270,colors[s.type]||'white')}c.globalAlpha=1
 c.restore()
 if(g.over||started&&!playing&&!hover){c.fillStyle='#071913ce';c.fillRect(0,532,1200,136);c.textAlign='center';c.font='bold 48px system-ui';c.fillStyle='#fff6cd';c.fillText(g.over||'暫停',600,614)}
}
function hud(){
 $('mapHint').textContent=g.hint
 const b=g.workers[g.slot]
 for(const btn of bar.querySelectorAll('[data-order]')){
  const k=btn.dataset.order,a=A[k],cd=Math.ceil(b?.cd[k]||0)
  btn.disabled=!b||!!g.over||cd>0;btn.className=k===order?'on':''
  const label=a?spellNames[k]+' ['+a.Hotkey+']'+(cd?' · 剩 '+cd+'s':''):'移動'
  if(btn.textContent!==label)btn.replaceChildren(portrait(k,24),label)
 }
 wd.textContent=b?(b.channel?'死亡凋零 · 剩 '+b.channel.time.toFixed(1)+' 秒':b.queue.length?'待執行 '+b.queue.length:'待命'):''
 if(chosen){
  if(!g.towers.includes(chosen)){chosen=null;menu()}
  else $('sell').textContent=chosen.planned||chosen.work>0?'取消施工':chosen.selling?'出售中':'出售 [E] +'+fmt(U[chosen.id].points)
 }
 if(g.lost&&chosen){chosen=null;menu()}
 if(g.lost&&!g.over)msg(g.lost+'　'+Math.ceil(g.retry)+'s')
 else if(g.won&&!g.lost)msg(g.won)
 
 Array.from($('teams').children).forEach((b,i)=>{let id=g.players[i],a=g.accounts[id];b.className=g.slot===id?'on':'';b.textContent='P'+(id+1)+(g.bots.has(id)?' 電腦':g.bots.size?' 你':'')+' ◆ '+fmt(a.gold)+' · '+a.score+'分'})
 if(chosen&&!$('cast').hidden){
 let a=chosen.skills.find(a=>abilityNames[a.code])
 $('cast').replaceChildren(portrait(a.alias,24),a.Name||abilityNames[a.code],chosen.reload>0?' '+Math.ceil(chosen.reload)+'s':'')
 $('cast').disabled=chosen.reload>0||chosen.work>0
 }
 let n=W[g.wave];$('upcoming').textContent=n?'即將出現 · '+clean(U[n.id].Name)+' · '+(U[n.id].targType==='air'?'飛行':'地面'):'最終波'
 let w=W[Math.max(0,g.wave-1)],u=U[w.id]
 for(let b of $('menu').children){
 const u=U[b.dataset.key],locked=u.Requires==='R000'&&!g.tech
 b.disabled=!!(chosen&&(chosen.planned||chosen.work>0||chosen.selling))
 b.style.opacity=locked||+u.goldcost>g.gold?'.57':'1'
 if(locked)b.title='第 43 波解鎖'
 else b.title=clean(u.Ubertip)
 }
 $('stats').innerHTML='<b>◆ '+fmt(g.gold)+'</b> <span>波次 '+g.wave+' / 45</span><span>積分 '+fmt(g.score)+'</span>'
 $('clock').textContent=g.over||g.lost||g.won||(!g.wave?'首波':g.wave===45?'停止出怪':'下一波')+'倒數 '+Math.ceil(g.timer-1e-7)+'s'
 $('wave').textContent='場上 '+g.board+' / '+rules.defeatAt+'　'+(g.wave?w.display:'')
 $('risk').value=g.board
 const st=unitStats(u,g.hp)
 const statLine=clean(u.Name)+' · HP '+fmt(st.max)+' · '+u.defType+' '+Number(st.armor.toFixed(2))
 if($('enemy').textContent!==statLine)$('enemy').replaceChildren(portrait(w.id,34),statLine)
}
let prev=0,acc=0
function frame(now){
 if(!started&&prev)g.moveBeforeStart(Math.min(.2,(now-prev)/1000))
 if(playing){acc+=Math.min(.2,(now-prev)/1000)*rate;while(acc>=.025){g.step(.025);acc-=.025}
 if(g.over){playing=false;track?.pause();msg('本局結束 · 點擊再玩一局可重新配置');$('go').textContent='再玩一局'}}
 if(musicEnabled&&(musicWave!==g.wave||!playing))syncMusic()
 prev=now;if(now-stamp>100){hud();stamp=now}draw();requestAnimationFrame(frame)
}
$('list').innerHTML='<table><tr><th>波次</th><th>單位</th><th>類型</th><th>基礎 HP</th><th>護甲</th></tr>'+W.map((w,i)=>{let u=U[w.id];return '<tr><td>'+(i+1)+'</td><td>'+clean(u.Name)+'</td><td>'+u.targType+' '+w.kind+'</td><td>'+fmt(u.HP)+'</td><td>'+u.defType+' '+(u.def||0)+'</td></tr>'}).join('')+'</table><table><tr><th>攻擊</th>'+types.map(k=>'<th>'+k+'</th>').join('')+'</tr>'+Object.entries(MAP.damage).map(([k,v])=>'<tr><td>'+k+'</td>'+v.map(n=>'<td>'+n*100+'%</td>').join('')+'</tr>').join('')+'</table>'
$('chat').onsubmit=e=>{
 e.preventDefault()
 let cmd=$('command').value.trim().toLowerCase()
 if(/^-[k]ick [2-8]$/.test(cmd)&&started&&g.kick(Number(cmd.slice(-1))-1)){
  roster(true);$('reply').textContent='P'+cmd.slice(-1)+' <Left Game>'
 }else if(cmd.includes('-clear')&&g.clear())$('reply').textContent='P1 +'+rules.clear+' · 已清場'
 else if(Object.keys(rules.commands).some(k=>cmd.includes(k)))$('reply').textContent=Object.entries(rules.commands).filter(([k])=>cmd.includes(k)).map(([,v])=>v).join(' ')
 else $('reply').textContent='支援 -boss -air -hero -immune'
 $('command').value=''
}
fresh();hud();requestAnimationFrame(frame)
