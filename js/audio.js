const AudioManager = (() => {
  let ctx = null;
  let bgActive = false;
  let bgTimeout = null;
  let bgNoteIdx = 0;

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /* ── BACKGROUND MUSIC ── */
  const BG_MELODY = [
    { f: 523.25, d: 0.25 }, // C
    { f: 587.33, d: 0.25 }, // D
    { f: 659.25, d: 0.25 }, // E
    { f: 698.46, d: 0.25 }, // F
    { f: 783.99, d: 0.5 }, // G panjang
    { f: 698.46, d: 0.25 }, // F
    { f: 659.25, d: 0.25 }, // E
    { f: 587.33, d: 0.25 }, // D
    { f: 523.25, d: 0.5 }, // C panjang
    { f: 783.99, d: 0.25 }, // G
    { f: 880.00, d: 0.25 }, // A
    { f: 783.99, d: 0.25 }, // G
    { f: 659.25, d: 0.5 }, // E panjang
    { f: 523.25, d: 0.25 }, // C
    { f: 659.25, d: 0.25 }, // E
    { f: 783.99, d: 0.25 }, // G
    { f: 1046.5, d: 0.75 }, // C tinggi
  ];

  function playBgNote() {
    if (!bgActive) return;
    const ac = getCtx();
    const note = BG_MELODY[bgNoteIdx % BG_MELODY.length];

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note.f, ac.currentTime);
    gain.gain.setValueAtTime(0.07, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + note.d + 0.05);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + note.d + 0.05);

    const osc2 = ac.createOscillator();
    const gain2 = ac.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(note.f / 2, ac.currentTime);
    gain2.gain.setValueAtTime(0.03, ac.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + note.d + 0.05);
    osc2.connect(gain2);
    gain2.connect(ac.destination);
    osc2.start(ac.currentTime);
    osc2.stop(ac.currentTime + note.d + 0.05);

    bgNoteIdx++;
    bgTimeout = setTimeout(playBgNote, note.d * 1000 + 80);
  }

  function startBgMusic() {
    if (bgActive) return;
    bgActive = true;
    bgNoteIdx = 0;
    playBgNote();
  }

  function stopBgMusic() {
    bgActive = false;
    if (bgTimeout) clearTimeout(bgTimeout);
  }

  /* ── SOUND EFFECTS ── */
  function playTone(freq, type, duration, volume) {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    gain.gain.setValueAtTime(volume || 0.3, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  function playSuccess() {
    [523.25, 659.25, 783.99, 880, 1046.5].forEach((f, i) => {
      setTimeout(() => playTone(f, 'sine', 0.35, 0.22), i * 90);
    });
    setTimeout(() => playTone(1567.98, 'sine', 0.5, 0.15), 500);
  }

  function playWrong() {
    playTone(311, 'sawtooth', 0.2, 0.15);
    setTimeout(() => playTone(233, 'sawtooth', 0.35, 0.15), 180);
  }

  function playFinish() {
    const melody = [523, 523, 523, 659, 523, 659, 784, 784, 784, 880, 784, 1047];
    const timing = [0, 150, 300, 450, 650, 800, 1000, 1150, 1300, 1450, 1650, 1900];
    melody.forEach((f, i) => {
      setTimeout(() => playTone(f, 'sine', 0.3, 0.2), timing[i]);
    });
  }

  function playDotHit() {
    playTone(880, 'sine', 0.12, 0.1);
  }

  /* ── SPEECH (TTS) ── */
  const NAMES_ID = [
    'Angka nol', 'Angka satu', 'Angka dua', 'Angka tiga', 'Angka empat',
    'Angka lima', 'Angka enam', 'Angka tujuh', 'Angka delapan', 'Angka sembilan'
  ];

  function speak(text, rate) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();

    const trySpeak = (voices) => {
      const utt = new SpeechSynthesisUtterance(text);
      utt.lang = 'id-ID';
      utt.rate = rate || 0.88;
      utt.pitch = 1.6;
      utt.volume = 1;

      const femaleId = voices.find(v =>
        v.lang.startsWith('id') &&
        /female|woman|wanita|perempuan/i.test(v.name)
      );
      const anyId = voices.find(v => v.lang.startsWith('id'));
      const femaleEn = voices.find(v =>
        v.lang.startsWith('en') &&
        /female|woman|zira|samantha|karen|moira|tessa/i.test(v.name)
      );

      utt.voice = femaleId || anyId || femaleEn || null;
      speechSynthesis.speak(utt);
    };

    const voices = speechSynthesis.getVoices();
    if (voices.length > 0) {
      trySpeak(voices);
    } else {
      speechSynthesis.onvoiceschanged = () => {
        trySpeak(speechSynthesis.getVoices());
      };
    }
  }

  function announceNumber(n) { speak(NAMES_ID[n]); }
  function announceCorrect(n) { speak('Hebat! ' + NAMES_ID[n] + '! Benar!'); }
  function announceWrong() { speak('Coba lagi ya!'); }
  function announceCongrats() { speak('Selamat! Kamu hebat! Semua angka sudah dipelajari!'); }

  return {
    startBgMusic,
    stopBgMusic,
    playSuccess,
    playWrong,
    playFinish,
    playDotHit,
    announceNumber,
    announceCorrect,
    announceWrong,
    announceCongrats,
    getCtx,
  };
})();
