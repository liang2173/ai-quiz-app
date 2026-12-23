// ──────────────────────────────────────
// 4. QUIZ ENGINE
// ──────────────────────────────────────
const COOLING_SIZE = 15;
const STREAK_TO_ADVANCE = 2;
const STREAK_RETRY = 1;  // 从简答题降级后，低级别只需答对1次
const BATCH_SIZE = 10;  // 每批最多10个知识点
const RESPAWN_DAYS = 2;  // 斩杀后多少天自动复活
const FORGOT_WEIGHT = 80;  // "我忘了"的权重惩罚（vs 答错 +50）
const DEFAULT_REVIEW_DAYS = 2;  // 默认复习间隔（天），已掌握的知识点超期后自动回到简答

// 只算"有答案、能判分"的题目：导入题库时没给出答案的题先挂着，不参与刷题
// 题组式完型填空在刷题页没有作答界面（只在练习组、模拟考里支持），不进刷题池
function answerableQs(qs) {
  return (qs || []).filter(q => !q.needsAnswer && !isClozeGroup(q));
}

// 整个知识点一道能判分的题都没有 → 挂起，不进刷题、不挡批次
function isPendingKP(kp) {
  const q = kp.questions || {};
  return answerableQs(q.choice).length + answerableQs(q.fill_blank).length + answerableQs(q.short_answer).length === 0;
}

// 获取当前知识点的有效连对要求：如果曾到达简答但已降级，低级别只需1次
function getReq(kp) {
  if (kp._peakLevel === 'short_answer' && kp.currentLevel !== 'short_answer') return STREAK_RETRY;
  return STREAK_TO_ADVANCE;
}

function getLevelOrder(kp) {
  const levels = [];
  const q = kp.questions || {};
  if (answerableQs(q.choice).length > 0) levels.push('choice');
  if (answerableQs(q.fill_blank).length > 0) levels.push('fill_blank');
  // 简答题阶段：只有存在非「仅了解」的简答题时才需要
  if (answerableQs(q.short_answer).some(x => !x.understandOnly)) levels.push('short_answer');
  return levels;
}

function getNextLevel(kp) {
  const order = getLevelOrder(kp);
  const idx = order.indexOf(kp.currentLevel);
  if (idx === -1 || idx === order.length - 1) return null;
  return order[idx + 1];
}

// 当前等级已经没有可作答题目时，回到该知识点实际存在的第一级
function normalizeCurrentLevel(kp) {
  if (!kp || kp.currentLevel === 'mastered') return false;
  const order = getLevelOrder(kp);
  if (!order.length || order.includes(kp.currentLevel)) return false;
  kp.currentLevel = order[0];
  return true;
}

// 某等级在“实际有题的等级序列”里的上一级；没有上一级返回 null
function previousLevelOf(kp, level) {
  const order = getLevelOrder(kp);
  const idx = order.indexOf(level);
  return idx > 0 ? order[idx - 1] : null;
}

// 把某知识点当前等级的题分三堆：能直接选的（还差连对且不在冷却池）/ 还差连对但在冷却池 / 全部达标
function classifyLevelQuestions(qs, req, pool) {
  const fresh = [], cooling = [];
  (qs || []).forEach(q => {
    if ((q.streak || 0) >= req) return;
    if (pool && pool.includes(q.id)) cooling.push(q); else fresh.push(q);
  });
  return { fresh, cooling, done: fresh.length === 0 && cooling.length === 0 };
}

function selectNextQuestion() {
  const p = proj();
  const activeBatch = p.activeBatch || 1;
  const now = Date.now();

  // Auto-respawn: unhide KPs that have passed their respawn time
  let respawned = null;
  p.kps.forEach(kp => {
    if (kp.hidden && kp.killedAt && (now - kp.killedAt) > (kp.respawnDays || RESPAWN_DAYS) * 86400000) {
      kp.hidden = false;
      kp.killedAt = null;
      kp._justRespawned = true;
      respawned = kp;
    }
  });
  if (respawned) saveData(data);

  // Auto-review: demote mastered KPs past their review interval back to short_answer
  const baseReviewDays = p.reviewIntervalDays !== undefined ? p.reviewIntervalDays : DEFAULT_REVIEW_DAYS;
  if (baseReviewDays > 0) {
    let reviewed = false;
    p.kps.forEach(kp => {
      const interval = kp.reviewInterval || baseReviewDays;
      if (kp.currentLevel === 'mastered' && kp.masteredAt && !kp.hidden
        && (now - kp.masteredAt) > interval * 86400000) {
        // 到期复习降到该知识点实际存在的最高题型；没有可作答题目的保持已掌握
        const reviewOrder = getLevelOrder(kp);
        if (reviewOrder.length) {
          kp.currentLevel = reviewOrder[reviewOrder.length - 1];
          kp.masteredAt = null;
          kp._reviewMode = true;  // marker for UI
          kp._reviewDue = true;   // 标记这是一次到期复习，通过后延长间隔
          reviewed = true;
        }
      }
    });
    if (reviewed) saveData(data);
  }

  // Apply study mode filter（练习组 drill 不进主刷题流）
  let baseKPs = p.kps.filter(kp => !kp.hidden && !kp.drill && kp.currentLevel !== 'mastered' && !isPendingKP(kp));

  if (studyMode === 'wrongbook') {
    baseKPs = baseKPs.filter(kp => kp.inWrongBook);
    if (wrongbookSub === 'mastered') {
      baseKPs = baseKPs.filter(kp => (kp.wrongCycles || 0) > 0);
    } else {
      baseKPs = baseKPs.filter(kp => !kp.wrongCycles || kp.wrongCycles === 0);
    }
  }

  if (studyMode === 'understand') return null;

  // Batch filter (skip in wrongbook/understand mode)
  const batchFilter = (studyMode !== 'normal' || p.reviewMode) ? () => true : (kp => (kp.batch || 1) === activeBatch);
  const allAvailable = baseKPs.filter(batchFilter);

  if (allAvailable.length === 0) return null;
  const available = allAvailable;
  let levelFixed = false;
  available.forEach(kp => { if (normalizeCurrentLevel(kp)) levelFixed = true; });
  if (levelFixed) saveData(data);

  // Step 1: collect all candidates that can be picked right now
  //   当前等级的题分三种：可直接选（还差连对、不在冷却池）/ 还差连对但都在冷却池 / 已达标（连对够了）。
  //   只有"已达标"才能给空候选（交给 renderStudy 晋级）；
  //   "都在冷却池"先让给别的知识点，全批都只剩冷却题时才走 Step 2 放松冷却池，不能当成已经做完
  const candidates = [];
  const coolWait = [];
  for (const kp of available) {
    let qs = answerableQs(kp.questions[kp.currentLevel]);
    if (!qs || qs.length === 0) { candidates.push({ kp, question: null }); continue; }
    // 简答阶段跳过仅了解的题目
    if (kp.currentLevel === 'short_answer') {
      qs = qs.filter(q => !q.understandOnly);
      if (qs.length === 0) { candidates.push({ kp, question: null }); continue; }
    }
    const c = classifyLevelQuestions(qs, getReq(kp), proj().coolingPool);
    if (c.done) { candidates.push({ kp, question: null }); continue; }
    c.fresh.forEach(q => candidates.push({ kp, question: q }));
    if (!c.fresh.length) coolWait.push({ kp, cooling: c.cooling });
  }

  // Step 2: 全批都只剩冷却中的题（没有可直接选的题、也没有达标空位）→ 放松冷却池，把冷却中的题放出来
  if (candidates.length === 0 && coolWait.length > 0) {
    coolWait.forEach(item => item.cooling.forEach(q => candidates.push({ kp: item.kp, question: q })));
  }

  if (candidates.length === 0) return null;

  // Step 3: prioritize un-attempted questions (streak=0) to ensure all angles are covered
  const fresh = candidates.filter(c => c.question && (c.question.streak || 0) === 0);
  const pool = fresh.length > 0 ? fresh : candidates;

  // Step 4: boost KPs with fewer completed questions at current level to prevent skipped questions
  const poolWithBoost = pool.map(c => {
    const levelQs = answerableQs(c.kp.questions[c.kp.currentLevel]);
    const doneCount = levelQs.filter(q => (q.streak || 0) >= getReq(c.kp)).length;
    const coverageRatio = levelQs.length > 0 ? doneCount / levelQs.length : 0;
    // KPs with 0 completed questions get ~3x boost; fully done gets no boost
    const boost = 1 + (1 - coverageRatio) * 3;
    return { ...c, _effWeight: (c.kp.weight || 100) * boost };
  });

  // Weighted random using effective weight
  const totalW = poolWithBoost.reduce((s, c) => s + c._effWeight, 0);
  let r = Math.random() * totalW;
  for (const c of poolWithBoost) {
    r -= c._effWeight;
    if (r <= 0) {
      if (c.question) {
        proj().coolingPool.push(c.question.id);
        while (proj().coolingPool.length > COOLING_SIZE) proj().coolingPool.shift();
      }
      return { kp: c.kp, question: c.question };
    }
  }
  const fallback = poolWithBoost[poolWithBoost.length - 1];
  if (fallback.question) {
    proj().coolingPool.push(fallback.question.id);
    while (proj().coolingPool.length > COOLING_SIZE) proj().coolingPool.shift();
  }
  return { kp: fallback.kp, question: fallback.question };
}

// 到期复习没通过：间隔减半、难度系数下调，任何当前题型都适用
function failReviewDue(kp, project) {
  if (!kp || !kp._reviewDue) return false;
  const baseDays = Math.max(1, (project && project.reviewIntervalDays) || DEFAULT_REVIEW_DAYS);
  kp.reviewEase = Math.max(1.3, (kp.reviewEase || 1.8) - 0.2);
  kp.reviewInterval = Math.max(1, Math.round((kp.reviewInterval || baseDays) / 2));
  kp._reviewDue = false;
  kp._reviewMode = false;
  return true;
}

// tier：判分档位 'full' 全对 / 'partial' 部分对（多选漏选、共用选项题部分小题对）/ 'wrong' 全错
// 熟练度映射：全对 → 连对 +1、权重下调（少出现）；部分对 → 连对不动、权重小幅上调（比全对多出现、比全错少）；
// 全错 → 连对清零、权重大幅上调（最常出现），简答阶段还会降级
function processAnswer(isCorrect, isForgot, tier) {
  const kp = data.currentKP;
  const q = data.currentQuestion;
  if (!kp || !q) return;
  q._answered = true;   // 本次打开期间这道题已判过：切页回来不把它当成没答过再显示
  ensureToday(proj());

  const t = tier || (isCorrect ? 'full' : 'wrong');
  proj().stats.count++;
  proj().stats.attempts++;
  proj().lastActiveAt = Date.now();
  if (t === 'full') {
    proj().stats.correct++;
    q.streak = (q.streak || 0) + 1;
    kp.weight = Math.max(20, (kp.weight || 100) - 30);
    const allQs = answerableQs(kp.questions[kp.currentLevel]);
    // 简答阶段排除仅了解题目（它们不需要答对即可通过）
    const eligibleQs = kp.currentLevel === 'short_answer' ? allQs.filter(q => !q.understandOnly) : allQs;
    const allDone = eligibleQs.length > 0 && eligibleQs.every(q => (q.streak || 0) >= getReq(kp));
    if (allDone) {
      allQs.forEach(q => { q.streak = 0; });
      const nextLvl = getNextLevel(kp);
      if (nextLvl) {
        kp.currentLevel = nextLvl;
        kp._justAdvanced = true;
        // Push all new-level questions into cooling pool to avoid immediate same-KP question
        const nextQs = kp.questions[nextLvl] || [];
        nextQs.forEach(nq => {
          proj().coolingPool.push(nq.id);
          while (proj().coolingPool.length > COOLING_SIZE) proj().coolingPool.shift();
        });
        toast(`知识点晋级到${levelLabel(nextLvl)}！新的考查角度即将出现`, 'success');
      } else {
        kp.currentLevel = 'mastered';
        kp.masteredAt = Date.now();
        const baseDays = Math.max(1, proj().reviewIntervalDays || DEFAULT_REVIEW_DAYS);
        let reviewToast = '';
        if (kp._reviewDue) {
          // 到期复习通过：间隔按个人难度成长
          const ease = kp.reviewEase || 1.8;
          kp.reviewPasses = (kp.reviewPasses || 0) + 1;
          kp.reviewInterval = Math.min(60, Math.max(baseDays, Math.round((kp.reviewInterval || baseDays) * ease)));
          kp.reviewEase = Math.min(3.5, ease + 0.05);
          kp._reviewDue = false;
          kp._reviewMode = false;
          reviewToast = '✅ 复习通过，这条知识点下次隔 ' + kp.reviewInterval + ' 天再复习';
        } else {
          kp.reviewInterval = kp.reviewInterval || baseDays;
          kp.reviewEase = kp.reviewEase || 1.8;
        }
        if (kp.inWrongBook) { kp.wrongCycles = (kp.wrongCycles || 0) + 1; kp._wrongJustMastered = true; }
        toast(reviewToast || '🎉 知识点已掌握！', 'success');
      }
    }
  } else if (t === 'partial') {
    // 部分对：不算对，但也不清零——这题会多出现几次，比全错少
    proj().stats.partial = (proj().stats.partial || 0) + 1;
    q.partial = (q.partial || 0) + 1;
    kp.weight = Math.min(500, (kp.weight || 100) + 15);
    if (kp.currentLevel === 'short_answer') q.streak = 0;   // 简答阶段部分对不能算通过
  } else {
    q.streak = 0;
    let penalty = isForgot ? FORGOT_WEIGHT : 50;
    // 之前答对过又答错，说明记忆消退，额外加少量惩罚
    if (kp._wasCorrectBefore) penalty += 20;
    kp.weight = Math.min(500, (kp.weight || 100) + penalty);
    // 到期复习没通过：所有题型统一减半间隔、下调难度系数
    failReviewDue(kp, proj());
    // 简答题答错：降级回上一级有题的阶段；如果前面没有阶段，就留在当前级
    if (kp.currentLevel === 'short_answer') {
      kp._peakLevel = 'short_answer';
      const demoteTo = previousLevelOf(kp, 'short_answer');
      if (demoteTo) kp.currentLevel = demoteTo;
      // 重置所有级别的 streak
      ['choice','fill_blank','short_answer'].forEach(lvl => {
        (kp.questions[lvl] || []).forEach(qq => { qq.streak = 0; });
      });
      toast(demoteTo
        ? `📄 简答题答错，回到${levelLabel(demoteTo)}重新巩固。已掌握的题目只需答对 1 次即可通过。`
        : '📄 简答题答错，再巩固一遍这道题。', 'warning');
    }
  }
  kp._wasCorrectBefore = kp._wasCorrectBefore || (t === 'full');
  saveData(data);
  refreshQuestionStats();
}

function killKP(kpId) {
  const kp = proj().kps.find(k => k.id === kpId);
  if (!kp || kp.hidden) return;
  kp.hidden = true;
  kp.killedAt = Date.now();
  kp.respawnDays = RESPAWN_DAYS;
  proj().lastKilled = kpId;
  saveData(data);
  showUndoBar();
}

function unkillKP(kpId) {
  const kp = proj().kps.find(k => k.id === kpId);
  if (!kp || !kp.hidden) return;
  kp.hidden = false;
  kp.killedAt = null;
  saveData(data);
  renderBank();
  toast('已恢复知识点', 'info');
}

function undoKill() {
  if (!proj().lastKilled) return false;
  const kp = proj().kps.find(k => k.id === proj().lastKilled);
  if (!kp || !kp.hidden) return false;
  if (Date.now() - kp.killedAt > 15000) { toast('撤销时间已过（15秒）', 'error'); return false; }
  kp.hidden = false;
  kp.killedAt = null;
  proj().lastKilled = null;
  saveData(data);
  hideUndoBar();
  renderBank();
  toast('已撤销斩杀', 'info');
  return true;
}

function levelLabel(lvl) {
  const m = { choice: '选择题', fill_blank: '填空题', short_answer: '简答题', mastered: '已掌握' };
  return m[lvl] || lvl;
}

function questionTypeLabel(type, q) {
  if (type === 'choice' && q && q.judge) return '判断题';
  if (type === 'choice' && isClozeGroup(q)) return '完型填空（每空一组选项）';
  if (type === 'choice' && isSharedGroup(q)) return '共用选项题';
  if (type === 'choice' && q && isMultiQuestion(q)) return '多选题';
  if (type === 'short_answer' && q && q.originType) return q.originType;
  const m = { choice: '单选题', fill_blank: '填空题', short_answer: '简答题' };
  return m[type] || type;
}

function badgeClass(type, q) {
  if (type === 'choice' && q && q.judge) return 'badge-judge';
  if (type === 'choice' && isClozeGroup(q)) return 'badge-cloze';
  if (type === 'choice' && isSharedGroup(q)) return 'badge-shared';
  if (type === 'choice' && q && isMultiQuestion(q)) return 'badge-multi';
  const m = { choice: 'badge-choice', fill_blank: 'badge-fill', short_answer: 'badge-short' };
  return m[type] || '';
}

// 熟练度标签：将内部权重转为用户可读的标签
function weightLabel(kp) {
  const w = kp.weight || 100;
  if (w <= 80)  return { text: '熟练', cls: 'prof-mastered', emoji: '🟢' };
  if (w <= 150) return { text: '正常', cls: 'prof-normal',  emoji: '⚪' };
  if (w <= 250) return { text: '薄弱', cls: 'prof-weak',   emoji: '🟠' };
  return                 { text: '高危', cls: 'prof-danger', emoji: '🔴' };
}
function weightSpan(kp, showLabel) {
  const w = weightLabel(kp);
  const label = showLabel ? ` 熟练度：${w.text}` : '';
  return `<span class="${w.cls}">${w.emoji}${label}</span>`;
}

// CSS class for proficiency labels
const PROF_CSS = `
.prof-mastered { color: #065f46; background: #d1fae5; padding: 1px 8px; border-radius: 10px; font-size: .72rem; font-weight: 600; }
.prof-normal  { color: #6b7280; background: #f3f4f6; padding: 1px 8px; border-radius: 10px; font-size: .72rem; font-weight: 600; }
.prof-weak    { color: #92400e; background: #fef3c7; padding: 1px 8px; border-radius: 10px; font-size: .72rem; font-weight: 600; }
.prof-danger  { color: #991b1b; background: #fee2e2; padding: 1px 8px; border-radius: 10px; font-size: .72rem; font-weight: 600; }
/* 多选题 / 判断题徽章 + 多选按钮选中态 */
.badge-multi { background: #ede9fe; color: #5b21b6; border: 1px solid #ddd6fe; }
.badge-judge { background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; }
.badge-shared { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
.badge-cloze { background: #e0f2fe; color: #075985; border: 1px solid #7dd3fc; }
.option-btn.multi-opt { position: relative; }
.option-btn.multi-opt.selected:not(.correct):not(.wrong) { border-color: var(--primary); background: var(--primary-light, #eef2ff); box-shadow: 0 0 0 2px rgba(79,70,229,.18); }
.option-btn.multi-opt.selected:not(.correct):not(.wrong) .opt-letter { background: var(--primary); color: #fff; }
.option-btn.missed { border-color: var(--warning, #f59e0b); box-shadow: 0 0 0 2px rgba(245,158,11,.25); }
.multi-hint { font-size: .78rem; color: var(--text-muted); margin: 2px 0 8px; }
.shared-note { display:inline-block; font-size:.72rem; color:#92400e; background:#fef3c7; border:1px solid #fcd34d; border-radius:10px; padding:1px 8px; margin-bottom:6px; }
/* 共用选项题：一份共用选项 + 每小题一行选择 */
.shared-opts { background: var(--bg-secondary, #f8fafc); border: 1px solid var(--border); border-radius: var(--radius-sm, 8px); padding: 8px 10px; margin-bottom: 10px; font-size: .85rem; line-height: 1.7; }
.shared-opts .shared-opt-line { display: flex; gap: 6px; }
.shared-opts .shared-opt-letter { flex: 0 0 22px; font-weight: 700; color: var(--text-secondary); }
.shared-sub { border-top: 1px dashed var(--border); padding: 8px 0; }
.shared-sub-text { font-size: .9rem; line-height: 1.6; margin-bottom: 6px; }
.shared-sub-btns { display: flex; gap: 6px; flex-wrap: wrap; }
.shared-sub-btns .option-btn { padding: 5px 12px; min-width: 44px; font-size: .85rem; }
.shared-sub-btns .option-btn.selected:not(.correct):not(.wrong) { border-color: var(--primary); background: var(--primary-light, #eef2ff); box-shadow: 0 0 0 2px rgba(79,70,229,.18); }
.shared-sub-btns .option-btn.selected:not(.correct):not(.wrong) .opt-letter { background: var(--primary); color: #fff; }
/* 题组式完型填空：每空一组选项，按钮上带选项原文，自适应列数且等宽 */
.cloze-sub .shared-sub-text { font-weight: 600; }
.cloze-opts { display: grid !important; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 6px; }
.cloze-opts .option-btn { width: 100%; min-width: 0; text-align: left; gap: 6px; }
.cloze-opts .option-btn .opt-letter { flex: 0 0 auto; }
.shared-sub-result { font-size: .82rem; margin-top: 4px; }
.shared-sub-result.ok { color: var(--success, #059669); }
.shared-sub-result.bad { color: var(--danger, #dc2626); }
.feedback.partial { background: #fffbeb; color: #92400e; border: 1px solid #fcd34d; }
.tier-note { font-size: .8rem; margin-top: 6px; opacity: .9; }
`;
// Inject proficiency CSS
(function() { const s = document.createElement('style'); s.textContent = PROF_CSS; document.head.appendChild(s); })();
