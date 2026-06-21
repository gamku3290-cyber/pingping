/* =============================================================
   app.js — 全局工具函数 + 应用初始化入口
   ─────────────────────────────────────────────────────────────
   [TOAST]   顶部提示条
   [MODAL]   通用弹层开关（前台用）
   [UTILS]   HTML 转义
   [LANG]    语言选择弹层
   [INIT]    注册用户 + 应用启动
   ============================================================= */


/* ─────────────────────────────────────────────
   [TOAST] 顶部提示条
───────────────────────────────────────────── */
function showToast(msg) {
  const t = document.createElement('div');
  t.className   = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}


/* ─────────────────────────────────────────────
   [MODAL] 通用弹层开关（前台 modal-overlay）
───────────────────────────────────────────── */
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
  if (!document.querySelector('.modal-overlay.open')) {
    document.body.style.overflow = '';
  }
}


/* ─────────────────────────────────────────────
   [UTILS] HTML 转义（防 XSS）
───────────────────────────────────────────── */
function escHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}


/* ─────────────────────────────────────────────
   [LANG] 语言选择弹层
───────────────────────────────────────────── */
function openLangModal() {
  // 更新当前选中状态
  const cur = getLang();
  const optZh = document.getElementById('langOptZh');
  const optEn = document.getElementById('langOptEn');
  const chkZh = document.getElementById('checkZh');
  const chkEn = document.getElementById('checkEn');
  if (optZh) optZh.classList.toggle('active', cur === 'zh');
  if (optEn) optEn.classList.toggle('active', cur === 'en');
  if (chkZh) chkZh.textContent = cur === 'zh' ? '✓' : '';
  if (chkEn) chkEn.textContent = cur === 'en' ? '✓' : '';
  openModal('langModal');
}

function switchLang(code) {
  if (code === getLang()) { closeModal('langModal'); return; }
  setLang(code);
  closeModal('langModal');
  // 应用静态节点翻译
  applyLang();
  // 更新订阅按钮文字（动态渲染的节点）
  const btn = document.getElementById('followBtn');
  if (btn) {
    const isFollowed = btn.classList.contains('followed');
    btn.textContent = isFollowed ? t('subscribed') : t('subscribe');
  }
  // 如果当前页面已渲染，重新渲染以更新动态内容
  const activePage = document.querySelector('.nav-item.active');
  if (activePage) {
    const idx = [...document.querySelectorAll('.nav-item')].indexOf(activePage);
    const renders = [null, renderAnimePage, renderGifPage, renderPlazaPage, renderMinePage];
    if (renders[idx]) renders[idx]();
  }
}


/* ─────────────────────────────────────────────
   [INIT] 注册用户 + 应用启动
───────────────────────────────────────────── */
// 启动时清理无效房间：没有任何消息记录的房间一律移除
(function cleanEmptyRooms() {
  try {
    const s = localStorage.getItem('chat_rooms');
    if (!s) return;
    const rooms = JSON.parse(s);
    // 只保留有真实消息记录的房间
    const valid = rooms.filter(r => r.msgs && r.msgs.length > 0);
    localStorage.setItem('chat_rooms', JSON.stringify(valid));
  } catch(e) {}
})();

registerCurrentUser();
applyLang();   // 根据系统/存储语言初始化静态文字
initHome();
