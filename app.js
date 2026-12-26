const view = document.getElementById('view');
const header = document.getElementById('top');
const titleEl = document.getElementById('title');
const backBtn = document.getElementById('back');

const ICONS = { 오목: '⚫', 에어하키: '🏒', '반응속도 대결': '⚡', '라이어 게임': '🎭', '초성 퀴즈': '🔤' };

function main() {
  header.hidden = true; backBtn.hidden = true; titleEl.textContent = ''; view.className = 'home'; view.innerHTML = '';
  const sec = (h, sub, arr, key) => `<h2 class="sec">${h}</h2><p class="sub">${sub}</p><ul class="list">${arr.map((g, i) => `<li data-k="${key}" data-i="${i}"><span class="ic">${ICONS[g.name] || '🎮'}</span><b>${g.name}</b><span class="go">›</span></li>`).join('')}</ul>`;
  view.innerHTML = sec('마주 보고 대결', '휴대폰 하나를 가운데 두고 둘이 즐겨요.', GAMES.versus, 'versus') +
    sec('돌려가며 하는 게임', '휴대폰을 돌려 가며 여럿이 즐겨요.', GAMES.party, 'party') +
    '<div class="card" id="offline"><h2>오프라인 준비 상태</h2><p class="sub" id="offmsg"></p></div>';
  view.querySelector('#offmsg').textContent = ('serviceWorker' in navigator && navigator.serviceWorker.controller)
    ? '준비가 끝났습니다. 비행기 모드에서도 실행됩니다.'
    : '아직 준비 전입니다. 인터넷이 연결된 상태에서 앱을 한 번 열어 두고 홈 화면에 추가해 주세요.';
  view.querySelectorAll('li').forEach((li) => (li.onclick = () => startGame(GAMES[li.dataset.k][li.dataset.i])));
}

function startGame(g) {
  header.hidden = false; titleEl.textContent = g.name; backBtn.hidden = false; view.className = ''; view.innerHTML = '';
  backBtn.onclick = main; g.mount(view, main);
}

main();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
