/* =============================================================
   plaza.js — 聊天室页：房间列表 + 创建 + 进入 + 聊天
   ─────────────────────────────────────────────────────────────
   [STATE]    模块级状态变量
   [PAGE]     renderPlazaPage — 渲染房间列表
   [ENTER]    enterRoom / submitEnterPwd
   [CREATE]   setRoomType / openCreateRoom / submitCreateRoom
   [CHAT]     openChat / minimizeChat / restoreChat / leaveChat
   [MSGS]     renderMessages / buildMsgHtml / addMessage
   [AUTOCLOSE] _scheduleRoomClose
   ============================================================= */


/* ─────────────────────────────────────────────
   [STATE]
───────────────────────────────────────────── */
let _rooms        = [];
let _currentRoom  = null;
let _enteringRoom = null;
let _roomType     = 'public';
let _closeTimers  = {};
let _minimized    = false;  // 是否处于最小化状态

const ROOM_ICONS = ['🌸','💫','🔥','✨','🎭','🌺','💜','🌙'];


/* ─────────────────────────────────────────────
   [PAGE] 渲染房间列表（只显示开放中的房间）
───────────────────────────────────────────── */
function renderPlazaPage() {
  _rooms = getRooms();
  const list = document.getElementById('roomList');
  if (!list) return;

  const open = _rooms.filter(r => !r.closed);

  if (!open.length) {
    list.innerHTML = `<div class="empty-tip">
      <div class="empty-icon">💬</div>
      <div>${t('empty_plaza')}</div>
      <div class="empty-sub">${t('empty_plaza_tip')}</div>
    </div>`;
    return;
  }

  list.innerHTML = open.map(r => `
    <div class="room-item" onclick="enterRoom('${r.id}')">
      <div class="room-icon">${r.icon || '💬'}</div>
      <div class="room-info">
        <div class="room-name">${escHtml(r.name)}</div>
        <div class="room-meta">
          ${r.online || 0} ${t('room_online')} · ${r.type === 'private' ? t('room_private') : t('room_public')}
        </div>
      </div>
      <div class="room-arrow">›</div>
    </div>
  `).join('');
}


/* ─────────────────────────────────────────────
   [ENTER] 进入房间
───────────────────────────────────────────── */
function enterRoom(id) {
  _rooms = getRooms();
  const room = _rooms.find(r => r.id === id);
  if (!room) return;
  if (room.closed) { showToast(t('room_closed')); return; }
  if (room.type === 'private') {
    _enteringRoom = room;
    document.getElementById('inputPwd').value = '';
    openModal('enterPwdModal');
  } else {
    openChat(room);
  }
}

function submitEnterPwd() {
  const pwd = document.getElementById('inputPwd').value;
  if (!_enteringRoom) return;
  if (pwd === _enteringRoom.pwd) {
    closeModal('enterPwdModal');
    openChat(_enteringRoom);
  } else {
    showToast(t('pwd_wrong'));
    document.getElementById('inputPwd').value = '';
  }
}

function closeEnterPwd() { closeModal('enterPwdModal'); }


/* ─────────────────────────────────────────────
   [CREATE] 创建房间
───────────────────────────────────────────── */
function setRoomType(type) {
  _roomType = type;
  document.getElementById('btnPublic').classList.toggle('active',  type === 'public');
  document.getElementById('btnPrivate').classList.toggle('active', type === 'private');
  document.getElementById('pwdGroup').style.display = type === 'private' ? 'block' : 'none';
}

function openCreateRoom() {
  document.getElementById('roomName').value = '';
  document.getElementById('roomPwd').value  = '';
  setRoomType('public');
  openModal('createRoomModal');
}

function closeCreateRoom() { closeModal('createRoomModal'); }

function submitCreateRoom() {
  const name = document.getElementById('roomName').value.trim();
  const pwd  = document.getElementById('roomPwd').value.trim();
  if (!name) { showToast(t('room_name_lbl').replace(' *','')); return; }
  if (_roomType === 'private' && !pwd) { showToast(t('room_pwd_lbl').replace(' *','')); return; }

  const newRoom = {
    id    : 'r' + Date.now(),
    name,
    type  : _roomType,
    pwd   : _roomType === 'private' ? pwd : '',
    online: 1,
    closed: false,
    icon  : ROOM_ICONS[Math.floor(Math.random() * ROOM_ICONS.length)],
    msgs  : []
  };
  _rooms = getRooms();
  _rooms.unshift(newRoom);
  saveRooms(_rooms);
  closeModal('createRoomModal');
  renderPlazaPage();
  setTimeout(() => openChat(newRoom), 200);
}


/* ─────────────────────────────────────────────
   [CHAT] 聊天室打开 / 最小化 / 恢复 / 退出
───────────────────────────────────────────── */

/** 进入房间，打开聊天弹层 */
function openChat(room) {
  // 取消待关闭计时器
  if (_closeTimers[room.id]) {
    clearTimeout(_closeTimers[room.id]);
    delete _closeTimers[room.id];
  }

  _currentRoom = room;
  _minimized   = false;

  // 在线人数 +1 并持久化
  _rooms = getRooms();
  const oidx = _rooms.findIndex(r => r.id === room.id);
  if (oidx >= 0) {
    _rooms[oidx].online = (_rooms[oidx].online || 0) + 1;
    _currentRoom = _rooms[oidx];
    saveRooms(_rooms);
  }

  document.getElementById('chatRoomName').textContent = _currentRoom.name;
  document.getElementById('chatOnline').textContent   =
    _currentRoom.online > 0 ? _currentRoom.online + ' ' + t('room_online') : '';

  renderMessages();
  openModal('chatModal');
  _hideMini();
  // 刷新房间列表显示最新在线数
  _refreshPlazaIfVisible();
  document.getElementById('chatInput').focus();
}

/** 最小化：隐藏弹层，显示侧边气泡 */
function minimizeChat() {
  if (!_currentRoom) return;
  _minimized = true;
  closeModal('chatModal');
  _showMini(_currentRoom);
}

/** 恢复：点击气泡重新展开弹层 */
function restoreChat() {
  if (!_currentRoom) return;
  _minimized = false;
  _hideMini();
  openModal('chatModal');
  const box = document.getElementById('chatMessages');
  if (box) box.scrollTop = box.scrollHeight;
  document.getElementById('chatInput').focus();
}

/** 退出房间：彻底离开，触发自动关闭计时 */
function leaveChat() {
  if (_currentRoom) {
    // 在线人数 -1 并持久化
    _rooms = getRooms();
    const oidx = _rooms.findIndex(r => r.id === _currentRoom.id);
    if (oidx >= 0) {
      _rooms[oidx].online = Math.max(0, (_rooms[oidx].online || 1) - 1);
      saveRooms(_rooms);
    }
  }
  const roomId = _currentRoom ? _currentRoom.id : null;
  _currentRoom = null;
  _minimized   = false;
  closeModal('chatModal');
  _hideMini();
  _refreshPlazaIfVisible();
  if (roomId) _scheduleRoomClose(roomId);
}

/** 兼容旧的 closeChat 调用（← 返回键） */
function closeChat() { minimizeChat(); }

/** 若聊天室页面当前可见则刷新房间列表 */
function _refreshPlazaIfVisible() {
  const page = document.getElementById('page-plaza');
  if (page && page.style.display !== 'none') renderPlazaPage();
}

/* 显示最小化气泡 */
function _showMini(room) {
  const el   = document.getElementById('chatMini');
  const icon = document.getElementById('chatMiniIcon');
  const name = document.getElementById('chatMiniName');
  if (!el) return;
  if (icon) icon.textContent = room.icon || '💬';
  if (name) name.textContent = room.name;
  el.style.display = 'flex';
}

/* 隐藏最小化气泡 */
function _hideMini() {
  const el = document.getElementById('chatMini');
  if (el) el.style.display = 'none';
}


/* ─────────────────────────────────────────────
   [MSGS] 发送 / 渲染消息
───────────────────────────────────────────── */
function sendMsg() {
  const inp  = document.getElementById('chatInput');
  const text = inp.value.trim();
  if (!text) return;
  // 禁言检查
  if (isMyMuted()) {
    showToast('您已被禁言，无法发送消息');
    inp.value = '';
    return;
  }
  addMessage({
    user: localStorage.getItem('my_name') || '我',
    text,
    mine: true
  });
  inp.value = '';
}

function renderMessages() {
  const box = document.getElementById('chatMessages');
  if (!box || !_currentRoom) return;
  box.innerHTML = (_currentRoom.msgs || []).map(buildMsgHtml).join('');
  box.scrollTop = box.scrollHeight;
}

function buildMsgHtml(m) {
  if (m.mine) {
    return `<div class="chat-msg mine">
      <div class="chat-bubble mine">${escHtml(m.text)}</div>
    </div>`;
  }
  return `<div class="chat-msg">
    <div class="chat-msg-avatar">${escHtml((m.user || '?').charAt(0))}</div>
    <div style="flex:1;min-width:0;">
      <div class="chat-username">${escHtml(m.user || '匿名')}</div>
      <div class="chat-bubble">${escHtml(m.text)}</div>
    </div>
  </div>`;
}

function addMessage(msg) {
  if (!_currentRoom) return;
  if (!_currentRoom.msgs) _currentRoom.msgs = [];
  msg.time   = new Date().toLocaleTimeString('zh-CN', { hour:'2-digit', minute:'2-digit' });
  msg.roomId = _currentRoom.id;
  _currentRoom.msgs.push(msg);
  if (_currentRoom.msgs.length > 200) _currentRoom.msgs = _currentRoom.msgs.slice(-200);

  const idx = _rooms.findIndex(r => r.id === _currentRoom.id);
  if (idx >= 0) _rooms[idx] = _currentRoom;
  saveRooms(_rooms);

  // 最小化时不更新 DOM，恢复时会 renderMessages
  if (_minimized) return;

  const box = document.getElementById('chatMessages');
  if (box) {
    const wrap = document.createElement('div');
    wrap.innerHTML = buildMsgHtml(msg);
    box.appendChild(wrap.firstChild);
    box.scrollTop = box.scrollHeight;
  }
}


/* ─────────────────────────────────────────────
   [AUTOCLOSE] 无人在线自动关闭（8 秒）
───────────────────────────────────────────── */
function _scheduleRoomClose(roomId) {
  if (_closeTimers[roomId]) clearTimeout(_closeTimers[roomId]);
  _closeTimers[roomId] = setTimeout(() => {
    const rooms = getRooms();
    const idx   = rooms.findIndex(r => r.id === roomId);
    if (idx >= 0 && !rooms[idx].closed) {
      rooms[idx].online = 0;
      rooms[idx].closed = true;
      saveRooms(rooms);
      const plazaPage = document.getElementById('page-plaza');
      if (plazaPage && plazaPage.style.display !== 'none') renderPlazaPage();
    }
    delete _closeTimers[roomId];
  }, 8000);
}
