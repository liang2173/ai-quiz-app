// ──────────────────────────────────────
// 13b. FAVORITES（练习组收藏夹）
// 收藏夹挂在项目上：project.favoriteFolders = [{ id, name, items: [{ kpId, qId }], createdAt }]
// 只收练习组里的题；刷题页的错题本（kp.inWrongBook）是另一套，互不相干。
// ──────────────────────────────────────
const FAV_DEFAULT_NAME = '我的收藏';

function favFolders(p) {
  if (!p) return [];
  if (!Array.isArray(p.favoriteFolders)) p.favoriteFolders = [];
  return p.favoriteFolders;
}

function favUniqueName(p, base, skipId) {
  const clean = String(base || '').trim().slice(0, 30) || FAV_DEFAULT_NAME;
  const names = new Set(favFolders(p).filter(f => f && f.id !== skipId).map(f => f.name));
  if (!names.has(clean)) return clean;
  let n = 2;
  let cand = clean + ' (' + n + ')';
  while (names.has(cand)) { n++; cand = clean + ' (' + n + ')'; }
  return cand;
}

function favCreateFolder(p, name) {
  const f = { id: uid(), name: favUniqueName(p, name), items: [], createdAt: Date.now() };
  favFolders(p).push(f);
  return f;
}

function favRenameFolder(p, id, name) {
  const f = favFolders(p).find(x => x && x.id === id);
  if (!f) return false;
  const clean = String(name || '').trim().slice(0, 30);
  if (!clean) return false;
  f.name = favUniqueName(p, clean, id);
  return true;
}

function favRemoveFolder(p, id) {
  const list = favFolders(p);
  const i = list.findIndex(x => x && x.id === id);
  if (i < 0) return false;
  list.splice(i, 1);
  return true;
}

function favHasItem(folder, kpId, qId) {
  return !!(folder && Array.isArray(folder.items) && folder.items.some(it => it && it.kpId === kpId && it.qId === qId));
}

// 往夹里加/移出一道题；返回是否真的变了
function favSetItem(p, folderId, kpId, qId, on) {
  const f = favFolders(p).find(x => x && x.id === folderId);
  if (!f || !kpId || !qId) return false;
  if (!Array.isArray(f.items)) f.items = [];
  const i = f.items.findIndex(it => it && it.kpId === kpId && it.qId === qId);
  if (on) {
    if (i >= 0) return false;
    f.items.push({ kpId, qId });
    return true;
  }
  if (i < 0) return false;
  f.items.splice(i, 1);
  return true;
}

function favQuestionFolders(p, kpId, qId) {
  return favFolders(p).filter(f => favHasItem(f, kpId, qId));
}

function favIsQuestion(p, kpId, qId) {
  return favQuestionFolders(p, kpId, qId).length > 0;
}

// 删除练习组时，把各夹里属于这组的引用一并清掉
function favRemoveKpRefs(p, kpId) {
  let removed = 0;
  favFolders(p).forEach(f => {
    if (!f || !Array.isArray(f.items)) return;
    const before = f.items.length;
    f.items = f.items.filter(it => !(it && it.kpId === kpId));
    const diff = before - f.items.length;
    if (diff > 0) {
      removed += diff;
      if (typeof favDropFolderSession === 'function') favDropFolderSession(f.id);   // 这个夹的旧存档里可能还有这组的题，一并作废
    }
  });
  return removed;
}

// 把夹里的引用还原成活的题目；找不到的（删组、重新导入换了 id）自动跳过
function favResolveItems(p, folder) {
  const out = [];
  if (!p || !folder || !Array.isArray(folder.items)) return out;
  const kpById = new Map((p.kps || []).map(k => [k && k.id, k]));
  const seen = new Set();
  folder.items.forEach(it => {
    if (!it || !it.kpId || !it.qId) return;
    const key = it.kpId + '|' + it.qId;
    if (seen.has(key)) return;
    const kp = kpById.get(it.kpId);
    if (!kp || !kp.questions) return;
    let hit = null;
    ['choice', 'fill_blank', 'short_answer'].forEach(t => {
      if (hit) return;
      const q = (kp.questions[t] || []).find(x => x && x.id === it.qId);
      if (q) hit = { kpId: kp.id, kp, type: t, q };
    });
    if (!hit) return;
    seen.add(key);
    out.push(hit);
  });
  return out;
}

// 和练习组同一口径：已作答＝做过至少一遍，已掌握＝最近一次全对
function favFolderStats(p, folder) {
  const resolved = favResolveItems(p, folder);
  const pending = resolved.filter(x => x.q.needsAnswer).length;
  const answerable = resolved.filter(x => !x.q.needsAnswer);
  const wrong = answerable.filter(x => x.q.lastWrong).length;
  const partial = answerable.filter(x => !x.q.lastWrong && x.q.lastPartial).length;
  const seen = answerable.filter(x => (x.q.tries || 0) > 0).length;
  const mastered = answerable.filter(x => (x.q.tries || 0) > 0 && !x.q.lastWrong && !x.q.lastPartial).length;
  return { total: resolved.length, pending, wrong, partial, seen, mastered, untried: answerable.length - seen };
}

function favFolderProgressText(p, folder) {
  const s = favFolderStats(p, folder);
  const total = Math.max(0, s.total - s.pending);
  return `已作答 ${s.seen}/${total}（完成首轮） · 已掌握 ${s.mastered}/${total}（全对达标）`;
}

function favSourceKey(folderId) { return 'fav:' + folderId; }

// 合并导入：把来源项目的收藏夹按夹名并入目标项目，只收 refMap 里能对上的题（引用换过 id 也能接上）
function favMergeFromProject(target, srcProject, refMap) {
  if (!srcProject || !Array.isArray(srcProject.favoriteFolders)) return 0;
  let added = 0;
  srcProject.favoriteFolders.forEach(sf => {
    if (!sf || !Array.isArray(sf.items)) return;
    let tf = favFolders(target).find(f => f.name === sf.name);
    if (!tf) tf = favCreateFolder(target, sf.name);
    sf.items.forEach(it => {
      if (!it || !it.kpId || !it.qId) return;
      const m = refMap && refMap[it.kpId + '|' + it.qId];
      if (!m || !m.kpId || !m.qId) return;
      if (favSetItem(target, tf.id, m.kpId, m.qId, true)) added++;
    });
  });
  return added;
}

// 夹里的题变了 → 该夹没练完的存档作废，下次按新的夹内容重排
function favDropFolderSession(folderId) {
  if (typeof drillDropProgress === 'function') drillDropProgress(favSourceKey(folderId));
}

// ── 题头的收藏星标（只在练习组做题页出现） ──
function favDrillButtonHtml(kpId, qId) {
  const inFav = favIsQuestion(proj(), kpId, qId);
  return `<button class="btn btn-sm btn-ghost drill-fav-btn${inFav ? ' fav-on' : ''}" id="drillFavBtn" data-fav-kp="${escapeHtml(kpId)}" data-fav-q="${escapeHtml(qId)}" onclick="openFavPanel(${jsStr(kpId)}, ${jsStr(qId)})" title="${inFav ? '已收藏，点击管理收藏夹' : '收藏到收藏夹'}">${inFav ? '★ 已收藏' : '☆ 收藏'}</button>`;
}

function favRefreshCurrentButton() {
  const btn = document.getElementById('drillFavBtn');
  if (!btn) return;
  const kpId = btn.getAttribute('data-fav-kp');
  const qId = btn.getAttribute('data-fav-q');
  if (!kpId || !qId) return;
  const inFav = favIsQuestion(proj(), kpId, qId);
  btn.classList.toggle('fav-on', inFav);
  btn.textContent = inFav ? '★ 已收藏' : '☆ 收藏';
  btn.title = inFav ? '已收藏，点击管理收藏夹' : '收藏到收藏夹';
}

// ── 选夹面板 ──
function favPickListHtml(p, kpId, qId) {
  const folders = favFolders(p);
  if (!folders.length) return '<p style="font-size:.82rem;color:var(--text-muted);margin:0;">还没有收藏夹，先在下面新建一个。</p>';
  return folders.map(f => {
    const has = favHasItem(f, kpId, qId);
    const n = favResolveItems(p, f).length;
    return `<label class="paper-scope-row fav-pick-row">
      <input type="checkbox" ${has ? 'checked' : ''} onchange="favPanelToggle(this.checked, ${jsStr(kpId)}, ${jsStr(qId)}, ${jsStr(f.id)})">
      <span class="paper-scope-name">📁 ${escapeHtml(f.name)}</span>
      <span class="paper-scope-meta">${n} 题</span>
    </label>`;
  }).join('');
}

function openFavPanel(kpId, qId) {
  if (!kpId || !qId) return;
  const p = proj();
  if (!favFolders(p).length) { favCreateFolder(p, FAV_DEFAULT_NAME); saveData(data); }
  const old = document.getElementById('favOverlay');
  if (old) old.remove();
  const overlay = document.createElement('div');
  overlay.className = 'qv-overlay';
  overlay.id = 'favOverlay';
  overlay.innerHTML = `<div class="qv-card fav-card">
    <h3 style="margin-bottom:6px;">📁 收藏到…</h3>
    <p class="paper-note" style="margin-bottom:10px;">点一下勾选就收藏，可同时放进多个夹；再点一下取消。</p>
    <div id="favPickList">${favPickListHtml(p, kpId, qId)}</div>
    <div class="paper-inline" style="margin-top:12px;">
      <input type="text" id="favNewName" maxlength="30" placeholder="新收藏夹名字，比如：人名" style="flex:1;min-width:160px;" onkeydown="if(event.key==='Enter'){event.preventDefault();favPanelCreate(${jsStr(kpId)}, ${jsStr(qId)});}">
      <button class="btn btn-sm" onclick="favPanelCreate(${jsStr(kpId)}, ${jsStr(qId)})">＋ 新建并收藏</button>
    </div>
    <div class="btn-row" style="justify-content:flex-end;margin-top:12px;">
      <button class="btn btn-primary" onclick="favClosePanel()">完成</button>
    </div>
  </div>`;
  document.body.appendChild(overlay);
  overlay.onclick = e => { if (e.target === overlay) favClosePanel(); };
}

function favClosePanel() {
  const el = document.getElementById('favOverlay');
  if (el) el.remove();
  favRefreshCurrentButton();
  if (typeof renderFavList === 'function') renderFavList();
}

function favPanelToggle(on, kpId, qId, folderId) {
  const p = proj();
  if (!favSetItem(p, folderId, kpId, qId, on)) return;
  favDropFolderSession(folderId);
  saveData(data);
  favRefreshCurrentButton();
}

function favPanelCreate(kpId, qId) {
  const input = document.getElementById('favNewName');
  const clean = String((input && input.value) || '').trim();
  if (!clean) { toast('先给新收藏夹起个名字', 'error'); return; }
  const p = proj();
  const f = favCreateFolder(p, clean);
  favSetItem(p, f.id, kpId, qId, true);
  favDropFolderSession(f.id);
  saveData(data);
  if (input) input.value = '';
  const box = document.getElementById('favPickList');
  if (box) box.innerHTML = favPickListHtml(p, kpId, qId);
  favRefreshCurrentButton();
  toast('已收藏到「' + f.name + '」', 'success');
}

// ── 练习页的收藏夹卡片 ──
function renderFavList() {
  const box = document.getElementById('favListBox');
  if (!box) return;
  const p = proj();
  const folders = favFolders(p);
  let html = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:2px 0 8px;flex-wrap:wrap;">
      <span style="font-size:.86rem;font-weight:600;color:var(--text-secondary);">📁 收藏夹</span>
      <button class="btn btn-sm btn-ghost" onclick="favCreatePrompt()" title="新建一个空的收藏夹，做题时可以往里面收题">＋ 新建收藏夹</button>
    </div>`;
  if (!folders.length) {
    html += `<p style="font-size:.8rem;color:var(--text-muted);margin:0 0 12px;line-height:1.6;">还没有收藏夹。做练习时点题头的「☆ 收藏」，就能把容易混的题收进来，在这里集中练。</p>`;
    box.innerHTML = html;
    return;
  }
  html += folders.map(f => {
    const s = favFolderStats(p, f);
    const ans = Math.max(0, s.total - s.pending);
    const badges = [
      `${s.total} 题`,
      `已作答 ${s.seen}/${ans}（完成首轮）`,
      `已掌握 ${s.mastered}/${ans}（全对达标）`,
      s.wrong ? `<span style="color:var(--danger);">错题 ${s.wrong}</span>` : '',
      s.partial ? `<span style="color:var(--warning);">部分对 ${s.partial}</span>` : '',
      s.pending ? `<span class="ex-badge pending">待补答案 ${s.pending}</span>` : ''
    ].filter(Boolean).join(' · ');
    return `<div class="drill-item fav-item">
      <div class="drill-info">
        <div class="drill-title">📁 ${escapeHtml(f.name)}</div>
        <div class="drill-meta">${badges}</div>
      </div>
      <div class="drill-btns">
        <button class="btn btn-sm btn-primary" onclick="startFolderDrill(${jsStr(f.id)},'seq')" title="只练这个收藏夹里的题">▶ 练这个夹</button>
        <button class="btn btn-sm btn-ghost" onclick="startFolderDrill(${jsStr(f.id)},'random')" title="打乱顺序练这个夹">🔀 乱序</button>
        ${s.wrong ? `<button class="btn btn-sm btn-ghost" onclick="startFolderDrill(${jsStr(f.id)},'wrong')" title="只练夹里做错过的题">🔁 只练错题</button>` : ''}
        <button class="btn btn-sm btn-ghost" onclick="viewFavFolder(${jsStr(f.id)})" title="查看夹内题目和答案，也可以移出">查看题目</button>
        <button class="btn btn-sm btn-ghost" onclick="favRenamePrompt(${jsStr(f.id)})" title="重命名收藏夹">✎ 改名</button>
        <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="favDeleteFolder(${jsStr(f.id)})" title="只删收藏夹，不会删题库里的题">🗑</button>
      </div>
    </div>`;
  }).join('');
  box.innerHTML = html;
}

function favCreatePrompt() {
  const name = prompt('新收藏夹的名字（比如：人名）', '');
  if (name === null) return;
  const clean = String(name).trim();
  if (!clean) { toast('收藏夹名字不能为空', 'error'); return; }
  const f = favCreateFolder(proj(), clean);
  saveData(data);
  renderFavList();
  toast('已新建收藏夹「' + f.name + '」', 'success');
}

function favRenamePrompt(id) {
  const p = proj();
  const f = favFolders(p).find(x => x && x.id === id);
  if (!f) return;
  const v = prompt('重命名收藏夹', f.name);
  if (v === null) return;
  const clean = String(v).trim();
  if (!clean) { toast('收藏夹名字不能为空', 'error'); return; }
  if (!favRenameFolder(p, id, clean)) return;
  saveData(data);
  renderFavList();
  toast('收藏夹已改名', 'info');
}

function favDeleteFolder(id) {
  const p = proj();
  const f = favFolders(p).find(x => x && x.id === id);
  if (!f) return;
  if (!confirm('删除收藏夹「' + f.name + '」？\n\n只删这个收藏夹和里面的收藏记录，题库里的题目和作答进度都不会动。')) return;
  favRemoveFolder(p, id);
  favDropFolderSession(id);
  // 正在练的正是这个夹：直接清掉本轮，不保存（否则 exitDrill 会把旧题重新写回存档）
  if (typeof drillState !== 'undefined' && drillState && drillState.folderId === id) {
    drillState = null;
    const dc = document.getElementById('drillCard');
    const dd = document.getElementById('drillDone');
    const dl = document.getElementById('drillListCard');
    if (dc) dc.style.display = 'none';
    if (dd) dd.style.display = 'none';
    if (dl) dl.style.display = '';
  }
  saveData(data);
  renderDrillList();
  toast('已删除收藏夹「' + f.name + '」', 'info');
}

// ── 查看夹内题目 ──
function favQuestionAnswerHtml(type, q) {
  if (q.needsAnswer) return '<span class="ex-badge pending">待补答案</span>';
  if (type === 'choice' && isClozeGroup(q)) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    return (q.subs || []).map((s, i) => {
      const idx = clozeSubAnswerIdx(s);
      const no = s.subNo || ('(' + (i + 1) + ')');
      return `<div style="font-size:.82rem;margin-top:2px;">${escapeHtml(no)}
        <span style="color:var(--success);">→ ${idx >= 0 ? letters[idx] + '（' + escapeHtml((s.options || [])[idx] || '') + '）' : '（未定）'}</span></div>`;
    }).join('');
  }
  if (type === 'choice' && isSharedGroup(q)) {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const opts = (q.options || []).map(normOptionText);
    const groupLine = `<div style="font-size:.82rem;margin-top:2px;color:var(--success);">整组答案：<strong>${escapeHtml(sharedAnswerString(q))}</strong></div>`;
    return groupLine + (q.subs || []).map((s, i) => {
      const idx = sharedSubAnswerIdx(q, s);
      const no = s.subNo || ('(' + (i + 1) + ')');
      return `<div style="font-size:.82rem;margin-top:2px;">${escapeHtml(no)} ${escapeHtml(s.text || '')}
        <span style="color:var(--success);">→ ${idx >= 0 ? letters[idx] + '（' + escapeHtml(opts[idx] || '') + '）' : '（未定）'}</span></div>`;
    }).join('');
  }
  if (type === 'choice') {
    if (isMultiQuestion(q)) {
      const texts = multiAnswerTexts(q);
      const letters = answerLettersOf(q, texts);
      return `<span style="color:var(--success);">✓ ${escapeHtml(letters.join('、'))}（${escapeHtml(texts.join('；'))}）</span>`;
    }
    const ans = String(q.answer || '').replace(/^[A-Za-z][\.．、\)）]\s*/, '').trim();
    return `<span style="color:var(--success);">✓ ${escapeHtml(ans)}</span>`;
  }
  if (q.parts && q.parts.length && q.partsAnswers) return subPartsAnswerHtml(q);
  return `<span style="color:var(--success);">✓ ${escapeHtml(q.answer || '')}</span>`;
}

function viewFavFolder(folderId) {
  const p = proj();
  const folder = favFolders(p).find(f => f && f.id === folderId);
  if (!folder) return;
  const old = document.getElementById('qvOverlay');
  if (old) old.remove();
  const items = favResolveItems(p, folder);
  const s = favFolderStats(p, folder);
  const ans = Math.max(0, s.total - s.pending);
  const listHtml = items.length ? items.map(it => {
    const q = it.q;
    const cls = it.type === 'choice' ? 'qv-choice' : it.type === 'fill_blank' ? 'qv-fill' : 'qv-short';
    const optHtml = it.type === 'choice' && (q.options || []).length
      ? `<div style="font-size:.82rem;color:var(--text-secondary);margin-top:4px;">${(q.options || []).map((o, i) => `${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] || ''}. ${escapeHtml(normOptionText(o))}`).join('　')}</div>`
      : '';
    return `<div class="qv-question">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">
        <div>
          <span class="qv-q-type ${cls}">${escapeHtml(questionTypeLabel(it.type, q))}${q.understandOnly ? ' (了解)' : ''}</span>
          <span style="font-size:.72rem;color:var(--text-muted);">来自 ${escapeHtml((it.kp && it.kp.content) || '练习组')}</span>
        </div>
        <button class="btn btn-sm btn-ghost" onclick="favRemoveFromFolder(${jsStr(folder.id)},${jsStr(it.kpId)},${jsStr(q.id)})" title="从收藏夹移出，不影响题库">移出</button>
      </div>
      <div class="qv-q-text">${escapeHtml(q.text || '')}</div>
      ${optHtml}
      <div class="qv-q-answer">${favQuestionAnswerHtml(it.type, q)}</div>
      ${q.explanation ? `<div style="font-size:.78rem;color:var(--text-muted);margin-top:4px;">💡 ${escapeHtml(q.explanation)}</div>` : ''}
    </div>`;
  }).join('') : '<p style="color:var(--text-muted);">这个收藏夹里的题已经不在题库里了（原练习组可能被删或重新导入过），可以删掉这个夹。</p>';

  const overlay = document.createElement('div');
  overlay.className = 'qv-overlay';
  overlay.id = 'qvOverlay';
  overlay.innerHTML = `<div class="qv-card">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
      <h3 style="margin:0;">📁 ${escapeHtml(folder.name)}</h3>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-sm btn-primary" onclick="document.getElementById('qvOverlay').remove();startFolderDrill(${jsStr(folder.id)},'seq')">▶ 练这个夹</button>
        <button class="btn btn-sm" onclick="document.getElementById('qvOverlay').remove()">✕ 关闭</button>
      </div>
    </div>
    <p style="font-size:.78rem;color:var(--text-muted);margin-bottom:12px;">收藏夹 · ${s.total} 题 · 已作答 ${s.seen}/${ans}（完成首轮） · 已掌握 ${s.mastered}/${ans}（全对达标）</p>
    ${listHtml}
  </div>`;
  document.body.appendChild(overlay);
  overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };
}

function favRemoveFromFolder(folderId, kpId, qId) {
  const p = proj();
  if (!favSetItem(p, folderId, kpId, qId, false)) return;
  favDropFolderSession(folderId);
  saveData(data);
  toast('已从收藏夹移出', 'info');
  viewFavFolder(folderId);
  renderFavList();
  favRefreshCurrentButton();
}