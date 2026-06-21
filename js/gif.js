/* =============================================================
   gif.js — GIF 展示页
   ─────────────────────────────────────────────────────────────
   [PAGE]   renderGifPage — 渲染瀑布流网格
   [MODAL]  openGifModal / closeGifModal — 放大预览弹层
   ============================================================= */


/* ─────────────────────────────────────────────
   [PAGE] 渲染 GIF 瀑布流
───────────────────────────────────────────── */
function renderGifPage() {
  const items = getGifItems();
  const grid  = document.getElementById('gifGrid');
  if (!grid) return;

  if (!items.length) {
    grid.innerHTML = `
      <div class="empty-tip" style="column-span:all;">
        <div class="empty-icon">🖼️</div>
        <div>暂无 GIF 内容</div>
        <div class="empty-sub">请在后台上传 GIF 图片</div>
      </div>`;
    return;
  }

  grid.innerHTML = items.map(g => `
    <div class="gif-item" onclick="openGifModal('${escHtml(g.url || '')}')">
      ${g.url
        ? `<img src="${escHtml(g.url)}" alt="${escHtml(g.label || '')}" loading="lazy">`
        : `<div class="gif-placeholder">${escHtml(g.label || 'GIF')}</div>`}
    </div>
  `).join('');
}


/* ─────────────────────────────────────────────
   [MODAL] GIF 放大预览
───────────────────────────────────────────── */
function openGifModal(url) {
  if (!url) { showToast('暂无图片资源'); return; }
  document.getElementById('gifModalImg').src = url;
  openModal('gifModal');
}

function closeGifModal() {
  closeModal('gifModal');
}
