'use strict';
(function(){
const $=id=>document.getElementById(id), planets=COSMOS.planets;
COSMOS.version=window.COSMOS_BUILD?.version||COSMOS.version;
const voiceIcon='<svg viewBox="0 0 24 24"><path d="m3 9 4 0 5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
const planetNote='拖动旋转 · 双指缩放 · 纹理：Solar System Scope';
const ORBIT_SPEEDS=[1,7,30,90,365,3650];
let state={tab:'explore',mode:'solar',id:'earth',skyMode:'constellation',constellation:0,shower:0,lines:true,showArt:true,meteorView:'radiant',lesson:0,accurate:false,eclipseKind:'solar',eclipseView:'overview',eclipsePhase:.5};
let reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
try{reduceMotion=localStorage.getItem('cosmos-reduce')==='true'||reduceMotion;}catch{}
let toastTimer=null,modalFocus=null,resetReadingPosition=false;
const narrator=new CosmosNarrator(updateVoice);
let narrationText="";
const storybook=createStorybook({openModal,speak,stop:stopVoice,toggle:toggleVoice});
function storyID(){return state.tab==='sky'?(state.skyMode==='meteor'?COSMOS.showers[state.shower].id:COSMOS.constellations[state.constellation].id):state.mode==='solar'?'solar':state.mode==='moonSystem'?'moon-system':state.mode==='daynight'?'day-night':state.id;}
function updateVoice(v){
 storybook.updateVoice(v);
 $('listening-toggle').textContent=v.state==='playing'||v.state==='loading'?'暂停':v.state==='paused'?'继续听':v.state==='error'?'重试':v.state==='ended'?'重听':'播放';
 $('listening-replay').hidden=!['playing','loading','paused'].includes(v.state);
 $('collapse-story').disabled=v.state==='idle';
}
function toggleVoice(text){
 if(narrationText!==text||narrator.state==='idle'){speak(text);return;}
 if(narrator.state==='playing'||narrator.state==='loading')narrator.pause();
 else if(narrator.state==='ended')narrator.replay();
 else if(narrator.state==='error')speak(text);
 else narrator.resume();
}

const renderer=new SpaceRenderer($('space'),$('stage'));
renderer.onSelect=id=>{if(state.mode==='solar'||state.mode==='moonSystem')go({tab:'explore',mode:'planet',id});};
const planet=id=>planets.find(p=>p.id===id)||planets[3];
function toast(text){$('toast').textContent=text;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3200);}
function stopVoice(){narrator.stop();}
function pauseForBackground(){
 if(narrator.state==='playing'||narrator.state==='loading')narrator.pause();
}
function speak(text){narrationText=text;narrator.start(text);}
function clearListeningView(){$('listening-dock').hidden=true;$('app').classList.remove('listening-mode');}
// A story chosen from the library needs its own scene. The previous history
// entry still contains the library, so Back takes the family to their list.
function showStoryScene(id){
 const constellation=COSMOS.constellations.findIndex(c=>c.id===id);
 const shower=COSMOS.showers.findIndex(s=>s.id===id);
 if(constellation>=0)Object.assign(state,{tab:'sky',skyMode:'constellation',constellation});
 else if(shower>=0)Object.assign(state,{tab:'sky',skyMode:'meteor',shower});
 else if(planets.some(p=>p.id===id))Object.assign(state,{tab:'explore',mode:'planet',id});
 else {
  const mode={'solar':'solar','moon-system':'moonSystem','day-night':'daynight','nebula':'nebula'}[id];
  if(!mode)return;
  Object.assign(state,{tab:'explore',mode,id:'earth',lesson:0});
 }
 render();
}
function prepareListeningDock(title,story){
 $('listening-title').textContent=title;
 $('listening-progress').textContent=story?(story.chapter+1)+' / '+story.count:'';
 $('listening-prev').hidden=$('listening-next').hidden=!story;
 $('listening-prev').disabled=!story||story.chapter===0;
 $('listening-next').disabled=!story||story.chapter===story.count-1;
}
function collapseStory(){
 if($('modal').hidden||narrator.state==='idle')return;
 $('modal').hidden=true;$('listening-dock').hidden=false;
 $('app').classList.add('listening-mode');$('expand-story').focus({preventScroll:true});
}
function expandStory(){
 if($('listening-dock').hidden)return;
 clearListeningView();$('modal').hidden=false;
 if(resetReadingPosition)document.querySelector('.sheet').scrollTop=0;
 resetReadingPosition=false;$('modal').focus({preventScroll:true});
}
const ECLIPSES={
 sun:{title:'太阳脸上的小黑点',body:'水星或金星从地球和太阳之间经过时，会从太阳表面缓缓走过，像一颗小黑点。这叫凌日。',tip:'拖动滑块，让小黑点在太阳表面移动。'},
 mercury:{title:'水星也会“过生日”',body:'水星没有自己的卫星。从地球看，水星偶尔会从太阳面前经过，太阳上就多了一个小黑点。',tip:'拖动滑块，看看水星怎样经过太阳。'},
 venus:{title:'难得的金星凌日',body:'金星也没有卫星。它经过太阳时，太阳脸上会出现一个慢慢移动的小黑点，这样的机会很少见。',tip:'拖动滑块，陪金星走过太阳。'},
 earth:{title:'月亮挡住太阳',body:'月球跑到太阳和地球中间，挡住阳光，就是日食；地球挡住照向月球的阳光时，月亮变暗，就是月食。',tip:'拖动滑块，让月亮从太阳前经过。'},
 mars:{title:'火卫一的小影子',body:'火星有两颗小卫星。火卫一从太阳前掠过时，会在火星上投下快速移动的小影子。',tip:'拖动滑块，看看小影子扫过火星。'},
 jupiter:{title:'木卫一凌木星',body:'木卫一经过木星前方时，会在木星云层上留下一个小黑影，小望远镜也能看见。',tip:'拖动滑块，让木卫一掠过木星。'},
 saturn:{title:'土星环的影子',body:'土卫六等卫星会从土星面前经过；土星宽宽的光环也会在土星上投下影子。',tip:'拖动滑块，观察影子在土星上移动。'},
 uranus:{title:'侧着身子的掩星',body:'天王星几乎侧躺着转。它的卫星经过前方时，影子移动的路线和别的行星很不一样。',tip:'拖动滑块，看看斜着走的影子。'},
 neptune:{title:'海卫一的慢脚步',body:'海卫一从海王星前方经过时，会留下一个移动缓慢的小黑影。',tip:'拖动滑块，追上这个慢影子。'},
 moon:{title:'月亮走进地球影子',body:'地球挡住射向月球的阳光时，月亮进入地球的影子，就会变暗，这就是月食。',tip:'拖动滑块，让月亮走进影子。'}
};
const ECLIPSE_LESSON={
 solar:{title:'日食：月亮走到太阳前面',body:'从地球上看，月球走到太阳和地球中间，就会挡住一部分阳光。挡得越多，太阳看起来越像被“咬”了一口。',tip:'拖动滑块，让月球从太阳前面走过。',view:{overview:'从远处看：太阳、地球、月球排成一行，月球站在中间。',earthTop:'站在地球顶上朝月球看：月球正好挡在太阳前面。'}},
 lunar:{title:'月食：月亮走进地球的影子',body:'地球挡住射向月球的阳光时，月球会慢慢走进地球的影子。月面先缺一个小口，再只剩一弯月牙，最后整个变暗。这不是云遮住月亮，而是阳光被地球挡住了。',tip:'拖动滑块，看月亮从满月变成月牙，再完全走进地影。',view:{overview:'从远处看：地球站在太阳和月球中间。月球穿过地影时，月面会从一侧开始变暗。',earthTop:'站在地球顶上朝月球看：太阳在身后，月面先缺一个小口，再变成弯弯的月牙，最后完全变暗。'}}
};
function eclipseLabCard(){const k=state.eclipseKind==='lunar'?'lunar':'solar',v=state.eclipseView==='earthTop'?'earthTop':'overview',l=ECLIPSE_LESSON[k],phase=Math.round(state.eclipsePhase*100),label=k==='lunar'?'移动月球穿过地影':'移动月球挡住太阳';return '<div class="panel eclipse-panel"><span class="kicker">动手做一次 · 三体演示</span><h2>'+l.title+'</h2><div class="segments" aria-label="选择天象"><button class="pill '+(k==='solar'?'active':'')+'" data-eclipse-kind="solar">日食</button><button class="pill '+(k==='lunar'?'active':'')+'" data-eclipse-kind="lunar">月食</button></div><div class="segments" aria-label="选择观察位置"><button class="pill '+(v==='overview'?'active':'')+'" data-eclipse-view="overview">全景看三者</button><button class="pill '+(v==='earthTop'?'active':'')+'" data-eclipse-view="earthTop">站在地球上看月球</button></div><p>'+l.body+'</p><p class="eclipse-note">'+l.view[v]+'</p><div class="range-row"><label for="eclipse-phase">'+label+'</label><input id="eclipse-phase" type="range" min="0" max="100" value="'+phase+'" aria-label="'+label+'"><span id="eclipse-value">'+phase+'%</span></div><div class="utility-row"><span id="eclipse-status">'+l.tip+'</span>'+listenButton()+'<button class="secondary" data-action="earth-back">回到地球</button></div></div>';}
function go(patch,push=true){
 const fromDock=!$('listening-dock').hidden;
 stopVoice();clearListeningView();Object.assign(state,patch);$('modal').hidden=true;render();$('lower').scrollTop=0;
 if(push)history[fromDock?'replaceState':'pushState']({view:{...state}},'');
}
function openModal(title,body,push=true,story=null){
 const folded=!$('listening-dock').hidden;
 const keepFolded=folded&&!push&&story;
 if(folded&&!keepFolded){stopVoice();clearListeningView();}
 if(push&&story&&state.tab==='discover'){
  if(history.state?.modal)history.replaceState({...history.state,scroll:document.querySelector('.sheet').scrollTop},'');
  showStoryScene(story.id);
 }
 if(push&&!folded&&$('modal').hidden)modalFocus=document.activeElement;
 $('modal-title').textContent=title;$('modal-body').innerHTML=body;
 $('collapse-story').hidden=!$('modal-body').querySelector('.inline-audio');
 prepareListeningDock(title,story);
 updateVoice({state:'idle',text:''});
 resetReadingPosition=!!keepFolded;
 if(!keepFolded){
  $('modal').hidden=false;document.querySelector('.sheet').scrollTop=0;
  $('close-modal').focus({preventScroll:true});
 }
 const entry={view:{...state},modal:{title,body,story}};
 if(push&&!folded)history.pushState(entry,'');
 else history.replaceState(entry,'');
}
function closeModal(){stopVoice();clearListeningView();if(history.state?.modal)history.back();else{$('modal').hidden=true;modalFocus?.focus({preventScroll:true});}}
window.addEventListener('popstate',e=>{
 if(!e.state){go({tab:'explore',mode:'solar'},false);return;}
 const sameScene=Object.keys(e.state.view).every(k=>state[k]===e.state.view[k]);
 state={...state,...e.state.view};stopVoice();clearListeningView();
 if(!sameScene)render();
 const modal=e.state.modal;
 storybook.restore(modal?.story);
 if(modal){
  openModal(modal.title,modal.body,false,modal.story);
  document.querySelector('.sheet').scrollTop=e.state.scroll||0;
 }
 else{$('modal').hidden=true;modalFocus?.focus({preventScroll:true});}
});
$('close-modal').onclick=closeModal;$('modal').addEventListener('click',e=>{if(e.target!==$('modal'))return;
 if(!$('collapse-story').hidden&&['playing','paused','loading'].includes(narrator.state))collapseStory();
 else closeModal();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(!$('modal').hidden||!$('listening-dock').hidden))closeModal();if(e.key==='Tab'&&!$('modal').hidden){const f=[...$('modal').querySelectorAll('button,a,input,select')].filter(x=>!x.disabled&&x.getClientRects().length);if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus();}}});
function orb(p){return '<span class="orb '+(p.id==='saturn'?'ring':'')+'" style="--c:'+p.color+';background-image:url('+window.COSMOS_ASSET_URLS[p.texture]+');background-size:200% 100%;background-position:50% 50%"></span>';}
function chips(selected){return '<div class="planet-strip" aria-label="选择天体">'+planets.slice(0,9).map(p=>'<button class="planet-chip '+(p.id===selected?'active':'')+'" data-planet="'+p.id+'" aria-label="探索'+p.name+'">'+orb(p)+'<span>'+p.name+'</span></button>').join('')+'</div>';}
function listenButton(){return '<button class="secondary listen" data-action="listen">'+voiceIcon+'边听边看</button>';}
function tools(){return '<button data-action="pause" aria-label="暂停或继续动画">'+(renderer.paused?'▷':'Ⅱ')+'</button><button data-action="reset" aria-label="复位视角">↺</button>';}
function source(p){return '<p class="source-note">资料参考：<a href="'+p.source+'" target="_blank" rel="noopener noreferrer">NASA / IAU 天文科普</a>。数据为科普近似值，非实时测量。</p>';}
function render(){
 const isNebula=state.tab==='explore'&&state.mode==='nebula';
 $('listening-nebula').hidden=!isNebula;
 $('stage').hidden=state.tab==='discover';$('stage').style.display=state.tab==='discover'?'none':'block';$('lower').style.display=state.tab==='discover'?'none':'block';document.querySelector('.scroll-content')?.remove();$('labels').innerHTML='';
 document.querySelectorAll('nav button').forEach(b=>{const on=b.dataset.tab===state.tab;b.classList.toggle('active',on);on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');});
 if(state.tab==='discover'){renderer.setMode('hidden');renderDiscover();return;}
 const isSky=state.tab==='sky';$('space').hidden=isSky||isNebula;$('sky').hidden=!isSky;
 if(isNebula){
  renderer.setMode('hidden');$('hero').innerHTML='<p class="eyebrow">深空专题</p><h1>猎户座大星云</h1>';
  $('stage-tools').innerHTML='';$('lower').innerHTML=storybook.card('nebula');
  $('stage-note').textContent='NASA / ESA · 哈勃望远镜与地面观测合成影像';return;
 }
 if(isSky){renderer.setMode('hidden');renderSky();return;}
 if(state.mode==='planet'&&(renderer.mode==='solar'||renderer.mode==='moonSystem'))renderer.flyTo('planet',state.id);else renderer.setMode(state.mode,state.id);renderer.paused=reduceMotion;$('stage-tools').innerHTML=tools();
 if(state.mode==='solar'){
 $('hero').innerHTML='<p class="eyebrow">一起出发 · 太阳系</p><h1>在宇宙里，<br>找到<span>我们的家。</span></h1><p class="subtitle">触摸一颗星球，开启今天的探索。</p>';
 const speedOptions=ORBIT_SPEEDS.map(n=>'<option value="'+n+'"'+(n===renderer.rate?' selected':'')+'>每秒 '+(n===365?'1 年':n===3650?'10 年':n+' 天')+'</option>').join('');
 $('lower').innerHTML='<div class="panel feature"><div class="mini-planet earth"></div><div class="feature-copy"><span class="kicker">第一站 · 认识地球</span><h2>这颗蓝色星球，就是家</h2><p>海洋、陆地，还有日夜交替的秘密。</p></div><button class="primary" data-planet="earth">靠近看看</button></div>'+chips('earth')+'<div class="utility-row"><span>自由视角 · 拖动旋转 · 滚轮缩放</span><label class="speed-picker">公转速度<select id="orbit-speed" aria-label="公转速度">'+speedOptions+'</select></label></div>';
 $('stage-note').textContent='月球绕地球运行 · 光影实时计算 · 非实时星历';
 planets.forEach(p=>{let b=document.createElement('button');b.className='planet-label '+(p.id==='earth'?'selected':'');b.dataset.planet=p.id;b.textContent=p.name;$('labels').appendChild(b);});
 }else if(state.mode==='moonSystem'){
 $('hero').innerHTML='<button class="back" data-planet="earth">地球</button><p class="eyebrow">EARTH & MOON</p><h1>我们与<span>月亮</span></h1><p class="subtitle">绕一圈，再看看月球朝向哪一边。</p>';
 $('lower').innerHTML='<div class="panel reading"><h2>月球一直在转动</h2><p>月球自转一圈和绕地球公转一圈都是约 27.3 天，所以同一面——我们熟悉的月球正面——总是朝向地球。</p><div class="range-row"><label for="moon-phase">沿轨道移动</label><input id="moon-phase" type="range" min="0" max="360" value="0" aria-label="移动月球的轨道位置"></div><div class="actions">'+listenButton()+'<button class="primary" data-planet="moon">靠近月球</button></div></div><div class="utility-row"><button data-action="family">和孩子一起试一试</button><span>约 27.3 天一圈</span></div>';
 $('stage-note').textContent='距离已压缩，地月直径比约 3.7 : 1 · 月球同步自转';
 ['earth','moon'].forEach(id=>{const b=document.createElement('button');b.className='planet-label';b.dataset.planet=id;b.textContent=planet(id).name;$('labels').appendChild(b);});
 }else if(state.mode==='daynight'){
 const lessons=[['找出白天和黑夜','先观察地球：阳光照到的一面明亮，背向阳光的一面处在阴影中。'],['亲手转动地球','拖动下方滑块，选择一块陆地，看看它如何进入白天，又转入黑夜。'],['把发现带到生活里','用手电筒和小球，和家长一起重现昼夜。用一个小贴纸标记“我们的家”。']];const l=lessons[state.lesson];
 $('hero').innerHTML='<button class="back" data-planet="earth">地球</button><p class="eyebrow">一起发现 · 昼夜实验</p><h1>白天与<span>黑夜</span></h1><p class="subtitle">光照方向保持不变，观察地球自转。</p>';
 $('lower').innerHTML='<div class="panel reading"><div class="lesson-top"><span>探索 '+(state.lesson+1)+' / 3</span><div class="lesson-progress"><div style="width:'+((state.lesson+1)/3*100)+'%"></div></div></div><h2>'+l[0]+'</h2><p>'+l[1]+'</p><div class="range-row"><label for="earth-turn">转动地球</label><input id="earth-turn" type="range" min="0" max="360" value="0" aria-label="控制地球自转"></div><div class="actions"><button class="secondary" data-action="lesson-read">听 / 读这一段</button><button class="primary" data-action="lesson-next">'+(state.lesson===2?'完成这次发现':'继续探索')+'</button></div></div>';
 renderer.paused=true;$('stage-tools').innerHTML='<button data-action="reset" aria-label="复位视角">↺</button>';$('stage-note').textContent='旋转与光照示意 · 拖动场景改变观察角度';
 }else if(state.mode==='eclipse'){
 renderer.eclipse=true;renderer.eclipseKind=state.eclipseKind;renderer.eclipseView=state.eclipseView;renderer.eclipsePhase=state.eclipsePhase;
 renderer.yaw=.32;renderer.pitch=.62;renderer.zoom=state.eclipseView==='overview'?.92:.78;renderer.paused=true;
 const lesson=ECLIPSE_LESSON[state.eclipseKind==='lunar'?'lunar':'solar'];
 $('hero').innerHTML='<button class="back" data-action="earth-back">地球</button><p class="eyebrow">日食月食实验室</p><h1>光被<span>挡住</span>的时候</h1><p class="subtitle">'+lesson.view[state.eclipseView==='earthTop'?'earthTop':'overview']+'</p>';
 $('lower').innerHTML=eclipseLabCard();
 $('stage-note').textContent='三者同屏 · 光沿直线传播 · 示意比例';
 ['sun','earth','moon'].forEach(id=>{const b=document.createElement('span');b.className='planet-label';b.dataset.planet=id;b.textContent=planet(id).name;$('labels').appendChild(b);});
 }else{
 const p=planet(state.id);$('hero').innerHTML='<button class="back" data-action="'+(p.id==='moon'?'moons':'solar')+'">'+(p.id==='moon'?'地月系统':'太阳系')+'</button><p class="eyebrow">'+p.en+' · '+p.kind+'</p><h1>'+p.name+'</h1><div class="stat-row"><div class="stat"><strong>'+p.diameter+' km</strong>'+(p.id==='sun'?'近似直径':'参考直径')+'</div><div class="stat"><strong>'+p.year+'</strong>'+(p.yearLabel||'绕太阳一圈')+'</div></div>';
 $('lower').innerHTML='<div class="panel reading"><h2>'+p.question+'</h2><p>'+p.intro+'</p><div class="actions">'+listenButton()+'<button class="primary" data-action="learn">一起了解</button></div></div><div class="utility-row">'+(p.id==='earth'?'<button data-action="moons">查看地月系统</button><button data-action="daynight">昼夜小实验</button>':'<button data-action="family">亲子共读</button><button data-action="solar">回到太阳系</button>')+'</div>';
 $('stage-note').textContent=renderer.realTextures.has(p.id)?planetNote:(window.COSMOS_BUILD?.preview?'功能验证包 · 星球材质待替换':'正在加载离线天体影像…');
 }
 $('lower').insertAdjacentHTML('afterbegin',storybook.card(storyID()));
 if(state.mode==='planet'){const p=planet(state.id),lab=p.id==='earth'?'<button class="secondary wide" data-action="eclipse-lab">进入日食月食实验室</button>':'<button class="secondary wide" data-action="transit-info">看看这里的遮挡现象</button>';$('lower').insertAdjacentHTML('beforeend',lab);$('lower').insertAdjacentHTML('beforeend','<button class="secondary wide" data-knowledge="'+state.id+'">天文馆知识站 · 深入了解</button>');}
}
function renderDiscover(){
 $('hero').innerHTML='<p class="eyebrow">从一个问题开始</p><h1>把好奇心，<br>交给<span>宇宙。</span></h1><p class="subtitle">和孩子一起，留下一次小小的发现。</p>';
 const div=document.createElement('div');div.className='scroll-content';div.innerHTML='<button class="story-invitation panel" data-story-library><img class="story-pet" src="./assets/star-pet.png" alt="星宝"><span><small>星宝原声 · 32 个故事</small><strong>走进星宝的故事屋</strong><span>星球、星座与宇宙探索 ▷</span></span></button><button class="discovery-card nebula" data-action="nebula"><span class="tag">深空专题 · 太阳系之外</span><h2>恒星诞生的地方</h2><p>走近星云，认识宇宙中的气体与尘埃。</p></button><button class="discovery-card moon-card" data-action="moons"><span class="tag">亲子探索 · 地球与月球</span><h2>月亮为什么跟着我们？</h2><p>进入地月系统，看看月球如何绕行。</p></button><button class="discovery-card star-card" data-action="meteors"><span class="tag">星空剧场 · 流星雨</span><h2>等一颗流星划过</h2><p>观看流星雨模拟，理解它们从哪里来。</p></button><p class="list-title">太阳系天体图鉴</p><div class="atlas-grid">'+planets.map(p=>'<button class="atlas-item" data-planet="'+p.id+'">'+orb(p)+p.name+'</button>').join('')+'</div><button class="text-link wide" data-action="about">关于演示与资料来源</button>';$('main').appendChild(div);
}
let skyPaused=false,skyTime=0,skyRotation=0,skyZoom=1,meteors=[],skyPoints=[];
function renderSky(resetView=true){
 const c=COSMOS.constellations[state.constellation],s=COSMOS.showers[state.shower];if(resetView){meteors=[];nextMeteor=skyTime;skyPaused=reduceMotion;skyRotation=0;skyZoom=1;}
 const meteor=state.skyMode==='meteor';$('hero').innerHTML='<p class="eyebrow">'+(meteor?'METEOR THEATRE':'CONSTELLATIONS')+'</p><h1>'+(meteor?'一起等一场<span>流星雨</span>':'抬头，认识<span>星空</span>')+'</h1><div class="segments"><button class="pill '+(!meteor?'active':'')+'" data-sky="constellation">认识星座</button><button class="pill '+(meteor?'active':'')+'" data-sky="meteor">流星雨剧场</button></div>';
 if(meteor)$('hero').innerHTML+='<div class="segments meteor-views" aria-label="流星雨视角"><button class="pill '+(state.meteorView==='radiant'?'active':'')+'" data-meteor-view="radiant">辐射点方向</button><button class="pill '+(state.meteorView==='watch'?'active':'')+'" data-meteor-view="watch">仰望夜空</button></div>';
 $('stage-tools').innerHTML=meteor?'<button data-action="sky-pause" aria-label="暂停或继续流星雨">'+(skyPaused?'▷':'Ⅱ')+'</button><button data-action="sky-reset" aria-label="重新播放">↺</button>':'<button data-action="lines" aria-label="显示或隐藏星座连线">'+(state.lines?'⋈':'⋯')+'</button><button data-action="sky-reset" aria-label="复位星图">↺</button>';
 if(meteor){$('lower').innerHTML='<div class="segments">'+COSMOS.showers.map((s,i)=>'<button class="pill '+(i===state.shower?'active':'')+'" data-shower="'+i+'">'+s.name.replace('流星雨','')+'</button>').join('')+'</div><div class="panel reading" style="margin-top:12px"><h2>'+s.name+'</h2><p>'+s.season+'。来自'+s.origin+'的碎屑，为夜空留下一道道光。</p><div class="actions">'+listenButton()+'<button class="primary" data-action="meteor-learn">流星从哪里来？</button></div></div>';$('stage-note').textContent=(state.meteorView==='watch'?'单向划过的局部天空 · ':'辐射点透视演示 · ')+'非实时观测预报';}
 else{$('lower').innerHTML='<div class="segments">'+COSMOS.constellations.map((s,i)=>'<button class="pill '+(i===state.constellation?'active':'')+'" data-constellation="'+i+'">'+s.name+'</button>').join('')+'</div><div class="panel reading" style="margin-top:12px"><h2>'+c.name+' <small style="font-size:11px;color:#84a0c0;margin-left:8px;letter-spacing:2px">'+c.en+'</small></h2><p>'+c.subtitle+'。点亮连线，找找你认识的形状。</p><div class="actions">'+listenButton()+'<button class="secondary" data-action="lines">'+(state.lines?'隐藏连线':'显示连线')+'</button><button class="primary" data-action="constellation-learn">认识这个星座</button></div></div>';$('stage-note').textContent='亮星坐标简图 · 非当地实时星空';
 $('lower').insertAdjacentHTML('afterbegin','<div class="segments"><button class="pill '+(!state.accurate?'active':'')+'" data-action="chart-art">形象认星</button><button class="pill '+(state.accurate?'active':'')+'" data-action="chart-accurate">亮星图</button><button class="pill" data-action="art">'+(state.showArt?'隐藏图案':'显示图案')+'</button></div>');
 $('stage-note').textContent=state.accurate?'亮星相对位置 · 双指缩放 · 非实时星空':'形象示意 · 星位有调整 · 双指缩放';
 }
 $('lower').insertAdjacentHTML('beforeend',storybook.card(storyID()));
 // Keep a selection near the end of the horizontal list in view after rebuilding it.
 const current=$('lower').querySelector('[data-constellation].active,[data-shower].active');
 if(current){
  const row=current.parentElement;
  row.scrollLeft+=current.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-current.offsetWidth)/2;
 }
}

renderer.onFrame=r=>{
 const used=[],items=[...document.querySelectorAll('.planet-label')].map(el=>{const b=r.bodies.find(q=>q.id===el.dataset.planet);if(!b)return null;const p=r.project(b.pos);return p.z>0?{el,b,p,rad:b.r/p.z/.55*r.h/2}:null;}).filter(Boolean);
 items.sort((a,b)=>((b.b.id===r.selected||b.b.id==='moon')?1:0)-((a.b.id===r.selected||a.b.id==='moon')?1:0));
 const sb=r.bodies.find(q=>q.id==='sun'),sp=sb?r.project(sb.pos):{x:r.w/2,y:r.h/2};
 for(const it of items){const {el,b,p,rad}=it,isMoon=b.id==='moon';let x=null,y=null;const ok=(cx,cy)=>cx>24&&cx<r.w-24&&cy>14&&cy<r.h-34&&!used.some(q=>Math.abs(q[0]-cx)<38&&Math.abs(q[1]-cy)<32)&&items.every(o=>o===it||o.b.id==='sun'||Math.hypot(o.p.x-cx,o.p.y-cy)>o.rad+15);
  let ax=p.x-sp.x,ay=p.y-sp.y,al=Math.hypot(ax,ay);
  if(isMoon&&(r.mode==='solar'||r.mode==='moonSystem')){const e=r.bodies.find(q=>q.id==='earth'),ep=e?r.project(e.pos):null;ax=ep?p.x-ep.x:0;ay=ep?p.y-ep.y:0;al=Math.hypot(ax,ay);}
  if(al<8){ax=0;ay=1;al=1;}ax/=al;ay/=al;
  const d=rad+17;
  for(const o of [0,.7,-.7,1.35,-1.35,2.05,-2.05,3.14]){const c=Math.cos(o),s=Math.sin(o),cx=p.x+(ax*c-ay*s)*d,cy=p.y+(ax*s+ay*c)*d;if(ok(cx,cy)){x=cx;y=cy;break;}}
  const show=x!==null;el.style.display=show?'block':'none';if(show){el.style.left=Math.round(x)+'px';el.style.top=Math.round(y)+'px';used.push([x,y]);}}
 if(state.mode==='planet'&&state.tab==='explore'&&r.realTextures.has(state.id)&&$('stage-note').textContent!==planetNote)$('stage-note').textContent=planetNote;
};
function currentText(){if(state.tab==='sky')return state.skyMode==='meteor'?COSMOS.showers[state.shower].info:COSMOS.constellations[state.constellation].info;if(state.mode==='eclipse'){const l=ECLIPSE_LESSON[state.eclipseKind==='lunar'?'lunar':'solar'];return l.title+'。'+l.body+' '+l.view[state.eclipseView==='earthTop'?'earthTop':'overview']; }if(state.mode==='moonSystem')return planet('moon').answer;return planet(state.id).intro+' '+planet(state.id).answer;}
function about(){openModal('关于星际漫游','<span class="status-tag">安卓版本 '+COSMOS.version+'</span><p>为孩子和家长设计的宇宙探索应用，包含太阳与八大行星、月球、地月系统、十二星座及猎户座、仙后座、大熊座，共15组星座图案与亮星图，32个星宝故事和60个知识小节、3 种流星雨的双视角动画。</p><h3>怎么看这些演示</h3><p>太阳系的距离与星球大小分别调整过：水星、金星、地球、火星的相对大小，以及月球与地球约 1 : 3.7 的直径比，按接近真实的比例保留；太阳与木星、土星等巨行星为了同屏看清做了压缩（真实太阳直径约为地球的 109 倍，木星约为 11 倍）。轨道采用圆轨道近似，初始位置为演示布局；星球近景的转速为展示效果。地月系统保留约 3.7 : 1 的直径比，距离经过压缩。</p><p>星座是主要亮星的形状示意，并非所选城市的实时星图。流星雨为增强密度的演示动画。星云专题使用望远镜影像合成照片；颜色经过科学处理，并非人眼在现场看到的颜色。</p><h3>图像与数据</h3><p>离线提供太阳、八大行星与月球的 2K 球面贴图，以及地球云层、夜景与土星环。贴图来自 <a href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noopener noreferrer">Solar System Scope</a>，遵循 <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>。它们基于天文影像制作，部分区域经过补绘或色彩调整；总览缩小显示，近景保留 2K 贴图。</p><p>文字与近似数据参考 <a href="https://science.nasa.gov/solar-system/" target="_blank" rel="noopener noreferrer">NASA Science</a>、<a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" target="_blank" rel="noopener noreferrer">NASA 行星数据表</a>与 <a href="https://www.iau.org/IAU/IAU/Astronomy-FAQs/Constellations.aspx" target="_blank" rel="noopener noreferrer">IAU 星座资料</a>。亮星图用近似赤经赤纬绘制，不用于导航。星座人物和动物为本应用生成的艺术联想插画。形象认星叠加图案与调整后的星点，亮星图使用目录中的相对位置。直径采用数据表参考值。</p><h3>使用方式</h3><p>安卓 APK 直接安装后可离线运行核心场景。故事、知识小节和答题反馈使用180段星宝原声，全部离线提供；支持暂停、继续和重播。星宝是虚构的故事向导。应用不需要注册，也不收集姓名、位置、通讯录或相机数据。</p>');}
function parent(){openModal('和孩子一起探索','<p>让孩子先观察、猜一猜，再动手验证。每次从一个小问题开始，按自己的节奏结束。</p><div class="hint">今天可以一起问：<br>“我们站在地球的哪一面，才会看到白天？”</div><h3>把发现带回生活</h3><p>用手电筒和小球演示昼夜；让孩子围着家长走一圈并保持面向家长，理解月球的同步自转。</p><label class="switch-row"><span>进入场景时暂停自动动画</span><input id="reduce-motion" type="checkbox" '+(reduceMotion?'checked':'')+'></label><p class="source-note">孩子仍可主动播放、拖动和缩放。设置只保存在当前设备。</p><button class="secondary wide" data-action="about">查看演示说明与资料来源</button>');}
function nebula(){openModal('星云 · 恒星的摇篮',storybook.card('nebula')+'<img class="nebula-picture" src="./assets/orion-nebula.jpg" alt="猎户座大星云的望远镜合成影像：发光的气体、尘埃和年轻恒星"><p class="source-note">猎户座大星云 · 哈勃与地面观测的合成影像。颜色经过科学处理，并非实时画面或人眼直接看到的颜色。</p><p>星云是太空中的气体和尘埃云。一些星云里的物质聚集、收缩，可能形成新的恒星。</p><h3>猎户座大星云</h3><p>在猎户座的方向，有一片著名的恒星形成区域——猎户座大星云。天文学家用不同波段的望远镜，观察其中诞生的年轻恒星。</p><div class="hint">和孩子一起想：天上的星星也会“出生”吗？它们最初的材料从哪里来？</div><button class="primary wide" data-action="orion">认识猎户座</button><p class="source-note">图像署名：NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team。<a href="https://esahubble.org/images/heic0601a/" target="_blank" rel="noopener noreferrer">原始发布页</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>。专题中展示完整原图；入口缩略图进行了裁切。</p>');}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(storybook.click(b))return;if(b.dataset.planet){go({tab:'explore',mode:'planet',id:b.dataset.planet});return;}if(b.dataset.tab){go({tab:b.dataset.tab,mode:b.dataset.tab==='explore'?'solar':state.mode});return;}if(b.dataset.sky){go({skyMode:b.dataset.sky});return;}if(b.dataset.meteorView){go({meteorView:b.dataset.meteorView});return;}if(b.dataset.eclipseKind){go({eclipseKind:b.dataset.eclipseKind});return;}if(b.dataset.eclipseView){go({eclipseView:b.dataset.eclipseView});return;}if(b.dataset.constellation!==undefined){go({constellation:+b.dataset.constellation});return;}if(b.dataset.shower!==undefined){go({shower:+b.dataset.shower});return;}const a=b.dataset.action,p=planet(state.mode==='moonSystem'?'moon':state.id);switch(a){
 case 'solar':go({tab:'explore',mode:'solar'});break;case 'moons':go({tab:'explore',mode:'moonSystem',id:'earth'});break;case 'daynight':go({tab:'explore',mode:'daynight',id:'earth',lesson:0});break;
 case 'pause':renderer.paused=!renderer.paused;b.textContent=renderer.paused?'▷':'Ⅱ';b.setAttribute('aria-label',renderer.paused?'播放动画':'暂停动画');break;
 case 'reset':renderer.fly=null;renderer.focusPos=[0,0,0];if(state.mode==='eclipse'){renderer.eclipse=true;renderer.eclipseKind=state.eclipseKind;renderer.eclipseView=state.eclipseView;renderer.eclipsePhase=state.eclipsePhase;renderer.yaw=.32;renderer.pitch=.62;renderer.zoom=state.eclipseView==='overview'?.92:.78;}else{renderer.eclipse=false;renderer.yaw=state.mode==='solar'?.4:.3;renderer.pitch=state.mode==='solar'?.78:.16;renderer.zoom=1;}renderer.canvas.style.filter='';renderer.orbitCanvas.style.filter='';break;
 case 'eclipse-lab':go({tab:'explore',mode:'eclipse',id:'earth',eclipseKind:'solar',eclipseView:'overview',eclipsePhase:.5});break;
 case 'earth-back':go({tab:'explore',mode:'planet',id:'earth'});break;
 case 'transit-info':{const e=ECLIPSES[state.id]||ECLIPSES.earth;openModal(e.title,'<p>'+e.body+'</p><div class="hint">'+e.tip+'</div><p class="source-note">这类遮挡需要按每颗行星和卫星的真实轨道单独观察；本页的三体实验室先用太阳、地球、月球讲清基本原理。</p>');break;}
 case 'listen':storybook.open(storyID());collapseStory();break;
 case 'collapse-story':collapseStory();break;
 case 'expand-story':expandStory();break;
 case 'listening-toggle':toggleVoice(narrationText);break;
 case 'listening-replay':speak(narrationText);break;
 case 'stop-listening':closeModal();break;
 case 'chart-art':case 'chart-accurate':
  state.accurate=a==='chart-accurate';
  renderSky(false);history.replaceState({...history.state,view:{...state}},'');break;
 case 'modal-listen':speak($('modal-title').textContent+'。'+[...$('modal-body').querySelectorAll('p:not(.source-note),h3,.hint')].map(x=>x.textContent).join('。'));break;
 case 'art':state.showArt=!state.showArt;state.accurate=false;renderSky(false);history.replaceState({...history.state,view:{...state}},'');break;
 case 'learn':openModal(p.question,'<p>'+p.answer+'</p><h3>和孩子一起想一想</h3><div class="hint">'+p.parent+'</div>'+source(p)+(p.id==='earth'?'<button class="primary wide" data-action="daynight">动手做昼夜实验</button>':''));break;
 case 'family':openModal('一起发现 · '+p.name,'<p>'+p.answer+'</p><div class="hint">'+p.parent+'</div>'+source(p));break;
 case 'lesson-read':storybook.open('day-night',state.lesson);break;
 case 'lesson-next':if(state.lesson<2)go({lesson:state.lesson+1});else{go({mode:'planet',id:'earth'});toast('完成了一次关于白天和黑夜的发现。');}break;
 case 'lines':state.lines=!state.lines;renderSky(false);history.replaceState({...history.state,view:{...state}},'');break;
 case 'sky-pause':skyPaused=!skyPaused;b.textContent=skyPaused?'▷':'Ⅱ';break;
 case 'sky-reset':meteors=[];nextMeteor=skyTime;skyRotation=0;skyZoom=1;break;
 case 'constellation-learn':{const c=COSMOS.constellations[state.constellation];openModal(c.name,'<p>'+c.info+'</p><div class="hint">'+c.parent+'</div>'+source(c));break;}
 case 'meteor-learn':{const s=COSMOS.showers[state.shower];openModal('流星雨从哪里来？','<p>'+s.info+'</p><h3>一次进入大气的旅程</h3><p>太空中的小颗粒 → 进入地球大气 → 周围气体和物质发光 → 我们看到一道流星。</p><div class="hint">在“辐射点方向”里，把轨迹反向延长，会指向附近同一个区域。在“仰望夜空”里，我们观察一小片偏离辐射点的天空，流星近似沿相同方向划过。真实天空中的轨迹还会受到透视影响。</div><p class="source-note">演示频率经过提高；真实可见数量受到地点、天气、月光和时间影响。</p><p><a href="https://science.nasa.gov/solar-system/meteors-meteorites/meteor-showers/" target="_blank" rel="noopener noreferrer">NASA 流星雨科普</a></p>');break;}
 case 'meteors':go({tab:'sky',skyMode:'meteor'});break;case 'nebula':nebula();break;case 'orion':go({tab:'sky',skyMode:'constellation',constellation:COSMOS.constellations.findIndex(c=>c.id==='orion')});break;case 'about':about();break;
 }});
document.addEventListener('change',e=>{if(e.target.id==='orbit-speed')renderer.rate=+e.target.value;});
document.addEventListener('input',e=>{if(e.target.id==='eclipse-phase'){const v=+e.target.value;state.eclipsePhase=v/100;renderer.eclipse=true;renderer.eclipsePhase=state.eclipsePhase;renderer.paused=true;const val=$('eclipse-value'),s=$('eclipse-status');if(val)val.textContent=v+'%';if(s)s.textContent=(state.eclipseKind==='lunar'?(v<8?'满月亮着':v<20?'月亮被影子咬了一小口':v<40?'月牙越来越细':v<=60?'月亮完全走进地影':'月亮渐渐走出地影'):(v<35?'月球在左边':v>65?'月球在右边':'月球正挡住太阳'))+' · 实时观察';history.replaceState({...history.state,view:{...state}},'');}if(e.target.id==='moon-phase'){renderer.day=+e.target.value/360*27.3;renderer.paused=true;$('stage-tools').innerHTML=tools();}if(e.target.id==='earth-turn'){renderer.spin=+e.target.value/360/.02;renderer.paused=true;}if(e.target.id==='reduce-motion'){reduceMotion=e.target.checked;renderer.paused=reduceMotion;skyPaused=reduceMotion;try{localStorage.setItem('cosmos-reduce',String(reduceMotion));}catch{}}});
$('home').onclick=()=>go({tab:'explore',mode:'solar'});$('parent').onclick=parent;$('help').onclick=()=>openModal('开始你的宇宙漫游','<p><strong>探索太阳系：</strong>点击星球、名称或下方缩略图，靠近观察。单指拖动改变视角，双指缩放远近。</p><p><strong>近景观察：</strong>点故事卡片可边读边听。点“收起文字”就能听着故事转动星球，也可直接点“边听边看”。点“展开文字”回到原来的段落。</p><p><strong>认识星空：</strong>左右滑动星座名单，选择星座。单指旋转星图，双指缩放，点亮星了解它的名字。流星雨剧场可切换“辐射点方向”和“仰望夜空”两个视角。</p><p><strong>随时返回：</strong>点击左上角“星际漫游”回到太阳系，或使用手机返回键回到上一页。</p><p class="source-note">星空与轨道均为科普示意，并非当前观测预报。</p>');
const bg=$('stars'),bgctx=bg.getContext('2d'),sky=$('sky'),ctx=sky.getContext('2d');const rng=CosmosMath.rand(882);const field=Array.from({length:260},()=>[rng(),rng(),rng(),rng()]);
function background(){const box=$('app').getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);bg.width=box.width*d;bg.height=box.height*d;bgctx.setTransform(d,0,0,d,0,0);field.forEach(([x,y,r,a])=>{bgctx.beginPath();bgctx.arc(x*box.width,y*box.height,r*.85+.25,0,Math.PI*2);bgctx.fillStyle='rgba(190,215,245,'+(.1+a*.5)+')';bgctx.fill();});}background();window.addEventListener('resize',background);
let skyLast=0,nextMeteor=0;const skyRng=CosmosMath.rand(123);
function skyFrame(t){requestAnimationFrame(skyFrame);if(t-skyLast<32)return;const dt=Math.min(.05,(t-skyLast)/1000||0);skyLast=t;if(state.tab!=='sky'||document.hidden)return;const rect=$('stage').getBoundingClientRect(),w=rect.width,h=rect.height,d=Math.min(devicePixelRatio||1,1.75);if(sky.width!==Math.round(w*d)||sky.height!==Math.round(h*d)){sky.width=Math.round(w*d);sky.height=Math.round(h*d);}ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 if(state.skyMode==='constellation'){
 const c=COSMOS.constellations[state.constellation];
 if(!state.accurate&&state.showArt)CosmosStarChart.drawArt(ctx,c,w,h,skyZoom,skyRotation);
 skyPoints=CosmosStarChart.positions(c,w,h,state.accurate,skyZoom,skyRotation);

 if(state.lines){ctx.strokeStyle='rgba(135,183,227,.5)';ctx.lineWidth=1;ctx.shadowBlur=8;ctx.shadowColor='#508ac2';c.lines.forEach(([a,b])=>{ctx.beginPath();ctx.moveTo(skyPoints[a].x,skyPoints[a].y);ctx.lineTo(skyPoints[b].x,skyPoints[b].y);ctx.stroke();});ctx.shadowBlur=0;}
 skyPoints.forEach(({x,y,star:s},i)=>{const r=Math.max(1.7,3.7-s[3]*.55),red=s[0]==='心宿二'||s[0]==='参宿四';const g=ctx.createRadialGradient(x,y,0,x,y,r*6);g.addColorStop(0,red?'#f7d4ae':'#f1f8ff');g.addColorStop(.12,red?'#e4aa7c':'#badcff');g.addColorStop(.4,red?'#a66a3d33':'#669ddd33');g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(x-r*6,y-r*6,r*12,r*12);ctx.fillStyle='#9bb8d5';ctx.font='11px -apple-system,sans-serif';ctx.textAlign=i%2?'right':'left';ctx.fillText(s[0],x+(i%2?-12:12),y-9);});
 }else{
 if(!skyPaused)skyTime+=dt;const radiant={x:w*.38,y:h*.22};
 field.slice(0,100).forEach(([x,y,r,a])=>{ctx.fillStyle='rgba(209,229,255,'+(.2+a*.55)+')';ctx.beginPath();ctx.arc(x*w,y*h*.85,.3+r*.9,0,Math.PI*2);ctx.fill();});
 if(state.meteorView==='radiant'){ctx.fillStyle='#728fae';ctx.font='11px -apple-system,sans-serif';ctx.textAlign='left';ctx.fillText('辐射点方向',radiant.x+10,radiant.y-10);ctx.strokeStyle='#7899ba55';ctx.beginPath();ctx.arc(radiant.x,radiant.y,7,0,Math.PI*2);ctx.stroke();}
 if(!skyPaused&&skyTime>nextMeteor){nextMeteor=skyTime+(state.meteorView==='watch'?.6:.35)+skyRng()*1.15;meteors.push(CosmosMeteor.create(state.meteorView,skyTime,w,h,skyRng));}
 meteors=meteors.filter(m=>skyTime-m.start<m.duration);meteors.forEach(m=>{const {x,y,tx,ty,alpha}=CosmosMeteor.position(m,skyTime);if(alpha<=0)return;const gr=ctx.createLinearGradient(tx,ty,x,y);gr.addColorStop(0,'rgba(104,163,218,0)');gr.addColorStop(.8,'rgba(179,217,247,'+(alpha*.6)+')');gr.addColorStop(1,'rgba(242,249,255,'+alpha+')');ctx.strokeStyle=gr;ctx.lineWidth=state.meteorView==='watch'?1.8:1.5;ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(x,y);ctx.stroke();ctx.fillStyle='rgba(242,250,255,'+alpha+')';ctx.beginPath();ctx.arc(x,y,1.6,0,Math.PI*2);ctx.fill();});
 ctx.fillStyle='#030a14';ctx.beginPath();ctx.moveTo(0,h);for(let i=0;i<=32;i++)ctx.lineTo(i/32*w,h-30-Math.sin(i*.7)*11-Math.cos(i*.31)*13);ctx.lineTo(w,h);ctx.fill();
 }}requestAnimationFrame(skyFrame);
const skyFingers=new Map();
let skyMoved=false;
function fingerSpan(){
 const [a,b]=[...skyFingers.values()];
 return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
}
sky.addEventListener('pointerdown',e=>{
 if(state.skyMode!=='constellation')return;
 sky.setPointerCapture(e.pointerId);
 skyFingers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});
 skyMoved=skyFingers.size>1;
});
sky.addEventListener('pointermove',e=>{
 const point=skyFingers.get(e.pointerId);
 if(!point)return;
 const pinch=skyFingers.size===2?fingerSpan():0;
 const dx=e.clientX-point.x;
 point.x=e.clientX;point.y=e.clientY;
 if(pinch)skyZoom=Math.max(.65,Math.min(2.4,skyZoom*fingerSpan()/pinch));
 else if(skyFingers.size===1)skyRotation+=dx*.006;
 if(Math.hypot(point.x-point.startX,point.y-point.startY)>6)skyMoved=true;
});
sky.addEventListener('pointerup',e=>{
 if(!skyFingers.delete(e.pointerId)||skyMoved||state.skyMode!=='constellation')return;
 const r=sky.getBoundingClientRect();
 const p=skyPoints.find(p=>Math.hypot(e.clientX-r.left-p.x,e.clientY-r.top-p.y)<22);
 if(!p)return;
 const name=COSMOS.constellations[state.constellation].name;
 if(!$('listening-dock').hidden){toast(name+' · '+p.star[0]);return;}
 openModal(p.star[0],'<p>这是'+name+'的亮星'+p.star[0]+'。</p><div class="hint">从地球上看，星星好像挨在一起。它们离我们有远有近，在宇宙里可能相隔很远。</div>');
});
sky.addEventListener('pointercancel',()=>{skyFingers.clear();skyMoved=true;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseForBackground();});
history.replaceState({view:{...state}},'');render();window.appBack=()=>history.back();window.stopCosmosAudio=pauseForBackground;
})();
