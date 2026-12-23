// 한 기기로 즐기는 게임 모음. 각 게임은 mount(root, exit)를 제공한다.
const $el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; };
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/* ---------- 틱택토 / 오목 (같은 엔진) ---------- */
function lineGame(size, need, name) {
  return {
    name,
    mount(root, exit) {
      let board, turn, over, timerWins = { X: 0, O: 0 };
      const wrap = $el(`<div><div class="big" id="msg"></div><div class="board" id="b"></div>
        <div class="row"><button class="btn" id="re">다시 하기</button><button class="btn ghost" id="ex">나가기</button></div>
        <p class="sub" id="score"></p></div>`);
      root.append(wrap);
      const b = wrap.querySelector('#b'), msg = wrap.querySelector('#msg');
      const px = Math.min(window.innerWidth - 32, 460), cs = Math.floor((px - (size - 1) * 4) / size);
      b.style.gridTemplateColumns = `repeat(${size}, ${cs}px)`;
      const mark = (v) => (v === 'X' ? (size > 3 ? '●' : 'X') : (size > 3 ? '○' : 'O'));
      function reset() {
        board = Array(size * size).fill(''); turn = 'X'; over = false; b.innerHTML = '';
        for (let i = 0; i < size * size; i++) {
          const c = document.createElement('button'); c.className = 'cell'; c.style.cssText = `width:${cs}px;height:${cs}px;font-size:${cs * 0.6}px`;
          c.onclick = () => play(i, c); b.append(c);
        }
        msg.textContent = `${mark('X')} 차례`; wrap.querySelector('#score').textContent = `● ${timerWins.X}승 · ○ ${timerWins.O}승`;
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
      function play(i, c) {
        if (over || board[i]) return;
        board[i] = turn; c.textContent = mark(turn); c.classList.add(turn);
        if (win(i)) { over = true; timerWins[turn]++; msg.textContent = `${mark(turn)} 승리!`; wrap.querySelector('#score').textContent = `● ${timerWins.X}승 · ○ ${timerWins.O}승`; return; }
        if (board.every(Boolean)) { over = true; msg.textContent = '무승부'; return; }
        turn = turn === 'X' ? 'O' : 'X'; msg.textContent = `${mark(turn)} 차례`;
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
    const s = $el(`<div class="split" style="background:#0b1a2e"><div id="box" style="flex:1;display:flex;align-items:center;justify-content:center;min-height:0"><canvas id="cv"></canvas></div><div class="mid"><span>먼저 ${WIN}점을 내면 승리</span><button id="ex">나가기</button></div></div>`);
    root.append(s);
    const cv = s.querySelector('#cv'), g = cv.getContext('2d'), box = s.querySelector('#box');
    const dpr = window.devicePixelRatio || 1;
    function fit() {
      const sc = Math.min(box.clientWidth / W, box.clientHeight / H);
      cv.style.width = W * sc + 'px'; cv.style.height = H * sc + 'px'; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit(); window.addEventListener('resize', fit);
    const pad = [{ x: W / 2, y: 90, vx: 0, vy: 0, id: null }, { x: W / 2, y: H - 90, vx: 0, vy: 0, id: null }]; // 0 위, 1 아래
    const score = [0, 0]; let puck, msg = '', pause = 0, over = false, raf, last = 0;
    function serve(dir) { puck = { x: W / 2, y: H / 2, vx: (Math.random() - 0.5) * 4, vy: dir * 4 }; }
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
      if (pause > 0) { pause--; if (pause === 0) serve(puck.y < H / 2 ? -1 : 1); return; }
      if (over) return;
      puck.x += puck.vx; puck.y += puck.vy; puck.vx *= 0.995; puck.vy *= 0.995;
      if (puck.x < UR) { puck.x = UR; puck.vx = Math.abs(puck.vx); } if (puck.x > W - UR) { puck.x = W - UR; puck.vx = -Math.abs(puck.vx); }
      const inGoal = Math.abs(puck.x - W / 2) < GOAL / 2;
      if (puck.y < UR && !inGoal) { puck.y = UR; puck.vy = Math.abs(puck.vy); } if (puck.y > H - UR && !inGoal) { puck.y = H - UR; puck.vy = -Math.abs(puck.vy); }
      pad.forEach(hit);
      if (puck.y < -UR || puck.y > H + UR) {
        const who = puck.y < 0 ? 1 : 0; score[who]++;
        if (score[who] >= WIN) { over = true; msg = (who === 0 ? '위' : '아래') + ' 플레이어 승리! 화면을 누르면 다시 시작'; }
        else { msg = ''; pause = 60; puck.vx = puck.vy = 0; puck.y = who === 1 ? 0 : H; puck.x = W / 2; puck.y = who === 1 ? H / 2 - 60 : H / 2 + 60; }
      }
    }
    function draw() {
      g.clearRect(0, 0, W, H); g.fillStyle = '#10304f'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#5fa8d3'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, W - 3, H - 3);
      g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); g.beginPath(); g.arc(W / 2, H / 2, 50, 0, 7); g.stroke();
      g.fillStyle = '#0b1a2e'; g.fillRect((W - GOAL) / 2, 0, GOAL, 4); g.fillRect((W - GOAL) / 2, H - 4, GOAL, 4);
      g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.18)';
      g.save(); g.translate(W / 2, H / 2 - 60); g.rotate(Math.PI); g.fillText(score[0], 0, 0); g.restore(); g.fillText(score[1], W / 2, H / 2 + 100);
      [['#ef476f', pad[0]], ['#4cc9f0', pad[1]]].forEach(([c, q]) => { g.fillStyle = c; g.beginPath(); g.arc(q.x, q.y, PR, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(q.x, q.y, PR * 0.45, 0, 7); g.fill(); });
      g.fillStyle = '#ffd166'; g.beginPath(); g.arc(puck.x, puck.y, UR, 0, 7); g.fill();
      if (msg) { g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.fillText(msg, W / 2, H / 2 + 7); }
      if (!pad[0].id && !pad[1].id && score[0] + score[1] === 0) { g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '15px sans-serif'; g.fillText('각자 자기 쪽 화면을 눌러 패들을 움직이세요', W / 2, H / 2 + 30); }
    }
    function loop(t) { const dt = Math.min(3, (t - last) / 16.67 || 1); last = t; for (let i = 0; i < Math.max(1, Math.round(dt)); i++) step(); draw(); raf = requestAnimationFrame(loop); }
    raf = requestAnimationFrame(loop);
    s.querySelector('#ex').onclick = () => { cancelAnimationFrame(raf); window.removeEventListener('resize', fit); exit(); };
  }
};

const GAMES = {
  versus: [lineGame(15, 5, '오목'), airhockey, reaction],
  party: [liar, chosungQuiz]
};
