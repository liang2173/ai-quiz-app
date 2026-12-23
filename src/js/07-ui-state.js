// 7. UI STATE
// ──────────────────────────────────────
data.currentKP = null;
data.currentQuestion = null;

function getMasteredCount() {
  const p = proj();
  // 练习组（drill）没有"掌握"这一说，不计入；待补答案挂起的不算已掌握
  return p.kps.filter(kp => !kp.hidden && !kp.drill && !isPendingKP(kp) && kp.currentLevel === 'mastered').length;
}

function getTotalActive() {
  // 练习组（drill）不算进"待掌握知识点"，它们在「练习」页单独刷
  return proj().kps.filter(kp => !kp.hidden && !kp.drill && !isPendingKP(kp)).length;
}

// 顶栏进度区的显示口径（纯函数，方便回归测试）
// 只在「刷题」页、且项目里真有刷题知识点（非练习组、未隐藏、非待补答案挂起）时显示；
// 练习组的进度在练习页每组的「已作答 / 已掌握」里看，不进顶栏。
// 单批次：进度条上的 x/y 就是全项目总进度，下面只留上次日期，不再重复写一遍；
// 多批次：进度条是当前批次，下面补「总进度 x/y」。分母为 0 时整块隐藏，不显示 0/0。
function topBarProgressModel(p, activeTab) {
  const onStudy = !activeTab || activeTab === 'study';
  const source = ((p && p.kps) || []).filter(k => !k.hidden && !k.drill && !isPendingKP(k));
  const totalActive = source.length;
  if (!onStudy || totalActive === 0) return { show: false, text: '', fillPct: 0, subText: '' };
  const activeBatch = (p && p.activeBatch) || 1;
  const batchKPs = source.filter(k => (k.batch || 1) === activeBatch);
  const batchMastered = batchKPs.filter(k => k.currentLevel === 'mastered').length;
  const batchTotal = batchKPs.length;
  const maxBatch = Math.max(...source.map(k => k.batch || 1), 1);
  const totalMastered = source.filter(k => k.currentLevel === 'mastered').length;
  const batchLabel = maxBatch > 1 ? `第${activeBatch}/${maxBatch}批` : '';
  const text = batchTotal > 0
    ? `${batchLabel} ${batchMastered}/${batchTotal}`.trim()
    : `${batchLabel} ${totalMastered}/${totalActive}`.trim();
  const fillPct = batchTotal > 0 ? (batchMastered / batchTotal) * 100 : (totalMastered / totalActive) * 100;
  const datePart = p && p.lastActiveAt ? '上次 ' + (new Date(p.lastActiveAt).getMonth() + 1) + '月' + new Date(p.lastActiveAt).getDate() + '日' : '';
  const subText = maxBatch > 1
    ? `总进度 ${totalMastered}/${totalActive}` + (datePart ? ' · ' + datePart : '')
    : datePart;
  return { show: true, text, fillPct, subText };
}

function updateTopBar() {
  // 考试进行中，顶部栏改为显示当前这场考试的数据，避免和项目历史进度混淆
  const center = document.querySelector('.topbar-center');
  if (typeof renderExamTopBar === 'function' && renderExamTopBar()) {
    if (center) center.style.display = '';
    return;
  }
  const todayLbl = document.getElementById('todayLabel');
  const accLbl = document.getElementById('accuracyLabel');
  if (todayLbl) todayLbl.textContent = '今日已刷';
  if (accLbl) accLbl.textContent = '正确率';
  const p = proj();
  // 进度区只在「刷题」页出现；练习 / 题库 / 设置页隐藏，练习组进度在练习页各组名下看
  const tabBtn = document.querySelector('.tab-btn.active');
  const activeTab = tabBtn && tabBtn.dataset ? tabBtn.dataset.tab : 'study';
  const model = topBarProgressModel(p, activeTab);
  if (center) center.style.display = model.show ? '' : 'none';
  if (model.show) {
    document.getElementById('progressText').textContent = model.text;
    document.getElementById('progressFill').style.width = model.fillPct + '%';
    const la = document.getElementById('lastActive');
    if (la) {
      la.style.display = model.subText ? '' : 'none';
      la.textContent = model.subText;
    }
  }
  const stats = proj().stats || {};
  document.getElementById('todayCount').textContent = stats.today === todayKey() ? (stats.count || 0) : 0;
  const acc = proj().stats.attempts > 0 ? Math.round((proj().stats.correct / proj().stats.attempts) * 100) : 0;
  document.getElementById('accuracyVal').textContent = acc + '%';
  updateProjectSelect();
}
