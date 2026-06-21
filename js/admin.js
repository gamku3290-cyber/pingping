/* =============================================================
   admin.js — 运营管理后台
   ─────────────────────────────────────────────────────────────
   分区索引（Ctrl+F 搜索区块名快速定位）：
   [NAV]       tab 切换 + 顶栏
   [DASHBOARD] 运营数据统计面板
   [CHARS]     角色管理（列表/新增/编辑/删除）
   [VIDEOS]    视频管理（选角色/列表/新增/编辑/删除）
   [GIF]       GIF 管理（列表/添加/删除/预览）
   [CHAT]      聊天记录（展示/房间筛选/关键词搜索）
   [USERS]     用户信息（列表/搜索）
   [MODAL]     弹层工具（打开/关闭）
   [UTILS]     工具函数（转义/Toast/时钟）
   [INIT]      初始化入口
   ============================================================= */


/* ─────────────────────────────────────────────
   [NAV] tab 切换 + 顶栏标题
───────────────────────────────────────────── */
const TAB_TITLES = {
  dashboard : '运营数据',
  chars     : '角色管理',
  videos    : '视频管理',
  gif       : 'GIF 管理',
  chat      : '聊天记录',
  users     : '用户信息'
};

const TAB_RENDERS = {
  dashboard : () => renderDashboard(),
  chars     : () => renderChars(),
  videos    : () => renderVideos(),
  gif       : () => renderGifAdmin(),
  chat      : () => renderChatLogs(),
  users     : () => renderUsers()
};

function switchAdminTab(id) {
  document.querySelectorAll('.nav-link').forEach(el =>
    el.classList.toggle('active', el.dataset.tab === id)
  );
  document.querySelectorAll('.tab-panel').forEach(el =>
    el.classList.toggle('active', el.id === 'tab-' + id)
  );
  const titleEl = document.getElementById('topbar-title');
  if (titleEl) titleEl.textContent = TAB_TITLES[id] || '';
  if (TAB_RENDERS[id]) TAB_RENDERS[id]();
}


/* ─────────────────────────────────────────────
   [DASHBOARD] 运营数据统计面板
───────────────────────────────────────────── */
function renderDashboard() {
  // 先聚合今日真实数据，再渲染
  recordTodayStats();

  const stats  = getDailyStats();
  const today  = new Date().toLocaleDateString('zh-CN');
  const latest = stats.find(r => r.date === today) || { newUsers:0, active:0, online:0 };
  const prev   = stats[stats.length - 2] || { newUsers:0, active:0, online:0 };

  // 订阅总数 = 所有用户的 followed 之和
  const users       = getUsers();
  const totalSubs   = users.reduce((s, u) => s + (u.followed || 0), 0);
  const openRooms   = getRooms().filter(r => !r.closed).length;

  document.getElementById('statNewUsers').textContent   = latest.newUsers;
  document.getElementById('statActive').textContent     = latest.active;
  document.getElementById('statOnline').textContent     = latest.msgs ?? 0;
  document.getElementById('statChars').textContent      = loadChars().length;
  document.getElementById('statSubscribed').textContent = totalSubs;
  document.getElementById('statRooms').textContent      = openRooms;

  // 涨跌标注（与历史最近一条对比）
  _setDelta('deltaNew',    latest.newUsers, prev.newUsers);
  _setDelta('deltaActive', latest.active,   prev.active);

  // 历史表格（额外展示订阅数、消息数）
  const tbody = document.getElementById('statsTable');
  tbody.innerHTML = [...stats].reverse().map(r => `
    <tr>
      <td>${r.date}</td>
      <td>${r.newUsers  ?? '—'}</td>
      <td>${r.active    ?? '—'}</td>
      <td>${r.online    ?? '—'}</td>
      <td>${r.msgs      ?? '—'}</td>
      <td>${r.chars     ?? '—'}</td>
    </tr>
  `).join('') || '<tr><td colspan="6" style="color:var(--sub);text-align:center;padding:20px">暂无数据</td></tr>';
}

/** 设置涨跌文字和颜色 */
function _setDelta(elId, cur, prev) {
  const el = document.getElementById(elId);
  if (!el) return;
  const diff = cur - prev;
  el.textContent = (diff >= 0 ? '+' : '') + diff + ' 较昨日';
  el.className   = 'stat-delta ' + (diff >= 0 ? 'up' : 'dn');
}

/**
 * 聚合今日真实数据并存入 daily_stats
 * 数据来源全部来自 localStorage，不使用随机数
 *
 * - newUsers : registeredAt 是今天的用户数
 * - active   : lastSeen 是今天的用户数
 * - online   : 当前打开后台即视为1人在线（单用户 demo）
 * - chars    : 角色总数
 * - rooms    : 今日有消息的聊天室数
 * - msgs     : 今日所有聊天室产生的消息总数
 */
function recordTodayStats() {
  const today = new Date().toLocaleDateString('zh-CN');
  const users = getUsers();

  const newUsers = users.filter(u => {
    if (!u.registeredAt) return false;
    return new Date(u.registeredAt).toLocaleDateString('zh-CN') === today;
  }).length;

  const active = users.filter(u => {
    if (!u.lastSeen) return false;
    return new Date(u.lastSeen).toLocaleDateString('zh-CN') === today;
  }).length;

  // 今日聊天消息数（含已关闭房间）
  const allRooms = getRooms();
  const todayMsgs = allRooms.reduce((sum, r) => {
    return sum + (r.msgs || []).filter(m => {
      if (!m.time) return false;
      // time 格式为 HH:mm，无法判断日期——视所有消息为今日（单日 demo）
      return true;
    }).length;
  }, 0);

  const stats = getDailyStats();
  const idx   = stats.findIndex(r => r.date === today);
  const entry = {
    date    : today,
    newUsers,
    active  : Math.max(active, newUsers), // 新用户必然活跃
    online  : 1,  // 后台打开即1人在线
    msgs    : todayMsgs,
    chars   : loadChars().length
  };
  if (idx >= 0) stats[idx] = entry; else stats.push(entry);
  saveDailyStats(stats);
}


/* ─────────────────────────────────────────────
   [CHARS] 角色管理
───────────────────────────────────────────── */
let _chars    = [];
let _editChar = null;

function renderChars() {
  _chars = loadChars();
  const grid = document.getElementById('charGrid');
  if (!grid) return;
  grid.innerHTML = _chars.map(c => `
    <div class="char-card">
      <img class="char-avatar" src="${esc(c.avatarUrl || 'images/avatar_150.png')}"
           onerror="this.src='images/avatar_150.png'" alt="">
      <div class="char-info">
        <div class="char-name">${esc(c.name)} <span class="tag tag-purple">${esc(c.vipLevel)}</span></div>
        <div class="char-meta">ID: ${esc(c.userId)} · 粉丝 ${esc(c.fans)} · 关注 ${esc(c.follows)}</div>
        <div class="char-desc">${esc(c.dialog)}</div>
        <div class="char-actions">
          <button class="btn btn-ghost btn-sm" onclick="openEditChar('${c.id}')">✏️ 编辑</button>
          <button class="btn btn-danger btn-sm" onclick="deleteChar('${c.id}')">🗑 删除</button>
        </div>
      </div>
    </div>
  `).join('') || '<div style="color:var(--sub);padding:20px">暂无角色</div>';
}

function openAddChar() {
  _editChar = null;
  document.getElementById('charModalTitle').textContent = '新增角色';
  ['charName','charUserId','charFans','charFollows','charImageUrl','charAvatarUrl','charDialog']
    .forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('charVip').value = 'V1';
  openAdminModal('charModal');
}

function openEditChar(id) {
  _editChar = _chars.find(c => c.id === id);
  if (!_editChar) return;
  document.getElementById('charModalTitle').textContent = '编辑角色';
  document.getElementById('charName').value      = _editChar.name      || '';
  document.getElementById('charUserId').value    = _editChar.userId    || '';
  document.getElementById('charVip').value       = _editChar.vipLevel  || 'V1';
  document.getElementById('charFans').value      = _editChar.fans      || '';
  document.getElementById('charFollows').value   = _editChar.follows   || '';
  document.getElementById('charImageUrl').value  = _editChar.imageUrl  || '';
  document.getElementById('charAvatarUrl').value = _editChar.avatarUrl || '';
  document.getElementById('charDialog').value    = _editChar.dialog    || '';
  openAdminModal('charModal');
}

function saveChar() {
  const name = document.getElementById('charName').value.trim();
  if (!name) { adminToast('请填写角色名称'); return; }
  const obj = {
    id       : _editChar ? _editChar.id : 'c' + Date.now(),
    name,
    userId   : document.getElementById('charUserId').value.trim(),
    vipLevel : document.getElementById('charVip').value   || 'V1',
    fans     : document.getElementById('charFans').value.trim()    || '0',
    follows  : document.getElementById('charFollows').value.trim() || '0',
    imageUrl : document.getElementById('charImageUrl').value.trim(),
    avatarUrl: document.getElementById('charAvatarUrl').value.trim(),
    dialog   : document.getElementById('charDialog').value.trim(),
    followed : _editChar ? !!_editChar.followed : false
  };
  if (_editChar) {
    const idx = _chars.findIndex(c => c.id === _editChar.id);
    if (idx >= 0) _chars[idx] = obj;
  } else {
    _chars.push(obj);
  }
  saveChars(_chars);
  closeAdminModal('charModal');
  renderChars();
  adminToast(_editChar ? '角色已更新' : '角色已新增');
}

function deleteChar(id) {
  if (!confirm('确认删除该角色？')) return;
  _chars = _chars.filter(c => c.id !== id);
  saveChars(_chars);
  renderChars();
  adminToast('已删除');
}


/* ─────────────────────────────────────────────
   [VIDEOS] 视频管理
───────────────────────────────────────────── */
let _selCharId = null;
let _videos    = [];
let _editVideo = null;

function renderVideos() {
  _chars = loadChars();
  const sel = document.getElementById('videoCharSel');
  if (!sel) return;
  sel.innerHTML = '<option value="">— 选择角色 —</option>' +
    _chars.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  if (_selCharId) sel.value = _selCharId;
  renderVideoList();
}

function onVideoCharChange() {
  _selCharId = document.getElementById('videoCharSel').value;
  renderVideoList();
}

function renderVideoList() {
  const box = document.getElementById('videoAdminList');
  if (!box) return;
  if (!_selCharId) {
    box.innerHTML = '<div style="color:var(--sub);padding:20px">请先选择角色</div>';
    return;
  }
  _videos = getVideos(_selCharId);
  box.innerHTML = _videos.map(v => `
    <div class="video-admin-item">
      <div class="video-admin-info">
        <div class="video-admin-title">${esc(v.title)}</div>
        <div class="video-admin-url">${esc(v.url || '未配置播放链接')}</div>
        <div style="font-size:11px;color:var(--sub);margin-top:3px">
          时长: ${esc(v.duration || '—')} · 播放: ${esc(String(v.views || '0'))}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button class="btn btn-ghost btn-sm" onclick="openEditVideo('${v.id}')">编辑</button>
        <button class="btn btn-danger btn-sm" onclick="deleteVideo('${v.id}')">删除</button>
      </div>
    </div>
  `).join('') || '<div style="color:var(--sub);padding:20px">暂无视频</div>';
}

function openAddVideo() {
  if (!_selCharId) { adminToast('请先选择角色'); return; }
  _editVideo = null;
  document.getElementById('videoModalTitle').textContent = '新增视频';
  ['videoTitle','videoUrl','videoDuration','videoViews','videoThumb']
    .forEach(id => { document.getElementById(id).value = ''; });
  openAdminModal('videoModal');
}

function openEditVideo(id) {
  _editVideo = _videos.find(v => v.id === id);
  if (!_editVideo) return;
  document.getElementById('videoModalTitle').textContent = '编辑视频';
  document.getElementById('videoTitle').value    = _editVideo.title    || '';
  document.getElementById('videoUrl').value      = _editVideo.url      || '';
  document.getElementById('videoDuration').value = _editVideo.duration || '';
  document.getElementById('videoViews').value    = _editVideo.views    || '';
  document.getElementById('videoThumb').value    = _editVideo.thumb    || '';
  openAdminModal('videoModal');
}

function saveVideo() {
  const title = document.getElementById('videoTitle').value.trim();
  const url   = document.getElementById('videoUrl').value.trim();
  if (!title) { adminToast('请填写视频标题'); return; }
  if (!url)   { adminToast('请填写播放链接'); return; }
  const obj = {
    id      : _editVideo ? _editVideo.id : 'v' + Date.now(),
    title,
    url,
    duration: document.getElementById('videoDuration').value.trim() || '00:00',
    views   : document.getElementById('videoViews').value.trim()    || '0',
    thumb   : document.getElementById('videoThumb').value.trim()
  };
  if (_editVideo) {
    const idx = _videos.findIndex(v => v.id === _editVideo.id);
    if (idx >= 0) _videos[idx] = obj;
  } else {
    _videos.push(obj);
  }
  saveVideos(_selCharId, _videos);
  closeAdminModal('videoModal');
  renderVideoList();
  adminToast(_editVideo ? '视频已更新' : '视频已添加');
}

function deleteVideo(id) {
  if (!confirm('确认删除该视频？')) return;
  _videos = _videos.filter(v => v.id !== id);
  saveVideos(_selCharId, _videos);
  renderVideoList();
  adminToast('已删除');
}


/* ─────────────────────────────────────────────
   [GIF] GIF 管理
───────────────────────────────────────────── */
let _gifs = [];

function renderGifAdmin() {
  _gifs = getGifItems();
  const grid = document.getElementById('gifAdminGrid');
  if (!grid) return;
  grid.innerHTML = _gifs.map(g => `
    <div class="gif-admin-item">
      ${g.url
        ? `<img src="${esc(g.url)}" alt="${esc(g.label)}">`
        : `<div class="gif-admin-placeholder">暂无图片</div>`}
      <button class="gif-admin-del" onclick="deleteGif('${g.id}')">✕</button>
      <div class="gif-admin-label">${esc(g.label)}</div>
    </div>
  `).join('') || '<div style="color:var(--sub);padding:20px">暂无 GIF</div>';
}

function previewGif() {
  const url  = document.getElementById('gifUrl').value.trim();
  const wrap = document.getElementById('gifPreviewWrap');
  const img  = document.getElementById('gifPreviewImg');
  if (!wrap || !img) return;
  if (url) { img.src = url; wrap.style.display = 'block'; }
  else { wrap.style.display = 'none'; }
}

function addGif() {
  const url   = document.getElementById('gifUrl').value.trim();
  const label = document.getElementById('gifLabel').value.trim();
  if (!url) { adminToast('请填写图片地址'); return; }
  _gifs = getGifItems();
  _gifs.push({ id: 'g' + Date.now(), url, label: label || 'GIF' });
  saveGifItems(_gifs);
  document.getElementById('gifUrl').value   = '';
  document.getElementById('gifLabel').value = '';
  document.getElementById('gifPreviewWrap').style.display = 'none';
  closeAdminModal('gifModal');
  renderGifAdmin();
  adminToast('GIF 已添加');
}

function deleteGif(id) {
  if (!confirm('确认删除？')) return;
  _gifs = _gifs.filter(g => g.id !== id);
  saveGifItems(_gifs);
  renderGifAdmin();
  adminToast('已删除');
}


/* ─────────────────────────────────────────────
   [CHAT] 聊天记录展示与筛选
───────────────────────────────────────────── */
function renderChatLogs() {
  const rooms = getRooms();
  const selEl = document.getElementById('logRoomSel');
  if (!selEl) return;
  selEl.innerHTML = '<option value="">全部房间</option>' +
    rooms.filter(r => !r.closed).map(r => `<option value="${r.id}">${esc(r.name)}${r.type === 'private' ? ' 🔒' : ''}</option>`).join('');
  filterChatLogs();
  renderClosedRooms();
}

function filterChatLogs() {
  const rooms   = getRooms();
  const selRoom = document.getElementById('logRoomSel').value;
  const keyword = document.getElementById('logKeyword').value.trim().toLowerCase();
  const list    = document.getElementById('chatLogList');
  if (!list) return;

  let allMsgs = [];
  rooms
    .filter(r => !selRoom || r.id === selRoom)
    .forEach(r => (r.msgs || []).forEach(m => allMsgs.push({ ...m, roomName: r.name })));

  if (keyword) {
    allMsgs = allMsgs.filter(m =>
      (m.text || '').toLowerCase().includes(keyword) ||
      (m.user || '').toLowerCase().includes(keyword)
    );
  }

  list.innerHTML = allMsgs.length
    ? [...allMsgs].reverse().map(m => `
        <div class="chat-log-item">
          <div class="chat-log-header">
            <span class="chat-log-user">${esc(m.user || '匿名')}</span>
            <span class="chat-log-room"># ${esc(m.roomName || '')}</span>
            <span class="chat-log-time">${esc(m.time || '')}</span>
          </div>
          <div class="chat-log-text">${esc(m.text || '')}</div>
        </div>`).join('')
    : '<div style="color:var(--sub);text-align:center;padding:40px">暂无聊天记录</div>';
}


/* ─────────────────────────────────────────────
   [USERS] 用户信息列表与搜索
───────────────────────────────────────────── */
function renderUsers() {
  const users   = getUsers();
  const kwEl    = document.getElementById('userKeyword');
  const keyword = kwEl ? kwEl.value.trim().toLowerCase() : '';
  const filtered = keyword
    ? users.filter(u =>
        (u.name || '').toLowerCase().includes(keyword) ||
        (u.ip   || '').includes(keyword) ||
        (u.uid  || '').includes(keyword)
      )
    : users;

  const tbody = document.getElementById('userTable');
  if (!tbody) return;

  tbody.innerHTML = filtered.map(u => {
    const muted    = u.mute && (u.mute.permanent || (u.mute.until && Date.now() < u.mute.until));
    const muteText = muted ? muteLabel(u.mute) : '正常';
    const muteTag  = muted
      ? `<span class="tag tag-red">${esc(muteText)}</span>`
      : `<span class="tag tag-green">正常</span>`;
    return `
    <tr>
      <td><span class="tag tag-purple">${esc(u.uid)}</span></td>
      <td>${esc(u.name)}</td>
      <td><span style="font-family:monospace;font-size:12px;color:var(--sub)">${esc(u.ip)}</span></td>
      <td style="color:var(--sub);font-size:12px;">${esc(u.registeredAt || '—')}</td>
      <td style="color:var(--sub);font-size:12px;">${esc(u.lastSeen || '—')}</td>
      <td><span class="tag tag-green">已订阅 ${u.followed || 0} 人</span></td>
      <td>${muteTag}</td>
      <td>
        <button class="btn btn-sm" style="font-size:11px;"
          onclick="openMuteModal('${esc(u.uid)}','${esc(u.name)}')">禁言管理</button>
      </td>
    </tr>`;
  }).join('') || '<tr><td colspan="8" style="text-align:center;color:var(--sub);padding:20px">暂无数据</td></tr>';
}

/* ─────────────────────────────────────────────
   [MUTE] 禁言管理弹层
───────────────────────────────────────────── */
let _muteTargetUid  = null;
let _muteTargetName = null;

function openMuteModal(uid, name) {
  _muteTargetUid  = uid;
  _muteTargetName = name;

  document.getElementById('muteUserName').textContent = name;

  // 更新当前禁言状态
  const users = getUsers();
  const user  = users.find(u => u.uid === uid);
  const muted = user && user.mute && (user.mute.permanent || (user.mute.until && Date.now() < user.mute.until));
  const statusEl = document.getElementById('muteCurrentStatus');
  if (statusEl) {
    statusEl.textContent = muted ? muteLabel(user.mute) : '未禁言';
    statusEl.className   = 'tag ' + (muted ? 'tag-red' : 'tag-green');
  }

  // 高亮已选时长
  document.querySelectorAll('.mute-opt').forEach(el => el.classList.remove('active'));
  openAdminModal('muteModal');
}

function closeMuteModal() { closeAdminModal('muteModal'); }

function selectMuteDuration(el, ms) {
  document.querySelectorAll('.mute-opt').forEach(b => b.classList.remove('active'));
  el.classList.add('active');
  el.dataset.ms = ms;
}

function submitMute() {
  const active = document.querySelector('.mute-opt.active');
  if (!active) { adminToast('请选择禁言时长'); return; }
  const ms = active.dataset.ms === 'null' ? null : Number(active.dataset.ms);
  muteUser(_muteTargetUid, ms);
  closeAdminModal('muteModal');
  renderUsers();
  adminToast(ms === 0 ? '已解除禁言' : '禁言已设置');
}


/* ─────────────────────────────────────────────
   [MODAL] 弹层打开 / 关闭
───────────────────────────────────────────── */
function openAdminModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}
function closeAdminModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}


/* ─────────────────────────────────────────────
   [UTILS] 工具函数
───────────────────────────────────────────── */
/** HTML 转义，防 XSS */
function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** 顶部 Toast 提示 */
function adminToast(msg) {
  const t = document.getElementById('adminToast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._tid);
  t._tid = setTimeout(() => t.classList.remove('show'), 2200);
}

/** 顶栏时钟 */
function _updateClock() {
  const el = document.getElementById('topbarTime');
  if (el) el.textContent = new Date().toLocaleString('zh-CN');
}



/* ─────────────────────────────────────────────
   [CLOSED] 已关闭聊天室管理
───────────────────────────────────────────── */

/** 渲染已关闭房间卡片（动态挂到 tab-chat 下） */
function renderClosedRooms() {
  const closed = getRooms().filter(r => r.closed);

  let card = document.getElementById('closedRoomsCard');
  if (!card) {
    card = document.createElement('div');
    card.id = 'closedRoomsCard';
    card.className = 'card';
    const tabChat = document.getElementById('tab-chat');
    if (tabChat) tabChat.appendChild(card);
  }

  const badge = closed.length ? `<span class="badge">${closed.length}</span>` : '';
  card.innerHTML = `<div class="card-title">已关闭聊天室 ${badge}</div>` +
    (closed.length
      ? closed.map(r => `
          <div class="closed-room-block">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
              <span style="font-size:14px;font-weight:600;">${esc(r.icon||'💬')} ${esc(r.name)}
                <span class="tag tag-red" style="margin-left:6px;">已关闭</span>
                <span style="color:var(--sub);font-size:11px;margin-left:6px;">${(r.msgs||[]).length} 条记录</span>
              </span>
              <button class="btn btn-danger btn-sm" onclick="deleteClosedRoom('${r.id}')">🗑 删除</button>
            </div>
            <div class="chat-log-list" style="max-height:200px;">
              ${(r.msgs||[]).length
                ? [...(r.msgs||[])].reverse().slice(0,30).map(m => `
                    <div class="chat-log-item">
                      <div class="chat-log-header">
                        <span class="chat-log-user">${esc(m.user||'匿名')}</span>
                        <span class="chat-log-time">${esc(m.time||'')}</span>
                      </div>
                      <div class="chat-log-text">${esc(m.text||'')}</div>
                    </div>`).join('')
                : '<div style="color:var(--sub);padding:12px;text-align:center;">暂无聊天记录</div>'}
            </div>
          </div>
        `).join('<hr style="border-color:var(--border);margin:16px 0;">')
      : '<div style="color:var(--sub);padding:20px;text-align:center;">暂无已关闭的聊天室</div>');
}

/** 删除已关闭聊天室及其记录 */
function deleteClosedRoom(id) {
  if (!confirm('确认删除该聊天室及全部聊天记录？')) return;
  const rooms = getRooms().filter(r => r.id !== id);
  saveRooms(rooms);
  renderClosedRooms();
  adminToast('已删除');
}

/* ─────────────────────────────────────────────
   [INIT] 初始化入口
───────────────────────────────────────────── */
window.addEventListener('DOMContentLoaded', () => {
  switchAdminTab('dashboard');
  _updateClock();
  setInterval(_updateClock, 1000);
});
