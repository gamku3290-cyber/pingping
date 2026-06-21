/* =============================================================
   anime.js — 二次元页：已关注角色卡片 + 视频库 + 播放器
   ─────────────────────────────────────────────────────────────
   [PAGE]    renderAnimePage — 渲染关注角色列表
   [CARD]    flipCard — 3D 翻牌
   [VIDEOS]  openVideoModal / closeVideoModal — 视频列表弹层
   [PLAYER]  openPlayer / closePlayer — 视频播放器（含 HLS）
   ============================================================= */

const CARD_EMOJIS = ['🌸','💜','✨','🔥','🌙','💎','🎭','🌺'];

// HLS.js 实例（全局复用）
let _hls = null;


/* ─────────────────────────────────────────────
   [PAGE] 渲染二次元页
───────────────────────────────────────────── */
function renderAnimePage() {
  const followed = loadChars().filter(c => c.followed);
  const list = document.getElementById('animeList');
  if (!list) return;

  if (!followed.length) {
    list.innerHTML = `
      <div class="empty-tip">
        <div class="empty-icon">💫</div>
        <div>还没有关注的角色</div>
        <div class="empty-sub">去首页关注喜欢的角色吧</div>
      </div>`;
    return;
  }

  list.innerHTML = followed.map(c => `
    <div class="anime-card" id="ac-${c.id}">
      <div class="anime-card-inner">
        <div class="anime-card-front" onclick="flipCard('${c.id}')">
          <img class="ac-img" src="${escHtml(c.imageUrl || 'images/card_bg.svg')}" alt=""
               onerror="this.src='images/card_bg.svg'">
          <div class="ac-overlay">
            <div class="ac-name">${escHtml(c.name || '')}</div>
            <div class="ac-vip-tag">${escHtml(c.vipLevel || 'V1')}</div>
            <div class="ac-desc">${escHtml(c.dialog || '')}</div>
            <div class="ac-hint">▶ 点击翻转查看视频库</div>
          </div>
        </div>
        <div class="anime-card-back">
          <div class="ac-back-icon">🎬</div>
          <div class="ac-back-title">${escHtml(c.name || '')} 的视频作品</div>
          <button class="ac-video-btn" onclick="openVideoModal('${c.id}')">进入视频库</button>
          <div class="ac-back-flip" onclick="flipCard('${c.id}')">← 返回</div>
        </div>
      </div>
    </div>
  `).join('');
}


/* ─────────────────────────────────────────────
   [CARD] 3D 翻牌
───────────────────────────────────────────── */
function flipCard(id) {
  const el = document.getElementById('ac-' + id);
  if (el) el.classList.toggle('flipped');
}


/* ─────────────────────────────────────────────
   [VIDEOS] 视频列表弹层
───────────────────────────────────────────── */
function openVideoModal(charId) {
  const c      = loadChars().find(x => x.id === charId) || {};
  const videos = getVideos(charId);

  document.getElementById('videoModalTitle').textContent = (c.name || '角色') + ' · 视频作品';

  const listEl = document.getElementById('videoList');
  if (!videos.length) {
    listEl.innerHTML = `
      <div class="empty-tip" style="padding:40px 0;">
        <div class="empty-icon">📭</div>
        <div>暂无视频作品</div>
        <div class="empty-sub">请在后台添加视频</div>
      </div>`;
  } else {
    listEl.innerHTML = videos.map((v, i) => `
      <div class="video-item"
           onclick="openPlayer('${escHtml(v.title||'')}','${escHtml(v.url||'')}','${escHtml(v.duration||'')}')">
        <div class="video-thumb-box">
          ${v.thumb
            ? `<img src="${escHtml(v.thumb)}" alt="">`
            : `<span style="font-size:22px">${CARD_EMOJIS[i % 8]}</span>`}
        </div>
        <div class="video-info">
          <div class="video-title">${escHtml(v.title || '未命名')}</div>
          <div class="video-meta">${escHtml(v.duration || '—')} · ${escHtml(String(v.views || '0'))} 次播放</div>
        </div>
        <span class="video-play-btn">▶</span>
      </div>
    `).join('');
  }

  openModal('videoModal');
}

function closeVideoModal() {
  closeModal('videoModal');
}


/* ─────────────────────────────────────────────
   [PLAYER] 视频播放器（自动识别 HLS / 普通视频）
───────────────────────────────────────────── */
function openPlayer(title, url, duration) {
  document.getElementById('playerTitle').textContent = title || '播放中';
  document.getElementById('playerDesc').textContent  = duration ? '时长：' + duration : '';

  const vp = document.getElementById('videoPlayer');

  // 销毁旧 HLS 实例
  if (_hls) { _hls.destroy(); _hls = null; }

  if (url && url.includes('.m3u8') && window.Hls && Hls.isSupported()) {
    // HLS 流
    _hls = new Hls({ enableWorker: false });
    _hls.loadSource(url);
    _hls.attachMedia(vp);
    _hls.on(Hls.Events.MANIFEST_PARSED, () => vp.play().catch(() => {}));
  } else if (url && vp.canPlayType('application/vnd.apple.mpegurl')) {
    // Safari 原生 HLS
    vp.src = url;
    vp.play().catch(() => {});
  } else {
    // 普通 MP4 等
    vp.src = url || '';
    if (url) vp.play().catch(() => {});
  }

  openModal('playerModal');
}

function closePlayer() {
  const vp = document.getElementById('videoPlayer');
  vp.pause();
  vp.src = '';
  if (_hls) { _hls.destroy(); _hls = null; }
  closeModal('playerModal');
}
