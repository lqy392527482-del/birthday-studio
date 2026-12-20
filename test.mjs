import test from 'node:test';import a from 'node:assert/strict';import vm from 'node:vm';import {readFile} from 'node:fs/promises';import worker from './dist/server/index.js';
const call=(path,opts)=>worker.fetch(new Request('https://birthday.test'+path,opts));
const req=(d,origin='https://birthday.test')=>call('/api/blessing',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(d)});
test('studio served, script compiles',async()=>{const r=await call('/');a.equal(r.status,200);const html=await r.text();a.match(html,/好日子/);a.match(html,/选择照片/);new vm.Script(html.match(/<script>([\s\S]*)<\/script>/)[1]);a.equal((await call('/absent')).status,404)});
test('editor accepts original wishes and retired model route is closed',async()=>{const html=await (await call('/')).text();a.match(html,/祝福正文/);a.doesNotMatch(html,/给 AI 的一句话|让豆包帮我写祝福|id=\"brief\"|id=\"key\"/);a.equal((await req({})).status,404);});
test('card export escapes user input, keeps safe photos, excludes keys',async()=>{const html=await readFile('dist/index.html','utf8');const source=html.match(/<script>([\s\S]*)<\/script>/)[1];function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}const elements=new Map();const document={createElement:el,getElementById(id){if(!elements.has(id))elements.set(id,el());return elements.get(id)},querySelectorAll(){return []}};const context=vm.createContext({document});vm.runInContext(source,context);const card=vm.runInContext('card({theme:"garden",name:"<img onerror=alert(1)>",from:"小州",message:"一段祝福",gift:"书柜",photos:[{caption:"测试照片",url:"data:image/jpeg;base64,AAAA"},{url:"https://attacker.test"}]})',context);a.match(card,/class="garden story"/);a.match(card,/&lt;img onerror/);a.match(card,/data:image\/jpeg;base64,AAAA/);a.doesNotMatch(card,/attacker\.test|api\/blessing|test-key/);a.match(card,/吹灭蜡烛/);a.match(card,/书柜/);new vm.Script(card.match(/<script>([\s\S]*)<\/script>/)[1])});

test('each recipient story has its own complete five chapters and editable memories',async()=>{const html=await readFile('dist/index.html','utf8');const src=html.match(/<script>([\s\S]*)<\/script>/)[1];function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}const doc={getElementById:el,createElement:el,querySelectorAll:()=>[]};const ctx=vm.createContext({document:doc});vm.runInContext(src,ctx);const choices={friend:'最早记住你的那一刻',partner:'把喜欢过成日常',family:'家里那些不经意的好'};for(const [relationship,title] of Object.entries(choices)){const page=vm.runInContext('card('+JSON.stringify({relationship,memories:[{place:'定制地点'}]})+')',ctx);a.equal((page.match(/data-page=\"/g)||[]).length,5);a.ok(page.includes(title));a.ok(page.includes('定制地点'));a.equal((page.match(/class=\"wax-trigger\"/g)||[]).length,3);a.doesNotMatch(page,/<details class="gift"|打开最后一句话/);}});
test('portrait cover has no standalone map and caps memory photos at three',async()=>{
const html=await readFile('dist/index.html','utf8'),src=html.match(/<script>([\s\S]*)<\/script>/)[1];
function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}
const doc={getElementById:el,createElement:el,querySelectorAll:()=>[]};const ctx=vm.createContext({document:doc});vm.runInContext(src,ctx);
let page=vm.runInContext('card({relationship:"friend",photos:Array.from({length:5},(_,i)=>({url:"data:image/jpeg;base64,AAAA",caption:"照片"+i}))})',ctx);
a.match(page,/class="night story"/);a.match(page,/aspect-ratio:9 \/ 16/);a.equal((page.match(/class="float-photo /g)||[]).length,3);a.doesNotMatch(page,/照片3|>地图<\/button>|心意券 0/);a.ok(page.includes('id="waxContent0" hidden'));
page=vm.runInContext('card({relationship:"partner"})',ctx);a.match(page,/class="rose story"/);
});
test('wax coupon holds text hidden until flap animation ends',async()=>{
const js=await readFile('src/card.js','utf8');let finish,timer,focus=0;
const classes=new Set(), content={hidden:true,querySelector:()=>({focus(){focus++}})}, label={textContent:'点按拆开'}, attrs=new Map([['aria-controls','paper']]);
const insert={addEventListener:(type,fn)=>{a.equal(type,'animationend');finish=fn}};
const button={getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>attrs.set(k,v),closest:()=>({classList:{contains:k=>classes.has(k),add:k=>classes.add(k),replace:(old,k)=>{classes.delete(old);classes.add(k)}}}),querySelector:k=>k==='.wax-insert'?insert:label};
const node={onclick:null,closest:()=>({classList:{add(){}}})};
const doc={activeElement:button,querySelectorAll:k=>k==='[data-wax]'?[button]:[],getElementById:k=>k==='paper'?content:['memoryDialog','storyStack'].includes(k)?null:node,addEventListener(){}};
vm.runInNewContext(js,{document:doc,matchMedia:()=>({matches:false}),setTimeout:(fn)=>{timer=fn}});
button.onclick();a.ok(classes.has('wax-opening'));a.equal(content.hidden,true);a.equal(attrs.has('aria-expanded'),false);
finish();a.equal(content.hidden,false);a.equal(attrs.get('aria-expanded'),'true');a.equal(label.textContent,'已拆开');a.equal(focus,1);timer();a.equal(focus,1);
});
test('portrait swiper advances exactly one scene and preserves native reading scroll', async()=>{
 const src=await readFile('src/card.js','utf8');
 function elem(){const cl=new Set();return{hidden:false,onclick:null,clientHeight:400,scrollHeight:400,scrollTop:0,dataset:{},classList:{add:k=>cl.add(k),remove:k=>cl.delete(k)},setAttribute(){},removeAttribute(){},querySelector(){return{focus(){}}},closest(){return this},addEventListener(){},removeEventListener(){}}}
 const pages=Array.from({length:5},elem),tabs=Array.from({length:5},elem);pages.forEach((p,i)=>p.hidden=i>0);
 const nodes=Object.fromEntries(['back','next','storyStack','swipeHint','pagestatus','wish'].map(k=>[k,elem()]));
 const handlers={};nodes.storyStack.addEventListener=(k,v)=>{handlers[k]=v};
 const doc={querySelectorAll:k=>k==='[data-page]'?pages:k==='.tab-step'?tabs:[],querySelector:()=>null,getElementById:k=>nodes[k]??null,addEventListener(){}};
 let now=300;vm.runInNewContext(src,{document:doc,matchMedia:()=>({matches:true}),performance:{now:()=>now},setTimeout:(fn)=>fn()});
 const target={closest:s=>s==="[data-party-drag]"?null:pages.find(p=>!p.hidden)};
 function swipe(y){handlers.touchstart({touches:[{clientX:100,clientY:200}],target});handlers.touchmove({touches:[{clientX:100,clientY:200-y}],cancelable:true,preventDefault(){}});handlers.touchend({changedTouches:[{clientX:100,clientY:200-y}]});}
 swipe(80);a.equal(nodes.pagestatus.textContent,'02 / 05');a.equal(pages.filter(p=>!p.hidden).length,1);
 swipe(90);a.equal(nodes.pagestatus.textContent,'02 / 05');
 now+=500;pages[1].scrollHeight=860;pages[1].scrollTop=30;swipe(80);a.equal(nodes.pagestatus.textContent,'02 / 05');
 pages[1].scrollTop=460;swipe(80);a.equal(nodes.pagestatus.textContent,'03 / 05');
 now+=500;swipe(-80);a.equal(nodes.pagestatus.textContent,'02 / 05');
});
test('custom wish photo replaces the first memory photo only on the last scene',async()=>{
 const html=await readFile('dist/index.html','utf8'),src=html.match(/<script>([\s\S]*)<\/script>/)[1];function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}
 const ctx=vm.createContext({document:{getElementById:el,createElement:el,querySelectorAll:()=>[]}});vm.runInContext(src,ctx);
 const normal={url:'data:image/jpeg;base64,AAAA',caption:'回忆素材'},portrait={url:'data:image/jpeg;base64,BBBB',caption:'许愿素材'};
 const page=vm.runInContext('card('+JSON.stringify({photos:[normal],partyPhoto:portrait})+')',ctx);
 const wish=page.split('data-page="4"')[1];
 a.match(wish,/src="data:image\/jpeg;base64,BBBB"/);a.doesNotMatch(wish,/src="data:image\/jpeg;base64,AAAA"/);a.match(page.split('data-page="4"')[0],/src="data:image\/jpeg;base64,AAAA"/);
 a.equal((wish.match(/class="party-tool"/g)||[]).length,3);a.match(wish,/戴上生日皇冠/);
 const fallback=vm.runInContext('card('+JSON.stringify({photos:[normal]})+')',ctx).split('data-page="4"')[1];
 a.match(fallback,/src="data:image\/jpeg;base64,AAAA"/);
});
test('opening card suppresses relationship badge without replacing the personalized greeting',async()=>{
const html=await readFile('dist/index.html','utf8'),src=html.match(/<script>([\s\S]*)<\/script>/)[1];function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}
const ctx=vm.createContext({document:{getElementById:el,createElement:el,querySelectorAll:()=>[]}});vm.runInContext(src,ctx);
for(const relationship of ['friend','partner','family']){const out=vm.runInContext('card({relationship:"'+relationship+'",name:"小州"})',ctx),cover=out.split('data-page="0"')[1].split('data-page="1"')[0];a.doesNotMatch(cover,/朋友篇|恋人篇|家人篇/);a.match(cover,/小州！/)}
});
test('opened letter keeps text and author name, not the recipient badge or signature label',async()=>{
const html=await readFile('dist/index.html','utf8'),src=html.match(/<script>([\s\S]*)<\/script>/)[1];function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}
const ctx=vm.createContext({document:{getElementById:el,createElement:el,querySelectorAll:()=>[]}});vm.runInContext(src,ctx);
const out=vm.runInContext('card({name:"小州",from:"小禾",message:"生日快乐。" })',ctx),letter=out.split('id="birthdayLetter"')[1].split('</article>')[0];
a.doesNotMatch(letter,/letter-mast|写给|落款|postmark/);a.match(letter,/<h3 tabindex="-1">小州，生日快乐<\/h3>/);a.match(letter,/<p class="copy">生日快乐。<\/p>/);a.match(letter,/class="signed">小禾</);
});
test('letter headline uses the selected preset for blank names and escapes custom names for every relationship',async()=>{
 const html=await readFile('dist/index.html','utf8'),src=html.match(/<script>([\s\S]*)<\/script>/)[1];
 function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}
 const ctx=vm.createContext({document:{getElementById:el,createElement:el,querySelectorAll:()=>[]}});vm.runInContext(src,ctx);
 for(const [relationship,fallback] of Object.entries({friend:'老朋友',partner:'亲爱的',family:'我最亲的人'})){
  for(const [name,expected] of [['',fallback],['小<州>&','小&lt;州&gt;&amp;']]){
   const letter=vm.runInContext('card('+JSON.stringify({relationship,name})+')',ctx).split('id="birthdayLetter"')[1].split('</article>')[0];
   a.ok(letter.includes('<h3 tabindex="-1">'+expected+'，生日快乐</h3>'));
  }
 }
});
test('editor prioritizes partner and retains chapter selection outside the gift',async()=>{
 const html=await (await call('/')).text();a.match(html,/data-relationship="partner" aria-pressed="true">对象<\/button><button[^>]*data-relationship="friend"/);a.match(html,/aria-label="预览章节" id="previewPage"/);a.match(html,/id="name"[^>]*value="亲爱的"/);a.match(html,/story-nav" aria-label="生日故事章节" hidden/);a.match(html,/story-next" aria-label="翻页" hidden/);
});

test('only a nonblank gift hint is rendered and blowing out candles works with or without it',async()=>{
 const html=await readFile('dist/index.html','utf8'),src=html.match(/<script>([\s\S]*)<\/script>/)[1];
 function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}
 const ctx=vm.createContext({document:{getElementById:el,createElement:el,querySelectorAll:()=>[]}});vm.runInContext(src,ctx);
 for(const hint of [undefined,'','   ','  去书柜找找  ']){
  const card=vm.runInContext('card('+JSON.stringify({gift:hint})+')',ctx);
  const hasGift=Boolean(hint?.trim()), gift=hasGift?{hidden:true}:null;
  if(hasGift)a.match(card,/<details class="gift" id="gift" hidden><summary>找找给你藏的礼物<\/summary><p>去书柜找找<\/p>/);
  else a.doesNotMatch(card,/<details class="gift"|打开最后一句话/);
  const scene={classList:{add(n){this[n]=true}}},btn={}, wishMsg={}, partyInfo={};
  const refs={wishMsg,partyInfo,gift};
  const action=card.split("btn.onclick=()=>{scene.classList.add('out');")[1].split(';if(!matchMedia')[0];
  vm.runInNewContext("btn.onclick=()=>{scene.classList.add('out');"+action+"};btn.onclick();",{btn,scene,document:{getElementById:id=>refs[id]}});
  a.equal(scene.classList.out,true);a.equal(btn.textContent,'愿望已收好');a.match(wishMsg.textContent,/好事/);a.equal(partyInfo.textContent,'装饰好了，留住这一刻。');
  if(hasGift)a.equal(gift.hidden,false);
 }
});

test('editor omits the upper-left logo but preserves the title and editor label',async()=>{
 const html=await (await call('/')).text();
 const header=html.match(/<header class="wrap top">[\s\S]*?<\/header>/)[0];
 a.doesNotMatch(header,/class="logo"|class="stamp"|HAO RI ZI|好日子/);
 a.match(header,/生日网页工坊/);
 a.match(html,/<h1 class="serif">把生日装进一封网页<\/h1>/);
});
test('the cover keeps the animated canvas and does not expose the camera pause button',async()=>{
 const html=await (await call('/')).text(),src=html.match(/<script>([\s\S]*)<\/script>/)[1];
 function el(){return {value:'',dataset:{},append(){},replaceChildren(){},setAttribute(){},classList:{toggle(){}}}}
 const ctx=vm.createContext({document:{getElementById:el,createElement:el,querySelectorAll:()=>[]}});vm.runInContext(src,ctx);
 const card=vm.runInContext('card({})',ctx);
 a.match(card,/data-scene="opening"[\s\S]*?<canvas/);
 a.match(card,/requestAnimationFrame\(loop\)/);
 a.match(card,/prefers-reduced-motion/);
 a.doesNotMatch(card,/暂停镜头|恢复镜头|data-scene-toggle/);
});
