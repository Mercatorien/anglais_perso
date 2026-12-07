/* Utilitaires partagés */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') n.className = v;
    else if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) n.append(kid.nodeType ? kid : document.createTextNode(kid));
  return n;
}

async function getJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(url + ' → ' + r.status);
  return r.json();
}

function fmtDate(d) {
  return new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function header(current) {
  const h = el('header', { class: 'top' }, el('div', { class: 'in' },
    el('a', { class: 'brand', href: 'index.html' }, '🇬🇧 Anglais perso'),
    el('a', { class: 'nav' + (current === 'days' ? ' cur' : ''), href: 'index.html' }, 'Jours'),
    el('a', { class: 'nav' + (current === 'vocab' ? ' cur' : ''), href: 'vocab.html' }, 'Vocabulaire'),
    el('a', { class: 'nav' + (current === 'tenses' ? ' cur' : ''), href: 'tenses.html' }, 'Les temps')));
  document.body.prepend(h);
}

/* ---------- Audio (synthèse vocale du navigateur) ---------- */
function loadVoices() {
  return new Promise(res => {
    const v = speechSynthesis.getVoices();
    if (v.length) return res(v);
    const done = () => res(speechSynthesis.getVoices());
    speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1500);
  });
}
function pickEnglishVoice(voices) {
  const en = voices.filter(x => x.lang.replace('_', '-').toLowerCase().startsWith('en'));
  const rank = x => {
    const l = x.lang.replace('_', '-');
    let r = ['en-NZ', 'en-AU', 'en-GB', 'en-US'].indexOf(l);
    if (r < 0) r = 9;
    if (/natural|online|google/i.test(x.name)) r -= 5;
    return r;
  };
  return en.sort((a, b) => rank(a) - rank(b))[0] || null;
}
function notice(html) {
  let n = $('#vnotice');
  if (!n) {
    n = el('div', { id: 'vnotice', class: 'fb bad', style: 'position:fixed;left:12px;right:12px;bottom:70px;z-index:70;max-width:640px;margin:auto;box-shadow:0 4px 16px rgba(0,0,0,.25)' });
    document.body.append(n);
  }
  n.innerHTML = html + ' <button class="chip" type="button" onclick="this.parentNode.remove()">Fermer</button>';
}
async function speak(text, rate = 0.95) {
  if (!('speechSynthesis' in window)) { notice('Ton navigateur ne gère pas la synthèse vocale.'); return; }
  speechSynthesis.cancel();
  const v = pickEnglishVoice(await loadVoices());
  if (!v) {
    const one = /^[A-Za-z'’-]+$/.test(text.trim());
    notice('🔇 Aucune <b>voix anglaise</b> n’est installée sur cet appareil (seules des voix d’une autre langue sont disponibles, elles prononceraient l’anglais « à la française »). ' +
      'Essaie <b>Chrome</b> ou <b>Edge</b> (ils proposent des voix anglaises en ligne), ou installe une voix : Windows → Paramètres → Heure et langue → Langue et région → Ajouter « English (United Kingdom) » avec la synthèse vocale.' +
      (one ? ' En attendant, <a target="_blank" rel="noopener" href="https://dictionary.cambridge.org/dictionary/english/' + encodeURIComponent(text.trim().toLowerCase()) + '">écoute ce mot sur Cambridge ↗</a>.' : ''));
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v; u.lang = v.lang; u.rate = rate;
  curUtt = u;
  u.onend = u.onerror = () => { if (curUtt === u) stopBar(false); };
  stopBar(true);
  speechSynthesis.speak(u);
}
let curUtt = null, stopBtn = null;
function stopBar(show) {
  if (!stopBtn) {
    stopBtn = el('button', { id: 'stopaudio', class: 'btn', type: 'button', onclick: () => { curUtt = null; speechSynthesis.cancel(); stopBar(false); } }, '⏹ Stop audio');
    document.body.append(stopBtn);
  }
  stopBtn.style.display = show ? 'block' : 'none';
}
window.addEventListener('pagehide', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); });
if ('speechSynthesis' in window) speechSynthesis.getVoices();
function speakBtn(text, slow = false) {
  return el('button', { class: 'sp', type: 'button', title: slow ? 'Écouter lentement' : 'Écouter', 'aria-label': 'Écouter', onclick: () => speak(text, slow ? 0.6 : 0.95) }, slow ? '🐢' : '🔊');
}

/* ---------- Texte avec mots cliquables ---------- */
let popEl;
function pop() {
  if (!popEl) {
    popEl = el('div', { id: 'pop' });
    document.body.append(popEl);
    document.addEventListener('click', e => { if (!e.target.closest('.w') && !e.target.closest('#pop')) popEl.style.display = 'none'; });
  }
  return popEl;
}
function showPop(target, word, entry) {
  const p = pop();
  p.replaceChildren();
  p.append(el('b', {}, word), speakBtn(word));
  if (entry) {
    if (typeof entry === 'string') entry = { fr: entry };
    if (entry.ipa) p.append(el('span', { class: 'ipa' }, entry.ipa));
    if (entry.fr) p.append(el('div', {}, entry.fr));
    if (entry.en) p.append(el('div', { class: 'muted' }, entry.en));
  } else {
    p.append(el('div', { class: 'muted' }, 'Pas de définition enregistrée. '),
      el('a', { href: 'https://dictionary.cambridge.org/dictionary/english-french/' + encodeURIComponent(word.toLowerCase()), target: '_blank', rel: 'noopener' }, 'Chercher dans le dictionnaire ↗'));
  }
  p.style.display = 'block';
  const r = target.getBoundingClientRect();
  const left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - 300));
  p.style.left = left + 'px';
  p.style.top = (window.scrollY + r.bottom + 6) + 'px';
}
function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function renderReading(container, text, glossary = {}) {
  const gl = {};
  for (const [k, v] of Object.entries(glossary)) gl[k.toLowerCase()] = v;
  const keys = Object.keys(gl).sort((a, b) => b.length - a.length).map(escRe);
  const word = "[A-Za-zÀ-ÿ]+(?:['’][A-Za-z]+)*";
  const re = new RegExp((keys.length ? '(?<![A-Za-z])(?:' + keys.join('|') + ')(?![A-Za-z])|' : '') + word, 'gi');
  for (const para of text.split(/\n\s*\n/)) {
    const p = el('p');
    let last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(para))) {
      if (m.index > last) p.append(para.slice(last, m.index));
      const w = m[0], entry = gl[w.toLowerCase()];
      p.append(el('span', { class: 'w' + (entry ? ' gl' : ''), onclick: e => { e.stopPropagation(); showPop(e.currentTarget, w, entry); } }, w));
      last = m.index + w.length;
    }
    if (last < para.length) p.append(para.slice(last));
    container.append(p);
  }
}

/* ---------- Questions interactives ---------- */
function norm(s) {
  return String(s).toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,!?;:"“”]/g, '').replace(/\s+/g, ' ').trim();
}

function renderQuestions(container, questions) {
  let total = 0, good = 0, answered = 0;
  const scoreEl = el('div', { class: 'score' });
  const graded = questions.filter(q => ['mcq', 'tf', 'fill'].includes(q.type)).length;
  const bump = ok => { answered++; if (ok) good++; if (answered === graded && graded) scoreEl.textContent = 'Score : ' + good + ' / ' + graded; };

  questions.forEach((q, i) => {
    const box = el('div', { class: 'q' });
    box.append(el('div', { class: 'qt' }, (i + 1) + '. ' + q.q));
    const fb = el('div');
    const explain = ok => {
      fb.replaceChildren();
      if (q.explanation) fb.append(el('div', { class: 'fb info' }, q.explanation));
    };

    if (q.type === 'mcq' || q.type === 'tf') {
      const options = q.type === 'tf' ? ['Vrai', 'Faux'] : q.options;
      const correct = q.type === 'tf' ? (q.answer ? 0 : 1) : q.answer;
      const wrap = el('div', { class: 'opts' });
      options.forEach((o, idx) => {
        wrap.append(el('button', {
          class: 'opt', type: 'button', onclick: e => {
            const btns = $$('.opt', wrap);
            btns.forEach(b => b.disabled = true);
            btns[correct].classList.add('ok');
            const ok = idx === correct;
            if (!ok) e.currentTarget.classList.add('bad');
            explain(ok); bump(ok);
          }
        }, o));
      });
      box.append(wrap);
    } else if (q.type === 'fill') {
      const input = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', placeholder: 'Ta réponse' });
      const answers = (Array.isArray(q.answer) ? q.answer : [q.answer]);
      let done = false;
      const finish = ok => { if (done) return; done = true; input.disabled = true; bump(ok); };
      const check = () => {
        if (!input.value.trim() || done) return;
        const ok = answers.some(a => norm(a) === norm(input.value));
        fb.replaceChildren();
        if (ok) { fb.append(el('div', { class: 'fb ok' }, '✓ Correct !')); if (q.explanation) fb.append(el('div', { class: 'fb info' }, q.explanation)); finish(true); }
        else fb.append(el('div', { class: 'fb bad' }, '✗ Pas tout à fait, réessaie ou clique sur « Voir la réponse ».'));
      };
      const reveal = () => {
        fb.replaceChildren(el('div', { class: 'fb info' }, 'Réponse : ' + answers[0] + (q.explanation ? ' — ' + q.explanation : '')));
        finish(false);
      };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      box.append(input, el('div', { class: 'row' },
        el('button', { class: 'btn', type: 'button', onclick: check }, 'Vérifier'),
        el('button', { class: 'btn sec', type: 'button', onclick: reveal }, 'Voir la réponse')));
    } else { // short : réponse libre, corrigé affiché
      const ta = el('textarea', { placeholder: 'Ta réponse (ou réponds à l\'oral)' });
      box.append(ta, el('div', { class: 'row' },
        el('button', { class: 'btn sec', type: 'button', onclick: () => { fb.replaceChildren(el('div', { class: 'fb info' }, 'Réponse type : ' + q.answer + (q.explanation ? ' — ' + q.explanation : ''))); } }, 'Voir la réponse')));
    }
    box.append(fb);
    container.append(box);
  });
  if (graded) container.append(scoreEl);
}
