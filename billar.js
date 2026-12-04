/* FrutiDry · práctica de una banda. Todo el estado pertenece al diálogo. */
(() => {
  const section = document.getElementById('codex-tools');
  if (!section) return;
  const launch = document.createElement('button');
  launch.type = 'button';
  launch.className = 'tab-btn';
  launch.id = 'launchCarambola';
  launch.textContent = 'Jugar a Carambola Astral';
  section.prepend(launch);

  const dialog = document.createElement('dialog');
  dialog.id = 'billar-lab';
  dialog.setAttribute('aria-labelledby', 'billar-heading');
  dialog.innerHTML = `
    <style>
      #billar-lab {
        box-sizing:border-box; width:min(94vw,640px); height:min(90dvh,700px);
        max-width:100%; max-height:100dvh; margin:auto; overflow:clip;
        background:#0b182c; color:#f3f5fc; border:1px solid #827253;
        border-radius:12px; padding:clamp(7px,2vw,16px);
      }
      #billar-lab[open] {display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:6px;}
      #billar-lab::backdrop {background:#040916dc;}
      #billar-lab .billar-head {display:flex;align-items:center;justify-content:space-between;gap:8px;}
      #billar-lab h2 {font:800 clamp(16px,3vw,23px) var(--font);color:#ffd37a;}
      #billar-lab p {font:600 clamp(11px,2vw,14px)/1.35 var(--font);color:#dce6f6;}
      #billar-lab canvas {position:static;display:block;width:100%;height:100%;min-height:0;
        touch-action:none;background:linear-gradient(#071225c9,#0b142ad9),url('assets/background/santuario-vertical.webp') center/cover;}
      #billar-lab canvas:focus-visible {outline:2px solid #64edff;outline-offset:-2px;}
      #billar-lab button {background:#173449;color:#fff4d8;border:1px solid #6f8998;
        border-radius:6px;min-height:44px;padding:4px 12px;font:700 13px var(--font);}
      #billar-lab output {font:700 13px/1.3 var(--font);color:#ffe19b;}
      @media(max-height:440px){#billar-lab{width:98vw;height:98dvh;gap:2px;padding:4px 8px;}}
    </style>
    <div class="billar-head"><div><h2 id="billar-heading">Carambola Astral</h2>
      <p>Apunta a una banda y suelta. Alcanza la gema después de un rebote.</p></div>
      <button type="button">Cerrar</button></div>
    <canvas tabindex="0" aria-label="Mesa de práctica. Usa las flechas para apuntar y espacio para disparar."></canvas>
    <output aria-live="polite"></output>`;
  document.body.append(dialog);
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const status = dialog.querySelector('output');
  const gems = [];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const start = {x: 180, y: 334};
  const targets = [{x: 102, y: 86}, {x: 247, y: 118}, {x: 160, y: 57}];
  const left = 14, right = 346, top = 14;
  let round = 0, tries = 0, angle = .62, pointer = null, shot = null;
  let raf = 0, previousTime = null, scale = 1, ox = 0, oy = 0;

  // Distances are in board units. Preview and projectile traverse the same segments.
  function trace(a, target) {
    let x = start.x, y = start.y, dx = Math.sin(a);
    const dy = -Math.cos(a);
    const segments = [];
    for (let leg = 0; leg < 2; leg++) {
      const wall = dx > 0 ? right : left;
      const wallDist = dx === 0 ? Infinity : (wall - x) / dx;
      const roofDist = (top - y) / dy;
      let distance = Math.min(wallDist, roofDist);
      const tx = target.x - x, ty = target.y - y;
      const projected = tx * dx + ty * dy;
      const perpendicular = tx * dy - ty * dx;
      const chord = 18 * 18 - perpendicular * perpendicular;
      const contact = chord >= 0 ? projected - Math.sqrt(chord) : Infinity;
      const hit = contact >= 0 && contact <= distance;
      if (hit) distance = contact;
      segments.push({x,y,dx,dy,distance,hit});
      if (hit || roofDist <= wallDist + 1e-8) break;
      x = wall; y += dy * distance; dx = -dx;
    }
    return segments;
  }

  function gem(img, x, y, radius, color) {
    if (img?.naturalWidth) ctx.drawImage(img,x-radius,y-radius,radius*2,radius*2);
    else {ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
  }
  function draw() {
    if (!dialog.open) return;
    const target = targets[round % targets.length];
    const path = shot?.path || trace(angle, target);
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,scale,ox,oy);
    ctx.lineWidth=3; ctx.strokeStyle='#ffcb73';
    for (const x of [left-5,right+5]) {ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x,350);ctx.stroke();}
    if (!shot) {
      ctx.setLineDash([5,6]);ctx.lineWidth=2;
      for (const [i,s] of path.entries()) {
        ctx.strokeStyle=i?'#ffa1e4':'#63edff';ctx.beginPath();ctx.moveTo(s.x,s.y);
        ctx.lineTo(s.x+s.dx*s.distance,s.y+s.dy*s.distance);ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    if (path.length === 2 && !shot) {
      const wall = path[1];
      const side = Math.sign(wall.dx);
      ctx.strokeStyle = '#fff4bd';
      ctx.beginPath();
      ctx.moveTo(wall.x + 7 * side, wall.y - 5);
      ctx.lineTo(wall.x, wall.y);
      ctx.lineTo(wall.x + 7 * side, wall.y + 5);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ffdc88';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(target.x, target.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    gem(gems[1],target.x,target.y,14,'#ffc45c');
    let x=start.x,y=start.y;
    if (shot) {
      let d=shot.distance;
      for (const s of path) {
        const step=Math.min(d,s.distance);x=s.x+s.dx*step;y=s.y+s.dy*step;
        d-=step;if(d<=0) break;
      }
    }
    gem(gems[0],x,y,9,'#57e4ef');
    if (shot && !reducedMotion.matches && path.length===2) {
      const since=shot.distance-path[0].distance;
      if (since>=0 && since<75) {
        ctx.globalAlpha=1-since/75;ctx.strokeStyle='#9ff8ff';ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(path[1].x,path[1].y,4+since*.3,0,2*Math.PI);ctx.stroke();ctx.globalAlpha=1;
      }
    }
  }
  function fit() {
    const rect=canvas.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio || 1,2);
    canvas.width=Math.max(1,Math.round(rect.width*dpr));canvas.height=Math.max(1,Math.round(rect.height*dpr));
    scale=Math.min(canvas.width,canvas.height)/360;
    ox=(canvas.width-360*scale)/2;oy=(canvas.height-360*scale)/2;
    draw();
  }
  function tick(time) {
    if (!dialog.open || !shot) return;
    if (previousTime!==null) shot.distance+=Math.min(.06,(time-previousTime)/1000)*430;
    previousTime=time;draw();
    if (shot.distance<shot.length) {raf=requestAnimationFrame(tick);return;}
    const hit=shot.path.at(-1).hit;
    if (hit && shot.path.length===2) {round++;status.value='¡Rebote acertado! Aciertos: '+round+' de '+tries+'.';}
    else status.value=(hit?'Tiro directo. Toca una banda primero.':'No alcanzaste la gema.')+' Aciertos: '+round+' de '+tries+'.';
    shot=null;draw();
  }
  function fire() {
    if (shot || !dialog.open) return;
    tries++;const path=trace(angle,targets[round%targets.length]);
    shot={path,length:path.reduce((sum,s)=>sum+s.distance,0),distance:0};
    previousTime=null;raf=requestAnimationFrame(tick);
  }
  function aim(e) {
    const rect=canvas.getBoundingClientRect();
    const x=((e.clientX-rect.left)*canvas.width/rect.width-ox)/scale;
    const y=((e.clientY-rect.top)*canvas.height/rect.height-oy)/scale;
    angle=Math.max(-1.32,Math.min(1.32,Math.atan2(x-start.x,Math.max(1,start.y-y))));draw();
  }
  canvas.onpointerdown=e=>{
    if (shot || pointer!==null || e.button!==0) return;
    pointer=e.pointerId;canvas.setPointerCapture(pointer);aim(e);
  };
  canvas.onpointermove=e=>{if(pointer===e.pointerId) aim(e);};
  canvas.onpointerup=e=>{if(pointer===e.pointerId){aim(e);pointer=null;fire();}};
  canvas.onlostpointercapture=canvas.onpointercancel=()=>{pointer=null;};
  canvas.onkeydown=e=>{
    if (!['ArrowLeft','ArrowRight',' ','Enter'].includes(e.key)) return;
    e.preventDefault();e.stopPropagation();
    if (shot) return;
    if (e.key===' ' || e.key==='Enter') {if(!e.repeat) fire();return;}
    angle=Math.max(-1.32,Math.min(1.32,angle+(e.key==='ArrowRight'?.025:-.025)));draw();
  };
  const observer=new ResizeObserver(()=>{if(dialog.open) fit();});
  launch.onclick=()=>{
    if(!gems.length) for(const asset of ['nivel-01','nivel-10']){
      const img=new Image();img.onload=draw;img.src='assets/gems/'+asset+'.webp';gems.push(img);
    }
    round=0;tries=0;angle=.62;
    status.value='Apunta con el dedo o con las flechas. Espacio dispara.';
    dialog.showModal();observer.observe(canvas);fit();canvas.focus({preventScroll:true});
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.onclose=()=>{observer.disconnect();cancelAnimationFrame(raf);shot=null;pointer=null;launch.focus({preventScroll:true});};
})();
