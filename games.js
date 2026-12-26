// 한 기기로 즐기는 게임 모음. 각 게임은 mount(root, exit)를 제공한다.
const $el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/* ---------- 오목 ---------- */
function omokGame() {
  const size = 15, need = 5, stars = [[3, 3], [3, 11], [7, 7], [11, 3], [11, 11]];
  return {
    name: '오목',
    mount(root, exit) {
      let board, turn, over, last = -1; const wins = { B: 0, W: 0 };
      const wrap = $el(`<div class="omok">
        <div class="omok-top"><div class="omok-msg" id="msg"></div><div class="omok-score" id="score"></div></div>
        <div class="omok-board"><div class="omok-grid" id="grid"></div></div>
        <div class="omok-btns"><button class="btn" id="re">다시 하기</button><button class="btn ghost" id="ex">나가기</button></div></div>`);
      root.append(wrap);
      const grid = wrap.querySelector('#grid'), msg = wrap.querySelector('#msg'), scoreEl = wrap.querySelector('#score');
      const px = Math.min(window.innerWidth - 20, window.innerHeight - 250, 600), cs = Math.max(18, Math.floor(px / (size + 1.2)));
      const pad = Math.round(cs * 0.6);
      wrap.querySelector('.omok-board').style.padding = pad + 'px';
      grid.style.gridTemplateColumns = `repeat(${size}, ${cs}px)`;
      grid.style.setProperty('--cs', cs + 'px');
      const name = (v) => (v === 'B' ? '흑' : '백');
      const stone = (v) => `<span class="st ${v}"></span>`;
      const score = () => (scoreEl.textContent = `흑 ${wins.B}승 · 백 ${wins.W}승`);
      function reset() {
        board = Array(size * size).fill(''); turn = 'B'; over = false; last = -1; grid.innerHTML = '';
        for (let i = 0; i < size * size; i++) {
          const r = Math.floor(i / size), c = i % size, b = document.createElement('button');
          b.className = 'pt' + (stars.some(([sr, sc]) => sr === r && sc === c) ? ' star' : '');
          const hx = c === 0 ? ['100% 50%', '50% 1.5px'] : c === size - 1 ? ['0% 50%', '50% 1.5px'] : ['50% 50%', '100% 1.5px'];
          const vy = r === 0 ? ['50% 100%', '1.5px 50%'] : r === size - 1 ? ['50% 0%', '1.5px 50%'] : ['50% 50%', '1.5px 100%'];
          b.style.backgroundPosition = `${hx[0]},${vy[0]}`; b.style.backgroundSize = `${hx[1]},${vy[1]}`;
          b.onclick = () => play(i, b); grid.append(b);
        }
        msg.innerHTML = `${stone('B')} 흑 차례`; score();
      }
      function win(i) {
        const v = board[i], x = i % size, y = Math.floor(i / size);
        for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
          let n = 1;
          for (const s of [1, -1]) for (let k = 1; k < need; k++) {
            const nx = x + dx * k * s, ny = y + dy * k * s;
            if (nx < 0 || ny < 0 || nx >= size || ny >= size || board[ny * size + nx] !== v) break; n++;
          }
          if (n >= need) return true;
        }
        return false;
      }
      function play(i, b) {
        if (over || board[i]) return;
        if (last >= 0) grid.children[last].classList.remove('last');
        board[i] = turn; b.classList.add(turn, 'last'); last = i;
        if (win(i)) { over = true; wins[turn]++; msg.innerHTML = `${stone(turn)} ${name(turn)} 승리!`; score(); return; }
        if (board.every(Boolean)) { over = true; msg.textContent = '무승부'; return; }
        turn = turn === 'B' ? 'W' : 'B'; msg.innerHTML = `${stone(turn)} ${name(turn)} 차례`;
      }
      wrap.querySelector('#re').onclick = reset; wrap.querySelector('#ex').onclick = exit; reset();
    }
  };
}

/* ---------- 반응속도 대결 ---------- */
const reaction = {
  name: '반응속도 대결',
  mount(root, exit) {
    const s = $el(`<div class="split"><div class="half flip p1" id="t"></div><div class="mid"><span id="sc"></span><button id="ex">나가기</button></div><div class="half p2" id="u"></div></div>`);
    root.append(s);
    const t = s.querySelector('#t'), u = s.querySelector('#u'), sc = { t: 0, u: 0 };
    let state = 'idle', timer;
    const score = () => (s.querySelector('#sc').textContent = `위 ${sc.t} : ${sc.u} 아래`);
    const setBoth = (txt, cls) => { for (const h of [t, u]) { h.textContent = txt; h.className = 'half' + (h === t ? ' flip' : '') + ' ' + cls; } };
    function ready() { state = 'idle'; setBoth('화면을 눌러 시작', 'p1'); t.classList.add('p1'); u.className = 'half p2'; t.className = 'half flip p1'; score(); }
    function start() {
      state = 'wait'; setBoth('기다리세요…', 'wait');
      timer = setTimeout(() => { state = 'go'; setBoth('지금!', 'go'); }, 1500 + Math.random() * 3500);
    }
    function tap(who) {
      if (state === 'idle') return start();
      if (state === 'wait') { clearTimeout(timer); sc[who === 't' ? 'u' : 't']++; state = 'done'; (who === 't' ? t : u).textContent = '너무 빨랐어요'; (who === 't' ? u : t).textContent = '상대 실수! 승리'; return setTimeout(ready, 1800); }
      if (state === 'go') { sc[who]++; state = 'done'; (who === 't' ? t : u).textContent = '승리!'; (who === 't' ? u : t).textContent = '패배'; return setTimeout(ready, 1800); }
    }
    t.onpointerdown = () => tap('t'); u.onpointerdown = () => tap('u');
    s.querySelector('#ex').onclick = () => { clearTimeout(timer); exit(); }; ready();
  }
};

/* ---------- 라이어 게임 ---------- */
const WORDS = {
  음식: ['김치찌개', '피자', '초밥', '떡볶이', '삼겹살', '냉면', '햄버거', '라면'],
  장소: ['공항', '놀이공원', '도서관', '영화관', '수영장', '병원', '캠핑장', '목욕탕'],
  직업: ['소방관', '요리사', '의사', '가수', '경찰관', '교사', '비행기 조종사', '농부'],
  동물: ['코끼리', '펭귄', '고양이', '기린', '돌고래', '토끼', '거북이', '독수리']
};
const liar = {
  name: '라이어 게임',
  mount(root, exit) {
    const w = $el(`<div></div>`); root.append(w);
    function setup() {
      w.innerHTML = `<div class="card"><h2>라이어 게임</h2><p class="sub">한 명만 제시어를 모릅니다. 돌아가며 설명한 뒤 라이어를 찾아보세요.</p>
        <div class="row"><label>인원 <input type="number" id="n" value="4" min="3" max="10"></label></div></div>
        <div class="row"><button class="btn" id="go">시작</button><button class="btn ghost" id="ex">나가기</button></div>`;
      w.querySelector('#ex').onclick = exit;
      w.querySelector('#go').onclick = () => deal(Math.max(3, Math.min(10, +w.querySelector('#n').value || 4)));
    }
    function deal(n) {
      const cat = pick(Object.keys(WORDS)), word = pick(WORDS[cat]), lr = Math.floor(Math.random() * n); let i = 0, shown = false;
      function show() {
        if (i >= n) return end();
        w.innerHTML = `<div class="cards" id="c">${i + 1}번 플레이어가<br>화면을 눌러 확인하세요<br>(다른 사람은 보지 마세요)</div><div class="sub">주제: ${cat}</div>`;
        w.querySelector('#c').onclick = () => {
          if (!shown) { shown = true; w.querySelector('#c').innerHTML = i === lr ? '당신은 <b style="color:#ffd166">라이어</b>입니다' : `제시어<br><b style="font-size:32px">${word}</b>`; }
          else { shown = false; i++; show(); }
        };
      }
      function end() {
        w.innerHTML = `<div class="cards">모두 확인했습니다.<br>돌아가며 설명하고 라이어를 투표로 지목하세요.</div>
          <div class="row"><button class="btn" id="rv">정답 공개</button><button class="btn ghost" id="again">다시</button></div>`;
        w.querySelector('#rv').onclick = () => (w.querySelector('.cards').innerHTML = `라이어는 ${lr + 1}번<br>제시어는 <b>${word}</b>`);
        w.querySelector('#again').onclick = setup;
      }
      show();
    }
    setup();
  }
};

/* ---------- 초성 퀴즈 ---------- */
const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const chosung = (s) => [...s].map((c) => { const k = c.charCodeAt(0) - 0xac00; return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c; }).join('');
const QUIZ = ['비행기', '여권', '기내식', '활주로', '공항버스', '면세점', '입국심사', '수하물', '이어폰', '창가자리', '시차적응', '환승', '탑승권', '비상구', '안전벨트', '담요', '기장', '승무원', '구름', '노을', '라면', '떡볶이', '아이스크림', '김밥', '초콜릿', '놀이공원', '도서관', '자전거', '운동화', '스마트폰'];
const chosungQuiz = {
  name: '초성 퀴즈',
  mount(root, exit) {
    const w = $el(`<div></div>`); root.append(w);
    let order = shuffle(QUIZ), i = 0, score = [0, 0], turn = 0, revealed = false;
    function draw() {
      const q = order[i % order.length];
      w.innerHTML = `<p class="sub">1P ${score[0]}점 · 2P ${score[1]}점 · 지금 ${turn + 1}P 차례</p>
        <div class="cards"><span style="font-size:44px;letter-spacing:6px">${revealed ? q : chosung(q)}</span></div>
        <div class="row"><button class="btn" id="ok">정답! +1점</button><button class="btn ghost" id="rv">정답 보기</button><button class="btn ghost" id="nx">넘기기</button><button class="btn ghost" id="ex">나가기</button></div>`;
      w.querySelector('#ok').onclick = () => { score[turn]++; next(); };
      w.querySelector('#rv').onclick = () => { revealed = true; draw(); };
      w.querySelector('#nx').onclick = next; w.querySelector('#ex').onclick = exit;
    }
    function next() { i++; revealed = false; turn = 1 - turn; draw(); }
    draw();
  }
};

/* ---------- 에어하키 ---------- */
const airhockey = {
  name: '에어하키',
  mount(root, exit) {
    const W = 360, H = 600, PR = 30, UR = 15, GOAL = 140, WIN = 7;
    const s = $el(`<div class="split arcade"><div class="arcade-title">AIR HOCKEY</div><div id="box" style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0;padding:6px"><canvas id="cv"></canvas></div><div class="mid"><span>먼저 ${WIN}점을 내면 승리</span><button id="ex">나가기</button></div></div>`);
    root.append(s);
    const cv = s.querySelector('#cv'), g = cv.getContext('2d'), box = s.querySelector('#box');
    const dpr = window.devicePixelRatio || 1;
    function fit() {
      const sc = Math.min((box.clientWidth - 12) / W, (box.clientHeight - 12) / H);
      cv.style.width = W * sc + 'px'; cv.style.height = H * sc + 'px'; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit(); window.addEventListener('resize', fit);
    const pad = [{ x: W / 2, y: 90, vx: 0, vy: 0, id: null }, { x: W / 2, y: H - 90, vx: 0, vy: 0, id: null }]; // 0 위, 1 아래
    const score = [0, 0], COL = ['#ff3d81', '#2de2ff'];
    let puck, msg = '', pause = 0, over = false, raf, last = 0, flash = 0, flashWho = 0; const trail = [];
    function serve(dir) { puck = { x: W / 2, y: H / 2, vx: (Math.random() - 0.5) * 4, vy: dir * 4 }; trail.length = 0; }
    serve(1);
    const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    function move(p, who) {
      const q = pad[who], lo = who === 0 ? PR : H / 2 + PR, hi = who === 0 ? H / 2 - PR : H - PR;
      q.tx = Math.max(PR, Math.min(W - PR, p.x)); q.ty = Math.max(lo, Math.min(hi, p.y));
    }
    cv.onpointerdown = (e) => {
      try { cv.setPointerCapture(e.pointerId); } catch {}
      if (over) { score[0] = score[1] = 0; over = false; msg = ''; serve(1); return; }
      const p = pos(e), who = p.y < H / 2 ? 0 : 1;
      if (pad[who].id === null) { pad[who].id = e.pointerId; move(p, who); }
    };
    cv.onpointermove = (e) => { const who = pad[0].id === e.pointerId ? 0 : pad[1].id === e.pointerId ? 1 : -1; if (who >= 0) move(pos(e), who); };
    const release = (e) => pad.forEach((q) => { if (q.id === e.pointerId) q.id = null; });
    cv.onpointerup = release; cv.onpointercancel = release;
    function hit(q) {
      const dx = puck.x - q.x, dy = puck.y - q.y, d = Math.hypot(dx, dy), min = PR + UR;
      if (d < min && d > 0) {
        const nx = dx / d, ny = dy / d; puck.x = q.x + nx * min; puck.y = q.y + ny * min;
        const rv = (puck.vx - q.vx) * nx + (puck.vy - q.vy) * ny;
        if (rv < 0) { puck.vx -= 2 * rv * nx; puck.vy -= 2 * rv * ny; }
        const sp = Math.hypot(puck.vx, puck.vy); if (sp > 20) { puck.vx *= 20 / sp; puck.vy *= 20 / sp; }
        if (sp < 3) { puck.vx += nx * 3; puck.vy += ny * 3; }
      }
    }
    function step() {
      for (const q of pad) {
        if (q.tx !== undefined) { const nx = q.x + (q.tx - q.x) * 0.5, ny = q.y + (q.ty - q.y) * 0.5; q.vx = nx - q.x; q.vy = ny - q.y; q.x = nx; q.y = ny; } else { q.vx = q.vy = 0; }
      }
      if (flash > 0) flash--;
      if (pause > 0) { pause--; if (pause === 0) serve(puck.y < H / 2 ? -1 : 1); return; }
      if (over) return;
      trail.push({ x: puck.x, y: puck.y }); if (trail.length > 9) trail.shift();
      puck.x += puck.vx; puck.y += puck.vy; puck.vx *= 0.995; puck.vy *= 0.995;
      if (puck.x < UR) { puck.x = UR; puck.vx = Math.abs(puck.vx); } if (puck.x > W - UR) { puck.x = W - UR; puck.vx = -Math.abs(puck.vx); }
      const inGoal = Math.abs(puck.x - W / 2) < GOAL / 2;
      if (puck.y < UR && !inGoal) { puck.y = UR; puck.vy = Math.abs(puck.vy); } if (puck.y > H - UR && !inGoal) { puck.y = H - UR; puck.vy = -Math.abs(puck.vy); }
      pad.forEach(hit);
      if (puck.y < -UR || puck.y > H + UR) {
        const who = puck.y < 0 ? 1 : 0; score[who]++; flash = 45; flashWho = who;
        if (score[who] >= WIN) { over = true; msg = (who === 0 ? '위' : '아래') + ' 플레이어 승리!'; }
        else { msg = ''; pause = 60; puck.vx = puck.vy = 0; puck.x = W / 2; puck.y = who === 1 ? H / 2 - 60 : H / 2 + 60; trail.length = 0; }
      }
    }
    function glow(c, b) { g.shadowColor = c; g.shadowBlur = b; }
    function draw() {
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#1b0a3d'); bg.addColorStop(0.5, '#0b1a4a'); bg.addColorStop(1, '#1b0a3d');
      g.clearRect(0, 0, W, H); glow('transparent', 0); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(80,160,255,.09)'; g.lineWidth = 1; g.beginPath();
      for (let x = 0; x <= W; x += 30) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 30) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
      // 코트 외곽선과 중앙선
      glow('#00e5ff', 16); g.strokeStyle = '#00e5ff'; g.lineWidth = 4; g.strokeRect(2, 2, W - 4, H - 4);
      glow('#ff2bd6', 12); g.strokeStyle = '#ff2bd6'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
      g.beginPath(); g.arc(W / 2, H / 2, 52, 0, 7); g.stroke();
      // 골문
      glow('transparent', 0); g.fillStyle = '#05010f'; g.fillRect((W - GOAL) / 2, 0, GOAL, 6); g.fillRect((W - GOAL) / 2, H - 6, GOAL, 6);
      glow('#ffd166', 14); g.fillStyle = '#ffd166';
      for (const x of [(W - GOAL) / 2, (W + GOAL) / 2]) for (const y of [3, H - 3]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
      // 점수
      glow('#ffffff', 18); g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.28)';
      g.save(); g.translate(W / 2, H / 2 - 70); g.rotate(Math.PI); g.fillText(score[0], 0, 0); g.restore(); g.fillText(score[1], W / 2, H / 2 + 112);
      // 퍽 잔상과 퍽
      glow('transparent', 0);
      trail.forEach((t, i) => { g.fillStyle = `rgba(255,209,102,${(i / trail.length) * 0.35})`; g.beginPath(); g.arc(t.x, t.y, UR * (0.5 + i / trail.length * 0.5), 0, 7); g.fill(); });
      glow('#ffd166', 20); g.fillStyle = '#ffe28a'; g.beginPath(); g.arc(puck.x, puck.y, UR, 0, 7); g.fill();
      // 패들
      pad.forEach((q, i) => {
        glow(COL[i], 22); const rg = g.createRadialGradient(q.x - 8, q.y - 8, 4, q.x, q.y, PR);
        rg.addColorStop(0, '#fff'); rg.addColorStop(0.35, COL[i]); rg.addColorStop(1, i ? '#0a5c78' : '#8a1442');
        g.fillStyle = rg; g.beginPath(); g.arc(q.x, q.y, PR, 0, 7); g.fill();
        glow('transparent', 0); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(q.x, q.y, PR * 0.5, 0, 7); g.stroke();
      });
      glow('transparent', 0);
      // 득점 번쩍임
      if (flash > 0) { g.fillStyle = COL[flashWho]; g.globalAlpha = (flash / 45) * 0.28; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
        if (!over) { glow(COL[flashWho], 20); g.fillStyle = '#fff'; g.font = 'bold 44px sans-serif'; g.fillText('GOAL!', W / 2, H / 2 + 14); glow('transparent', 0); } }
      if (msg) { glow('#fff', 18); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.fillText(msg, W / 2, H / 2 - 4); g.font = '15px sans-serif'; g.fillText('화면을 누르면 다시 시작', W / 2, H / 2 + 24); glow('transparent', 0); }
      if (!pad[0].id && !pad[1].id && score[0] + score[1] === 0) { g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '15px sans-serif'; g.fillText('각자 자기 쪽 화면을 눌러 패들을 움직이세요', W / 2, H / 2 + 34); }
    }
    function loop(t) { const dt = Math.min(3, (t - last) / 16.67 || 1); last = t; for (let i = 0; i < Math.max(1, Math.round(dt)); i++) step(); draw(); raf = requestAnimationFrame(loop); }
    raf = requestAnimationFrame(loop);
    s.querySelector('#ex').onclick = () => { cancelAnimationFrame(raf); window.removeEventListener('resize', fit); exit(); };
  }
};

const GAMES = {
  versus: [omokGame(), airhockey, reaction],
  party: [liar, chosungQuiz]
};
