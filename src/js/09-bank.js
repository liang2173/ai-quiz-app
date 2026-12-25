// ──────────────────────────────────────
// 9. BANK VIEW
// ──────────────────────────────────────
function renderBank() {
  renderProjectList();
  updateProjectSelect();
  const list = document.getElementById('kpList');
  list.innerHTML = '';
  const active = proj().kps.filter(k => !k.hidden);
  const hidden = proj().kps.filter(k => k.hidden);
  if (active.length === 0 && hidden.length === 0) {
    list.innerHTML = '<p style="text-align:center;color:var(--text-muted);padding:24px;">暂无知识点</p>';
    return;
  }

  // Active KPs
  active.forEach(kp => {
    renderKPItem(list, kp);
  });

  // Hidden KPs (separator)
  if (hidden.length > 0) {
    const sep = document.createElement('div');
    sep.style.cssText = 'padding:12px 0;margin-top:8px;border-top:1px dashed var(--border);font-size:.8rem;color:var(--text-muted);text-align:center;';
    sep.textContent = `🔪 已斩杀 (${hidden.length}个，${RESPAWN_DAYS}天后自动复活)`;
    list.appendChild(sep);
    hidden.forEach(kp => {
      renderKPItem(list, kp);
    });
  }
}

function renderKPItem(list, kp) {
  const totalQ = (kp.questions.choice?.length || 0) + (kp.questions.fill_blank?.length || 0) + (kp.questions.short_answer?.length || 0);
  const pendingQ = ['choice', 'fill_blank', 'short_answer']
    .reduce((s, t) => s + ((kp.questions[t] || []).filter(q => q.needsAnswer).length), 0);
  const div = document.createElement('div');
  div.className = 'kp-item' + (kp.hidden ? ' killed' : '');

  // 练习组（导入题库）：不显示等级/熟练度/斩杀，显示练习进度
  if (kp.drill) {
    const s = drillGroupStats(kp);
    const answerableTotal = Math.max(0, s.total - s.pending);
    const pendingBadge = pendingQ
      ? ` · <span class="ex-badge pending">待补答案 ${pendingQ}</span>`
      : '';
    div.innerHTML = `
      <div class="kp-info" style="cursor:pointer;" onclick="viewKPQuestions(${jsStr(kp.id)})" title="点击查看这一组的全部题目">
        <div class="kp-content">${escapeHtml(kpDisplayTitle(kp))}</div>
        <div class="kp-meta">
          <span class="ex-badge ok">练习组</span> · ${totalQ} 题 · 已作答 ${s.seen}/${answerableTotal}（完成首轮） · 已掌握 ${s.mastered}/${answerableTotal}（全对达标） · ${s.rounds ? `已刷 ${s.rounds} 轮` : '还没刷过'}${s.wrong ? ` · <span style="color:var(--danger);">错题 ${s.wrong}</span>` : ''}${pendingBadge}
        </div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button class="btn btn-sm btn-primary" onclick="event.stopPropagation();startDrill(${jsStr(kp.id)},'seq')">▶ 练这组</button>
        <button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();renameDrillPrompt(${jsStr(kp.id)})" title="只改显示名称，不影响题目和进度">✎ 改名</button>
        <button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();resetDrill(${jsStr(kp.id)})">清零记录</button>
        <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="event.stopPropagation();deleteKP(${jsStr(kp.id)})" title="把这一组连同题目、进度一起删掉（不可恢复）；收藏夹里这一组的收藏也会移出，已交卷答卷仍可回看">🗑 删除</button>
      </div>
    `;
    list.appendChild(div);
    return;
  }

  const batchLabel = kp.batch ? `第${kp.batch}批 · ` : '';
  const respawnInfo = kp.hidden && kp.killedAt
    ? ` · ${Math.round((Date.now() - kp.killedAt) / 3600000)}小时前斩杀`
    : '';
  const pendingBadge = pendingQ
    ? ` · <span class="ex-badge pending">待补答案 ${pendingQ}</span>`
    : '';
  div.innerHTML = `
    <div class="kp-info" style="cursor:pointer;" onclick="viewKPQuestions(${jsStr(kp.id)})" title="点击查看知识点原文及所有题目">
      <div class="kp-content">${escapeHtml(kp.content || (Array.isArray(kp.tags) ? kp.tags.join(' · ') : '') || '(未命名)')}</div>
      <div class="kp-meta">
        <span class="level-dot ${kp.currentLevel === 'mastered' ? 'level-mastered' : kp.currentLevel === 'short_answer' ? 'level-short' : kp.currentLevel === 'fill_blank' ? 'level-fill' : 'level-choice'}"></span>
        ${batchLabel}${levelLabel(kp.currentLevel)} · ${totalQ} 题 · <span class="${weightLabel(kp).cls}">${weightLabel(kp).emoji} ${weightLabel(kp).text}</span>${respawnInfo}${pendingBadge}
        ${kp.hidden ? ' · 🔪 已斩杀' : ''}
      </div>
    </div>
    <div style="display:flex;gap:6px;flex-shrink:0;">
      ${kp.hidden ? `<button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();unkillKP(${jsStr(kp.id)})">恢复</button>` : `<button class="btn btn-sm btn-danger" onclick="event.stopPropagation();killKP(${jsStr(kp.id)}); renderBank();">斩杀</button>`}
      <button class="btn btn-sm btn-ghost" onclick="event.stopPropagation();resetKP(${jsStr(kp.id)})">重置</button>
      <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="event.stopPropagation();deleteKP(${jsStr(kp.id)})" title="把这条知识点连同题目、进度一起删掉，不可恢复">🗑 删除</button>
    </div>
  `;
  list.appendChild(div);
}

// 删除一整组（练习组或知识点）：题、进度、专属图片一起清掉，不可恢复。
// 替代入口按类型区分：知识点可用「斩杀」只停不刷；练习组没有斩杀，用「清零记录」只清进度。
function deleteKP(kpId) {
  const p = proj();
  const i = (p.kps || []).findIndex(k => k.id === kpId);
  if (i < 0) return;
  const kp = p.kps[i];
  const types = ['choice', 'fill_blank', 'short_answer'];
  const totalQ = types.reduce((s, t) => s + ((kp.questions && kp.questions[t]) || []).length, 0);
  const name = kpDisplayTitle(kp, '(未命名)');
  const examUsed = typeof examUsesKp === 'function' && examUsesKp(kpId);
  const examActive = examUsed && typeof examIsActive === 'function' && examIsActive();
  const examExtra = examActive
    ? (examState.paper
      ? '\n\n注意：当前正在进行的随机卷包含这一组的题目，删除会结束这场考试（已答内容会先保存草稿，再打开时跳过已删题）。'
      : '\n\n注意：当前正在进行的模拟考试属于这一组，删除会结束这场未交卷的考试。')
    : '';
  const altTip = kp.drill
    ? '（只想清空做题记录、留着题目，可点卡片上的「清零记录」）'
    : '（只想暂时不再刷、但留着题目，用「斩杀」）';
  const sideTip = '\n收藏夹里属于这一组的收藏也会一并移出；已交卷的答卷快照仍保留可回看。';
  if (!confirm('删除「' + name + '」？\n\n这一组 ' + totalQ + ' 题会从题库里彻底移除，做过的记录一起清掉，删了没法恢复。\n' + altTip + sideTip + examExtra)) return;

  // 图片回收：只删这组独占的；别的题、模考快照、旧卷子记录/草稿快照还在引用的图都留着
  const mine = kpImageIds(kp);
  if (mine.size) {
    const shared = retainedImageIdsExcludingKp(p, kpId);
    (data.projects || []).forEach(other => {
      if (other === p) return;
      projectRetainedImageIds(other).forEach(imgId => shared.add(imgId));
    });
    let cleaned = 0;
    mine.forEach(id => {
      if (shared.has(id)) return;
      if (imageBank[id]) { delete imageBank[id]; cleaned++; }
    });
    if (cleaned) saveImageBank();
  }

  // 进度与正在进行的练习
  drillDropProgress(kpId);
  if (typeof favRemoveKpRefs === 'function') favRemoveKpRefs(p, kpId);
  if (typeof drillState !== 'undefined' && drillState && typeof drillActiveUsesKp === 'function' && drillActiveUsesKp(kpId)) {
    drillState = null;
    document.getElementById('drillCard').style.display = 'none';
    document.getElementById('drillDone').style.display = 'none';
    document.getElementById('drillListCard').style.display = '';
  }

  (p.kps || []).splice(i, 1);
  if (typeof examState !== 'undefined' && examState && typeof examUsesKp === 'function' && examUsesKp(kpId)) {
    const st = examState;
    // 已交卷的随机卷结果页用内存里的题目快照渲染、不依赖题库，留着给用户继续看解析；其余安全收尾
    const keepSubmittedPaperResult = !!st.paper && (st.submitted || !!st.result);
    if (!keepSubmittedPaperResult) {
      if (!st.submitted && st.paper && typeof examStashActivePaper === 'function') {
        examStashActivePaper();   // 先把已答内容写进草稿，草稿里已删的题在恢复时会自动跳过
      }
      if (st.timer) clearInterval(st.timer);
      examState = null;
      const ec = document.getElementById('examCard');
      const er = document.getElementById('examResult');
      if (ec) ec.style.display = 'none';
      if (er) er.style.display = 'none';
      document.getElementById('drillListCard').style.display = '';
    }
  }
  data.currentKP = null;
  data.currentQuestion = null;
  saveData(data);
  renderBank();
  renderDrillList();
  renderStudy();
  updateTopBar();
  toast('已删除「' + name + '」', 'success');
}

function resetKP(kpId) {
  const kp = proj().kps.find(k => k.id === kpId);
  if (!kp) return;
  const name = kpDisplayTitle(kp, '(未命名)');
  if (!confirm('重置「' + name + '」？\n\n会退回起始题型（第一个有题的等级），清掉连对次数、错题本标记、已斩杀状态和熟练度；题目不会删除，但当前刷题进度会归零。')) return;
  kp.currentLevel = getLevelOrder(kp)[0] || 'choice';
  kp.weight = 100;
  kp.hidden = false;
  kp.killedAt = null;
  kp._wasCorrectBefore = false;
  kp._peakLevel = null;
  kp.inWrongBook = false;
  kp.wrongCycles = 0;
  // Reset all question streaks and understandOnly flags
  ['choice', 'fill_blank', 'short_answer'].forEach(t => {
    (kp.questions[t] || []).forEach(q => { q.streak = 0; q.understandOnly = false; });
  });
  saveData(data);
  renderBank();
  renderStudy();
  toast('知识点已重置', 'info');
}

// ──────────────────────────────────────
