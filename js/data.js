/* =============================================================
   data.js — 数据层：localStorage 读写，前后台共用
   ─────────────────────────────────────────────────────────────
   [DEFAULTS]     默认数据（角色 / 聊天室）
   [CHARS]        角色 CRUD
   [VIDEOS]       视频 CRUD
   [GIF]          GIF CRUD
   [ROOMS]        活跃聊天室 CRUD
   [CLOSED_ROOMS] 已关闭聊天室 CRUD
   [STATS]        运营日统计 CRUD
   [USERS]        用户列表 CRUD
   [ME]           当前用户 UID / 注册
   ============================================================= */


/* ─────────────────────────────────────────────
   [DEFAULTS] 默认数据
───────────────────────────────────────────── */
const DEFAULT_CHARS = [
  {
    id:'1', name:'昵称嘛', userId:'6565656', vipLevel:'V1',
    fans:'123', follows:'123',
    imageUrl:'images/card_bg.svg', avatarUrl:'images/avatar_150.png',
    dialog:'一个神秘而迷人的存在，喜欢在深夜独自漫步，用温柔的声音诉说着属于她的故事。',
    followed:false
  },
  {
    id:'2', name:'星野爱', userId:'8888888', vipLevel:'V2',
    fans:'456', follows:'78',
    imageUrl:'images/card_main.png', avatarUrl:'images/avatar_nav.png',
    dialog:'来自星空的使者，拥有治愈人心的魔法，每一个微笑都能让黑暗瞬间消散。',
    followed:false
  },
  {
    id:'3', name:'夜空星', userId:'7777777', vipLevel:'V3',
    fans:'999', follows:'234',
    imageUrl:'images/card_bottom.png', avatarUrl:'images/avatar_150.png',
    dialog:'深邃如夜空般的眼眸中藏着无数秘密，用她独特的方式守护着每一个相遇的灵魂。',
    followed:false
  }
];

const DEFAULT_ROOMS = [];


/* ─────────────────────────────────────────────
   [CHARS] 角色
───────────────────────────────────────────── */
function loadChars() {
  try {
    const s = localStorage.getItem('figma_chars');
    if (s) { const a = JSON.parse(s); if (a && a.length) return a; }
  } catch(e) {}
  const def = JSON.parse(JSON.stringify(DEFAULT_CHARS));
  localStorage.setItem('figma_chars', JSON.stringify(def));
  return def;
}

function saveChars(arr) {
  localStorage.setItem('figma_chars', JSON.stringify(arr));
}


/* ─────────────────────────────────────────────
   [VIDEOS] 视频（按角色 ID 分开存储）
───────────────────────────────────────────── */
function getVideos(charId) {
  try {
    const s = localStorage.getItem('videos_' + charId);
    if (s) return JSON.parse(s);
  } catch(e) {}
  return [];
}

function saveVideos(charId, arr) {
  localStorage.setItem('videos_' + charId, JSON.stringify(arr));
}


/* ─────────────────────────────────────────────
   [GIF] GIF 图片列表
───────────────────────────────────────────── */
function getGifItems() {
  try {
    const s = localStorage.getItem('gif_items');
    if (s) { const a = JSON.parse(s); if (a && a.length) return a; }
  } catch(e) {}
  return [];
}

function saveGifItems(arr) {
  localStorage.setItem('gif_items', JSON.stringify(arr));
}


/* ─────────────────────────────────────────────
   [ROOMS] 活跃聊天室
───────────────────────────────────────────── */
function getRooms() {
  try {
    const s = localStorage.getItem('chat_rooms');
    if (s) {
      const a = JSON.parse(s);
      if (a && a.length) {
        // 启动时重置所有房间 online 为 0（无真实用户在线）
        const fixed = a.map(r => ({ ...r, online: 0 }));
        // 写回，保持数据一致
        localStorage.setItem('chat_rooms', JSON.stringify(fixed));
        return fixed;
      }
    }
  } catch(e) {}
  // 无数据时返回空数组
  localStorage.setItem('chat_rooms', JSON.stringify(DEFAULT_ROOMS));
  return JSON.parse(JSON.stringify(DEFAULT_ROOMS));
}

function saveRooms(arr) {
  localStorage.setItem('chat_rooms', JSON.stringify(arr));
}


/* ─────────────────────────────────────────────
   [CLOSED_ROOMS] 已关闭聊天室
   结构同 room，额外字段：closedAt（关闭时间字符串）
───────────────────────────────────────────── */
function getClosedRooms() {
  try {
    const s = localStorage.getItem('closed_rooms');
    if (s) return JSON.parse(s);
  } catch(e) {}
  return [];
}

function saveClosedRooms(arr) {
  localStorage.setItem('closed_rooms', JSON.stringify(arr));
}


/* ─────────────────────────────────────────────
   [STATS] 运营日统计
───────────────────────────────────────────── */
function getDailyStats() {
  try {
    const s = localStorage.getItem('daily_stats');
    if (s) return JSON.parse(s);
  } catch(e) {}
  return [];
}

function saveDailyStats(arr) {
  localStorage.setItem('daily_stats', JSON.stringify(arr));
}


/* ─────────────────────────────────────────────
   [USERS] 用户列表（后台查看用）
───────────────────────────────────────────── */
function getUsers() {
  try {
    const s = localStorage.getItem('site_users');
    if (s) return JSON.parse(s);
  } catch(e) {}
  return [];
}

function saveUsers(arr) {
  localStorage.setItem('site_users', JSON.stringify(arr));
}


/* ─────────────────────────────────────────────
   [ME] 当前用户 UID + 注册
───────────────────────────────────────────── */
function getMyUid() {
  let uid = localStorage.getItem('my_uid');
  if (!uid) {
    uid = 'u' + Date.now();
    localStorage.setItem('my_uid', uid);
  }
  return uid;
}

function registerCurrentUser() {
  const uid      = getMyUid();
  const name     = localStorage.getItem('my_name') || '游客' + uid.slice(-4);
  const followed = loadChars().filter(c => c.followed).length;
  const users    = getUsers();
  const existing = users.find(u => u.uid === uid);
  const info     = {
    uid,
    name,
    ip         : '127.0.0.1',
    registeredAt: existing ? (existing.registeredAt || new Date().toLocaleString('zh-CN')) : new Date().toLocaleString('zh-CN'),
    lastSeen   : new Date().toLocaleString('zh-CN'),
    followed,
    mute       : existing ? (existing.mute || null) : null  // null 表示未禁言
  };
  const idx = users.findIndex(u => u.uid === uid);
  if (idx >= 0) users[idx] = info; else users.push(info);
  saveUsers(users);
}

/* ─────────────────────────────────────────────
   [MUTE] 禁言管理
───────────────────────────────────────────── */

/**
 * 设置禁言
 * @param {string} uid
 * @param {number|null} durationMs — null 表示永久，0 表示解除
 */
function muteUser(uid, durationMs) {
  const users = getUsers();
  const idx   = users.findIndex(u => u.uid === uid);
  if (idx < 0) return;
  if (durationMs === 0) {
    users[idx].mute = null;
  } else if (durationMs === null) {
    users[idx].mute = { until: null, permanent: true };
  } else {
    users[idx].mute = { until: Date.now() + durationMs, permanent: false };
  }
  saveUsers(users);
}

/** 检查当前用户是否被禁言，返回 true 表示禁言中 */
function isMyMuted() {
  const uid   = getMyUid();
  const users = getUsers();
  const user  = users.find(u => u.uid === uid);
  if (!user || !user.mute) return false;
  if (user.mute.permanent) return true;
  if (user.mute.until && Date.now() < user.mute.until) return true;
  // 禁言已过期，自动解除
  user.mute = null;
  saveUsers(users);
  return false;
}

/** 格式化禁言剩余时间 */
function muteLabel(mute) {
  if (!mute) return '';
  if (mute.permanent) return '永久禁言';
  const remain = mute.until - Date.now();
  if (remain <= 0) return '已过期';
  const h = Math.floor(remain / 3600000);
  const m = Math.floor((remain % 3600000) / 60000);
  return h > 0 ? `禁言中 ${h}h${m}m` : `禁言中 ${m}min`;
}
