/* =============================================================
   nav.js — 底部导航切换
   职责：管理 5 个页面显示隐藏、激活态、按需渲染子页面
   ============================================================= */

const PAGES = ['page-home', 'page-anime', 'page-gif', 'page-plaza', 'page-mine'];

// 首页不需要重渲染（initHome 已处理），其余按需调用
const PAGE_RENDERS = [null, renderAnimePage, renderGifPage, renderPlazaPage, renderMinePage];

// 首页用 block，其余 page-wrap 是 flex 容器
const PAGE_DISPLAY = ['block', 'flex', 'flex', 'flex', 'flex'];

function switchTab(idx, el) {
  // 隐藏所有页面
  PAGES.forEach(id => {
    const p = document.getElementById(id);
    if (p) p.style.display = 'none';
  });

  // 显示目标页面（使用正确的 display 值）
  const target = document.getElementById(PAGES[idx]);
  if (target) target.style.display = PAGE_DISPLAY[idx];

  // 更新导航高亮
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');

  // 调用对应渲染函数
  if (PAGE_RENDERS[idx]) PAGE_RENDERS[idx]();
}
