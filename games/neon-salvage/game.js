(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const livesEl = document.getElementById('lives');
  const timerEl = document.getElementById('timer');
  const fillEl = document.getElementById('progress-fill');
  const statusEl = document.getElementById('game-status');
  const pauseButton = document.getElementById('pause-button');
  const restartButton = document.getElementById('restart-button');
  const W = canvas.width, H = canvas.height;
  const TARGET = 12;
  const held = new Set();
  const keys = { ArrowUp:'up', KeyW:'up', ArrowDown:'down', KeyS:'down', ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right' };
  let player, shards, hazards, particles, score, lives, state, elapsed, invulnerable, lastTime, stars;
  const rand = (min,max) => min + Math.random() * (max-min);

  function reset() {
    score = 0; lives = 3; elapsed = 0; invulnerable = 0; state = 'playing'; held.clear(); particles = [];
    player = { x: 100, y: H/2, vx: 0, vy: 0, angle: 0, radius: 13 };
    hazards = [
      {x:300,y:155,vx:78,vy:55,r:24,phase:0.2}, {x:475,y:395,vx:-60,vy:76,r:30,phase:2.2},
      {x:660,y:170,vx:-84,vy:48,r:22,phase:4.3}, {x:775,y:405,vx:-48,vy:-68,r:27,phase:1.4},
      {x:495,y:245,vx:69,vy:-58,r:18,phase:3.1}
    ];
    shards = [];
    for(let i=0;i<TARGET;i++) {
      let p, tries=0;
      do { p={x:rand(75,W-55),y:rand(75,H-50),phase:rand(0,6.28)}; tries++; }
      while(tries<60 && (Math.hypot(p.x-player.x,p.y-player.y)<90 || hazards.some(h=>Math.hypot(p.x-h.x,p.y-h.y)<h.r+44) || shards.some(s=>Math.hypot(p.x-s.x,p.y-s.y)<42)));
      shards.push(p);
    }
    stars = Array.from({length:95},()=>({x:rand(0,W),y:rand(0,H),r:rand(.5,1.7),a:rand(.15,.7),tw:rand(0,6.28)}));
    updateHud(); updateButtons(); announce('Mission active. Recover all 12 shards to win. Each asteroid hit costs 1 hull; 3 hits end the mission.');
  }
  function updateHud(){
    scoreEl.textContent=String(score).padStart(2,'0');
    fillEl.style.width=`${score/TARGET*100}%`;
    [...livesEl.children].forEach((el,i)=>el.classList.toggle('inactive',i>=lives));
    livesEl.setAttribute('aria-label',`${lives} ${lives===1?'life':'lives'} remaining`);
    const t=Math.floor(elapsed), mm=String(Math.floor(t/60)).padStart(2,'0'), ss=String(t%60).padStart(2,'0');
    timerEl.textContent=`${mm}:${ss}`;
  }
  function announce(text){ statusEl.textContent=text; }
  function updateButtons(){
    const paused=state==='paused';
    pauseButton.innerHTML=paused?'▶ <span>RESUME</span>':'Ⅱ <span>PAUSE</span>';
    pauseButton.setAttribute('aria-label',paused?'Resume game':'Pause game');
    pauseButton.disabled=state==='won'||state==='lost';
  }
  function togglePause(){
    if(state==='playing'){state='paused';held.clear();announce('Game paused. Press P or activate Resume to continue.');}
    else if(state==='paused'){state='playing';announce('Mission resumed.');}
    updateButtons();
  }
  function restart(){reset();}
  pauseButton.addEventListener('click',togglePause);
  restartButton.addEventListener('click',restart);
  window.addEventListener('keydown',e=>{
    if(keys[e.code]){e.preventDefault();if(state==='playing')held.add(keys[e.code]);return;}
    if(e.repeat)return;
    if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();togglePause();}
    else if(e.code==='KeyR'){e.preventDefault();restart();}
  });
  window.addEventListener('keyup',e=>{if(keys[e.code])held.delete(keys[e.code]);});
  window.addEventListener('blur',()=>held.clear());
  document.querySelectorAll('.pad-button').forEach(btn=>{
    const dir=btn.dataset.dir;
    const down=e=>{e.preventDefault();if(state==='playing')held.add(dir);btn.classList.add('pressed');if(btn.setPointerCapture&&e.pointerId!==undefined)btn.setPointerCapture(e.pointerId);};
    const up=e=>{e.preventDefault();held.delete(dir);btn.classList.remove('pressed');};
    btn.addEventListener('pointerdown',down);btn.addEventListener('pointerup',up);btn.addEventListener('pointercancel',up);btn.addEventListener('lostpointercapture',up);
    btn.addEventListener('contextmenu',e=>e.preventDefault());
  });

  function makeBurst(x,y,color,n=12){for(let i=0;i<n;i++){const a=rand(0,Math.PI*2),s=rand(30,180);particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:rand(.35,.8),max:.8,color,r:rand(1.5,3.5)});}}
  function update(dt){
    if(state!=='playing')return;
    elapsed+=dt; invulnerable=Math.max(0,invulnerable-dt);
    let dx=(held.has('right')?1:0)-(held.has('left')?1:0), dy=(held.has('down')?1:0)-(held.has('up')?1:0);
    if(dx||dy){const m=Math.hypot(dx,dy);dx/=m;dy/=m;player.vx+=dx*365*dt;player.vy+=dy*365*dt;player.angle=Math.atan2(dy,dx)+Math.PI/2;}
    player.vx*=Math.pow(.91,dt*60);player.vy*=Math.pow(.91,dt*60);
    const max=235, speed=Math.hypot(player.vx,player.vy);if(speed>max){player.vx=player.vx/speed*max;player.vy=player.vy/speed*max;}
    player.x+=player.vx*dt;player.y+=player.vy*dt;
    if(player.x<22){player.x=22;player.vx=Math.abs(player.vx)*.5;}if(player.x>W-22){player.x=W-22;player.vx=-Math.abs(player.vx)*.5;}
    if(player.y<35){player.y=35;player.vy=Math.abs(player.vy)*.5;}if(player.y>H-22){player.y=H-22;player.vy=-Math.abs(player.vy)*.5;}
    for(const h of hazards){h.x+=h.vx*dt;h.y+=h.vy*dt;h.phase+=dt*1.6;if(h.x<h.r+10||h.x>W-h.r-10)h.vx*=-1;if(h.y<h.r+32||h.y>H-h.r-10)h.vy*=-1;}
    for(let i=shards.length-1;i>=0;i--){const s=shards[i];if(Math.hypot(player.x-s.x,player.y-s.y)<player.radius+12){shards.splice(i,1);score++;makeBurst(s.x,s.y,'#58fff0',15);updateHud();if(score===TARGET){state='won';held.clear();announce('Mission complete! All 12 shards recovered. Press R to fly again.');updateButtons();return;}}}
    if(invulnerable<=0){for(const h of hazards){if(Math.hypot(player.x-h.x,player.y-h.y)<player.radius+h.r*.78){lives--;invulnerable=1.45;makeBurst(player.x,player.y,'#ff70bd',22);player.vx=-Math.cos(player.angle-Math.PI/2)*140;player.vy=-Math.sin(player.angle-Math.PI/2)*140;updateHud();if(lives<=0){state='lost';held.clear();announce('Three asteroid hits. Hull depleted; mission failed. Press R or Restart Mission to try again.');updateButtons();}else announce(`Asteroid hit: 1 hull lost. ${lives} ${lives===1?'life':'lives'} remaining.`);break;}}}
    for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy*=.985;p.life-=dt;if(p.life<=0)particles.splice(i,1);}
    updateHud();
  }
  function drawBackground(time){
    const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#091124');g.addColorStop(.6,'#080d1b');g.addColorStop(1,'#10112a');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    for(const s of stars){ctx.globalAlpha=s.a*(.75+.25*Math.sin(time*.001+s.tw));ctx.fillStyle='#b9d7ff';ctx.fillRect(s.x,s.y,s.r,s.r);}ctx.globalAlpha=1;
    ctx.strokeStyle='rgba(80,126,160,.075)';ctx.lineWidth=1;for(let x=28;x<W;x+=48){ctx.beginPath();ctx.moveTo(x,32);ctx.lineTo(x,H);ctx.stroke();}for(let y=40;y<H;y+=48){ctx.beginPath();ctx.moveTo(22,y);ctx.lineTo(W-22,y);ctx.stroke();}
    ctx.strokeStyle='rgba(71,243,229,.17)';ctx.setLineDash([4,8]);ctx.strokeRect(22,32,W-44,H-54);ctx.setLineDash([]);
  }
  function drawShard(s,time){
    const bob=Math.sin(time*.002+s.phase)*3, x=s.x,y=s.y+bob;ctx.save();ctx.translate(x,y);ctx.rotate(time*.0007+s.phase);ctx.shadowBlur=20;ctx.shadowColor='#49fff0';ctx.fillStyle='#58fff0';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(8,0);ctx.lineTo(0,11);ctx.lineTo(-8,0);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#d6fffb';ctx.lineWidth=1;ctx.stroke();ctx.restore();ctx.beginPath();ctx.arc(x,y,16+Math.sin(time*.004+s.phase)*2,0,Math.PI*2);ctx.strokeStyle='rgba(77,255,241,.18)';ctx.stroke();
  }
  function drawHazard(h){
    ctx.save();ctx.translate(h.x,h.y);ctx.rotate(h.phase*.18);ctx.shadowBlur=16;ctx.shadowColor='#ff659c';ctx.fillStyle='#342035';ctx.strokeStyle='#ff719f';ctx.lineWidth=2;ctx.beginPath();const n=9;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,r=h.r*(.78+.22*Math.sin(i*8+h.phase));if(i===0)ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);else ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#e995ab';for(let i=0;i<3;i++){const a=i*2.15+h.phase*.12;ctx.beginPath();ctx.arc(Math.cos(a)*h.r*.4,Math.sin(a)*h.r*.4,2+i%2,0,Math.PI*2);ctx.fill();}ctx.restore();
  }
  function drawShip(time){
    if(invulnerable>0&&Math.floor(time/90)%2===0)return;
    const angle=Math.atan2(player.vy,player.vx);const rotation=(Math.hypot(player.vx,player.vy)>16?angle+Math.PI/2:player.angle);
    ctx.save();ctx.translate(player.x,player.y);ctx.rotate(rotation);ctx.shadowBlur=16;ctx.shadowColor='#56f4ee';
    if(held.size&&state==='playing'){ctx.fillStyle='#ffbb69';ctx.beginPath();ctx.moveTo(-5,10);ctx.lineTo(0,21+Math.random()*5);ctx.lineTo(5,10);ctx.closePath();ctx.fill();ctx.fillStyle='#fff0ab';ctx.beginPath();ctx.moveTo(-2,10);ctx.lineTo(0,17);ctx.lineTo(2,10);ctx.fill();}
    ctx.fillStyle='#b8fff6';ctx.strokeStyle='#48f7e5';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(12,12);ctx.lineTo(0,8);ctx.lineTo(-12,12);ctx.closePath();ctx.fill();ctx.stroke();ctx.fillStyle='#183c55';ctx.beginPath();ctx.ellipse(0,-3,3.5,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function drawOverlay(){
    if(state==='playing')return;
    ctx.fillStyle='rgba(4,8,19,.72)';ctx.fillRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';
    const title=state==='paused'?'FLIGHT PAUSED':state==='won'?'SALVAGE SECURED':'HULL LOST';const subtitle=state==='paused'?'Press P or select Resume to continue':state==='won'?'12 / 12 shards recovered · Outstanding work, pilot':'Press R or Restart Mission to launch again';
    ctx.font='800 30px system-ui,sans-serif';ctx.fillStyle=state==='lost'?'#ff83b0':'#5ff7e8';ctx.shadowBlur=18;ctx.shadowColor=ctx.fillStyle;ctx.fillText(title,W/2,H/2-20);ctx.shadowBlur=0;ctx.font='500 14px system-ui,sans-serif';ctx.fillStyle='#d7e2f2';ctx.fillText(subtitle,W/2,H/2+22);
  }
  function render(time){drawBackground(time);for(const s of shards)drawShard(s,time);for(const h of hazards)drawHazard(h);for(const p of particles){ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.shadowBlur=8;ctx.shadowColor=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;ctx.shadowBlur=0;drawShip(time);drawOverlay();}
  function frame(now){const dt=Math.min((now-lastTime)/1000||0,0.034);lastTime=now;update(dt);render(now);requestAnimationFrame(frame);}
  reset();lastTime=performance.now();requestAnimationFrame(frame);
})();
