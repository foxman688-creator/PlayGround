(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = 1200, H = 660;
  const bestNode = document.getElementById('bestScore');
  const ammoNode = document.getElementById('ammoLabel');
  const ammoMeter = document.getElementById('ammoMeter');
  const weaponNameNode = document.getElementById('weaponName');
  const weapons = ['PLASMA BURST', 'TRI-NOVA', 'SEEKER ROCKET'];
  const soundBtn = document.getElementById('soundBtn');
  let best = Number(localStorage.getItem('flipFuryBest') || 0);
  bestNode.textContent = String(best).padStart(6, '0');
  const state = {
    mode: 'title', time: 0, distance: 0, speed: 390, score: 0, health: 3,
    ammo: 3, weapon: 0, polarity: 1, x: 235, xVelocity: 0, flipCooldown: 0,
    hurtTimer: 0, shake: 0, spawn: 1, pickupSpawn: 5, obstacles: [], pickups: [],
    shots: [], particles: [], stars: [], sound: true, muted: false, last: 0,
  };
  const keys = new Set();
  let audio;
  for (let i=0;i<90;i++) state.stars.push({x:Math.random()*W,y:Math.random()*H*.57,r:Math.random()*1.5+.3,a:Math.random()*.55+.15});

  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const rand = (a,b) => a + Math.random()*(b-a);
  const laneY = polarity => polarity === 1 ? 466 : 194;
  function beep(freq=440,duration=.07,type='sawtooth',gain=.025) {
    if (!state.sound || state.mode==='title' && state.muted) return;
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration); } catch(e) {}
  }
  function startGame(){
    state.mode='playing'; state.time=0; state.distance=0; state.speed=390; state.score=0; state.health=3; state.ammo=3; state.weapon=0; state.polarity=1; state.x=235; state.xVelocity=0; state.flipCooldown=0; state.hurtTimer=0; state.shake=0; state.spawn=.8; state.pickupSpawn=4; state.obstacles=[];state.pickups=[];state.shots=[];state.particles=[];syncAmmo(); beep(520,.11,'square');
  }
  function syncAmmo(){ammoNode.textContent=`× ${state.ammo}`;ammoMeter.style.width=`${state.ammo/5*100}%`;weaponNameNode.textContent=weapons[state.weapon];}
  function cycleWeapon(){state.weapon=(state.weapon+1)%weapons.length;syncAmmo();beep(460+state.weapon*120,.09,'triangle');}
  function togglePause(){if(state.mode==='playing')state.mode='paused';else if(state.mode==='paused')state.mode='playing';}
  function flip(){if(state.mode!=='playing'||state.flipCooldown>0)return;state.polarity*=-1;state.flipCooldown=.52;state.particles.push({x:state.x,y:laneY(state.polarity),life:.45,max:.45,type:'flip'});beep(240,.16,'triangle',.04);}
  function fire(){if(state.mode!=='playing'||state.ammo<1)return;state.ammo--;syncAmmo();const y=laneY(state.polarity)-3;if(state.weapon===1){for(const spread of [-19,0,19])state.shots.push({x:state.x+53,y:y+spread,life:1.7,kind:'nova'});}else state.shots.push({x:state.x+53,y,life:1.7,kind:state.weapon===2?'rocket':'plasma'});state.particles.push({x:state.x+55,y,life:.2,max:.2,type:'muzzle'});beep(state.weapon===2?85:state.weapon===1?260:130,.12,'sawtooth',.035);}
  function burst(x,y,color,count=12){for(let i=0;i<count;i++){const a=rand(0,Math.PI*2),v=rand(45,260);state.particles.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rand(.25,.65),max:.65,color,type:'spark'});}}
  function spawnObstacle(){const type=Math.random()<.28?'drone':Math.random()<.2?'mine':'block';const lane=Math.random()<.5?1:-1;state.obstacles.push({x:W+70,y:laneY(lane),lane,type,w:type==='block'?66:55,h:type==='block'?52:48,hit:false,phase:rand(0,6)});state.spawn=rand(.95,1.65)*Math.max(.58,1-state.distance/8500);}
  function spawnPickup(){const lane=Math.random()<.5?1:-1;state.pickups.push({x:W+50,y:laneY(lane),lane,phase:rand(0,6)});state.pickupSpawn=rand(5.5,8);}
  function damage(obj){if(state.hurtTimer>0)return;state.health--;state.hurtTimer=1.35;state.shake=12;burst(state.x+20,laneY(state.polarity),'#ff7048',20);beep(90,.3,'square',.05);obj.hit=true;if(state.health<=0){state.mode='over';state.score=Math.floor(state.distance);if(state.score>best){best=state.score;localStorage.setItem('flipFuryBest',best);bestNode.textContent=String(best).padStart(6,'0');}}}
  function update(dt){
    state.time+=dt;state.shake=Math.max(0,state.shake-dt*28);state.hurtTimer=Math.max(0,state.hurtTimer-dt);state.flipCooldown=Math.max(0,state.flipCooldown-dt);
    if(state.mode!=='playing')return;
    state.speed=Math.min(780,390+state.distance*.025);state.distance+=state.speed*dt*.1;state.score=Math.floor(state.distance);
    const steering=(keys.has('ArrowLeft')||keys.has('a')||keys.has('A')?1:0)-(keys.has('ArrowRight')||keys.has('d')||keys.has('D')?1:0);
    state.xVelocity+=(steering*430-state.xVelocity)*Math.min(1,dt*7);state.x=clamp(state.x+state.xVelocity*dt,135,470);
    state.spawn-=dt;if(state.spawn<=0)spawnObstacle();state.pickupSpawn-=dt;if(state.pickupSpawn<=0)spawnPickup();
    const scroll=state.speed*dt;
    for(const o of state.obstacles){o.x-=scroll;o.phase+=dt*4;if(!o.hit&&Math.abs(o.x-state.x)<52&&o.lane===state.polarity&&state.hurtTimer<=0)damage(o);}
    state.obstacles=state.obstacles.filter(o=>o.x>-100&&!o.hit);
    for(const p of state.pickups){p.x-=scroll;if(!p.hit&&Math.abs(p.x-state.x)<48&&p.lane===state.polarity){p.hit=true;state.ammo=Math.min(5,state.ammo+1);syncAmmo();burst(p.x,p.y,'#d7ff43',15);beep(780,.11,'triangle');}}
    state.pickups=state.pickups.filter(p=>p.x>-80&&!p.hit);
    for(const s of state.shots){s.x+=850*dt;s.life-=dt;for(const o of state.obstacles){if(!o.hit&&s.x>o.x-35&&s.x<o.x+35&&Math.abs(s.y-o.y)<55){o.hit=true;s.life=0;burst(o.x,o.y,'#ff7048',19);state.score+=120;beep(300,.1,'square');break;}}}
    state.shots=state.shots.filter(s=>s.life>0&&s.x<W+80);
    for(const p of state.particles){p.life-=dt;if(p.type==='spark'){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=180*dt;p.vx*=.985;}}
    state.particles=state.particles.filter(p=>p.life>0);
    if(keys.has('x')||keys.has('X')){if(!state.fireHold){fire();state.fireHold=true;}}else state.fireHold=false;
  }
  function roundRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}}
  function text(str,x,y,size,color,font='DM Mono',align='left',weight='400'){ctx.font=`${weight} ${size}px '${font}', monospace`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(str,x,y);}
  function drawBackground(){
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#101926');sky.addColorStop(.55,'#202936');sky.addColorStop(1,'#111922');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    for(const s of state.stars){ctx.globalAlpha=s.a;ctx.fillStyle='#d9ebd7';ctx.fillRect((s.x-state.time*8%W+W)%W,s.y,s.r,s.r);}ctx.globalAlpha=1;
    const sun=ctx.createRadialGradient(850,275,8,850,275,150);sun.addColorStop(0,'#fda267');sun.addColorStop(.38,'#d65e53');sun.addColorStop(1,'#d65e5300');ctx.fillStyle=sun;ctx.fillRect(670,95,360,360);
    ctx.fillStyle='#29323a';ctx.beginPath();ctx.moveTo(0,350);for(let x=0;x<=W;x+=70)ctx.lineTo(x,300+Math.sin(x*.013+state.time*.08)*36+Math.sin(x*.026)*18);ctx.lineTo(W,480);ctx.lineTo(0,480);ctx.fill();
    ctx.fillStyle='#202a33';ctx.beginPath();ctx.moveTo(0,385);for(let x=0;x<=W;x+=45)ctx.lineTo(x,350+Math.sin(x*.02+state.time*.12)*28);ctx.lineTo(W,510);ctx.lineTo(0,510);ctx.fill();
    // Distant industrial silhouettes
    for(let i=0;i<11;i++){let x=(i*137-state.time*25%137+W)%W;let ht=35+(i*31%70);ctx.fillStyle=i%2?'#18232b':'#1b252e';ctx.fillRect(x,365-ht,34+(i*17%35),ht);ctx.fillStyle='#ff88535a';ctx.fillRect(x+9,375-ht,4,3);ctx.fillRect(x+21,375-ht,4,3);}
    const floor=ctx.createLinearGradient(0,480,0,H);floor.addColorStop(0,'#151f27');floor.addColorStop(1,'#090e14');ctx.fillStyle=floor;ctx.fillRect(0,480,W,H-480);
    for(let i=0;i<30;i++){let x=(i*67-state.time*state.speed*.14%67+W)%W;ctx.fillStyle='#62717a';ctx.globalAlpha=.2;ctx.fillRect(x,500+(i*41%160),2,1);ctx.globalAlpha=1;}
  }
  function drawRoad(){
    // Magnet-rail spine between the two drive surfaces
    const road=ctx.createLinearGradient(0,145,0,520);road.addColorStop(0,'#29333a');road.addColorStop(.12,'#1a232b');road.addColorStop(.5,'#131b23');road.addColorStop(.88,'#1a232b');road.addColorStop(1,'#303940');ctx.fillStyle=road;ctx.fillRect(0,145,W,375);
    ctx.fillStyle='#111a22';ctx.fillRect(0,154,W,20);ctx.fillRect(0,492,W,20);
    // luminous rails
    ctx.fillStyle='#d7ff43';ctx.globalAlpha=.75;ctx.fillRect(0,151,W,3);ctx.fillRect(0,512,W,3);ctx.globalAlpha=1;
    ctx.fillStyle='#ff7048';ctx.globalAlpha=.85;ctx.fillRect(0,172,W,2);ctx.fillRect(0,490,W,2);ctx.globalAlpha=1;
    // lane surface strips
    ctx.fillStyle='#333b40';ctx.fillRect(0,179,W,63);ctx.fillRect(0,425,W,63);
    ctx.fillStyle='#41494b';ctx.fillRect(0,180,W,2);ctx.fillRect(0,486,W,2);
    // lane dashes and magnetic pads
    const offset=(state.distance*10)%126;
    for(let x=-140+offset;x<W;x+=126){ctx.fillStyle='#7b8583';ctx.globalAlpha=.35;ctx.fillRect(x,224,54,2);ctx.fillRect(x,440,54,2);ctx.globalAlpha=1;
      ctx.fillStyle='#171f24';ctx.fillRect(x+8,163,36,9);ctx.fillRect(x+8,499,36,9);ctx.fillStyle='#70d9d0';ctx.globalAlpha=.38;ctx.fillRect(x+12,165,28,2);ctx.fillRect(x+12,501,28,2);ctx.globalAlpha=1;
    }
    // center warning seams
    ctx.setLineDash([12,15]);ctx.lineWidth=2;ctx.strokeStyle='#718087';ctx.globalAlpha=.24;ctx.beginPath();ctx.moveTo(0,322);ctx.lineTo(W,322);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
    // gantries in the distance
    for(let i=0;i<4;i++){let x=((i*390-state.distance*12)%1560+1560)%1560;ctx.strokeStyle='#56636a';ctx.lineWidth=4;ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(x,147);ctx.lineTo(x,128);ctx.lineTo(x+90,128);ctx.lineTo(x+90,147);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle='#d7ff43';ctx.fillRect(x+13,132,8,3);ctx.fillRect(x+29,132,8,3);ctx.fillStyle='#ff7048';ctx.fillRect(x+70,132,8,3);}
  }
  function drawVehicle(x,y,scale=1,flipVertical=false){
    ctx.save();ctx.translate(x,y);if(flipVertical)ctx.scale(1,-1);ctx.scale(scale,scale);
    // motion glow
    const g=ctx.createRadialGradient(-20,6,2,-20,6,78);g.addColorStop(0,'#65e8dd40');g.addColorStop(1,'#65e8dd00');ctx.fillStyle=g;ctx.fillRect(-100,-55,170,110);
    // shadow
    ctx.fillStyle='#03070a';ctx.globalAlpha=.6;ctx.beginPath();ctx.ellipse(0,23,49,9,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
    // wheels
    for(const wx of [-27,27]){roundRect(wx-11,10,22,19,5,'#101317','#687277');ctx.fillStyle='#8e9999';ctx.fillRect(wx-8,17,16,3);ctx.fillStyle='#171d20';ctx.fillRect(wx-8,12,3,13);ctx.fillRect(wx+5,12,3,13);}
    // chassis
    ctx.beginPath();ctx.moveTo(-48,8);ctx.lineTo(-43,-9);ctx.lineTo(-27,-15);ctx.lineTo(-16,-29);ctx.lineTo(18,-29);ctx.lineTo(31,-13);ctx.lineTo(43,-9);ctx.lineTo(50,4);ctx.lineTo(47,12);ctx.lineTo(-43,12);ctx.closePath();ctx.fillStyle='#e34b37';ctx.fill();ctx.strokeStyle='#ff9371';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#252f37';ctx.beginPath();ctx.moveTo(-18,-26);ctx.lineTo(-10,-40);ctx.lineTo(13,-40);ctx.lineTo(25,-15);ctx.lineTo(-26,-15);ctx.closePath();ctx.fill();ctx.strokeStyle='#69d6d0';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#c8f5ed';ctx.globalAlpha=.76;ctx.beginPath();ctx.moveTo(-10,-37);ctx.lineTo(10,-37);ctx.lineTo(19,-18);ctx.lineTo(-22,-18);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
    ctx.fillStyle='#f8d36f';ctx.fillRect(41,-3,7,5);ctx.fillStyle='#ff4f36';ctx.fillRect(-47,-3,5,6);ctx.fillStyle='#22282b';ctx.fillRect(-3,-13,10,4);
    // side stripe
    ctx.fillStyle='#d7ff43';ctx.fillRect(-34,0,54,3);ctx.fillStyle='#fff';ctx.globalAlpha=.75;ctx.font="bold 8px 'DM Mono'";ctx.fillText('07',-6,9);ctx.globalAlpha=1;
    // magnetic field ring
    ctx.strokeStyle='#d7ff43';ctx.globalAlpha=.2;ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(0,27,55,5,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    ctx.restore();
  }
  function drawObstacle(o){
    ctx.save();ctx.translate(o.x,o.y);
    if(o.type==='block'){
      ctx.shadowColor='#ff7048';ctx.shadowBlur=17;roundRect(-31,-23,62,45,5,'#a83d32','#ff8b62');ctx.shadowBlur=0;ctx.fillStyle='#2a2528';ctx.fillRect(-23,-16,46,6);ctx.fillStyle='#ffb25f';for(let i=0;i<4;i++)ctx.fillRect(-23+i*13,-5,7,19);ctx.fillStyle='#24282b';ctx.fillRect(-31,18,62,6);ctx.fillStyle='#f9df9a';ctx.fillRect(-22,20,8,2);ctx.fillRect(14,20,8,2);
    }else if(o.type==='drone'){
      const bob=Math.sin(o.phase)*5;ctx.translate(0,bob);ctx.shadowColor='#ff694b';ctx.shadowBlur=18;ctx.fillStyle='#f2543d';ctx.beginPath();ctx.moveTo(-28,2);ctx.lineTo(-16,-13);ctx.lineTo(18,-13);ctx.lineTo(29,2);ctx.lineTo(15,12);ctx.lineTo(-16,12);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#ffd384';ctx.fillRect(-6,-7,12,5);ctx.strokeStyle='#ffb965';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-24,16);ctx.lineTo(-31,22);ctx.moveTo(24,16);ctx.lineTo(31,22);ctx.stroke();ctx.fillStyle='#f04a39';ctx.fillRect(-42,-2,22,4);ctx.fillRect(20,-2,22,4);
    }else{
      ctx.rotate(state.time*2);ctx.shadowColor='#ff4f48';ctx.shadowBlur=20;ctx.fillStyle='#fa5746';ctx.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?14:27;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#ffdc8a';ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ff8560';ctx.stroke();
    }
    ctx.restore();
  }
  function drawPickup(p){const bob=Math.sin(state.time*4+p.phase)*6;ctx.save();ctx.translate(p.x,p.y+bob);ctx.shadowColor='#d7ff43';ctx.shadowBlur=20;ctx.fillStyle='#d7ff43';ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(17,0);ctx.lineTo(0,20);ctx.lineTo(-17,0);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#26332b';ctx.beginPath();ctx.moveTo(3,-11);ctx.lineTo(-6,1);ctx.lineTo(0,1);ctx.lineTo(-3,11);ctx.lineTo(7,-3);ctx.lineTo(1,-3);ctx.closePath();ctx.fill();ctx.restore();}
  function drawHud(){
    // left sector tag
    roundRect(18,17,185,43,4,'#0b131bcc','#52605d');text('MAG-RAIL  /  SECTOR 07',30,34,9,'#aebbb7');text('RUN '+String(Math.floor(state.distance/100)+1).padStart(2,'0'),30,50,10,'#d7ff43');
    // score panel
    roundRect(954,17,226,70,4,'#0b131bcc','#52605d');text('DISTANCE',973,37,9,'#93a09f');text(String(Math.floor(state.distance)).padStart(6,'0'),973,69,29,'#f4f2e9','Barlow Condensed','left','700');text('M',1147,68,10,'#d7ff43');
    // health & boost
    text('HULL',26,92,8,'#87969a');for(let i=0;i<3;i++){ctx.fillStyle=i<state.health?'#ff7048':'#354047';ctx.beginPath();ctx.moveTo(27+i*25,103);ctx.lineTo(38+i*25,103);ctx.lineTo(45+i*25,111);ctx.lineTo(34+i*25,120);ctx.lineTo(23+i*25,111);ctx.closePath();ctx.fill();}
    text('VELOCITY',1070,111,8,'#87969a','DM Mono','right');text(`${Math.round(state.speed*.38)} KM/H`,1175,111,9,'#d7ff43','DM Mono','right');
    // gravity tag
    roundRect(18,567,179,42,4,'#0b131dcc','#52605d');ctx.fillStyle=state.polarity===1?'#d7ff43':'#4be4df';ctx.fillRect(18,567,3,42);text('MAGNETIC POLARITY',31,584,8,'#9aa7a5');text(state.polarity===1?'▼ ROAD SIDE':'▲ CEILING SIDE',31,599,10,state.polarity===1?'#d7ff43':'#4be4df');
    // weapon status / cooldown
    roundRect(1013,567,169,42,4,'#0b131dcc','#52605d');text('PLASMA BURST',1027,584,8,'#9aa7a5');text(`AMMO  ${state.ammo}`,1027,600,10,'#ff9672');
  }
  function overlay(title,subtitle,action){
    ctx.fillStyle='#050a10a8';ctx.fillRect(0,0,W,H);
    // scanline shimmer
    ctx.fillStyle='#d7ff4308';for(let y=0;y<H;y+=5)ctx.fillRect(0,y,W,1);
    roundRect(319,175,562,310,7,'#0d151fed','#657270');ctx.fillStyle='#d7ff43';ctx.fillRect(319,175,5,310);
    text('FLIP // FURY',354,222,12,'#d7ff43','DM Mono');text(title,354,285,53,'#f4f2e9','Barlow Condensed','left','800');text(subtitle,356,318,13,'#a5b2b4','Space Grotesk');
    roundRect(354,355,230,47,3,'#d7ff43');text(action,469,385,12,'#10170e','DM Mono','center','500');
    text('A / D  STEER',356,440,9,'#a2afb0');text('SPACE  FLIP',486,440,9,'#a2afb0');text('X  PLASMA',626,440,9,'#a2afb0');
    text(title==='READY TO RIDE'?'DODGE. FLIP. OBLITERATE.':title==='RUN ENDED'?'THE RAIL WINS THIS ROUND.': 'PAUSED — CATCH YOUR BREATH.',356,466,9,'#69797e');
    // graphic speed streaks
    ctx.strokeStyle='#d7ff4355';ctx.lineWidth=2;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(818,207+i*29);ctx.lineTo(852+Math.random()*20,207+i*29);ctx.stroke();}ctx.fillStyle='#ff7048';ctx.beginPath();ctx.moveTo(837,323);ctx.lineTo(857,336);ctx.lineTo(837,349);ctx.closePath();ctx.fill();
  }
  function draw(){
    ctx.save();if(state.shake>0)ctx.translate(rand(-state.shake,state.shake),rand(-state.shake*.45,state.shake*.45));
    drawBackground();drawRoad();
    // floating distance markers at track edges
    const markerOffset=(state.distance*8)%330;for(let i=0;i<5;i++){const x=(i*330-markerOffset+W+330)%W;ctx.fillStyle='#aab3ae';ctx.globalAlpha=.38;ctx.fillRect(x,152,22,2);ctx.fillRect(x,514,22,2);ctx.globalAlpha=1;}
    for(const p of state.pickups)drawPickup(p);for(const o of state.obstacles)drawObstacle(o);
    for(const s of state.shots){ctx.shadowColor='#ff9b61';ctx.shadowBlur=18;ctx.fillStyle='#fff1b0';ctx.beginPath();ctx.ellipse(s.x,s.y,18,5,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ff7048';ctx.beginPath();ctx.ellipse(s.x-7,s.y,8,3,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
    for(const p of state.particles){if(p.type==='spark'){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,3,3);ctx.globalAlpha=1;}else{const r=(1-p.life/p.max)*100;ctx.strokeStyle=p.type==='flip'?'#d7ff43':'#ffb266';ctx.globalAlpha=p.life/p.max;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y,r*.65,r*.25,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}}
    if(state.hurtTimer<=0||Math.floor(state.hurtTimer*12)%2===0)drawVehicle(state.x,laneY(state.polarity),1,state.polarity===-1);
    drawHud();ctx.restore();
    if(state.mode==='title')overlay('READY TO RIDE','The whole road is your playground.','CLICK  /  PRESS ENTER');
    else if(state.mode==='paused')overlay('PAUSED','Your ride is on hold.','PRESS  P  TO RESUME');
    else if(state.mode==='over')overlay('RUN ENDED',`Distance ${String(Math.floor(state.distance)).padStart(6,'0')} m   •   ${state.score} pts`,'CLICK  /  ENTER  TO RETRY');
  }
  function actionForKey(key){
    if(key===' '||key==='Spacebar'){if(state.mode==='title'||state.mode==='over')startGame();else if(state.mode==='playing')flip();return;}
    if(key==='Enter'){if(state.mode==='title'||state.mode==='over')startGame();else if(state.mode==='paused')state.mode='playing';return;}
    if(key==='p'||key==='P'||key==='Escape'){togglePause();return;}
  }
  window.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();keys.add(e.key);if(!e.repeat)actionForKey(e.key);});
  window.addEventListener('keyup',e=>{keys.delete(e.key);});
  canvas.addEventListener('pointerdown',()=>{if(state.mode==='title'||state.mode==='over')startGame();else if(state.mode==='paused')state.mode='playing';});
  function bindHold(id,key){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(key==='flip')flip();else if(key==='fire')fire();else keys.add(key);});const release=()=>{if(key!=='flip'&&key!=='fire')keys.delete(key);};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release);}
  bindHold('leftBtn','ArrowLeft');bindHold('rightBtn','ArrowRight');bindHold('flipBtn','flip');bindHold('fireBtn','fire');
  document.getElementById('cycleWeapon').addEventListener('click',cycleWeapon);
  soundBtn.addEventListener('click',()=>{state.sound=!state.sound;document.getElementById('soundState').textContent=state.sound?'ON':'OFF';soundBtn.querySelector('.sound-icon').textContent=state.sound?'♫':'♪';if(state.sound)beep(600,.08,'triangle');});
  let previous=0;function loop(now){const dt=Math.min(.04,(now-previous)/1000||0);previous=now;update(dt);draw();requestAnimationFrame(loop);}requestAnimationFrame(loop);
})();
