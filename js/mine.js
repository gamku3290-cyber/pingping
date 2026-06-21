/* =============================================================
   mine.js — 我的页：个人信息展示 / 编辑 / 头像上传
   ─────────────────────────────────────────────────────────────
   [RENDER]  renderMinePage — 渲染整页
   [SAVE]    saveMineProfile — 保存昵称 / 签名
   [AVATAR]  uploadAvatar — 本地图片转 base64 存储
   [STATS]   getLikeCount / getFavCount — 获赞 / 收藏统计
   [CLEAR]   clearAllData — 清除全部本地数据
   ============================================================= */


/* ─────────────────────────────────────────────
   [STATS] 获赞 / 收藏计数（存 localStorage）
───────────────────────────────────────────── */
function getLikeCount() {
  return parseInt(localStorage.getItem('my_likes') || '0', 10);
}
function getFavCount() {
  return parseInt(localStorage.getItem('my_favs') || '0', 10);
}


/* ─────────────────────────────────────────────
   [RENDER] 渲染我的页
───────────────────────────────────────────── */
function renderMinePage() {
  const uid    = getMyUid();
  const name   = localStorage.getItem('my_name')   || '游客' + uid.slice(-4);
  const bio    = localStorage.getItem('my_bio')    || '';
  const avatar = localStorage.getItem('my_avatar') || '';
  const followedCount = loadChars().filter(c => c.followed).length;

  // 头像：有图用 img，无图显示首字母
  const avatarEl = avatar
    ? `<img src="${escHtml(avatar)}" alt="">`
    : `<span style="font-size:28px;color:#fff;font-weight:700;line-height:1">${escHtml(name.charAt(0).toUpperCase())}</span>`;

  document.getElementById('mineWrap').innerHTML = `
    <div class="mine-content">

      <!-- 头像区 -->
      <div class="mine-avatar-section">
        <div class="mine-avatar-wrap" onclick="document.getElementById('avatarInput').click()">
          ${avatarEl}
          <div class="mine-avatar-edit">📷</div>
        </div>
        <div class="mine-username" id="displayName">${escHtml(name)}</div>
        <div class="mine-uid">UID：${escHtml(uid)}</div>
        <input type="file" id="avatarInput" accept="image/*" style="display:none" onchange="uploadAvatar(this)">
      </div>

      <!-- 统计行 -->
      <div class="mine-stats-row">
        <div class="mine-stat">
          <div class="mine-stat-val">${followedCount}</div>
          <div class="mine-stat-lbl">已关注</div>
        </div>
        <div class="mine-stat">
          <div class="mine-stat-val">${getLikeCount()}</div>
          <div class="mine-stat-lbl">获赞</div>
        </div>
        <div class="mine-stat">
          <div class="mine-stat-val">${getFavCount()}</div>
          <div class="mine-stat-lbl">收藏</div>
        </div>
      </div>

      <!-- 基本资料 -->
      <div class="mine-card">
        <div class="mine-card-title">基本资料</div>
        <div class="mine-row">
          <div class="mine-row-label"><span class="icon">👤</span> 昵称</div>
          <div class="mine-row-value">
            <input type="text" id="nameInput" value="${escHtml(name)}" placeholder="设置昵称" maxlength="16">
          </div>
        </div>
        <div class="mine-row">
          <div class="mine-row-label"><span class="icon">✏️</span> 个性签名</div>
          <div class="mine-row-value">
            <input type="text" id="bioInput" value="${escHtml(bio)}" placeholder="介绍一下自己" maxlength="50">
          </div>
        </div>
        <div class="mine-row" style="cursor:default;">
          <button class="mine-save-btn" onclick="saveMineProfile()">保存资料</button>
        </div>
      </div>

      <!-- 设置 -->
      <div class="mine-card">
        <div class="mine-card-title">设置</div>
        <div class="mine-row" onclick="showToast('功能开发中')">
          <div class="mine-row-label"><span class="icon">🔔</span> 通知设置</div>
          <div class="mine-row-value"><span class="mine-arrow">›</span></div>
        </div>
        <div class="mine-row" onclick="showToast('功能开发中')">
          <div class="mine-row-label"><span class="icon">🔒</span> 隐私设置</div>
          <div class="mine-row-value"><span class="mine-arrow">›</span></div>
        </div>
        <div class="mine-row" onclick="clearAllData()">
          <div class="mine-row-label" style="color:#FF476B"><span class="icon">🗑️</span> 清除本地数据</div>
          <div class="mine-row-value"><span class="mine-arrow">›</span></div>
        </div>
      </div>

    </div>
  `;
}


/* ─────────────────────────────────────────────
   [SAVE] 保存昵称 / 签名
───────────────────────────────────────────── */
function saveMineProfile() {
  const name = document.getElementById('nameInput').value.trim();
  const bio  = document.getElementById('bioInput').value.trim();
  if (!name) { showToast('昵称不能为空'); return; }
  localStorage.setItem('my_name', name);
  localStorage.setItem('my_bio',  bio);
  const el = document.getElementById('displayName');
  if (el) el.textContent = name;
  registerCurrentUser();
  showToast('保存成功');
}


/* ─────────────────────────────────────────────
   [AVATAR] 上传头像（本地 → base64）
───────────────────────────────────────────── */
function uploadAvatar(input) {
  const file = input.files[0];
  if (!file) return;
  // 限制大小：2MB
  if (file.size > 2 * 1024 * 1024) {
    showToast('图片不能超过 2MB');
    return;
  }
  const reader = new FileReader();
  reader.onload = e => {
    localStorage.setItem('my_avatar', e.target.result);
    renderMinePage();
    registerCurrentUser();
    showToast('头像已更新');
  };
  reader.readAsDataURL(file);
}


/* ─────────────────────────────────────────────
   [CLEAR] 清除全部本地数据
───────────────────────────────────────────── */
function clearAllData() {
  if (!confirm('确定要清除所有本地数据？此操作不可撤销。')) return;
  localStorage.clear();
  showToast('已清除');
  setTimeout(() => location.reload(), 800);
}
