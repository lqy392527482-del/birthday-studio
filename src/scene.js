/* Offline 3D stage; perspective projection of real xyz vertices, no remote assets. */
function mountBirthdayStages(){
 const E=document.querySelectorAll('[data-scene]');
 if(!E.length)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const tau=Math.PI*2, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t;
 const pal={
 rose:{base:'#2b1023',glow:'#732747',edge:'#a94666',metal:'#cc966e',cream:'#ffe4c8',frost:'#ed9d9e',icing:'#ffd4af',light:'#ffdfae',dust:'#fc9fba',ice:'#fff1d6'},
 night:{base:'#221632',glow:'#704e9e',edge:'#7856a6',metal:'#c9a1ea',cream:'#f3ddff',frost:'#ac84ce',icing:'#f0ddfd',light:'#fbceaa',dust:'#d1adff',ice:'#f9ecff'},
 garden:{base:'#141f19',glow:'#3a5740',edge:'#557256',metal:'#a6a877',cream:'#fff1c6',frost:'#b6c998',icing:'#e9e8b1',light:'#ffe0a2',dust:'#c3e2a5',ice:'#fff0c3'}
 };
 const palette=pal[document.body.classList[0]]||pal.rose;
 const rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16));
 const tint=(c,k)=>{const v=rgb(c);return 'rgb('+v.map(x=>Math.min(255,Math.round(x*k))).join(',')+')'};
 const rgba=(c,a)=>'rgba('+rgb(c).join(',')+','+clamp(a,0,1)+')';
 function rng(seed){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
 function init(el,idx){
  const cvs=el.querySelector('canvas'), context=cvs.getContext('2d',{alpha:true});if(!context)return;
  const mode=el.dataset.scene;
  let W=0,H=0,dpr=1,frame=0,aim=0,cam=0,aimY=0,tilt=0,clock=0,last=0,lastOn=0,visible=true,sceneVisible=false,closedAt=null;
  let P=palette;const q=rng(30437+idx*1501), particles=[],streaks=[];
  for(let i=0;i<455;i++){
   const a=q()*tau,r=1.05+q()*1.6,y=-.95+q()*3.05;
   particles.push({a,r,y,j:q()*2-1,k:q(),s:.45+q()*1.25,bright:q(),vel:.04+q()*.16,loose:q()*.65});
  }
  for(let i=0;i<210;i++){
   const a=q()*tau,h=i%3,y=-.41+h*.31+(q()-.5)*.18,r=1.14-h*.22+q()*.12;
   streaks.push({a,r,y,j:(q()-.5)*.32,k:q(),s:.7+q()*1.3,bright:q(),vel:.08+q()*.13,loose:q()*.6});
  }
  const sprite={};
  for(const c of [P.light,P.dust,P.ice]){
   const chip=document.createElement('canvas');chip.width=32;chip.height=32;const g=chip.getContext('2d'),gr=g.createRadialGradient(16,16,1,16,16,16);
   gr.addColorStop(0,rgba(c,.88));gr.addColorStop(.19,rgba(c,.54));gr.addColorStop(.48,rgba(c,.13));gr.addColorStop(1,rgba(c,0));
   g.fillStyle=gr;g.fillRect(0,0,32,32);sprite[c]=chip;
  }
  const wishButton=mode==='wish'?el.closest('.moment').querySelector('#wish'):null;
  let armed=false;
  function readyWish(on){if(wishButton&&!el.closest('.moment').classList.contains('out')){armed=on;if(wishButton.closest('.moment').querySelector('[data-party]')){wishButton.dataset.lit=String(on);wishButton.dispatchEvent(new Event('birthday-flame-state'))}else{wishButton.disabled=!on;wishButton.textContent=on?'吹灭蜡烛':'烛光正在亮起…'}}}
  if(wishButton&&!reduced.matches)readyWish(false);
  const ambient=!['opening','wish'].includes(mode);
  const cake=[]; const tierSpecs=[{r:1.16,y:-.78,h:.10,n:156},{r:1.02,y:-.66,h:.31,n:374},{r:.77,y:-.345,h:.28,n:344},{r:.54,y:-.062,h:.28,n:298},{r:.091,y:.228,h:.56,n:88}];
  if(!ambient)tierSpecs.forEach(({r,y,h,n},layer)=>{
   for(let i=0;i<n;i++){
    const strip=i/n, angle=i*2.39996323+q()*.08;
    const top=strip>.76, rim=strip>.55&&strip<=.76, dy=top?h:rim?(i%2?h:0):q()*h;
    const rr=top?r*Math.sqrt(q()):r*(.986+q()*.035);
    const X=Math.cos(angle)*rr,Y=y+dy,Z=Math.sin(angle)*rr;
    const spin=(i%2?1:-1)*(1.8+q()*2.3);
    cake.push({X,Y,Z,a:angle,spin,layer,i,rr,loose:.66+q()*2.2,start:.11+layer*.15+q()*.21,dur:1.23+q()*.62,tint:layer===4?P.ice:rim?P.light:q()>.55?P.ice:P.dust,l:.4+q()*.64,size:.54+q()*1.1});
   }
  });
  function drawCake(t,hover){
   for(const m of cake){
    const prog=clamp((t-m.start)/m.dur,0,1), k=1-Math.pow(1-prog,2.7);
    const angle=m.a+(1-k)*m.spin;
    const r=m.rr+(1-k)*m.loose;
    const y=m.Y+hover+(1-k)*Math.sin(m.i*.72+m.layer)*1.62;
    const p=projection(Math.cos(angle)*r,y,Math.sin(angle)*r);
    const pulse=.74+.26*Math.sin(t*2.1+m.i*.74), alpha=(.22+.78*k)*m.l*pulse*(p.d<-.25?.68:1);
    const size=(m.size*.85+.25)*p.p*(W<365?.82:1);
    if(m.i%11===0)dot(p,m.tint,size,alpha,true);
    else{
      context.globalAlpha=alpha;context.fillStyle=m.tint;
      context.fillRect(p.x-size*.51,p.y-size*.51,size,size);
    }
   }
   for(let layer=0;layer<tierSpecs.length;layer++){const {r,y,h}=tierSpecs[layer],ready=clamp((t-1.05-layer*.165)/.85,0,1);if(!ready)continue;const N=layer===4?37:124;for(let i=0;i<N;i++){const a=i*tau/N,light=i%7===0;for(const edge of (layer===4?[.14,.38,.66,1]:[.04,.96,1])){const p=projection(Math.cos(a)*r,y+h*edge+hover,Math.sin(a)*r);const alpha=(.39+.34*Math.max(0,p.d))*ready*(edge===.96?.7:1);dot(p,layer===4?P.ice:(light?P.ice:P.light),(.72+(i%5===0?.52:0))*p.p,alpha,light)}}}
   context.globalAlpha=1;
  }
  function drawAmbient(t,center){
   const tones=mode==='memory'?[P.dust,P.ice]:mode==='letter'?[P.light,P.ice]:[P.light,P.dust];
   const g=context.createRadialGradient(center.x,center.y,15,center.x,center.y,Math.max(W,H)*.72);
   g.addColorStop(0,rgba(P.glow,.73));g.addColorStop(.53,rgba(P.glow,.27));g.addColorStop(1,rgba(P.base,0));context.fillStyle=g;context.fillRect(0,0,W,H);
   context.globalCompositeOperation='lighter';
   for(let k=0;k<5;k++)ring(1.25+k*.34,-.64+k*.37,tones[k%2],.13+k*.02,.75,'all',t*.12+k*.2,.16);
   for(let i=0;i<particles.length;i++){const m=particles[i],a=m.a+t*m.vel*.43,r=m.r*.98,p=projection(Math.cos(a)*r,m.y*1.24,Math.sin(a)*r);if(p.x>0&&p.x<W&&p.y>0&&p.y<H)dot(p,tones[i%2],m.s*p.p*.69,.22+m.bright*.45,m.bright>.87)}
   context.globalCompositeOperation='source-over';
  }

  el.classList.add('scene-ready');
  let projection,scale,small=false;
  function axes(t){
   const zoom=.89+Math.pow(Math.min(t/2.6,1),.8)*.11;
   const pull=mode==='opening'?(1.08-.12*(1-Math.pow(1-Math.min(t/3,1),3))):.99;
   scale=Math.min(W,H*(small?1.12:1.22))*(ambient?.365:.35)*zoom*pull;
   const cx=W*.5,cy=H*(ambient?.49:mode==='wish'?.34:.41),ry=cam+(reduced.matches?0:Math.sin(t*.37)*.18)+.36,rx=.22+tilt;
   const cyw=Math.cos(ry),syw=Math.sin(ry),cp=Math.cos(rx),sp=Math.sin(rx);
   projection=(x,y,z)=>{
    const X=x*cyw-z*syw,Z=x*syw+z*cyw,Y=y*cp-Z*sp, D=y*sp+Z*cp;
    const p=5.7/(5.7-D);return {x:cx+X*p*scale,y:cy-Y*p*scale,d:D,p};
   };
  }
  function path(v,fill,stroke,width=1){
   if(!v.length)return;context.beginPath();context.moveTo(v[0].x,v[0].y);for(let j=1;j<v.length;j++)context.lineTo(v[j].x,v[j].y);
   if(fill){context.closePath();context.fillStyle=fill;context.fill()}if(stroke){context.strokeStyle=stroke;context.lineWidth=width;context.stroke()}
  }
  function oval(x,y,rx,ry,c){context.beginPath();context.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,tau);context.fillStyle=c;context.fill()}
  function ring(radius,y,col,alpha=1,width=1,part='all',phase=0,wiggle=0){
   let pts=[],prev=null;for(let j=0;j<=104;j++){const a=j*tau/104+phase,p=projection(Math.cos(a)*radius,y+Math.sin(a*4+phase)*wiggle,Math.sin(a)*radius);if(part==='all'||(part==='back'&&p.d<0)||(part==='front'&&p.d>=0)){if(!pts.length&&prev)pts.push(prev);pts.push(p)}else if(pts.length){path(pts,null,rgba(col,alpha),width);pts=[]}prev=p}path(pts,null,rgba(col,alpha),width);
  }
  function dot(p,color,s,alpha,halo=false){context.globalAlpha=clamp(alpha,0,1);if(halo){const n=s*7.5;context.drawImage(sprite[color],p.x-n/2,p.y-n/2,n,n)}context.fillStyle=color;context.beginPath();context.arc(p.x,p.y,Math.max(s*.47,.22),0,tau);context.fill();context.globalAlpha=1}
  function spark(p,s,color,alpha){let s1=s*2.5;context.globalAlpha=alpha;const v=[{x:p.x,y:p.y-s1},{x:p.x+s*.62,y:p.y-s*.57},{x:p.x+s1,y:p.y},{x:p.x+s*.62,y:p.y+s*.57},{x:p.x,y:p.y+s1},{x:p.x-s*.62,y:p.y+s*.57},{x:p.x-s1,y:p.y},{x:p.x-s*.62,y:p.y-s*.57}];path(v,color);context.globalAlpha=1}
  function frameDraw(t){
   small=W<410;axes(t);context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,W,H);
   const center=projection(0,0,0),floor=projection(0,-.91,0), fl=closedAt===null?1:Math.max(0,1-(t-closedAt)*4);
   if(ambient){drawAmbient(t,center);return}
   const ready=1-Math.pow(1-Math.min(t/2.35,1),3);
   const sw=W*.79,sh=H*.85;
   const env=context.createRadialGradient(center.x,center.y-30,15,center.x,center.y-30,Math.max(sw,sh)*.57);
   env.addColorStop(0,rgba(P.glow,.78));env.addColorStop(.36,rgba(P.glow,.5));env.addColorStop(1,rgba(P.glow,0));context.fillStyle=env;context.fillRect(0,0,W,H);
   context.save();context.translate(floor.x,floor.y+10);context.scale(1,.23);
   const g=context.createRadialGradient(0,0,0,0,0,scale*2.9);g.addColorStop(0,rgba(P.edge,.65));g.addColorStop(.37,rgba(P.glow,.37));g.addColorStop(1,rgba(P.glow,0));oval(0,0,scale*2.9,scale*2.9,g);context.restore();
   for(let k=0;k<4;k++)ring(1.46+k*.24,-.87,P.metal,.28-k*.058,Math.max(.5,1-k*.11));
   for(let k=0;k<4;k++)ring(1.33+k*.19,-.55+k*.43,P.light,.23-k*.044,.68,'back',t*.4+k*.56,.11+k*.015);
   let front=[];
   const drawing=(a,shaping)=>{
    for(let i=0;i<a.length;i++){
     const u=a[i],theta=u.a+(reduced.matches?0:t*u.vel)*(shaping?1.2:1),r=u.r+(1-ready)*(1.2+u.loose),y=u.y+Math.sin(theta*2+u.k*9)*(.09+(shaping?.06:.17))+(1-ready)*(u.j*.8-.22);
     const p=projection(Math.cos(theta)*r,y,Math.sin(theta)*r);
     if(p.x<0||p.x>W||p.y<3||p.y>H-3)continue;
     const color=u.bright>.7?P.ice:u.bright>.4?P.light:P.dust,s=(u.s*.7+.27)*p.p*(W<360?.87:1), a0=(.18+u.bright*.59)*(.72+.28*Math.sin(t*1.1+u.k*10))*ready*(shaping?1:.75);
     const data=[p,color,s,a0,u.bright>.78];if(p.d>.21)front.push(data);else dot(...data);
    }
   };
   context.globalCompositeOperation='lighter';drawing(particles,false);drawing(streaks,true);context.globalCompositeOperation='source-over';
   const hover=reduced.matches?0:Math.sin(t*1.45)*.023;
   context.globalCompositeOperation='lighter';
   drawCake(t,hover);
   for(const d of front)dot(...d);
   for(let k=0;k<5;k++)ring(1.25+k*.16,-.63+k*.32,P.light,.22-k*.031,.74,'front',t*.25+k*.47,.11+k*.012);
   for(let k=0;k<6;k++){const a=k*tau/6+t*.19,r=1.44+Math.sin(k)*.29,p=projection(Math.cos(a)*r,Math.sin(k*3+t)*.63+.44,Math.sin(a)*r);spark(p,2.7*p.p,P.ice,.54+.32*Math.sin(t*.8+k))}
   if(wishButton&&!armed&&t>=2.5&&!el.closest('.moment').classList.contains('out'))readyWish(true);
   const ignited=clamp((t-2.08)*2.5,0,1)*fl;
   if(ignited>0){
    const f=projection(0,1.045+hover,0),s=scale*.19*f.p*(.96+.10*Math.sin(t*10)), halo=s*(2.6+.45*Math.sin(t*4));
    context.globalAlpha=ignited;context.drawImage(sprite[P.light],f.x-halo,f.y-halo,halo*2,halo*2);
    context.globalAlpha=ignited;context.beginPath();context.moveTo(f.x,f.y+s*.68);context.bezierCurveTo(f.x-s*.79,f.y+s*.45,f.x-s*.39,f.y-s*.27,f.x+s*.16,f.y-s*1.35);context.bezierCurveTo(f.x+s*.16,f.y-s*.55,f.x+s*.78,f.y+.09*s,f.x+s*.40,f.y+s*.46);context.closePath();context.fillStyle=P.light;context.fill();
    oval(f.x,f.y+s*.25,s*.18,s*.36,P.ice);context.globalAlpha=1;
   }else if(closedAt!==null&&t-closedAt<2.2){
     const f=projection(0,.98+hover,0);for(let k=0;k<7;k++){const age=t-closedAt+k*.14;context.globalAlpha=(1-age/3)*.16;context.drawImage(sprite[P.ice],f.x+Math.sin(age*3)*9-8-age*7,f.y-age*30-8,16+age*14,16+age*14)}context.globalAlpha=1;
   }
   context.globalCompositeOperation='source-over';
  }
  function measure(){
   const r=cvs.getBoundingClientRect();const width=Math.round(r.width),height=Math.round(r.height);if(!width||!height)return;
   const ratio=Math.min(devicePixelRatio||1,1.7);if(W!==width||H!==height||dpr!==ratio){W=width;H=height;dpr=ratio;cvs.width=Math.round(W*dpr);cvs.height=Math.round(H*dpr);frameDraw(reduced.matches?3:clock)}
  }
  function loop(now){
   frame=0;if(!sceneVisible||!visible||document.hidden||reduced.matches)return;
   if(!last)last=now;clock+=Math.min(.044,(now-last)/1000);last=now;
   cam+=(aim-cam)*.075;tilt+=(aimY-tilt)*.065;
   if(W&&now-lastOn>17){frameDraw(clock);lastOn=now}
   frame=requestAnimationFrame(loop);
  }
  function schedule(){if(sceneVisible&&visible&&!document.hidden&&!reduced.matches&&!frame){last=0;frame=requestAnimationFrame(loop)}}
  const ro=new ResizeObserver(()=>{measure();schedule()});ro.observe(cvs);
  const io=new IntersectionObserver(entries=>{sceneVisible=entries.some(e=>e.isIntersecting);if(!sceneVisible&&frame){cancelAnimationFrame(frame);frame=0}if(sceneVisible){measure();schedule()}},{threshold:0.03});io.observe(el);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',()=>{if(reduced.matches&&W)frameDraw(3);else schedule()});
  cvs.addEventListener('pointermove',e=>{const r=cvs.getBoundingClientRect();if(!reduced.matches){aim=clamp((e.clientX-r.left)/r.width-.5,-.5,.5)*1.35;aimY=clamp((e.clientY-r.top)/r.height-.5,-.5,.5)*.30}},{passive:true});
  cvs.addEventListener('pointerleave',()=>{aim=0;aimY=0},{passive:true});
  const wound=typeof MutationObserver==='function'&&mode==='wish'?new MutationObserver(()=>{if(el.closest('.moment')?.classList.contains('out')&&closedAt===null){closedAt=reduced.matches?0:clock;const time=reduced.matches?Math.max(clock,3)+.3:clock;if(W)frameDraw(time)}}):null;
  if(wound)wound.observe(el.closest('.moment'),{attributes:true,attributeFilter:['class']});
  const page=el.closest('.story-page');
  if(page&&typeof MutationObserver==='function')new MutationObserver(()=>{if(!page.hidden){clock=reduced.matches?3:0;last=0;if(wishButton&&!reduced.matches)readyWish(false);measure();if(W)frameDraw(clock);schedule()}}).observe(page,{attributes:true,attributeFilter:['hidden']});
  measure();
 }
 [...E].forEach(init);
}
mountBirthdayStages();
