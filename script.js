(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pad = n => String(n).padStart(2, '0');

  // Saved state (demo only, stored on this phone)
  const KEY = 'ringjaawng.v1';
  const DEFAULTS = { credits: 5, voice: 'tiha', script: '', stats: { analysis: 0, srt: 0, txt: 0 }, activity: [] };
  let state = load();

  function load() {
    try {
      const p = JSON.parse(localStorage.getItem(KEY));
      if (p) return Object.assign({}, DEFAULTS, p, { stats: Object.assign({}, DEFAULTS.stats, p.stats) });
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULTS));
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function log(msg) {
    state.activity.unshift({ t: Date.now(), msg });
    state.activity = state.activity.slice(0, 8);
    save();
    render();
  }

  // Helpers
  let toastTimer;

  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }

  function note(id, msg) {
    const el = $(id);
    el.textContent = msg;
    el.hidden = false;
  }

  const fmtTime = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
  const fmtSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB';

  // Tabs
  function go(view) {
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    $$('.tabbar button').forEach(b => b.classList.toggle('on', b.dataset.go === view));
    window.scrollTo(0, 0);
  }

  $$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));

  // Video
  let file = null, url = null, duration = 0, resText = '';

  $('#fileInput').addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) return;

    if (!f.type.startsWith('video/')) {
      toast('Please choose a video file.');
      return;
    }

    if (url) URL.revokeObjectURL(url);
    file = f;
    url = URL.createObjectURL(f);
    duration = 0;
    resText = '';

    const v = $('#preview');

    v.onloadedmetadata = () => {
      duration = v.duration || 0;
      resText = `${v.videoWidth}x${v.videoHeight}`;
      $('#mLen').textContent = fmtTime(duration);
      $('#mRes').textContent = resText;
    };

    v.onerror = () => toast('This phone cannot play that video format.');
    v.src = url;

    $('#mName').textContent = f.name;
    $('#mSize').textContent = fmtSize(f.size);
    $('#mLen').textContent = '-';
    $('#mRes').textContent = '-';
    $('#videoBox').hidden = false;
    $('#dropzone').hidden = true;
  });

  $('#removeVideo').addEventListener('click', () => {
    if (url) URL.revokeObjectURL(url);
    file = url = null;
    duration = 0;
    $('#preview').removeAttribute('src');
    $('#fileInput').value = '';
    $('#videoBox').hidden = true;
    $('#dropzone').hidden = false;
  });

  // Voices
  // These are phone speech previews, not real named AI voices.
  const PROFILES = {
    tiha: [1.1, 1],
    kopyanyar: [0.8, 0.95],
    nilar: [1.2, 0.95],
    miko: [1.35, 1.05]
  };

  const SAMPLE_VOICE_TEXT = 'မင်္ဂလာပါ။ ဒီဇာတ်ကားရဲ့ အကျဉ်းချုပ်ကို စတင်ကြည့်ကြရအောင်။';
  const synth = window.speechSynthesis;

  if (synth) synth.onvoiceschanged = () => {};

  function selectVoice(id) {
    state.voice = id;
    save();

    $$('.voice').forEach(d => {
      const on = d.dataset.voice === id;
      d.classList.toggle('sel', on);
      $('.vpick', d).setAttribute('aria-pressed', on);
    });
  }

  $$('.voice').forEach(d => {
    const id = d.dataset.voice;

    $('.vpick', d).addEventListener('click', () => selectVoice(id));

    $('.vplay', d).addEventListener('click', () => {
      selectVoice(id);

      if (!synth) {
        return note('#voiceNote', 'This browser has no speech support. Real voices need a TTS engine.');
      }

      synth.cancel();

      const v = synth.getVoices().find(x =>
        x.lang.replace('_', '-').toLowerCase().startsWith('my')
      );

      if (!v) {
        return note('#voiceNote', 'No Myanmar voice found on this phone. A Myanmar TTS engine is needed.');
      }

      const u = new SpeechSynthesisUtterance(SAMPLE_VOICE_TEXT);
      u.voice = v;
      u.lang = v.lang;
      [u.pitch, u.rate] = PROFILES[id];
      synth.speak(u);

      note('#voiceNote', 'Playing your phone Myanmar voice as a test. Named AI voices are not connected yet.');
    });
  });

  // Script
  const script = $('#script');
  script.value = state.script;

  function countScript() {
    const t = script.value;
    $('#count').textContent = `${t.length} characters, ${t.split('\n').filter(l => l.trim()).length} lines`;
  }

  script.addEventListener('input', () => {
    state.script = script.value;
    save();
    countScript();
  });

  $('#sampleBtn').addEventListener('click', () => {
    script.value = 'ဒီဇာတ်ကားရဲ့ အစမှာ လူငယ်တစ်ယောက်က မြို့ပေါ်ကို ရောက်လာပါတယ်။\nသူ့မှာ အိပ်မက်ကြီးတစ်ခု ရှိပေမဲ့ လမ်းတစ်လျှောက်မှာ အခက်အခဲတွေ ကြုံရပါတယ်။\nနောက်ဆုံးမှာတော့ သူ့ကိုယ်သူ ယုံကြည်လာပြီး ရှေ့ဆက်လျှောက်ဖို့ ဆုံးဖြတ်လိုက်ပါတယ်။';
    script.dispatchEvent(new Event('input'));
  });

  $('#aiBtn').addEventListener('click', () => {
    note('#scriptNote', 'AI language model is not connected yet. For now, type or paste your own script.');
  });

  // Analysis demo
  const STAGES = [
    { name: 'Check video file', real: true },
    { name: 'Detect scenes', real: false },
    { name: 'Transcribe dialogue', real: false },
    { name: 'Write Myanmar recap', real: false },
    { name: 'Create voiceover', real: false }
  ];

  $('#stages').innerHTML = STAGES.map(s =>
    `<li><i></i><div>${s.name}<small>Waiting</small></div></li>`
  ).join('');

  let running = false;

  $('#runBtn').addEventListener('click', async () => {
    if (running) return;
    if (!file) return toast('Choose a video first.');
    if (state.credits < 1) return toast('No credits left. Add demo credits in Dashboard.');

    running = true;
    $('#runBtn').disabled = true;
    $('#runNote').hidden = true;

    state.credits--;
    state.stats.analysis++;
    log('Ran analysis demo (1 credit)');

    const items = $$('#stages li');
    const bar = $('#meterFill');

    items.forEach(li => {
      li.className = '';
      $('small', li).textContent = 'Waiting';
    });

    bar.style.width = '0%';

    for (let i = 0; i < STAGES.length; i++) {
      items[i].className = 'run';
      $('small', items[i]).textContent = 'Working...';

      await sleep(STAGES[i].real ? 600 : 1300);

      items[i].className = 'done';
      $('small', items[i]).textContent = STAGES[i].real
        ? `File OK: ${resText || 'unknown size'}, ${duration ? fmtTime(duration) : 'unknown length'}`
        : 'Simulated. Nothing was analyzed.';

      const pct = Math.round(((i + 1) / STAGES.length) * 100);
      bar.style.width = pct + '%';
      $('.meter').setAttribute('aria-valuenow', pct);
    }

    note('#runNote', 'Demo finished. No scenes were detected and no script was written. Write or paste your script in step 3.');

    running = false;
    $('#runBtn').disabled = false;
  });

  // Downloads
  function download(name, text, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: mime + ';charset=utf-8' }));
    a.download = name;
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
  }

  function sentences(text) {
    return text.replace(/\r/g, '')
      .split('\n')
      .flatMap(p => p.match(/[^။.!?]+[။.!?]*/g) || [])
      .map(s => s.trim())
      .filter(Boolean);
  }

  function srtTime(sec) {
    const ms = Math.round(sec * 1000);
    return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms % 3600000 / 60000))}:${pad(Math.floor(ms % 60000 / 1000))},${String(ms % 1000).padStart(3, '0')}`;
  }

  function buildSrt(text) {
    const lines = sentences(text);
    const total = duration > 0 ? duration : lines.length * 4;
    const w = lines.map(l => Math.max(l.length, 12));
    const sum = w.reduce((a, b) => a + b, 0);
    let t = 0;

    return lines.map((l, i) => {
      const s = t;
      t += total * w[i] / sum;
      return `${i + 1}\n${srtTime(s)} --> ${srtTime(Math.max(s, t - 0.05))}\n${l}\n`;
    }).join('\n');
  }

  $('#dlTxt').addEventListener('click', () => {
    if (!script.value.trim()) return toast('Write or paste a script first.');

    download('recap-script.txt', script.value, 'text/plain');
    state.stats.txt++;
    log('Downloaded script (.txt)');
  });

  $('#dlSrt').addEventListener('click', () => {
    if (!script.value.trim()) return toast('Write or paste a script first.');

    download('recap-subtitles.srt', buildSrt(script.value), 'application/x-subrip');
    state.stats.srt++;
    log('Downloaded subtitles (.srt)');
  });

  // Dashboard
  $('#addCredits').addEventListener('click', () => {
    state.credits = Math.min(99, state.credits + 5);
    log('Added 5 demo credits');
  });

  $('#resetDemo').addEventListener('click', () => {
    state = JSON.parse(JSON.stringify(DEFAULTS));
    save();
    script.value = '';
    selectVoice('tiha');
    countScript();
    render();
    toast('Demo reset.');
  });

  function render() {
    $('#creditPill').textContent = `${state.credits} credits`;
    $('#creditBig').textContent = state.credits;
    $('#sAnalysis').textContent = state.stats.analysis;
    $('#sTxt').textContent = state.stats.txt;
    $('#sSrt').textContent = state.stats.srt;

    $('#log').innerHTML = state.activity.length
      ? state.activity.map(a =>
          `<li><span>${a.msg}</span><span>${new Date(a.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></li>`
        ).join('')
      : '<li>No activity yet. Start on the Create tab.</li>';
  }

  selectVoice(state.voice);
  countScript();
  render();
})();

