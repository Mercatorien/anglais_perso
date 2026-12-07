/* Page vocabulaire : agrège le vocabulaire de tous les jours */
(async function () {
  header('vocab');
  let all = [];
  try {
    const idx = await getJSON('data/index.json');
    const days = await Promise.all(idx.days.map(d => getJSON('data/days/' + d.date + '.json').then(j => ({ date: d.date, vocab: j.vocab || [] }))));
    for (const d of days.sort((a, b) => a.date.localeCompare(b.date))) for (const v of d.vocab) all.push({ ...v, date: d.date });
  } catch (e) { $('#count').textContent = 'Erreur de chargement : ' + e.message; return; }

  const state = { hideEn: false, hideFr: false, hideEx: false, q: '', day: '', adv: false };
  const ctl = $('#ctl');
  const mk = (label, key) => {
    const b = el('button', { class: 'chip', type: 'button', onclick: () => { state[key] = !state[key]; b.classList.toggle('on', state[key]); draw(); } }, label);
    return b;
  };
  const search = el('input', { type: 'search', placeholder: 'Rechercher…', style: 'padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--text);font:inherit', oninput: e => { state.q = e.target.value.toLowerCase(); draw(); } });
  const sel = el('select', { style: 'padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--text);font:inherit', onchange: e => { state.day = e.target.value; draw(); } },
    el('option', { value: '' }, 'Tous les jours'), ...[...new Set(all.map(v => v.date))].sort().reverse().map(d => el('option', { value: d }, fmtDate(d))));
  let shuffled = false, order = all.map((_, i) => i);
  const shuf = el('button', { class: 'chip', type: 'button', onclick: () => { shuffled = !shuffled; shuf.classList.toggle('on', shuffled); order = all.map((_, i) => i); if (shuffled) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } draw(); } }, '🔀 Mélanger');
  ctl.append(mk('Avancés seulement', 'adv'), mk('Masquer l\'anglais', 'hideEn'), mk('Masquer les traductions', 'hideFr'), mk('Masquer les exemples', 'hideEx'), shuf, sel, search);

  const cell = (content, hidden) => {
    const td = el('td');
    const wrap = el('span', { class: hidden ? 'hid' : '' }, ...content);
    if (hidden) wrap.onclick = () => wrap.classList.toggle('rev');
    td.append(wrap);
    return td;
  };

  function draw() {
    const rows = $('#rows'); rows.replaceChildren();
    let n = 0;
    for (const i of order) {
      const v = all[i];
      if (state.day && v.date !== state.day) continue;
      if (state.adv && v.level !== 'avancé') continue;
      if (state.q && !(v.word + ' ' + v.fr + ' ' + v.example).toLowerCase().includes(state.q)) continue;
      n++;
      rows.append(el('tr', {},
        cell([el('b', {}, v.word), v.level === 'avancé' ? el('span', { class: 'badge' }, 'avancé') : null, v.ipa ? el('span', { class: 'ipa' }, v.ipa) : null], state.hideEn),
        cell([v.fr], state.hideFr),
        cell([v.example], state.hideEx),
        el('td', { class: 'muted' }, el('a', { href: 'day.html?d=' + v.date }, v.date.slice(5)))));
      // le bouton audio reste toujours accessible (sur la première cellule)
      if (!state.hideEn) rows.lastChild.firstChild.append(speakBtn(v.word));
    }
    $('#count').textContent = n + ' mot' + (n > 1 ? 's' : '') + (all.length ? '' : ' — le vocabulaire apparaîtra dès la prochaine séance.');
  }
  draw();
})();
