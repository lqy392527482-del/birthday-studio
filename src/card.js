'use strict';
const labels=['封面','回忆','心意券','生日信','吹蜡烛'],pages=[...document.querySelectorAll('[data-page]')],tabs=[...document.querySelectorAll('.tab-step')],back=document.getElementById('back'),next=document.getElementById('next'),stack=document.getElementById('storyStack'),hint=document.getElementById('swipeHint');
const rm=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,inTransition=false,quietUntil=0,gesture=null, suppressTapUntil=0;
function readEnd(p,dir){return dir>0?p.scrollTop+Math.ceil(p.clientHeight)>=p.scrollHeight-4:p.scrollTop<=3}
function showPage(n,kind='button'){
 if(!stack||inTransition||!Number.isInteger(n)||n<0||n>=pages.length||n===current)return false;
 const old=pages[current],newPage=pages[n],dir=n>current?1:-1;inTransition=true;
 stack.dataset.flow=dir>0?'forward':'back';
 stack.classList.add('travelling');newPage.hidden=false;newPage.scrollTop=0;newPage.classList.add('entering','active');old.classList.add('departing');
 old.setAttribute('inert','');tabs[current].removeAttribute('aria-current');tabs[n].setAttribute('aria-current','step');current=n;
 document.getElementById('pagestatus').textContent=String(n+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0');
 if(typeof window!=='undefined'&&window.parent!==window)window.parent.postMessage({type:'hao-ri-zi/preview-scene',scene:n},'*');
 back.disabled=n===0;next.textContent=n===pages.length-1?'回到开场':'下一幕';hint.textContent=n===pages.length-1?'↓ 下滑回顾':'↑ 上滑进入下一幕';
 const finish=()=>{
  if(old.hidden)return;
  old.hidden=true;old.classList.remove('active','departing');old.removeAttribute('inert');newPage.classList.remove('entering');stack.classList.remove('travelling');
  inTransition=false;quietUntil=performance.now()+230;
  if(kind==='button'||kind==='key')newPage.querySelector('h1,h2')?.focus({preventScroll:true});
 };
 if(rm.matches)finish();else {const end=e=>{if(e.target!==newPage)return;newPage.removeEventListener('animationend',end);finish()};newPage.addEventListener('animationend',end);setTimeout(()=>{newPage.removeEventListener('animationend',end);finish()},735)}
 return true;
}
function step(dir,kind){
 if(inTransition||performance.now()<quietUntil)return false;
 return showPage(current+dir,kind);
}
if(typeof window!=='undefined'&&window.parent!==window)window.addEventListener('message',e=>{if(e.source===window.parent&&e.data?.type==='hao-ri-zi/preview-jump')showPage(e.data.scene,'preview')});
for(const b of document.querySelectorAll('[data-go]'))b.onclick=()=>showPage(Number(b.dataset.go));
back.onclick=()=>showPage(current-1);next.onclick=()=>showPage(current===pages.length-1?0:current+1);
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||document.querySelector('dialog[open]')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 const dir=['ArrowRight','ArrowDown','PageDown'].includes(e.key)?1:['ArrowLeft','ArrowUp','PageUp'].includes(e.key)?-1:0;
 if(dir&&readEnd(pages[current],dir)&&step(dir,'key'))e.preventDefault()});
if(stack){
 stack.addEventListener('touchstart',e=>{
  if(e.touches.length!==1||document.querySelector('dialog[open]')||!e.target.closest('.story-page')||e.target.closest('[data-party-drag]')){gesture=null;return}
  const t=e.touches[0],p=pages[current];gesture={x:t.clientX,y:t.clientY,down:readEnd(p,1),up:readEnd(p,-1),captured:false};
 },{passive:true});
 stack.addEventListener('touchmove',e=>{
  if(!gesture||e.touches.length!==1)return;
  const t=e.touches[0],dy=gesture.y-t.clientY,dx=gesture.x-t.clientX,d=dy>0?1:-1;
  if(Math.abs(dy)>16&&Math.abs(dy)>Math.abs(dx)*1.22&&(d===1?gesture.down:gesture.up)&&(d===1?current<pages.length-1:current>0)){
   if(e.cancelable)e.preventDefault();gesture.captured=true;
  }
 },{passive:false});
 stack.addEventListener('touchend',e=>{
  const g=gesture;gesture=null;if(!g||!e.changedTouches.length)return;
  const t=e.changedTouches[0],dy=g.y-t.clientY,dx=g.x-t.clientX,dir=dy>0?1:-1;
  if(Math.abs(dy)>42&&Math.abs(dy)>Math.abs(dx)*1.25&&(dir>0?g.down:g.up)&&readEnd(pages[current],dir)){
   if(step(dir,'swipe'))suppressTapUntil=performance.now()+460;
  }
 },{passive:true});
 stack.addEventListener('touchcancel',()=>{gesture=null},{passive:true});
 stack.addEventListener('click',e=>{if(performance.now()<suppressTapUntil&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}},true);
 let delta=0,tick=0,wdir=0;
 stack.addEventListener('wheel',e=>{
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.ctrlKey||document.querySelector('dialog[open]'))return;
  const dir=e.deltaY>0?1:-1;
  if(!readEnd(pages[current],dir)){delta=0;return}
  if(current+dir<0||current+dir>=pages.length)return;
  if(e.cancelable)e.preventDefault();
  const now=performance.now();
  if(inTransition||now<quietUntil){delta=0;return}
  if(now-tick>180||wdir!==dir){delta=0;wdir=dir}tick=now;delta+=Math.abs(e.deltaY)*(e.deltaMode===0?1:e.deltaMode===1?16:90);
  if(delta>45){step(dir,'wheel');delta=0}
 },{passive:false});
}
const btn=document.getElementById('wish'), scene=btn.closest('.moment');
btn.onclick=()=>{scene.classList.add('out');btn.disabled=true;btn.textContent='愿望已收好';document.getElementById('wishMsg').textContent='愿这一年的好事，都慢慢来找你。';const gift=document.getElementById('gift');if(gift)gift.hidden=false;const partyStatus=document.getElementById('partyInfo');if(partyStatus)partyStatus.textContent='装饰好了，留住这一刻。';if(!matchMedia('(prefers-reduced-motion: reduce)').matches){for(let i=0;i<24;i++){const p=document.createElement('i');p.className='sprinkle';p.setAttribute('aria-hidden','true');p.style.left=(i*43%100)+'%';p.style.setProperty('--delay',(i%6)*.07+'s');p.style.setProperty('--drift',(i%3-1)*80+'px');p.style.setProperty('--conf',['#ebba81','#fae9c8','#d77692','#a7b886'][i%4]);scene.append(p);setTimeout(()=>p.remove(),2500)}}};
const memDialog=document.getElementById('memoryDialog');
if(memDialog){
 const pic=document.getElementById('memoryImg'), close=document.getElementById('closeMemory');
 for(const b of document.querySelectorAll('[data-memory]'))b.onclick=()=>{
  const img=b.querySelector('img');pic.hidden=!img;
  if(img){pic.src=img.src;pic.alt=b.dataset.caption||b.dataset.title}else{pic.removeAttribute('src');pic.alt=''}
  for(const [id,prop] of [['memoryTitle','title'],['memoryText','note'],['memoryPlace','place'],['memoryPlaceNote','placeNote']])document.getElementById(id).textContent=b.dataset[prop]||'';
  memDialog.showModal();
 };
 close.onclick=()=>memDialog.close();
}
for(const b of document.querySelectorAll('[data-wax]')){
 b.onclick=()=>{
  const box=b.closest('.wax-ticket,.birthday-envelope'), content=document.getElementById(b.getAttribute('aria-controls'));
  if(box.classList.contains('wax-opening')||box.classList.contains('wax-open'))return;
  box.classList.add('wax-opening');
  const reveal=()=>{if(box.classList.contains('wax-open'))return;box.classList.replace('wax-opening','wax-open');content.hidden=false;b.setAttribute('aria-expanded','true');b.setAttribute('aria-disabled','true');b.querySelector('.wax-cta').textContent=box.classList.contains('birthday-envelope')?'信已展开':'已拆开';if(document.activeElement===b)content.querySelector('strong').focus({preventScroll:true})};
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){reveal();return}
  const insert=b.querySelector('.wax-insert');
  insert.addEventListener('animationend',reveal,{once:true});setTimeout(reveal,1270);
 };
}

const post=document.querySelector?.('[data-post]');
if(post){
 const letter=post.closest('[data-letter]'), holder=letter.querySelector('.letter-object'), paper=letter.querySelector('.letter-pull-paper'), note=document.getElementById('birthdayLetter'), scene=letter.closest('.story-page');
 post.onclick=()=>{
  if(letter.classList.contains('post-opening')||letter.classList.contains('post-finished'))return;
  letter.classList.add('post-opening');post.setAttribute('aria-disabled','true');
  const done=()=>{
   if(letter.classList.contains('post-finished'))return;
   letter.classList.replace('post-opening','post-finished');
   post.setAttribute('aria-expanded','true');
   holder.hidden=true;scene.querySelector('.chapter-head').hidden=true;note.hidden=false;
   scene.scrollTop=0;note.querySelector('h3').focus({preventScroll:true});
  };
  if(rm.matches){done();return}
  paper.addEventListener('animationend',done,{once:true});setTimeout(done,1320);
 };
}

const party=document.querySelector?.('[data-party]');
if(party){
 const photo=party.querySelector('.party-picture'),ghost=party.querySelector('.party-ghost'),info=document.getElementById('partyInfo'),canvasEl=party.closest('.moment');
 const defaults={cake:[50,79],shades:[51,43],crown:[50,20]},positions={};
 let drag=null,mutedElement=null;
 const byKind=(kind,selector)=>party.querySelector(selector+'[data-party-drag="'+kind+'"]');
 function sync(){
  if(canvasEl.classList.contains('out'))return;
  btn.disabled=!positions.cake||btn.dataset.lit!=='true';
  btn.textContent=!positions.cake?'先摆上蛋糕':btn.dataset.lit!=='true'?'烛光正在亮起…':'吹灭蜡烛';
 }
 function add(kind,x,y){
  const pos=[Math.min(83,Math.max(17,x)),Math.min(86,Math.max(13,y))];positions[kind]=pos;
  const target=byKind(kind,'.party-placed');target.hidden=false;target.style.setProperty('--x',pos[0]+'%');target.style.setProperty('--y',pos[1]+'%');
  target.classList.remove('party-land');target.classList.add('party-land');
  const origin=byKind(kind,'.party-tool'), hadFocus=document.activeElement===origin;
  origin.hidden=true;
  if(hadFocus)target.focus({preventScroll:true});
  info.textContent=({cake:'蛋糕摆好了。',shades:'墨镜戴好了。',crown:'生日皇冠戴好了。'})[kind];
  sync();
 }
 for(const el of party.querySelectorAll('[data-party-drag]')){
  const k=el.dataset.partyDrag;
  el.addEventListener('click',()=>{if(mutedElement!==el&&!canvasEl.classList.contains('out')&&el.classList.contains('party-tool'))add(k,...defaults[k])});
  el.addEventListener('pointerdown',e=>{
   if(canvasEl.classList.contains('out')||!e.isPrimary||e.button!==0)return;
   el.setPointerCapture(e.pointerId);drag={el,k,x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};
  });
  el.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return;
   if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
   if(!drag.moved){drag.moved=true;ghost.replaceChildren(el.querySelector('svg').cloneNode(true));ghost.hidden=false;ghost.dataset.kind=k;el.classList.add('party-dragging')}
   const r=party.getBoundingClientRect();ghost.style.left=(e.clientX-r.left)+'px';ghost.style.top=(e.clientY-r.top)+'px';
   const p=photo.getBoundingClientRect();photo.classList.toggle('party-drop-ready',e.clientX>=p.left&&e.clientX<=p.right&&e.clientY>=p.top&&e.clientY<=p.bottom);
  });
  const end=(e,cancel)=>{
   if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;
   if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);
   ghost.hidden=true;photo.classList.remove('party-drop-ready');el.classList.remove('party-dragging');
   if(!d.moved)return;mutedElement=el;setTimeout(()=>{if(mutedElement===el)mutedElement=null},260);
   if(cancel)return;const p=photo.getBoundingClientRect();
   if(e.clientX>=p.left&&e.clientX<=p.right&&e.clientY>=p.top&&e.clientY<=p.bottom)add(k,(e.clientX-p.left)/p.width*100,(e.clientY-p.top)/p.height*100);
   else info.textContent='把道具拖进照片框，或者点一下自动放好。';
  };
  el.addEventListener('pointerup',e=>end(e,false));el.addEventListener('pointercancel',e=>end(e,true));
 }
 btn.addEventListener('birthday-flame-state',sync);sync();
}
