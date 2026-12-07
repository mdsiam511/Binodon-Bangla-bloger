(() => {
  'use strict';
  const state = { items: [], user: null, modalTimer: null };
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api = async (path, options = {}) => {
    const response = await fetch(`/api/${path}`, { credentials: 'same-origin', ...options, headers: { 'Content-Type':'application/json', ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
    return data;
  };
  const sessionId = (() => {
    let id = localStorage.getItem('bb_session_id');
    if (!id) { id = crypto.randomUUID(); localStorage.setItem('bb_session_id', id); }
    return id;
  })();

  function ensureAuthUI() {
    const nav = document.querySelector('.nav-actions');
    if (nav && !$('bb-auth-actions')) {
      const wrap = document.createElement('div'); wrap.id = 'bb-auth-actions'; wrap.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
      nav.appendChild(wrap);
    }
    if (!$('bb-auth-layer')) {
      const layer = document.createElement('div'); layer.id = 'bb-auth-layer';
      layer.style.cssText = 'display:none;position:fixed;inset:0;background:#000b;z-index:10020;align-items:center;justify-content:center;padding:18px';
      layer.innerHTML = `<div style="width:min(420px,100%);background:#111622;border:1px solid rgba(255,255,255,.15);border-radius:18px;padding:22px;position:relative;color:#f1f5f9"><button id="bb-auth-close" class="icon-btn" style="position:absolute;right:14px;top:14px">✕</button><h2 id="bb-auth-title" style="margin:0 0 14px">লগইন</h2><form id="bb-auth-form" style="display:grid;gap:10px"><input id="bb-auth-username" placeholder="Username (শুধু রেজিস্ট্রেশনে)" autocomplete="username" style="display:none;padding:12px;border-radius:9px;border:1px solid #394256;background:#080b10;color:white"><input id="bb-auth-email" type="email" placeholder="Email" required autocomplete="email" style="padding:12px;border-radius:9px;border:1px solid #394256;background:#080b10;color:white"><input id="bb-auth-password" type="password" placeholder="Password (কমপক্ষে ১০ অক্ষর)" required autocomplete="current-password" style="padding:12px;border-radius:9px;border:1px solid #394256;background:#080b10;color:white"><button class="play-now-btn" type="submit" style="border:0;border-radius:9px;padding:12px;color:white">Continue</button></form><p id="bb-auth-error" role="alert" style="color:#fda4af;margin-top:10px"></p><button id="bb-auth-switch" class="icon-btn" style="width:100%;margin-top:8px">নতুন অ্যাকাউন্ট তৈরি করুন</button></div>`;
      document.body.appendChild(layer);
      $('bb-auth-close').onclick = () => layer.style.display = 'none';
      $('bb-auth-switch').onclick = () => setAuthMode(layer.dataset.mode === 'register' ? 'login' : 'register');
      $('bb-auth-form').onsubmit = submitAuth;
      layer.addEventListener('click', e => { if (e.target === layer) layer.style.display = 'none'; });
    }
  }
  function setAuthMode(mode) {
    const layer = $('bb-auth-layer'); layer.dataset.mode = mode;
    $('bb-auth-title').textContent = mode === 'register' ? 'নতুন অ্যাকাউন্ট' : 'লগইন';
    $('bb-auth-username').style.display = mode === 'register' ? 'block' : 'none';
    $('bb-auth-username').required = mode === 'register';
    $('bb-auth-password').setAttribute('autocomplete', mode === 'register' ? 'new-password' : 'current-password');
    $('bb-auth-password').placeholder = mode === 'register' ? 'Password (কমপক্ষে ১০ অক্ষর)' : 'Password';
    $('bb-auth-switch').textContent = mode === 'register' ? 'আগে অ্যাকাউন্ট আছে? লগইন করুন' : 'নতুন অ্যাকাউন্ট তৈরি করুন';
    $('bb-auth-error').textContent = '';
  }
  function showAuth(mode = 'login') { ensureAuthUI(); setAuthMode(mode); $('bb-auth-layer').style.display = 'flex'; }
  async function submitAuth(e) {
    e.preventDefault(); $('bb-auth-error').textContent = 'অপেক্ষা করুন…';
    const mode = $('bb-auth-layer').dataset.mode;
    try {
      const payload = { email: $('bb-auth-email').value, password: $('bb-auth-password').value };
      if (mode === 'register') payload.username = $('bb-auth-username').value;
      const result = await api(`auth/${mode}`, { method:'POST', body:JSON.stringify(payload) });
      state.user = result.user; $('bb-auth-layer').style.display = 'none'; renderUser();
    } catch (err) { $('bb-auth-error').textContent = err.message; }
  }
  function renderUser() {
    const wrap = $('bb-auth-actions'); if (!wrap) return;
    if (!state.user) {
      wrap.innerHTML = `<button class="icon-btn" id="bb-login">লগইন</button><button class="icon-btn" id="bb-register">রেজিস্ট্রেশন</button>`;
      $('bb-login').onclick = () => showAuth('login'); $('bb-register').onclick = () => showAuth('register');
      $('xp-display').textContent = '🏆 Guest';
    } else {
      wrap.innerHTML = `<span style="font-size:.82rem;color:#fde68a">${esc(state.user.username)} · ${state.user.xp} XP</span>${state.user.role === 'ADMIN' ? '<a class="icon-btn" href="/admin">Admin</a>' : ''}<button class="icon-btn" id="bb-logout">Logout</button>`;
      $('bb-logout').onclick = async () => { try { await api('auth/logout',{method:'POST'}); } finally { state.user = null; renderUser(); } };
      $('xp-display').textContent = `🏆 Level ${state.user.level} • ${state.user.xp} XP`;
    }
  }
  function imageTag(url, alt, style='') {
    if (!url || !/^https:\/\//i.test(url)) return '';
    return `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" referrerpolicy="no-referrer" style="${style}">`;
  }
  function renderCards(items = state.items) {
    const games = items.filter(x => x.type === 'GAME'), novels = items.filter(x => x.type === 'NOVEL'), articles = items.filter(x => x.type === 'ARTICLE');
    $('games-container').innerHTML = games.map(g => `<div class="game-card"><div class="game-banner">${imageTag(g.image,g.title,'width:100%;height:100%;object-fit:cover')}<span class="game-hot-badge">${esc(g.badge || 'GAME')}</span></div><div class="game-info"><div class="game-title">${esc(g.title)}</div><p class="game-desc">${esc(g.description)}</p><button class="play-now-btn" onclick="openUnlockModal('GAME','${esc(g.id)}')">🎮 এখনই খেলুন</button></div></div>`).join('') || '<p>এখনো কোনো গেম যোগ করা হয়নি।</p>';
    $('novels-container').innerHTML = novels.map(n => `<div class="novel-card"><div class="novel-cover">${imageTag(n.image,n.title,'width:100%;height:100%;object-fit:cover')}<span class="novel-genre">${esc(n.genre)}</span></div><div class="novel-body"><div class="novel-title">${esc(n.title)}</div><div class="novel-author">✍️ ${esc(n.author)}</div><p class="novel-summary">${esc(n.summary)}</p><button class="read-book-btn" onclick="openUnlockModal('NOVEL','${esc(n.id)}')">📖 উপন্যাস পড়ুন</button></div></div>`).join('') || '<p>এখনো কোনো উপন্যাস যোগ করা হয়নি।</p>';
    $('posts-container').innerHTML = articles.map(a => `<article class="post-card"><div class="card-thumb" onclick="openUnlockModal('ARTICLE','${esc(a.id)}')">${imageTag(a.image,a.title,'width:100%;height:100%;object-fit:cover')}<span class="card-tag">${esc(a.genre || 'Article')}</span></div><div class="card-body"><h3 class="card-title" onclick="openUnlockModal('ARTICLE','${esc(a.id)}')">${esc(a.title)}</h3><p class="card-snippet">${esc(a.summary || a.description)}</p><div class="card-meta"><span>⚡ Trending</span><span style="color:var(--accent);cursor:pointer" onclick="openUnlockModal('ARTICLE','${esc(a.id)}')">পড়ুন →</span></div></div></article>`).join('') || '<p>এখনো কোনো আর্টিকেল যোগ করা হয়নি।</p>';
  }
  window.renderAll = renderCards;
  window.searchAll = q => {
    const term = String(q || '').toLocaleLowerCase();
    renderCards(state.items.filter(x => [x.title,x.description,x.author,x.genre,x.summary].join(' ').toLocaleLowerCase().includes(term)));
  };
  window.openUnlockModal = (type, id) => {
    const item = state.items.find(x => x.id === id && x.type === type); if (!item) return;
    if (state.modalTimer) clearInterval(state.modalTimer);
    $('modal-badge').textContent = type === 'GAME' ? '🎮 GAME ZONE' : type === 'NOVEL' ? '📚 উপন্যাস লাইব্রেরি' : '🔥 TRENDING ARTICLE';
    $('modal-title').textContent = item.title;
    $('modal-img').src = item.image || ''; $('modal-img').style.display = item.image ? 'block' : 'none';
    $('countdown-box').style.display = 'none'; $('unlocked-area').style.display = 'block';
    const chapterHtml = (item.chapters || []).map((ch,i) => `<details style="margin:12px 0;padding:10px;background:#0b101b;border-radius:10px"><summary style="cursor:pointer;font-weight:700">${esc(ch.title || `পর্ব ${i+1}`)}</summary><p style="white-space:pre-wrap;margin-top:10px">${esc(ch.body)}</p></details>`).join('');
    $('modal-body').textContent = item.body || item.description || item.summary || 'কনটেন্ট শিগগিরই যোগ করা হবে।';
    $('modal-action-wrap').innerHTML = '';
    if (type === 'GAME') {
      if (item.targetUrl && /^https:\/\//i.test(item.targetUrl)) $('modal-action-wrap').innerHTML = `<a class="play-now-btn" style="display:inline-block;padding:12px 26px" href="${esc(item.targetUrl)}" target="_blank" rel="noopener noreferrer">🚀 গেম চালু করুন</a>`;
      else $('modal-action-wrap').textContent = 'গেমের HTTPS লিংক Admin Panel থেকে যোগ করা হয়নি।';
    } else if (type === 'NOVEL') {
      $('modal-body').textContent = item.body || item.summary || '';
      $('modal-action-wrap').innerHTML = chapterHtml || '<p>পরবর্তী অধ্যায় এখনো যোগ করা হয়নি।</p>';
      if (state.user) { const b = document.createElement('button'); b.className='read-book-btn'; b.textContent='পড়ার জন্য +10 XP'; b.onclick=()=>awardXP(`read:${item.id}`); $('modal-action-wrap').prepend(b); }
      else { const b = document.createElement('button'); b.className='read-book-btn'; b.textContent='লগইন করে XP সংগ্রহ করুন'; b.onclick=()=>showAuth('login'); $('modal-action-wrap').prepend(b); }
    }
    $('universal-modal').classList.add('open');
  };
  window.updateXP = async () => awardXP('mini-game');
  async function awardXP(action) {
    if (!state.user) { showAuth('login'); return; }
    try { const result = await api('xp/award',{method:'POST',body:JSON.stringify({action})}); state.user=result.user; renderUser(); if(result.awarded) alert(`+${result.awarded} XP পেয়েছো!`); else alert('এই XP ইতিমধ্যে সংগ্রহ করা হয়েছে।'); }
    catch(e) { alert(e.message); }
  }
  window.shareSite = async () => {
    const url = location.href;
    try { if (navigator.share) await navigator.share({title:'Binodon Bangladesh',url}); else { await navigator.clipboard.writeText(url); alert('সাইটের লিংক কপি হয়েছে।'); } } catch(e) { if(e.name !== 'AbortError') alert('লিংক শেয়ার করা যায়নি।'); }
    await awardXP('share');
  };
  async function heartbeat() {
    try { const r = await api('online/heartbeat',{method:'POST',body:JSON.stringify({sessionId})}); const el=$('online-users'); if(el) el.textContent=r.online; } catch(e) { const el=$('online-users'); if(el) el.textContent='—'; }
  }
  async function init() {
    ensureAuthUI();
    try { const [content,me] = await Promise.all([api('content'),api('auth/me')]); state.items=content.items; state.user=me.user; renderCards(); renderUser(); }
    catch(e) { console.error('Site API unavailable:',e.message); const note=document.createElement('p'); note.style.cssText='padding:12px;text-align:center;color:#fda4af'; note.textContent='সার্ভার সংযোগ পাওয়া যায়নি। ডেটাবেস সেটআপ ও Deploy পরীক্ষা করুন।'; document.querySelector('.main-wrapper')?.prepend(note); renderUser(); }
    heartbeat(); setInterval(heartbeat,60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
