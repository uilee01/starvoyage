'use strict';
(function () {
  const book = window.COSMOS_BOOK;
  const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pet = '<img class="story-pet" src="./assets/star-pet.png" alt="星宝">';
  const recordingByText = new Map(book.recordings.map(r=>[r.text,r]));
  const recordingByKey = new Map(book.recordings.map(r=>[r.key,r]));
  function audioControls(text) {
    const r = recordingByText.get(text);
    if (!r) return '';
    return '<div class="inline-audio" data-recording="'+escape(r.key)+'"><p class="inline-audio-status" data-audio-status aria-live="polite">星宝原声 · 原始语气</p><div class="actions"><button class="primary" data-recording-toggle="'+escape(r.key)+'">听这一段</button><button class="secondary" data-recording-replay="'+escape(r.key)+'">重听本段</button></div><button class="text-link wide" data-action="collapse-story" hidden>收起文字，边听边看</button></div>';
  }
  window.createStorybook = function ({openModal, speak, stop, toggle}) {
    let selected, chapter = 0;
    const find = id => book.stories.find(s => s.id === id);
    const card = id => {
      const story = find(id);
      return story ? '<button class="story-invitation panel" data-story="'+escape(id)+'">'+pet+'<span><small>星宝讲故事 · 原声配音</small><strong>'+escape(story.title)+'</strong><span>点我，听一段宇宙故事 ▷</span></span></button>' : '';
    };
    function renderStory(push) {
      const s = selected, c = s.chapters[chapter];
      let body = '<div class="story-heading">'+pet+'<div><span class="kicker">星宝的宇宙故事</span><h3>'+escape(c.heading)+'</h3><small>第 '+(chapter+1)+' / '+s.chapters.length+' 段</small></div></div>';
      body += '<p class="story-text">'+escape(c.narration)+'</p><div class="hint">✦ '+escape(c.fact)+'</div>';
      body += audioControls(c.narration)+'<div class="actions"><button class="secondary" data-story-step="-1" '+(chapter===0?'disabled':'')+'>上一段</button><button class="primary" data-story-step="1" '+(chapter===s.chapters.length-1?'disabled':'')+'>下一段</button></div>';
      if (chapter === s.chapters.length-1) {
        body += '<h3>星宝想听你说</h3><p>'+escape(s.question)+'</p>'+s.choices.map((choice,i)=>'<button class="secondary wide" data-story-answer="'+i+'">'+escape(choice)+'</button>').join('')+'<div id="story-feedback"></div>';
      }
      openModal(s.title, body, push, {id:s.id, chapter, count:s.chapters.length});
    }
    function open(id, index = 0) {
      const s = find(id); if (!s) return;
      stop(); selected = s; chapter = Math.max(0, Math.min(s.chapters.length-1, index));
      renderStory(true); speak(s.chapters[chapter].narration);
    }
    function knowledge(id) {
      const lesson = book.lessons.find(l=>l.id===id), planet = COSMOS.planets.find(p=>p.id===id);
      if (!lesson || !planet) return;
      stop();
      const ratio = lesson.diameterKm / 12756, large = 94;
      let body = '<span class="kicker">星宝的天文馆 · 6 个知识站</span><div class="fact-list">';
      for (const [label,key] of [['自转一圈','rotation'],['绕行一圈','revolution'],['距离','distance'],['大气与物质','atmosphere'],['温度观察','temperature'],['天体伙伴','satellites']]) {
        body += '<p><small>'+label+'</small><br>'+escape(lesson[key])+'</p>';
      }
      body += '</div><h3>和地球比一比</h3><div class="size-comparison">'+[['地球','2k_earth_daymap.jpg',large/Math.max(1,ratio)],[planet.name,planet.texture,large*ratio/Math.max(1,ratio)]].map(([label,texture,size])=>'<div><span style="width:'+size+'px;height:'+size+'px;background-image:url('+window.COSMOS_ASSET_URLS[texture]+')"></span><small>'+escape(label)+'</small></div>').join('')+'</div><p>直径约为地球的 '+ratio.toFixed(2)+' 倍。</p><p class="source-note">按同一比例比较直径，行星环不计入；不代表质量或距离。</p>';
      body += lesson.sections.map((section,i)=>'<details class="knowledge-section" '+(i===0?'open':'')+'><summary>'+String(i+1).padStart(2,'0')+' · '+escape(section.heading)+'</summary><p>'+escape(section.text)+'</p><div class="hint">'+escape(section.observation)+'</div>'+audioControls(section.text)+'</details>').join('');
      body += '<p class="source-note">资料参考 NASA；根据天文馆主题整理。数值为科普近似值，卫星数量随新发现变化。</p>';
      openModal(planet.name+' · 知识站', body);
    }
    const topics = [
      ['all','全部',()=>true],
      ['planet','星球',s=>COSMOS.planets.some(p=>p.id===s.id)],
      ['sky','星座',s=>COSMOS.constellations.some(c=>c.id===s.id)],
      ['explore','探索',s=>!topics[1][2](s)&&!topics[2][2](s)]
    ];
    function library(topic='all',push=true) {
      stop();
      const filter=topics.find(t=>t[0]===topic);
      const categories=topics.map(([id,label])=>'<button class="pill '+(topic===id?'active':'')+'" data-story-topic="'+id+'" aria-pressed="'+(topic===id)+'">'+label+'</button>').join('');
      openModal('星宝的故事屋','<div class="segments story-topics" aria-label="故事分类">'+categories+'</div>'+book.stories.filter(filter[2]).map(s=>card(s.id)).join(''),push);
    }
    function click(button) {
      const d = button.dataset;
      if (d.recordingToggle !== undefined || d.recordingReplay !== undefined) {
        const recording = recordingByKey.get(d.recordingToggle ?? d.recordingReplay);
        if (recording) d.recordingReplay !== undefined ? speak(recording.text) : toggle(recording.text);
        return true;
      }
      if (d.story !== undefined) { open(d.story); return true; }
      if (d.storyLibrary !== undefined) { library(); return true; }
      if (d.storyTopic !== undefined) { library(d.storyTopic,false); return true; }
      if (d.knowledge !== undefined) { knowledge(d.knowledge); return true; }
      if (!selected) return false;
      if (d.storyStep !== undefined) {
        stop(); chapter = Math.max(0, Math.min(selected.chapters.length-1,chapter+(+d.storyStep)));
        renderStory(false); speak(selected.chapters[chapter].narration); return true;
      }
      if (d.storyAnswer !== undefined) {
        const text = (+d.storyAnswer === selected.correctAnswer ? '发现啦！' : '我们再观察一下。') + selected.explanation;
        const feedback=document.getElementById('story-feedback');
        feedback.innerHTML = '<p role="status">'+escape(text)+'</p>'+audioControls(text);
        speak(text);
        feedback.scrollIntoView({block:'nearest'});
        return true;
      }
      return false;
    }
    function updateVoice(voice) {
      const active = recordingByText.get(voice.text)?.key;
      document.querySelectorAll('.inline-audio').forEach(block=>{
        const state = block.dataset.recording === active ? voice.state : 'idle';
        const label = {loading:'准备播放…',playing:'正在讲述',paused:'已暂停',ended:'这一段讲完啦',error:'配音暂时未能播放'}[state];
        block.querySelector('[data-audio-status]').textContent = state === 'error' && voice.message ? voice.message : label || '星宝原声 · 原始语气';
        block.querySelector('[data-recording-toggle]').textContent = state === 'playing' || state === 'loading' ? '暂停' : state === 'paused' ? '继续听' : state === 'ended' ? '重听本段' : state === 'error' ? '重试' : '听这一段';
        block.querySelector('[data-recording-replay]').hidden = !['playing','loading','paused'].includes(state);
        block.querySelector('[data-action="collapse-story"]').hidden = state === 'idle';
      });
    }
    function restore(story) {
      selected = story ? find(story.id) : undefined;
      chapter = story ? story.chapter : 0;
    }
    return {card, open, knowledge, library, click, updateVoice, restore};
  };
})();
