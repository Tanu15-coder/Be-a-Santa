// Be a Santa — website logic. Talks to the Express API in src/server.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = (n) => '₹' + Math.round(+n || 0).toLocaleString('en-IN');
  const store = {
    get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del: (k) => { try { localStorage.removeItem(k); } catch {} },
  };

  const S = { config: { threshold: 10000 }, card: null, queue: [], orgs: [], rounds: [], recent: [], me: null, myOrg: null, files: [] };

  /* ---------- API helper ---------- */
  async function api(path, opts = {}) {
    const headers = { ...(opts.headers || {}) };
    const tok = store.get('token');
    if (tok) headers.Authorization = 'Bearer ' + tok;
    if (opts.json) { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(opts.json); }
    const res = await fetch(path, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || res.statusText);
    return data;
  }

  /* ---------- decoration ---------- */
  { let h = ''; for (let i = 0; i < 60; i++) h += `<circle cx="${Math.random() * 100}%" cy="${Math.random() * 100}%" r="${(Math.random() * 2.2 + 0.6).toFixed(1)}" fill="#fff"/>`; $('snow').innerHTML = h; }
  new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } }).observe(document, { childList: true, subtree: true });

  const COLORS = { wait: '#a3171f', need: '#f5b82e', kids: '#14532d', urg: '#e06c3c', evid: '#5b6bd6', heart: '#c2417f' };
  const NAMES = { wait: 'Missed turns', need: 'Basic need per child', kids: 'Children', urg: 'Urgency', evid: 'Photos & videos', heart: 'Story (Claude)' };
  const remaining = (n) => Math.max(0, (+n.cost || 0) - (+n.funded || 0));

  /* ---------- renderers ---------- */
  function renderCard() {
    const c = S.card || { balance: 0, threshold: 10000, round: 1 };
    $('gBal').textContent = inr(c.balance);
    $('gRound').textContent = c.round;
    $('gOf').textContent = c.balance >= c.threshold ? 'Ready! A gift round can be released' : `of ${inr(c.threshold)} · ${inr(c.threshold - c.balance)} to go`;
    $('gMeter').style.width = Math.min(100, (c.balance / c.threshold) * 100) + '%';
    $('sHomes').textContent = S.queue.length;
    $('sKids').textContent = S.orgs.reduce((a, o) => a + (+o.children || 0), 0).toLocaleString('en-IN');
    $('sGiven').textContent = inr(S.rounds.reduce((a, r) => a + (+r.amount || 0), 0));
    $('relBtn').disabled = c.balance < c.threshold || !S.queue.length;
  }
  function renderFeed() {
    $('feed').innerHTML = S.recent.length
      ? S.recent.map((g) => `<li><span><b>${esc(g.donor_name || 'Anonymous Santa')}</b>${g.message ? `<br><span class="mute small">“${esc(g.message)}”</span>` : ''}</span><b>${inr(g.amount)}</b></li>`).join('')
      : '<li class="mute">No gifts yet. Be the first Santa.</li>';
    const mine = store.get('myGifts', { total: 0, code: null });
    $('myTotal').textContent = inr(mine.total);
    $('myCode').textContent = mine.code || 'SANTA-····';
  }
  function renderQueue() {
    $('legend').innerHTML = Object.keys(NAMES).map((k) => `<span style="--c:${COLORS[k]}">${NAMES[k]}</span>`).join('');
    if (!S.queue.length) { $('qList').innerHTML = '<p class="mute">No verified homes with open needs yet.</p>'; return; }
    $('qList').innerHTML = S.queue.map((q, i) => {
      const o = q.org;
      return `<div class="qitem ${i === 0 ? 'top' : ''}">
        <div class="rk">${i + 1}</div>
        <div><h3 style="margin:0 0 4px">${esc(o.name)}</h3>
          <div class="small mute">${esc(o.city)}, ${esc(o.state)} · ${esc(o.children)} children ·
            ${q.tier === 1 ? `<span class="tag basic">Basic ${inr(q.basic)} open</span>` : `<span class="tag extra">Extras only ${inr(q.extra)}</span>`}
            · ${q.missed === 0 ? 'received last round' : o.last_round == null ? 'never received yet' : `waiting ${q.missed} round${q.missed > 1 ? 's' : ''}`}</div>
          ${o.ai_reason ? `<div class="small" style="margin-top:4px">Claude: ${esc(o.ai_reason)}</div>` : ''}
        </div>
        <div class="sc"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="small mute">${i === 0 ? 'Next to receive' : 'Score'}</span><span class="score">${(+q.score).toFixed(1)}</span></div>
          <div class="bars" title="${esc(Object.entries(q.parts).map(([k, v]) => NAMES[k] + ': ' + (+v).toFixed(1)).join(', '))}">${Object.entries(q.parts).map(([k, v]) => `<i style="width:${v}%;background:${COLORS[k]}"></i>`).join('')}</div></div>
      </div>`;
    }).join('');
  }
  const mediaHtml = (o) => {
    const m = (o.media || []).filter((x) => /^\/uploads\/[\w.-]+$/.test(x.url));
    if (!m.length) return `<div class="media"><div class="ph">${esc(o.name)}</div></div>`;
    return `<div class="media">${m.map((x) => x.kind === 'video'
      ? `<video src="${x.url}" controls preload="metadata" playsinline></video>`
      : `<img src="${x.url}" alt="Photo shared by ${esc(o.name)}" loading="lazy">`).join('')}</div>`;
  };
  function renderHomes() {
    if (!S.orgs.length) { $('hGrid').innerHTML = '<p class="mute">No homes yet.</p>'; return; }
    const pos = new Map(S.queue.map((q, i) => [q.org.id, i + 1]));
    $('hGrid').innerHTML = [...S.orgs].sort((a, b) => (pos.get(a.id) || 999) - (pos.get(b.id) || 999)).map((o) => {
      const needs = o.needs || [], tot = needs.reduce((a, n) => a + (+n.cost || 0), 0), fun = needs.reduce((a, n) => a + Math.min(+n.cost || 0, +n.funded || 0), 0);
      const badge = o.status !== 'verified' ? '<span class="tag">Awaiting verification</span>' : pos.get(o.id) ? `<span class="tag">#${pos.get(o.id)} in queue</span>` : '<span class="tag">All needs met</span>';
      return `<article class="home">${mediaHtml(o)}<div class="body">
        <div style="display:flex;justify-content:space-between;gap:10px"><h3 style="margin:0">${esc(o.name)}</h3>${badge}</div>
        <div class="small mute">${esc(o.city)}, ${esc(o.state)} · ${esc(o.children)} children</div>
        <p>${esc(o.story)}</p>${o.kid_note ? `<p class="quote">“${esc(o.kid_note)}”</p>` : ''}
        <div class="small"><b>${inr(fun)}</b> of ${inr(tot)} gifted</div><div class="prog"><i style="width:${tot ? (fun / tot) * 100 : 0}%"></i></div>
        <ul class="needs">${needs.map((n) => `<li class="${remaining(n) <= 0 ? 'done' : ''}"><span><span class="tag ${n.category === 'basic' ? 'basic' : 'extra'}">${n.category === 'basic' ? 'Basic' : 'Extra'}</span> ${esc(n.item)}</span><b>${inr(n.cost)}</b></li>`).join('')}</ul>
      </div></article>`;
    }).join('');
  }
  function renderRounds() {
    $('rBody').innerHTML = S.rounds.length
      ? S.rounds.flatMap((r) => (r.paid || []).map((p, j) => `<tr><td>${j ? '' : '#' + esc(r.no)}</td><td>${j ? '' : esc(new Date(r.released_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td>${esc(p.org)}</td><td>${esc(p.item)}</td><td>${inr(p.amount)}</td></tr>`)).join('')
      : '<tr><td colspan="5" class="mute">No rounds released yet.</td></tr>';
  }
  function renderAuth() {
    $('who').textContent = S.me ? S.me.email : '';
    $('loginBtn').hidden = !!S.me;
    $('logoutBtn').hidden = !S.me;
    const admin = S.me?.role === 'admin';
    $('admin').hidden = !admin;
    $('adminLink').hidden = !admin;
  }

  /* ---------- loading ---------- */
  async function loadPublic() {
    const [card, queue, orgs, rounds, recent] = await Promise.all([
      api('/api/giftcard'), api('/api/queue'), api('/api/orgs'), api('/api/rounds'), api('/api/donations/recent'),
    ]);
    Object.assign(S, { card, queue, orgs, rounds, recent });
    renderCard(); renderFeed(); renderQueue(); renderHomes(); renderRounds();
  }
  async function loadMe() {
    if (!store.get('token')) { S.me = null; renderAuth(); return; }
    try { S.me = await api('/api/auth/me'); } catch { store.del('token'); S.me = null; }
    renderAuth();
    if (S.me) {
      try { const o = await api('/api/orgs/me'); if (o) fillForm(o); } catch {}
      if (S.me.role === 'admin') loadAdmin();
    }
  }

  /* ---------- auth dialog ---------- */
  let mode = 'login';
  $('loginBtn').onclick = () => { $('authErr').textContent = ''; $('authDlg').showModal(); };
  $('authCancel').onclick = () => $('authDlg').close();
  document.querySelectorAll('.tabs button').forEach((b) => b.onclick = () => {
    mode = b.dataset.mode;
    document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
    $('authGo').textContent = mode === 'login' ? 'Sign in' : 'Create account';
  });
  $('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const r = await api('/api/auth/' + mode, { method: 'POST', json: { email: $('aEmail').value, password: $('aPass').value } });
      store.set('token', r.token);
      $('aPass').value = '';
      $('authDlg').close();
      await loadMe();
    } catch (err) { $('authErr').textContent = err.message; }
  });
  $('logoutBtn').onclick = () => { store.del('token'); S.me = null; S.myOrg = null; renderAuth(); };

  /* ---------- donate ---------- */
  const AMTS = [100, 500, 1000, 2500, 5000];
  $('amts').innerHTML = AMTS.map((a) => `<button type="button" data-a="${a}" class="${a === 500 ? 'on' : ''}">${inr(a)}</button>`).join('');
  $('amts').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    $('dAmt').value = b.dataset.a;
    [...$('amts').children].forEach((x) => x.classList.toggle('on', x === b));
  });
  function rememberGift(amount, code) {
    const m = store.get('myGifts', { total: 0, code: null });
    store.set('myGifts', { total: m.total + amount, code: m.code || code });
  }
  $('dForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const amount = Math.round(+$('dAmt').value);
    if (!(amount >= 10)) { $('dStatus').textContent = 'Please enter at least ₹10.'; return; }
    const body = { amount, name: $('dName').value.trim(), email: $('dEmail').value.trim(), message: $('dMsg').value.trim() };
    $('dBtn').disabled = true;
    try {
      if (S.config.devPayments) {
        // Local testing: credits the card directly (server only allows this when DEV_FAKE_PAYMENTS=true)
        const r = await api('/api/dev/donations', { method: 'POST', json: body });
        rememberGift(amount, r.card_code);
        $('dStatus').textContent = `Thank you, Santa! ${inr(amount)} added (test mode).`;
        $('dMsg').value = '';
        await loadPublic();
      } else {
        const order = await api('/api/donations', { method: 'POST', json: body });
        if (!window.Razorpay) throw new Error('Payment window could not load. Check your connection.');
        new window.Razorpay({
          key: order.key_id, order_id: order.order_id, amount: order.amount * 100, currency: 'INR',
          name: 'Be a Santa', description: 'Santa gift card top-up',
          prefill: { name: body.name, email: body.email },
          handler: () => {
            // The webhook credits the card; give it a moment, then refresh
            rememberGift(amount, order.card_code);
            $('dStatus').textContent = `Payment received. Thank you, Santa! Your card: ${order.card_code}`;
            setTimeout(loadPublic, 3000);
          },
          modal: { ondismiss: () => { $('dStatus').textContent = 'Payment cancelled.'; } },
        }).open();
      }
    } catch (err) { $('dStatus').textContent = 'Could not add: ' + err.message; }
    $('dBtn').disabled = false;
  });

  /* ---------- register a home ---------- */
  function needRow(n = { item: '', category: 'basic', cost: '' }) {
    const d = document.createElement('div');
    d.className = 'needrow';
    d.innerHTML = `<div><label class="small">Item</label><input class="nItem" maxlength="60" placeholder="Winter blankets ×40" value="${esc(n.item)}"></div>
      <div><label class="small">Type</label><select class="nCat"><option value="basic" ${n.category === 'basic' ? 'selected' : ''}>Basic</option><option value="extra" ${n.category === 'extra' ? 'selected' : ''}>Extra</option></select></div>
      <div><label class="small">Cost (₹)</label><input class="nCost" type="number" min="0" inputmode="numeric" value="${esc(n.cost)}"></div>
      <button type="button" aria-label="Remove need">✕</button>`;
    if (+n.funded > 0) { d.querySelectorAll('input,select').forEach((x) => x.disabled = true); d.querySelector('button').hidden = true; d.dataset.locked = '1'; }
    d.querySelector('button').onclick = () => d.remove();
    $('needRows').append(d);
  }
  $('addNeed').onclick = () => needRow();
  needRow(); needRow({ item: '', category: 'extra', cost: '' });

  $('rFiles').addEventListener('change', () => {
    for (const f of $('rFiles').files) {
      if (f.size > 32 * 1024 * 1024) { $('rStatus').textContent = f.name + ' is over 32 MB and was skipped.'; continue; }
      S.files.push(f);
    }
    $('rFiles').value = '';
    drawThumbs();
  });
  function drawThumbs() {
    const t = $('thumbs'); t.innerHTML = '';
    for (const m of S.myOrg?.media || []) { const el = document.createElement(m.kind === 'video' ? 'video' : 'img'); el.src = m.url; t.append(el); }
    for (const f of S.files) { const el = document.createElement(f.type.startsWith('video') ? 'video' : 'img'); el.src = URL.createObjectURL(f); t.append(el); }
  }
  function fillForm(o) {
    S.myOrg = o;
    $('rName').value = o.name || ''; $('rReg').value = o.reg_number || ''; $('rCity').value = o.city || ''; $('rState').value = o.state || '';
    $('rKids').value = o.children || ''; $('rUrg').value = o.urgency || 3; $('rContact').value = o.contact || '';
    $('rStory').value = o.story || ''; $('rKidNote').value = o.kid_note || '';
    $('needRows').innerHTML = '';
    (o.needs?.length ? o.needs : [{}]).forEach((n) => needRow(n));
    $('rBtn').textContent = 'Update my home';
    $('rStatus').textContent = o.status === 'verified' ? 'Verified · in the queue.' : o.status === 'rejected' ? 'Not approved. Contact the team.' : 'Waiting for the team to verify your registration.';
    drawThumbs();
  }
  $('rForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!S.me) { $('loginBtn').click(); return; }
    // Funded (locked) rows stay on the server untouched; only send the editable ones
    const needs = [...document.querySelectorAll('.needrow:not([data-locked])')].map((r) => ({
      item: r.querySelector('.nItem').value.trim(), category: r.querySelector('.nCat').value, cost: Math.round(+r.querySelector('.nCost').value || 0),
    })).filter((n) => n.item && n.cost > 0);
    if (!needs.length && !document.querySelector('.needrow[data-locked]')) { $('rStatus').textContent = 'Add at least one need with its cost.'; return; }
    const fd = new FormData();
    const fields = { name: 'rName', reg_number: 'rReg', city: 'rCity', state: 'rState', children: 'rKids', urgency: 'rUrg', contact: 'rContact', story: 'rStory', kid_note: 'rKidNote' };
    for (const [k, id] of Object.entries(fields)) fd.append(k, $(id).value.trim());
    fd.append('needs', JSON.stringify(needs));
    for (const f of S.files) fd.append('media', f);
    $('rBtn').disabled = true; $('rStatus').textContent = 'Saving…';
    try {
      await api('/api/orgs', { method: 'POST', body: fd });
      S.files = [];
      fillForm(await api('/api/orgs/me'));
      await loadPublic();
    } catch (err) { $('rStatus').textContent = 'Could not save: ' + err.message; }
    $('rBtn').disabled = false;
  });

  /* ---------- admin ---------- */
  async function loadAdmin() {
    try {
      const orgs = await api('/api/admin/orgs');
      $('aList').innerHTML = orgs.length ? orgs.map((o) => `<div class="arow">
        <div><b>${esc(o.name)}</b> <span class="st ${esc(o.status)}">${esc(o.status)}</span>
          <div class="small mute">${esc(o.city)}, ${esc(o.state)} · ${esc(o.children)} children · Reg: ${esc(o.reg_number || '—')} · Contact: ${esc(o.contact)}</div>
          ${o.ai_score != null ? `<div class="small">Claude ${esc(o.ai_score)}/10 · ${esc(o.ai_reason)}</div>` : ''}</div>
        <div class="acts">
          ${o.status !== 'verified' ? `<button data-act="verified" data-id="${esc(o.id)}">Verify</button>` : ''}
          ${o.status !== 'rejected' ? `<button class="ghost" data-act="rejected" data-id="${esc(o.id)}">Reject</button>` : ''}
          <button class="ghost" data-act="assess" data-id="${esc(o.id)}">Ask Claude</button>
        </div></div>`).join('') : '<p class="mute">No homes registered yet.</p>';
    } catch (err) { $('aStatus').textContent = err.message; }
  }
  $('aList').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    b.disabled = true;
    try {
      if (b.dataset.act === 'assess') {
        $('aStatus').textContent = 'Claude is reading the story and photos…';
        const r = await api(`/api/admin/orgs/${b.dataset.id}/assess`, { method: 'POST' });
        $('aStatus').textContent = `Score ${r.score}/10: ${r.reason}`;
      } else {
        await api(`/api/admin/orgs/${b.dataset.id}/status`, { method: 'PATCH', json: { status: b.dataset.act } });
        $('aStatus').textContent = 'Updated.';
      }
      await Promise.all([loadAdmin(), loadPublic()]);
    } catch (err) { $('aStatus').textContent = err.message; b.disabled = false; }
  });
  $('relBtn').onclick = async () => {
    if ($('relBtn').dataset.c !== '1') { $('relBtn').dataset.c = '1'; $('relBtn').textContent = `Confirm: send ${inr(S.card?.threshold)}`; return; }
    $('relBtn').dataset.c = ''; $('relBtn').textContent = 'Release round'; $('relBtn').disabled = true;
    try {
      const r = await api('/api/admin/rounds/release', { method: 'POST' });
      $('aStatus').textContent = `Round ${r.round} released: ` + r.plan.map((g) => `${g.org_name} ${inr(g.total)}`).join(', ');
      await Promise.all([loadAdmin(), loadPublic()]);
    } catch (err) { $('aStatus').textContent = err.message; renderCard(); }
  };

  /* ---------- start ---------- */
  (async () => {
    try {
      S.config = await api('/api/config');
      if (S.config.devPayments) { $('payNote').hidden = false; $('payNote').textContent = 'Test mode: no real payment is taken. Turn off DEV_FAKE_PAYMENTS and add Razorpay keys to go live.'; }
      await loadPublic();
    } catch (err) {
      $('qList').innerHTML = `<p class="mute">Could not reach the server: ${esc(err.message)}. Is <code>npm run dev</code> running?</p>`;
    }
    loadMe();
  })();
})();
