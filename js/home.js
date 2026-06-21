/* =============================================================
   home.js — 首页：角色卡片轮播 + 订阅 + 打字动画 + 上滑手势
   ─────────────────────────────────────────────────────────────
   [STATE]   模块级变量
   [INIT]    initHome — 初始化 + 注册手势
   [RENDER]  loadChar — 渲染指定角色
   [FOLLOW]  updateFollowBtn / toggleFollow
   [SWIPE]   上滑手势 + 动画（bindSwipe / animSwipe）
   [ANIM]    打字动画（typeText / startTypeAnim）
   ============================================================= */


/* ─────────────────────────────────────────────
   [STATE] 模块级变量
───────────────────────────────────────────── */
let _chars    = [];
let _charIdx  = 0;
let _followed = false;
let _typTimer = null;
let _swiping  = false; // 防止动画期间重复触发


/* ─────────────────────────────────────────────
   [INIT] 初始化
───────────────────────────────────────────── */
function initHome() {
  _chars = loadChars();
  loadChar(0);
  bindSwipe();

  window.addEventListener('storage', e => {
    if (e.key === 'figma_chars') {
      _chars = loadChars();
      if (_charIdx >= _chars.length) _charIdx = 0;
      loadChar(_charIdx);
    }
  });
}


/* ─────────────────────────────────────────────
   [RENDER] 渲染指定角色
───────────────────────────────────────────── */
function loadChar(j) {
  if (!_chars.length) return;
  _charIdx = ((j % _chars.length) + _chars.length) % _chars.length;
  const c = _chars[_charIdx];

  document.getElementById('cardBg').src            = c.imageUrl  || 'images/card_bg.svg';
  document.getElementById('followAvatar').src       = c.avatarUrl || 'images/avatar_150.png';
  document.getElementById('followName').textContent = c.name      || '';
  document.getElementById('followId').textContent   = 'ID：' + (c.userId || '');
  document.getElementById('followVip').textContent  = c.vipLevel  || 'V1';
  document.getElementById('statFans').textContent   = c.fans      || '0';
  document.getElementById('statFollow').textContent = c.follows   || '0';

  _followed = !!c.followed;
  updateFollowBtn();
  startTypeAnim(c.name || '', c.dialog || '');
}


/* ─────────────────────────────────────────────
   [FOLLOW] 订阅按钮
───────────────────────────────────────────── */
function updateFollowBtn() {
  const btn = document.getElementById('followBtn');
  if (!btn) return;
  btn.textContent = _followed ? '已订阅' : '订阅';
  btn.classList.toggle('followed', _followed);
}

function toggleFollow() {
  _followed = !_followed;
  _chars[_charIdx].followed = _followed;
  saveChars(_chars);
  registerCurrentUser();
  updateFollowBtn();
  showToast(_followed ? '已订阅' : '已取消订阅');
}

function nextChar() {
  animSwipe('up');
}


/* ─────────────────────────────────────────────
   [SWIPE] 上滑手势 + 流畅动画
   动画流程：
     1. 当前卡片向上飞出（translateY -100% + 渐隐）
     2. 新内容从下方滑入（translateY +60px → 0 + 渐显）
   方向参数：'up' 下一位 / 'down' 上一位
───────────────────────────────────────────── */
function bindSwipe() {
  const el = document.getElementById('page-home');
  if (!el) return;

  let startY = 0;
  let startX = 0;

  el.addEventListener('touchstart', e => {
    startY = e.touches[0].clientY;
    startX = e.touches[0].clientX;
  }, { passive: true });

  el.addEventListener('touchend', e => {
    if (_swiping) return;
    const dy = e.changedTouches[0].clientY - startY;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dy) > 50 && Math.abs(dy) > Math.abs(dx)) {
      animSwipe(dy < 0 ? 'up' : 'down');
    }
  }, { passive: true });
}

function animSwipe(dir) {
  if (_swiping || !_chars.length) return;
  _swiping = true;

  const cardBlock  = document.getElementById('page-home').querySelector('.card-block');
  const introBlock = document.getElementById('page-home').querySelector('.intro-block');

  const flyOut = dir === 'up' ? '-110%' : '110%';
  const flyIn  = dir === 'up' ? '80px'  : '-80px';

  // 1. 当前内容飞出
  [cardBlock, introBlock].forEach(el => {
    if (!el) return;
    el.style.transition = 'transform 0.32s cubic-bezier(0.4,0,0.2,1), opacity 0.32s ease';
    el.style.transform  = `translateY(${flyOut})`;
    el.style.opacity    = '0';
  });

  // 2. 等飞出动画结束后换数据 + 从下方滑入
  setTimeout(() => {
    const nextIdx = dir === 'up' ? _charIdx + 1 : _charIdx - 1;
    loadChar(nextIdx);

    // 先定位到飞入起始位
    [cardBlock, introBlock].forEach(el => {
      if (!el) return;
      el.style.transition = 'none';
      el.style.transform  = `translateY(${flyIn})`;
      el.style.opacity    = '0';
    });

    // 下一帧触发滑入动画
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        [cardBlock, introBlock].forEach(el => {
          if (!el) return;
          el.style.transition = 'transform 0.38s cubic-bezier(0.2,0,0,1), opacity 0.38s ease';
          el.style.transform  = 'translateY(0)';
          el.style.opacity    = '1';
        });
        setTimeout(() => { _swiping = false; }, 400);
      });
    });
  }, 320);
}


/* ─────────────────────────────────────────────
   [ANIM] 打字动画
───────────────────────────────────────────── */
function typeText(el, text, speed, onDone) {
  el.textContent = '';
  el.classList.remove('typed');
  let idx = 0;
  function tick() {
    if (idx <= text.length) {
      el.textContent = text.slice(0, idx++);
      _typTimer = setTimeout(tick, speed);
    } else {
      el.classList.add('typed');
      if (onDone) onDone();
    }
  }
  tick();
}

function startTypeAnim(name, desc) {
  if (_typTimer) clearTimeout(_typTimer);
  const bName = document.getElementById('badgeName');
  const bDesc = document.getElementById('badgeDesc');
  if (!bName || !bDesc) return;
  bName.textContent = '';
  bDesc.textContent = '';
  bName.classList.remove('typed');
  bDesc.classList.remove('typed');
  typeText(bName, name, 80, () => {
    setTimeout(() => typeText(bDesc, desc, 28), 100);
  });
}
