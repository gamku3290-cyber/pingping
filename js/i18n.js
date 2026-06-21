/* =============================================================
   i18n.js — 多语言支持
   ─────────────────────────────────────────────────────────────
   [LANGS]   语言包定义（zh / en）
   [CORE]    getLang / setLang / t() / applyLang
   ============================================================= */


/* ─────────────────────────────────────────────
   [LANGS] 语言包
───────────────────────────────────────────── */
const LANGS = {
  zh: {
    /* 首页 */
    home_title    : '角色推送',
    subscribe     : '订阅',
    subscribed    : '已订阅',
    unsubscribed  : '已取消订阅',
    fans          : '粉丝',
    follow        : '关注',

    /* 导航 */
    nav_home      : '首页',
    nav_subscribed: '订阅',
    nav_gif       : 'GIF',
    nav_plaza     : '聊天室',
    nav_mine      : '我的',

    /* 订阅页 */
    page_subscribed   : '已订阅',
    empty_subscribed  : '还没有订阅的角色',
    empty_sub_tip     : '去首页订阅喜欢的角色吧',

    /* GIF 页 */
    page_gif      : 'GIF',
    empty_gif     : '暂无 GIF 内容',
    empty_gif_tip : '请在后台上传 GIF 图片',

    /* 聊天室页 */
    page_plaza    : '聊天室',
    create_room   : '＋ 创建房间',
    empty_plaza   : '暂无聊天室',
    empty_plaza_tip: '点击右上角创建第一个房间',
    room_online   : '人在线',
    room_private  : '🔒 私密',
    room_public   : '🌐 公开',
    create_title  : '创建聊天室',
    room_name_lbl : '房间名称 *',
    room_name_ph  : '给房间起个名字',
    room_type_lbl : '房间类型',
    room_pwd_lbl  : '房间密码 *',
    room_pwd_ph   : '设置进入密码',
    btn_create    : '创建房间',
    enter_pwd_title: '🔒 私密房间',
    enter_pwd_lbl : '请输入房间密码',
    enter_pwd_ph  : '输入密码',
    btn_enter     : '进入房间',
    chat_ph       : '说点什么...',
    btn_send      : '发送',
    pwd_wrong     : '密码错误',
    room_closed   : '该聊天室已关闭',

    /* 我的页 */
    page_mine     : '我的',
    stat_subscribed: '已订阅',
    stat_likes    : '获赞',
    stat_favs     : '收藏',
    profile_title : '基本资料',
    label_name    : '昵称',
    label_bio     : '个性签名',
    ph_name       : '设置昵称',
    ph_bio        : '介绍一下自己',
    btn_save      : '保存资料',
    settings_title: '设置',
    setting_notify: '通知设置',
    setting_privacy: '隐私设置',
    setting_clear : '清除本地数据',
    wip           : '功能开发中',
    save_ok       : '保存成功',
    name_empty    : '昵称不能为空',
    avatar_updated: '头像已更新',
    avatar_too_big: '图片不能超过 2MB',
    clear_confirm : '确定要清除所有本地数据？此操作不可撤销。',
    cleared       : '已清除',

    /* 语言选择 */
    lang_title    : '语言 / Language',
    lang_zh       : '中文',
    lang_en       : 'English',

    /* 通用 */
    toast_video_none: '暂无图片资源',
    uid_prefix    : 'UID：',
    id_prefix     : 'ID：',
  },

  en: {
    /* Home */
    home_title    : 'For You',
    subscribe     : 'Subscribe',
    subscribed    : 'Subscribed',
    unsubscribed  : 'Unsubscribed',
    fans          : 'Fans',
    follow        : 'Following',

    /* Nav */
    nav_home      : 'Home',
    nav_subscribed: 'Subscribed',
    nav_gif       : 'GIF',
    nav_plaza     : 'Chat',
    nav_mine      : 'Me',

    /* Subscribed page */
    page_subscribed   : 'Subscribed',
    empty_subscribed  : 'No subscriptions yet',
    empty_sub_tip     : 'Go subscribe to your favorite characters',

    /* GIF page */
    page_gif      : 'GIF',
    empty_gif     : 'No GIFs yet',
    empty_gif_tip : 'Upload GIFs in the admin panel',

    /* Plaza page */
    page_plaza    : 'Chat Rooms',
    create_room   : '＋ New Room',
    empty_plaza   : 'No rooms yet',
    empty_plaza_tip: 'Tap the button above to create a room',
    room_online   : 'online',
    room_private  : '🔒 Private',
    room_public   : '🌐 Public',
    create_title  : 'Create Room',
    room_name_lbl : 'Room Name *',
    room_name_ph  : 'Name your room',
    room_type_lbl : 'Room Type',
    room_pwd_lbl  : 'Password *',
    room_pwd_ph   : 'Set a password',
    btn_create    : 'Create',
    enter_pwd_title: '🔒 Private Room',
    enter_pwd_lbl : 'Enter room password',
    enter_pwd_ph  : 'Password',
    btn_enter     : 'Enter',
    chat_ph       : 'Say something...',
    btn_send      : 'Send',
    pwd_wrong     : 'Wrong password',
    room_closed   : 'This room is closed',

    /* Mine page */
    page_mine     : 'Me',
    stat_subscribed: 'Subscribed',
    stat_likes    : 'Likes',
    stat_favs     : 'Favorites',
    profile_title : 'Profile',
    label_name    : 'Nickname',
    label_bio     : 'Bio',
    ph_name       : 'Set nickname',
    ph_bio        : 'Tell us about yourself',
    btn_save      : 'Save',
    settings_title: 'Settings',
    setting_notify: 'Notifications',
    setting_privacy: 'Privacy',
    setting_clear : 'Clear Local Data',
    wip           : 'Coming soon',
    save_ok       : 'Saved',
    name_empty    : 'Nickname cannot be empty',
    avatar_updated: 'Avatar updated',
    avatar_too_big: 'Image must be under 2MB',
    clear_confirm : 'Clear all local data? This cannot be undone.',
    cleared       : 'Cleared',

    /* Language picker */
    lang_title    : '语言 / Language',
    lang_zh       : '中文',
    lang_en       : 'English',

    /* Common */
    toast_video_none: 'No image available',
    uid_prefix    : 'UID: ',
    id_prefix     : 'ID: ',
  }
};


/* ─────────────────────────────────────────────
   [CORE] 语言核心方法
───────────────────────────────────────────── */

/** 获取当前语言代码（zh / en） */
function getLang() {
  const saved = localStorage.getItem('app_lang');
  if (saved && LANGS[saved]) return saved;
  // 跟随系统语言，zh 开头的都用中文，其余用英文
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

/** 持久化语言设置 */
function setLang(code) {
  if (!LANGS[code]) return;
  localStorage.setItem('app_lang', code);
}

/** 取翻译文本，找不到时返回 key 本身 */
function t(key) {
  return (LANGS[getLang()] || LANGS.zh)[key] || key;
}

/** 应用语言到静态 DOM 节点（data-i18n 属性） */
function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const target = el.getAttribute('data-i18n-attr') || 'textContent';
    if (target === 'textContent') el.textContent = t(key);
    else if (target === 'placeholder') el.placeholder = t(key);
  });
}
