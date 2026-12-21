// Render a cached terrain layer from the map's 384 x 384 pathing cells.
const ground=document.createElement('canvas')
ground.width=ground.height=2304
const pen=ground.getContext('2d')
function paintTerrain(){
 let seed=992
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 pen.fillStyle='#13281d';pen.fillRect(0,0,2304,2304)
 for(let y=0;y<384;y++)for(let x=0;x<384;x++){
 const idx=(383-y)*384+x,cell=mask.charCodeAt(idx)
 if(cell===206)continue
 const road=cell===72,border=[1,-1,384,-384].some(off=>mask.charCodeAt(idx+off)!==cell)
 let n=rnd()*5+Math.sin(x/8)*1.5+Math.cos(y/5)
 pen.fillStyle=road?'hsl(40 28% '+(border?34:49+n)+'%)':'hsl(113 32% '+(border?18:24+n)+'%)'
 pen.fillRect(x*6,y*6,6,6)
 if(road&&x%3===0&&y%2===0){
 pen.fillStyle='#3625192e';pen.fillRect(x*6-(y%4?9:0),y*6,17,1);pen.fillRect(x*6-(y%4?9:0),y*6-11,1,11)
 }else if(!road&&rnd()<.22){
 pen.fillStyle=rnd()<.5?'#d6e78e32':'#07190433';pen.fillRect(x*6,y*6,2,5);pen.fillRect(x*6+3,y*6+2,1,3)
 }
 }
 if(terrain.naturalWidth){pen.globalAlpha=.21;pen.drawImage(terrain,0,0,2304,2304);pen.globalAlpha=1}
}
function turret(t,u,col){
 c.save();c.translate(t.x,t.y)
 c.fillStyle='#0c1518';c.fillRect(-71,-85,142,149)
 c.fillStyle=chosen===t?'#fff1ac':'#626560';c.fillRect(-66,-60,132,124)
 c.fillStyle='#252b30';c.fillRect(-54,-48,108,104)
 for(let x of [-60,34])for(let y of [-54,38]){c.fillStyle='#a7a697';c.fillRect(x,y,26,26)}
 c.fillStyle=col;c.strokeStyle=col;c.lineWidth=12
 if(!+u.weapsOn||!u.rangeN1){
 c.rotate(Math.PI/4);c.strokeRect(-33,-33,66,66);dot(0,0,16,col)
 }else if(u.weapTp1==='msplash'){
 dot(0,0,46,'#111');c.stroke();dot(0,0,24,col)
 }else if(u.weapTp1==='mbounce'){
 c.beginPath();c.moveTo(0,60);c.lineTo(42,-38);c.lineTo(-42,-38);c.closePath();c.fill();dot(0,0,14,'#121d28')
 }else{
 for(let x of [-30,0,30])c.fillRect(x-8,-30,16,x?60:88)
 }
 c.restore()
}
const spriteAtlas=new Image()
spriteAtlas.src=ACTOR_IMG
function drawModel(unit,size,local=false){
 const spec=ACTORS[unit.id]
 if(!spec||!spriteAtlas.naturalWidth)return false
 const dx=unit.tx-unit.x,dy=unit.ty-unit.y
 let angle=spec.dirs===4?(Math.abs(dx)>Math.abs(dy)?dx>0?3:1:dy>0?2:0):0
 let frame=Math.floor((g.elapsed*1000%Math.max(1,spec.period))/Math.max(1,spec.period)*spec.frames)
 if(unit.stun>0)frame=0
 const n=spec.index+angle*spec.frames+frame
 c.save();if(!local)c.translate(unit.x,unit.y);c.scale(1,-1)
 c.fillStyle='#0007';c.beginPath();c.ellipse(0,size*.19,size*.36,size*.14,0,0,Math.PI*2);c.fill()
 c.drawImage(spriteAtlas,n%72*64,Math.floor(n/72)*64,64,64,-size*.5,-size*.74,size,size)
 c.restore();return true
}
function creep(e){
 let r=e.boss?82:e.air?53:45
 let shade=e.boss?'#ffb436':e.air?'#80cdff':e.immune?'#d6a1ff':'#ff624a'
 c.save();c.translate(e.x,e.y)
 c.fillStyle='#551c14aa';c.strokeStyle=shade;c.lineWidth=10
 c.beginPath();c.ellipse(0,0,r*1.1,r*.55,0,0,Math.PI*2);c.fill();c.stroke()
 if(!drawModel(e,r*4.3,true)){
 dot(0,-12,r+10,'#1f120ec9')
 if(e.air){c.fillStyle=e.web>0?'#bebebc':'#fffbe8';c.beginPath();c.moveTo(-100,64);c.lineTo(0,28);c.lineTo(100,64);c.lineTo(0,-40);c.fill()}
 c.fillStyle=shade;c.fillRect(-r*.8,-r*.8,r*1.6,r*1.6)
 if(e.boss){for(let x of [-58,0,58])c.fillRect(x-13,50,26,53)}
 c.fillStyle='#381d26';c.fillRect(-.67*r,-r*.3,1.34*r,.68*r)
 c.fillStyle='#fff6a7';for(let x of [-.49,.18])c.fillRect(x*r,-4,r*.32,r*.3)
 if(zoom>=2||e.boss)badge(e.id,0,0,r*1.7)
 }else if(e.boss||e.immune||e.air){dot(0,-r*.55,14,shade)}
 if(e.poison>0||e.slow>0||e.stun>0){c.strokeStyle=e.poison>0?'#bcff44':'#8ceaff';c.lineWidth=10;c.beginPath();c.arc(0,0,r+13,0,7);c.stroke()}
 if(e.hp<e.max){c.fillStyle='#131511';c.fillRect(-69,r+25,138,25);c.fillStyle='#baff73';c.fillRect(-66,r+28,132*e.hp/e.max,19)}
 c.restore()
}
