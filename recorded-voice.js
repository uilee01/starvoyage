'use strict';
(function () {
  const TextNarrator = window.CosmosNarrator;
  const recordings = new Map((window.COSMOS_BOOK?.recordings || []).map(r => [r.text, r]));
  class RecordedNarrator extends TextNarrator {
    constructor(onChange) { super(onChange); this.isRecorded = false; this.audio = null; }
    emit(message = '') {
      this.onChange({state:this.state, message, index:this.index, total:this.sentences.length,
        text:this.sentences[this.index] || '', rate:this.isRecorded ? 1 : this.rate,
        recorded:this.isRecorded});
    }
    stop(hide = true) {
      if (this.audio) {
        this.audio.onended = this.audio.onerror = this.audio.onplaying = null;
        this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); this.audio = null;
      }
      super.stop(hide);
    }
    start(text) {
      const recording = recordings.get(String(text));
      if (!recording) { this.isRecorded = false; super.start(text); return; }
      this.stop(); this.isRecorded = true; this.sentences = [String(text)]; this.index = 0;
      const audio = new Audio('./audio/' + recording.file); this.audio = audio;
      audio.preload = 'auto'; audio.playbackRate = 1; this.state = 'loading'; this.emit();
      audio.onplaying = () => { if (this.audio === audio && !audio.paused) { this.state = 'playing'; this.emit(); } };
      audio.onended = () => { if (this.audio === audio) { this.state = 'ended'; this.emit(); } };
      audio.onerror = () => this.recordingError(audio);
      this.playRecording();
    }
    recordingError(audio) {
      if (this.audio !== audio) return;
      audio.pause(); this.state = 'error'; this.emit('这段配音暂时没有播放成功，请点重试。');
    }
    playRecording() {
      const audio = this.audio;
      if (!audio) return;
      const gen = ++this.generation;
      this.state = 'loading'; this.emit();
      const promise = audio.play();
      if (promise) promise.catch(() => { if (gen === this.generation) this.recordingError(audio); });
    }
    pause() {
      if (!this.isRecorded) { super.pause(); return; }
      if (!this.audio) return;
      ++this.generation; this.audio.pause(); this.state = 'paused'; this.emit();
    }
    resume() { if (this.isRecorded) this.playRecording(); else super.resume(); }
    replay() {
      if (!this.isRecorded) { super.replay(); return; }
      if (this.audio) { this.audio.currentTime = 0; this.playRecording(); }
    }
    setRate(value) { if (this.isRecorded) return; super.setRate(value); }
  }
  window.CosmosNarrator = RecordedNarrator;
})();
