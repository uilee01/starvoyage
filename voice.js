'use strict';
// Native Android TTS is the primary engine. Web Speech is for browser previews.
(function () {
class Narrator {
  constructor(onChange) {
    this.onChange=onChange; this.native=window.NativeVoice || null;
    this.web=!this.native && 'speechSynthesis' in window;
    this.state='idle'; this.rate=.9; this.sentences=[]; this.index=0; this.generation=0;
  }
  emit(message='') { this.onChange({state:this.state,message,index:this.index,total:this.sentences.length,text:this.sentences[this.index]||'',rate:this.rate}); }
  stop(hide=true) {
    ++this.generation; clearTimeout(this.timer);
    try { if(this.native)this.native.stop(); else if(this.web)speechSynthesis.cancel(); } catch (_) {}
    this.state=hide?'idle':'paused'; this.emit();
  }
  start(text) {
    this.stop();
    // Short sentences support captioning and predictable sentence-level resume.
    this.sentences=(String(text).match(/[^。！？!?\n]+[。！？!?]?/g)||[]).flatMap(s=>s.match(/.{1,160}/gu)||[]).filter(s=>s.trim());
    this.index=0;
    if(!this.sentences.length)return;
    this.play();
  }
  pause() { if(this.state==='playing'||this.state==='loading')this.stop(false); }
  resume() { if(this.state==='paused'||this.state==='error')this.play(); }
  replay() { this.stop(false);this.index=0;this.play(); }
  setRate(value) { this.rate=Math.min(1.1,Math.max(.65,Number(value)||.9));if(this.state==='playing'){this.stop(false);this.play();}else this.emit(); }
  fail(message) { this.stop(false);this.state='error';this.emit(message); }
  play() {
    const gen=++this.generation;this.state='loading';this.emit();
    if(this.native){
      const started=Date.now();
      const ready=()=>{
        if(gen!==this.generation)return;
        let status;try{status=this.native.getStatus();}catch(_){this.fail('语音引擎暂时不可用，请重新打开应用。');return;}
        if(status===-3 && Date.now()-started<10000){this.timer=setTimeout(ready,200);return;}
        if(status!==0){this.fail(status===-2?'手机尚未安装中文语音。请在系统的“文字转语音”设置中下载中文语音后重试。':'语音引擎未能启动，请检查系统“文字转语音”设置后重试。');return;}
        this.nativeSentence(gen);
      };ready();
    }else if(this.web){this.webSentence(gen);}else{this.fail('此设备没有可用的语音引擎。安卓安装版可使用系统中文语音。');}
  }
  next(gen) { if(gen!==this.generation)return;this.index++;if(this.index>=this.sentences.length){this.state='ended';this.index=Math.max(0,this.sentences.length-1);this.emit();return;}this.native?this.nativeSentence(gen):this.webSentence(gen); }
  nativeSentence(gen) {
    if(gen!==this.generation)return;
    const token='narration-'+gen+'-'+this.index;let result;
    try{result=this.native.speak(this.sentences[this.index],token,this.rate);}catch(_){result=-1;}
    if(result!==0){this.fail('这一段未能播放，请检查中文语音设置后重试。');return;}
    this.state='loading';this.emit();const started=Date.now();let didStart=false;
    const poll=()=>{
      if(gen!==this.generation)return;
      let status;try{status=this.native.getPlaybackState(token);}catch(_){status=-1;}
      if(status===2){this.next(gen);return;}
      if(status===-1||status===3){this.fail('语音播放中断，请点击重试。');return;}
      if(status===1&&!didStart){didStart=true;this.state='playing';this.emit();}
      if((!didStart&&Date.now()-started>15000)||Date.now()-started>180000){this.fail('语音引擎没有响应。请检查中文语音包或网络后重试。');return;}
      this.timer=setTimeout(poll,150);
    };poll();
  }
  webSentence(gen) {
    if(gen!==this.generation)return;
    const utterance=new SpeechSynthesisUtterance(this.sentences[this.index]);this.utterance=utterance;
    utterance.lang='zh-CN';utterance.rate=this.rate;
    const voices=speechSynthesis.getVoices();const voice=voices.find(v=>/^zh[-_]CN/i.test(v.lang))||voices.find(v=>/^zh/i.test(v.lang));if(voice)utterance.voice=voice;
    utterance.onstart=()=>{if(gen===this.generation){clearTimeout(this.timer);this.state='playing';this.emit();}};
    utterance.onend=()=>this.next(gen);
    utterance.onerror=()=>{if(gen===this.generation)this.fail('中文语音未能播放，请检查设备语音设置。');};
    this.timer=setTimeout(()=>{if(gen===this.generation&&this.state==='loading')this.fail('语音引擎没有响应，请重试。');},15000);
    speechSynthesis.speak(utterance);
  }
}
window.CosmosNarrator=Narrator;
})();
