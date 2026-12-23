const view = document.getElementById('view');
const titleEl = document.getElementById('title');
const backBtn = document.getElementById('back');
const tabs = document.querySelectorAll('#tabs button');
const CPM = 500; // 분당 읽는 글자 수(한국어 평균 가정)

const store = {
  get(k, d) { try { const v = localStorage.getItem('cp_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cp_' + k, JSON.stringify(v)); return true; } catch { return false; } }
};
const allBooks = () => [...BUILTIN_BOOKS, ...store.get('imported', [])];
const minutes = (b) => Math.max(1, Math.round(b.text.length / CPM));
const progress = (id) => store.get('prog_' + id, 0);

let currentTab = 'home';
function go(tab) {
  currentTab = tab; backBtn.hidden = true; titleEl.textContent = '구름놀이터';
  tabs.forEach((t) => t.classList.toggle('on', t.dataset.tab === tab));
  view.innerHTML = ''; ({ home, read: readList, play: playList })[tab]();
}
tabs.forEach((t) => (t.onclick = () => go(t.dataset.tab)));

/* ---------- 홈 ---------- */
function home() {
  const hrs = store.get('flightHours', '');
  view.innerHTML = `
    <div class="card"><h2>✈ 비행 시간 알려주기</h2>
      <p class="sub">남은 시간에 맞는 읽을거리를 추천해 드립니다.</p>
      <div class="row"><input type="number" id="hrs" min="0" step="0.5" placeholder="시간" value="${hrs}"><span>시간</span><button class="btn" id="rec">추천 보기</button></div>
      <div id="recs"></div></div>
    <div class="card"><h2>🎒 비행 가방 확인</h2><p class="sub" id="offline"></p></div>
    <div class="card"><h2>이어 읽기</h2><div id="cont" class="sub">읽던 책이 없습니다.</div></div>`;
  const off = view.querySelector('#offline');
  off.textContent = ('serviceWorker' in navigator && navigator.serviceWorker.controller)
    ? '오프라인 준비가 끝났습니다. 비행기 모드에서도 실행됩니다.'
    : '아직 오프라인 준비 전입니다. 인터넷이 연결된 상태에서 앱을 한 번 열어 두고, 홈 화면에 추가해 주세요.';
  const last = store.get('last', null), b = last && allBooks().find((x) => x.id === last);
  if (b) { const c = view.querySelector('#cont'); c.innerHTML = `<b>${b.title}</b> · ${Math.round(progress(b.id) * 100)}% <button class="btn" style="margin-left:8px">계속 읽기</button>`; c.querySelector('button').onclick = () => openBook(b); }
  const show = () => {
    const h = parseFloat(view.querySelector('#hrs').value); store.set('flightHours', h || '');
    const box = view.querySelector('#recs'); if (!h) { box.innerHTML = ''; return; }
    const mins = h * 60, fit = allBooks().filter((x) => minutes(x) <= mins * 0.6);
    box.innerHTML = `<p class="sub">총 ${Math.round(mins)}분 비행 중 독서에 쓰기 좋은 책</p>` +
      (fit.length ? `<ul class="list">${fit.map((x) => `<li data-id="${x.id}"><div><b>${x.title}</b><small>약 ${minutes(x)}분</small></div><span>›</span></li>`).join('')}</ul>` : '<p class="sub">짧은 책을 추가하거나 게임을 즐겨 보세요.</p>');
    box.querySelectorAll('li').forEach((li) => (li.onclick = () => openBook(allBooks().find((x) => x.id === li.dataset.id))));
  };
  view.querySelector('#rec').onclick = show; if (hrs) show();
}

/* ---------- 읽기 ---------- */
function readList() {
  titleEl.textContent = '읽기';
  view.innerHTML = `<ul class="list">${allBooks().map((b) => `<li data-id="${b.id}"><div><b>${b.title}</b><small>${b.author} · 약 ${minutes(b)}분</small><div class="bar"><i style="width:${progress(b.id) * 100}%"></i></div></div><span>›</span></li>`).join('')}</ul>
    <div class="card"><h2>내 파일 불러오기</h2><p class="sub">txt 파일을 고르면 이 기기에 저장되어 비행기 모드에서도 읽을 수 있습니다.</p>
      <input type="file" id="f" accept=".txt,text/plain"></div>`;
  view.querySelectorAll('li').forEach((li) => (li.onclick = () => openBook(allBooks().find((x) => x.id === li.dataset.id))));
  view.querySelector('#f').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const text = await f.text(), list = store.get('imported', []);
    list.push({ id: 'u' + Date.now(), title: f.name.replace(/\.txt$/i, ''), author: '내 파일', text });
    if (!store.set('imported', list)) alert('저장 공간이 부족합니다. 더 작은 파일을 선택해 주세요.'); readList();
  };
}

function openBook(b) {
  store.set('last', b.id);
  const r = document.createElement('div'); r.id = 'reader'; r.className = store.get('night', false) ? 'night' : '';
  r.innerHTML = `<div class="bar2"><button id="x">닫기</button><b>${b.title}</b><button id="s">가-</button><button id="l">가+</button><button id="n">🌙</button></div><div class="text"></div>`;
  const t = r.querySelector('.text'); t.textContent = b.text; t.style.fontSize = store.get('fs', 18) + 'px';
  document.body.append(r);
  requestAnimationFrame(() => (t.scrollTop = progress(b.id) * (t.scrollHeight - t.clientHeight)));
  t.onscroll = () => store.set('prog_' + b.id, t.scrollTop / Math.max(1, t.scrollHeight - t.clientHeight));
  const fs = (d) => { const v = Math.max(13, Math.min(32, store.get('fs', 18) + d)); store.set('fs', v); t.style.fontSize = v + 'px'; };
  r.querySelector('#s').onclick = () => fs(-2); r.querySelector('#l').onclick = () => fs(2);
  r.querySelector('#n').onclick = () => { r.classList.toggle('night'); store.set('night', r.classList.contains('night')); };
  r.querySelector('#x').onclick = () => { r.remove(); go(currentTab); };
}

/* ---------- 함께하기 ---------- */
function playList() {
  titleEl.textContent = '함께하기';
  const sec = (h, sub, arr, key) => `<h2 style="margin:18px 0 0;font-size:16px">${h}</h2><p class="sub" style="margin:2px 0">${sub}</p><ul class="list">${arr.map((g, i) => `<li data-k="${key}" data-i="${i}"><b>${g.name}</b><span>›</span></li>`).join('')}</ul>`;
  view.innerHTML = sec('마주 보고 대결', '휴대폰 하나를 가운데 두고 둘이 즐겨요.', GAMES.versus, 'versus') + sec('돌려가며 하는 게임', '휴대폰을 돌려 가며 여럿이 즐겨요.', GAMES.party, 'party') +
    '<p class="sub">기기 두 대를 연결하는 대결은 다음 단계에서 추가할 예정입니다.</p>';
  view.querySelectorAll('li').forEach((li) => (li.onclick = () => startGame(GAMES[li.dataset.k][li.dataset.i])));
}

function startGame(g) {
  titleEl.textContent = g.name; backBtn.hidden = false; view.innerHTML = '';
  const exit = () => go('play');
  backBtn.onclick = exit; g.mount(view, exit);
}

go('home');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
