/* Rendu d'une séance à partir de data/days/AAAA-MM-JJ.json */
(async function () {
  header('days');
  const app = $('#app');
  const date = new URLSearchParams(location.search).get('d');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) { app.textContent = 'Date manquante.'; return; }
  let day, idx;
  try {
    [day, idx] = await Promise.all([getJSON('data/days/' + date + '.json'), getJSON('data/index.json')]);
  } catch (e) { app.textContent = 'Impossible de charger cette séance : ' + e.message; return; }
  document.title = 'Anglais — ' + date;
  app.replaceChildren();

  const sec = (id, title, ...kids) => el('section', { class: 'card', id }, el('h2', {}, title), ...kids);
  const nav = [];

  app.append(el('h1', {}, fmtDate(date)),
    el('div', { class: 'muted' }, day.theme || ''),
    day.pronunciation_focus ? el('div', { class: 'muted' }, '🗣️ Son du jour : ' + day.pronunciation_focus) : null);
  const chips = el('div', { class: 'chips' });
  app.append(chips);
  const add = (id, label, node) => { if (!node) return; nav.push([id, label]); app.append(node); };

  // 1. Révision
  if (day.review) {
    const box = el('div');
    if (day.review.intro) box.append(el('p', {}, day.review.intro));
    if (day.review.questions && day.review.questions.length) renderQuestions(box, day.review.questions);
    add('review', 'Révision', sec('review', '1. Révision', box));
  }

  // 2. Vocabulaire (tableau)
  if (day.vocab && day.vocab.length) {
    const hide = { fr: false };
    const tbody = el('tbody');
    for (const v of day.vocab) {
      tbody.append(el('tr', {},
        el('td', { class: 'en' }, el('b', {}, v.word), speakBtn(v.word), v.level === 'avancé' ? el('span', { class: 'badge' }, 'avancé') : null, v.ipa ? el('span', { class: 'ipa' }, v.ipa) : null),
        el('td', {}, el('span', { class: 'fr' }, v.fr)),
        el('td', {}, v.example, speakBtn(v.example))));
    }
    const toggle = el('button', {
      class: 'btn sec', type: 'button', onclick: e => {
        hide.fr = !hide.fr;
        $$('.fr', tbody).forEach(n => { n.classList.toggle('hid', hide.fr); n.classList.remove('rev'); n.onclick = hide.fr ? () => n.classList.toggle('rev') : null; });
        e.currentTarget.textContent = hide.fr ? 'Afficher les traductions' : 'Masquer les traductions';
      }
    }, 'Masquer les traductions');
    const box = el('div', {}, toggle, el('div', { class: 'tw', style: 'margin-top:10px' },
      el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Mot anglais'), el('th', {}, 'Traduction'), el('th', {}, 'Exemple'))), tbody)));
    if (day.vocab_note) box.append(el('p', { class: 'muted' }, day.vocab_note));
    add('vocab', 'Vocabulaire', sec('vocab', '2. Vocabulaire', box));
  }

  // 3. Prononciation
  if (day.pronunciation) {
    const p = day.pronunciation, box = el('div');
    if (p.title) box.append(el('h3', {}, p.title));
    if (p.explanation_html) box.append(el('div', { html: p.explanation_html }));
    if (p.french_pitfall) box.append(el('div', { class: 'fb bad' }, '⚠️ Piège francophone : ' + p.french_pitfall));
    if (p.pairs && p.pairs.length) {
      box.append(el('h3', {}, 'Paires à comparer'));
      const g = el('div', { class: 'drill' });
      for (const x of p.pairs) g.append(el('div', { class: 'it' },
        el('div', {}, el('b', {}, x.a), speakBtn(x.a), el('span', { class: 'ipa' }, x.a_ipa || '')),
        el('div', { style: 'margin-top:6px' }, el('b', {}, x.b), speakBtn(x.b), el('span', { class: 'ipa' }, x.b_ipa || ''))));
      box.append(g);
    }
    if (p.words && p.words.length) {
      box.append(el('h3', {}, 'Mots d\'entraînement'));
      const g = el('div', { class: 'drill' });
      for (const x of p.words) g.append(el('div', { class: 'it' }, el('b', {}, x.word), speakBtn(x.word), el('span', { class: 'ipa' }, x.ipa || '')));
      box.append(g);
    }
    if (p.sentences && p.sentences.length) {
      box.append(el('h3', {}, 'À lire à voix haute'));
      for (const s of p.sentences) {
        const t = typeof s === 'string' ? { text: s } : s;
        box.append(el('div', { class: 'sent' }, t.text, speakBtn(t.text), speakBtn(t.text, true), t.note ? el('div', { class: 'muted' }, t.note) : null));
      }
    }
    if (p.tongue_twister) {
      const t = typeof p.tongue_twister === 'string' ? { text: p.tongue_twister } : p.tongue_twister;
      box.append(el('h3', {}, 'Tongue twister'), el('div', { class: 'tt' }, t.text, speakBtn(t.text), speakBtn(t.text, true)));
      if (t.tip) box.append(el('div', { class: 'muted' }, t.tip));
    }
    if (p.protocol_html) box.append(el('h3', {}, 'Auto-vérification'), el('div', { html: p.protocol_html }));
    add('pron', 'Prononciation', sec('pron', '3. Prononciation', box));
  }

  // 4. Lecture
  if (day.reading) {
    const r = day.reading, box = el('div', { class: 'reading' });
    box.append(el('p', { class: 'muted' }, 'Touche un mot pour voir sa définition. Les mots soulignés ont une traduction.'));
    if (r.title) box.append(el('h3', {}, r.title, speakBtn(r.text.replace(/\n+/g, ' ')), speakBtn(r.text.replace(/\n+/g, ' '), true)));
    renderReading(box, r.text, r.glossary || {});
    if (r.questions && r.questions.length) { box.append(el('h3', {}, 'Questions')); renderQuestions(box, r.questions); }
    add('reading', 'Lecture', sec('reading', '4. Lecture', box));
  }

  // 5. Grammaire
  if (day.grammar) {
    const g = day.grammar, box = el('div');
    if (g.title) box.append(el('h3', {}, g.title));
    if (g.explanation_html) box.append(el('div', { html: g.explanation_html }));
    if (g.exercises && g.exercises.length) { box.append(el('h3', {}, 'Exercices')); renderQuestions(box, g.exercises); }
    add('grammar', 'Grammaire', sec('grammar', '5. Grammaire', box));
  }

  // 6. Production
  if (day.production) {
    const pr = day.production, box = el('div');
    if (pr.intro) box.append(el('p', {}, pr.intro));
    if (pr.checklist && pr.checklist.length) box.append(el('ul', {}, pr.checklist.map(c => el('li', {}, c))));
    if (pr.type === 'speak') {
      let t = pr.seconds || 60, h = null;
      const out = el('span', { class: 'timer' }, t + ' s');
      const b = el('button', {
        class: 'btn', type: 'button', onclick: e => {
          if (h) { clearInterval(h); h = null; t = pr.seconds || 60; out.textContent = t + ' s'; e.currentTarget.textContent = '▶ Démarrer le chrono'; return; }
          e.currentTarget.textContent = '⏹ Arrêter';
          h = setInterval(() => { t--; out.textContent = t + ' s'; if (t <= 0) { clearInterval(h); h = null; out.textContent = 'Terminé !'; b.textContent = '▶ Démarrer le chrono'; t = pr.seconds || 60; } }, 1000);
        }
      }, '▶ Démarrer le chrono');
      box.append(el('p', {}, b, ' ', out));
    }
    (pr.items || []).forEach((it, i) => {
      const fb = el('div');
      box.append(el('div', { class: 'q' },
        el('div', { class: 'qt' }, ((pr.items.length > 1) ? (i + 1) + '. ' : '') + it.prompt),
        el('textarea', { placeholder: pr.type === 'speak' ? 'Facultatif : note ou transcris ce que tu as dit' : 'Ta version' }),
        el('div', { class: 'row' }, el('button', {
          class: 'btn sec', type: 'button', onclick: () => {
            fb.replaceChildren(el('div', { class: 'fb info' }, 'Modèle : ' + it.model), speakBtn(it.model));
          }
        }, 'Voir le modèle')), fb));
    });
    box.append(el('p', { class: 'muted' }, 'Tu peux envoyer ta production à ton coach (dans Claude) pour une correction détaillée.'));
    add('prod', 'Production', sec('prod', '6. Production', box));
  }

  for (const [id, label] of nav) chips.append(el('a', { class: 'chip', href: '#' + id }, label));

  // navigation jour précédent / suivant
  const days = [...idx.days].map(d => d.date).sort();
  const i = days.indexOf(date);
  const pager = el('div', { class: 'pager' },
    i > 0 ? el('a', { class: 'btn sec', href: 'day.html?d=' + days[i - 1] }, '← Jour précédent') : el('span'),
    i >= 0 && i < days.length - 1 ? el('a', { class: 'btn sec', href: 'day.html?d=' + days[i + 1] }, 'Jour suivant →') : el('span'));
  app.append(pager);
})();
