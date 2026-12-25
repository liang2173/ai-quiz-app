// ──────────────────────────────────────
// 18. PAPER（随机组卷）
// 把多个练习组／知识点的题混在一起，按规则抽成一份卷子，交给 16 号考试引擎作答判分。
// 抽题全在本地算，不调用任何 API。
// ──────────────────────────────────────

// 基础题型。实际面板按题池里出现的题型动态展开（见 paperKindOf / paperKindsInPool）
const PAPER_KINDS = [
  { key: 'single', label: '单选' },
  { key: 'multi', label: '多选' },
  { key: 'fill', label: '填空' },
  { key: 'short', label: '简答' }
];

// 默认满分的四个类别：客观单选 40、多选 20、填空 10、主观题 30
const PAPER_FAMILY_POINTS = { objective: 40, multi: 20, fill: 10, subjective: 30 };
const PAPER_FAMILY_SCORE = { objective: 2, multi: 4, fill: 2, subjective: 10 };
const PAPER_KIND_SORT = { single: 10, judge: 20, multi: 30, shared: 40, cloze: 50, fill: 60, short: 70 };

function paperKindFamily(kind) {
  if (kind === 'single' || kind === 'judge') return 'objective';
  if (kind === 'multi' || kind === 'shared' || kind === 'cloze') return 'multi';
  if (kind === 'fill') return 'fill';
  if (kind === 'short' || (typeof kind === 'string' && kind.indexOf('short:') === 0)) return 'subjective';
  return 'objective';
}

function paperKindLabel(kind) {
  if (kind === 'judge') return '判断';
  if (kind === 'shared') return '共用选项';
  if (kind === 'cloze') return '完型填空';
  const known = PAPER_KINDS.find(k => k.key === kind);
  if (known) return known.label;
  if (typeof kind === 'string' && kind.indexOf('short:') === 0) return kind.slice(6) || '简答';
  return String(kind);
}

function paperKindSortNum(kind) {
  if (PAPER_KIND_SORT[kind] !== undefined) return PAPER_KIND_SORT[kind];
  return (typeof kind === 'string' && kind.indexOf('short:') === 0) ? 80 : 90;
}

function paperKindCompare(a, b) {
  const d = paperKindSortNum(a) - paperKindSortNum(b);
  if (d) return d;
  const la = paperKindLabel(a), lb = paperKindLabel(b);
  return la < lb ? -1 : (la > lb ? 1 : 0);
}

function paperKindDefaultScore(kind) {
  if (kind === 'judge') return 1;
  if (kind === 'shared' || kind === 'cloze') return PAPER_FAMILY_SCORE.multi;
  return PAPER_FAMILY_SCORE[paperKindFamily(kind)] || PAPER_DEFAULT_SCORE[kind] || 2;
}

// 兼容旧卷子存档：旧版 cfg.scores 只有 single/multi/short 三个键
function paperScoreForKind(scores, kind) {
  if (!scores) return 0;
  const get = k => {
    const v = scores[k];
    return (v === undefined || v === null) ? 0 : (Number(v) || 0);
  };
  let v = get(kind);
  if (v <= 0) {
    if (kind === 'judge') v = get('single');
    else if (kind === 'shared' || kind === 'cloze') v = get('multi');
    else if (typeof kind === 'string' && kind.indexOf('short:') === 0) v = get('short');
  }
  return v > 0 ? v : 0;
}

function paperKindBaseQuota(kind) {
  if (PAPER_DEFAULT_QUOTA[kind] !== undefined) return PAPER_DEFAULT_QUOTA[kind];
  return paperKindFamily(kind) === 'subjective' ? 2 : 1;
}

function paperKindOf(q) {
  if (!q) return 'single';
  if (q.type === 'fill_blank') return 'fill';
  if (q.type === 'short_answer') {
    const t = (q.originType || '').trim();
    return (t && !/^(简答|问答)/.test(t)) ? ('short:' + t) : 'short';
  }
  if (q.type === 'choice') {
    if (isSharedGroup(q)) return 'shared';
    if (isClozeGroup(q)) return 'cloze';
    const t = (q.originType || '').trim();
    if (/^(多选|不定项)/.test(t) || isMultiQuestion(q)) return 'multi';
    if (q.judge || /^判断/.test(t)) return 'judge';
    return 'single';
  }
  return 'single';
}

function paperKindsInPool(pool) {
  const set = {};
  (pool || []).forEach(x => {
    if (!x || !x.q) return;
    set[paperKindOf(x.q)] = true;
  });
  return Object.keys(set).sort(paperKindCompare);
}

function paperQuotaTotal(cfg) {
  const q = cfg && cfg.quotas;
  if (!q) return 0;
  return Object.keys(q).reduce((s, k) => s + Math.max(0, Number(q[k]) || 0), 0);
}

const PAPER_DEFAULT_QUOTA = { single: 12, multi: 3, fill: 3, short: 2 };
const PAPER_DEFAULT_SCORE = { single: 1, multi: 2, fill: 2, short: 5 };

function paperKindCounts(pool) {
  const counts = {};
  PAPER_KINDS.forEach(k => { counts[k.key] = 0; });
  (pool || []).forEach(x => {
    if (!x || !x.q) return;
    const kind = paperKindOf(x.q);
    counts[kind] = (counts[kind] || 0) + 1;
  });
  return counts;
}

// 某题型在池子里的默认每题分值：题面自带分值统一时沿用，否则按题型常规分
function paperKindScoreDefault(pool, kind) {
  const arr = (pool || []).filter(x => paperKindOf(x.q) === kind);
  const ss = arr.map(x => parseFloat(x.q && x.q.score)).filter(v => isFinite(v) && v > 0);
  if (arr.length && ss.length === arr.length && ss.every(v => v === ss[0])) return ss[0];
  return paperKindDefaultScore(kind);
}

// 按题池里实际出现的题型分配默认满分 100 分：缺类时按类别权重归一化；
// 题面自带统一分值时沿用原分值，否则按类别常规分；尽量给每种可用题型至少 1 题
function paperDefaultPlan(kinds, pool) {
  const avail = Array.from(new Set(kinds || [])).sort(paperKindCompare);
  if (!avail.length) return { quotas: {}, scores: {} };
  const fams = ['objective', 'multi', 'fill', 'subjective'].filter(f =>
    avail.some(k => paperKindFamily(k) === f)
  );
  const weightSum = fams.reduce((s, f) => s + (PAPER_FAMILY_POINTS[f] || 0), 0);
  const quotas = {}, scores = {}, targets = {};
  fams.forEach(f => {
    const list = avail.filter(k => paperKindFamily(k) === f);
    const famPoints = weightSum > 0 ? (100 * (PAPER_FAMILY_POINTS[f] || 0) / weightSum) : (100 / fams.length);
    list.forEach(k => {
      const sc = paperKindScoreDefault(pool, k);
      scores[k] = sc;
      targets[k] = famPoints / list.length;
      quotas[k] = Math.max(1, Math.round(targets[k] / sc));
    });
  });
  // 在保持每题分值不变的前提下，把默认题量调到总分 100；
  // 若按目标比例取整后的尾差无法直接凑平，就用动态规划找最贴近目标题量的 100 分解
  const goal = 10000;
  const sc = {};
  avail.forEach(k => { sc[k] = Math.max(1, Math.round(scores[k] * 100)); });
  const cur = avail.reduce((s, k) => s + quotas[k] * sc[k], 0);
  if (cur !== goal) {
    const baseMin = avail.reduce((s, k) => s + sc[k], 0);
    if (baseMin > goal) {
      // 每种至少 1 题就已经超过 100 分（原题分值过高），只能如实按最少题量显示
      avail.forEach(k => { quotas[k] = 1; });
    } else {
      const maxQ = {};
      avail.forEach(k => {
        maxQ[k] = Math.max(1, Math.floor((goal - (baseMin - sc[k])) / sc[k]));
      });
      let dp = new Array(goal + 1).fill(Infinity);
      dp[0] = 0;
      const choices = avail.map(() => new Int32Array(goal + 1));
      avail.forEach((k, idx) => {
        const ndp = new Array(goal + 1).fill(Infinity);
        const ch = choices[idx];
        for (let v = 0; v <= goal; v++) {
          if (dp[v] === Infinity) continue;
          const lim = Math.min(maxQ[k], Math.floor((goal - v) / sc[k]));
          for (let q = 1; q <= lim; q++) {
            const nv = v + q * sc[k];
            const cost = dp[v] + Math.abs(q - quotas[k]);
            if (cost < ndp[nv]) { ndp[nv] = cost; ch[nv] = q; }
          }
        }
        dp = ndp;
      });
      let bestV = goal;
      while (bestV > 0 && dp[bestV] === Infinity) bestV--;
      if (dp[bestV] < Infinity) {
        let v = bestV;
        for (let idx = avail.length - 1; idx >= 0; idx--) {
          const k = avail[idx], q = choices[idx][v];
          quotas[k] = q;
          v -= q * sc[k];
        }
      }
    }
  }
  return { quotas, scores };
}

// 抽中概率的权重。默认：没做过最高，做错次之，做对过最低
function paperWeight(q, mode) {
  if (mode === 'flat') return 1;
  const tried = (q.tries || 0) > 0;
  if (mode === 'wrong') {
    if (q.lastWrong) return 6;
    if (q.lastPartial) return 2.5;
    return tried ? 1 : 3;
  }
  if (q.lastWrong) return 2.6;
  if (q.lastPartial) return 1.8;
  return tried ? 1 : 3;
}

function paperWeightedOne(list, mode, rand) {
  if (!list || !list.length) return null;
  let total = 0;
  const ws = list.map(x => { const w = paperWeight(x.q, mode); total += w; return w; });
  if (total <= 0) return list[0];
  let r = rand() * total;
  for (let i = 0; i < list.length; i++) {
    r -= ws[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

function paperShuffleArr(list, rand) {
  const a = (list || []).slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

// 抽题主函数（纯函数，rnd 可注入，方便单测）
// pool: [{ kpId, type, q }]；cfg: { count, quotas, weight, cover, shuffle }
function paperPick(pool, cfg, rnd) {
  const c = cfg || {};
  const rand = rnd || Math.random;
  const seen = new Set();
  const out = [];
  const take = x => {
    if (!x || !x.q || seen.has(x.q)) return false;
    seen.add(x.q);
    out.push(x);
    return true;
  };
  const restOf = pred => pool.filter(x => !seen.has(x.q) && (!pred || pred(x)));
  const quotaTotal = paperQuotaTotal(c);

  if (quotaTotal > 0) {
    // 按题型配额：某类不够就少几题，面板会提示
    const quotas = c.quotas || {};
    const has = k => Object.prototype.hasOwnProperty.call(quotas, k);
    Object.keys(quotas).sort(paperKindCompare).forEach(key => {
      let n = Math.max(0, Number(quotas[key]) || 0);
      while (n-- > 0) {
        const hit = paperWeightedOne(restOf(x => {
          const kind = paperKindOf(x.q);
          if (kind === key) return true;
          // 旧存档的 single/multi/short 配额包含新拆出来的细题型
          if (key === 'single' && kind === 'judge') return !has('judge');
          if (key === 'multi' && (kind === 'shared' || kind === 'cloze')) return !has(kind);
          if (key === 'short' && kind.indexOf('short:') === 0) return !has(kind);
          return false;
        }), c.weight, rand);
        if (!hit) break;
        take(hit);
      }
    });
  } else {
    const count = Math.max(1, Number(c.count) || 20);
    // 每个知识点先保 1 题，避免某一章整章漏掉
    if (c.cover) {
      const byKp = Object.create(null);
      pool.forEach(x => { (byKp[x.kpId] = byKp[x.kpId] || []).push(x); });
      Object.keys(byKp).forEach(kpId => {
        if (out.length >= count) return;
        const hit = paperWeightedOne(byKp[kpId], c.weight, rand);
        if (hit) take(hit);
      });
    }
    while (out.length < count) {
      const hit = paperWeightedOne(restOf(), c.weight, rand);
      if (!hit) break;
      take(hit);
    }
  }

  if (c.shuffle === true) return paperShuffleArr(out, rand);
  // 默认固定题型顺序：单选 → 判断 → 多选 → 共用选项 → 完型 → 填空 → 简答（其他主观题按名称排在后面）
  return out.slice().sort((a, b) => paperKindCompare(paperKindOf(a.q), paperKindOf(b.q)));
}

// 选项乱序：给一份「选项重排 + 答案改成文本」的副本用于渲染和判分，原题不动，记账仍写原题。
// 题组类按下标判分，不能乱；答案不是文本形式（只给字母）又对不上选项的，也不乱
// fixedOrder 可传回上次保存的选项下标顺序，用于恢复草稿时保持顺序一致
function paperShuffleView(q, rnd, fixedOrder) {
  const rand = rnd || Math.random;
  if (!q || q.type !== 'choice' || q.judge || paperKindOf(q) === 'judge') return null;
  if (isSharedGroup(q) || isClozeGroup(q)) return null;
  const opts = (q.options || []).slice();
  if (opts.length < 3) return null;
  const texts = opts.map(normOptionText);
  const multi = isMultiQuestion(q);
  let answerText = '';

  if (multi) {
    const arr = multiAnswerTexts(q);
    if (!arr.length) return null;
    // 答案文本里若有分隔符，拼回去会被再拆开，干脆不乱序这道题
    if (arr.some(t => /[；;、,，]/.test(String(t)))) return null;
    if (arr.some(t => texts.indexOf(normOptionText(t)) < 0)) return null;
    answerText = arr.map(normOptionText).join('；');
  } else {
    const raw = String(q.answer || '').trim();
    let t = normOptionText(raw);
    if (texts.indexOf(t) < 0) {
      const L = raw.toUpperCase();
      if (/^[A-Z]$/.test(L)) t = texts[L.charCodeAt(0) - 65] || '';
    }
    if (!t || texts.indexOf(t) < 0) return null;
    answerText = t;
  }

  const idxs = opts.map((_, i) => i);
  let order = null;
  if (Array.isArray(fixedOrder) && fixedOrder.length === opts.length) {
    const used = Object.create(null);
    const ok = fixedOrder.every(i => Number.isInteger(i) && i >= 0 && i < opts.length && !used[i] && (used[i] = 1));
    if (ok) order = fixedOrder.slice();
  }
  if (!order) order = paperShuffleArr(idxs, rand);

  const copy = Object.assign({}, q);
  copy.options = order.map(i => opts[i]);
  copy.answer = answerText;
  if (multi) copy.multi = true;
  copy._optOrder = order;
  return copy;
}

// ── 数据：候选池、卷子存档 ──

// 有题的知识点／练习组；再加上收藏夹（收藏夹的题本来就在练习组里，池子里会按题去重）
// 隐藏或斩杀过的组也列出来，由用户自己决定勾不勾
function paperScopesOf(p) {
  const out = [];
  if (!p) return out;
  (p.kps || []).forEach(kp => {
    if (!kp || !kp.questions) return;
    const all = drillAllQuestions(kp);
    const ok = all.filter(x => x.q && !x.q.needsAnswer);
    if (!ok.length) return;
    out.push({
      key: kp.id, kind: 'kp',
      kp,
      drill: !!kp.drill,
      list: ok,
      total: all.length,
      wrong: ok.filter(x => x.q.lastWrong).length,
      untried: ok.filter(x => !((x.q.tries || 0) > 0)).length
    });
  });
  if (typeof favFolders === 'function') {
    favFolders(p).forEach(folder => {
      if (!folder || !folder.id) return;
      const resolved = favResolveItems(p, folder);
      const ok = resolved.filter(x => x.q && !x.q.needsAnswer);
      if (!ok.length) return;
      const list = ok.map(x => ({ type: x.type, q: x.q, kpId: x.kpId }));
      out.push({
        key: favSourceKey(folder.id), kind: 'fav',
        folder,
        drill: false,
        list,
        total: resolved.length,
        wrong: ok.filter(x => x.q.lastWrong).length,
        untried: ok.filter(x => !((x.q.tries || 0) > 0)).length
      });
    });
  }
  return out;
}

function paperScopes() { return paperScopesOf(proj()); }

// 默认勾选范围：所有知识点/练习组；收藏夹不自动勾（其题已被原组覆盖，勾了去重后也不增加题）
function paperDefaultSel(scopes) {
  return new Set((scopes || []).filter(s => s.kind !== 'fav').map(s => s.key));
}

function paperPoolOf(p, scopeKeys) {
  const want = Array.isArray(scopeKeys) ? new Set(scopeKeys) : null;
  const out = [];
  const seen = new Set();
  const kpById = new Map(((p && p.kps) || []).map(k => [k && k.id, k]));
  paperScopesOf(p).forEach(s => {
    if (want && !want.has(s.key)) return;
    s.list.forEach(x => {
      const q = x.q;
      if (!q) return;
      let kpId = s.kind === 'fav' ? (x.kpId || '') : s.kp.id;
      const kp = kpById.get(kpId);
      const kpTitle = kp ? kpDisplayTitle(kp, '') : '';
      // 同一道题可能既在原练习组又在收藏夹里：按 kpId|题id 去重，不能双倍计权重
      if (q.id) {
        const dk = kpId + '|' + q.id;
        if (seen.has(dk)) return;
        seen.add(dk);
      }
      out.push({ kpId, kpTitle, type: x.type, q });
    });
  });
  return out;
}

function paperPool(scopeKeys) { return paperPoolOf(proj(), scopeKeys); }

function paperList() {
  const p = proj();
  if (!Array.isArray(p.papers)) p.papers = [];
  return p.papers;
}

function paperFindQuestion(qid) {
  const kps = proj().kps || [];
  for (let i = 0; i < kps.length; i++) {
    const kp = kps[i];
    if (!kp || !kp.questions) continue;
    const types = ['choice', 'fill_blank', 'short_answer'];
    for (let t = 0; t < types.length; t++) {
      const arr = kp.questions[types[t]] || [];
      for (let j = 0; j < arr.length; j++) {
        if (arr[j] && arr[j].id === qid) return { type: types[t], q: arr[j], kpId: kp.id };
      }
    }
  }
  return null;
}

// ── 组卷面板 ──

let paperPanelSel = null;   // 勾选中的知识点 id 集合；null = 还没打开过
let paperPanelSeen = new Set();   // 上次打开面板时见过的组，用来把新导入的组自动勾上
let paperPanelProjectId = null;   // 面板选择属于哪个项目，切换项目后重新开始
let paperPanelKinds = [];   // 当前面板实际列出的题型 key，顺序与 DOM 下标一致

function openPaperPanel() {
  const scopes = paperScopes();
  if (!scopes.length) { toast('题库里还没有能判分的题', 'error'); return; }
  if (paperPanelProjectId !== data.activeProjectId) {
    paperPanelProjectId = data.activeProjectId;
    paperPanelSel = new Set();
    paperPanelSeen = new Set();
  }
  if (!paperPanelSel) paperPanelSel = new Set();
  // 新出现的练习组/知识点默认勾上；收藏夹不自动勾（要抽收藏夹用「只选收藏夹」或手动勾）
  scopes.forEach(s => { if (s.kind !== 'fav' && !paperPanelSeen.has(s.key)) paperPanelSel.add(s.key); });
  paperPanelSeen = new Set(scopes.filter(s => s.kind !== 'fav').map(s => s.key));
  // 清掉已经不在了的旧范围（删掉的组/夹）
  const validKeys = new Set(scopes.map(s => s.key));
  Array.from(paperPanelSel).forEach(k => { if (!validKeys.has(k)) paperPanelSel.delete(k); });
  renderPaperPanel();
}

function closePaperPanel() {
  const el = document.getElementById('paperOverlay');
  if (el) el.remove();
}

function paperDefaultTitle() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `随机组卷 · ${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function paperSelClick(scopeKey, on) {
  if (!paperPanelSel) paperPanelSel = new Set();
  if (on) paperPanelSel.add(scopeKey); else paperPanelSel.delete(scopeKey);
  paperPanelSyncKinds(false);
}

// mode: 'all' 全选（组 + 收藏夹）｜'drill' 只选练习组｜'fav' 只选收藏夹
function paperPanelAll(mode) {
  const scopes = paperScopes();
  const m = mode === true ? 'drill' : (mode || 'all');
  if (m === 'drill' && !scopes.some(s => s.kind === 'kp' && s.drill)) { toast('当前没有可组卷的练习组', 'warn'); return; }
  if (m === 'fav' && !scopes.some(s => s.kind === 'fav')) { toast('还没有可组卷的收藏夹', 'warn'); return; }
  paperPanelSel = new Set();
  scopes.forEach(s => {
    if (m === 'all') paperPanelSel.add(s.key);
    else if (m === 'drill' && s.kind === 'kp' && s.drill) paperPanelSel.add(s.key);
    else if (m === 'fav' && s.kind === 'fav') paperPanelSel.add(s.key);
  });
  document.querySelectorAll('#paperScopeList input[type=checkbox]').forEach(b => {
    b.checked = paperPanelSel.has(b.getAttribute('data-kp'));
  });
  paperPanelSyncKinds(false);
}

function paperPanelQuotaMode() {
  const on = !!(document.getElementById('paperQuotaMode') || {}).checked;
  const q = document.getElementById('paperQuotaBox');
  const c = document.getElementById('paperCountBox');
  if (q) q.style.display = on ? '' : 'none';
  if (c) c.style.display = on ? 'none' : '';
  paperQuotaPreview();
}

function paperQuotaKindToggle(i) {
  const key = paperPanelKinds[i];
  const onEl = document.getElementById('paperOn_' + i);
  const qEl = document.getElementById('paperQ_' + i);
  const sEl = document.getElementById('paperS_' + i);
  if (!onEl || !qEl || !sEl) return;
  const on = !!onEl.checked;
  qEl.disabled = !on;
  sEl.disabled = !on;
  if (on && !(Math.max(0, parseInt(qEl.value, 10) || 0) > 0)) {
    const avail = Number(onEl.getAttribute('data-avail') || 0);
    qEl.value = Math.max(1, Math.min(avail || 1, paperKindBaseQuota(key) || 1));
  }
  paperQuotaRowPreview(i);
  paperQuotaPreview();
}

function paperQuotaRowPreview(i) {
  const onEl = document.getElementById('paperOn_' + i);
  const qEl = document.getElementById('paperQ_' + i);
  const sEl = document.getElementById('paperS_' + i);
  const sub = document.getElementById('paperSub_' + i);
  if (!onEl || !qEl || !sEl || !sub) return;
  const on = !!onEl.checked;
  const q = on ? Math.max(0, parseInt(qEl.value, 10) || 0) : 0;
  const s = parseFloat(sEl.value) || 0;
  if (!on) sub.textContent = '不参与';
  else if (q > 0 && s > 0) sub.textContent = `${q} 题 × ${fmtScore(s)} 分 = ${fmtScore(q * s)} 分`;
  else sub.textContent = '—';
}

function paperQuotaPreview() {
  let totalQ = 0;
  let totalS = 0;
  paperPanelKinds.forEach((key, i) => {
    const onEl = document.getElementById('paperOn_' + i);
    if (!onEl) return;
    const on = !!onEl.checked && !onEl.disabled;
    const qEl = document.getElementById('paperQ_' + i);
    const sEl = document.getElementById('paperS_' + i);
    const q = on ? Math.max(0, parseInt((qEl || {}).value, 10) || 0) : 0;
    const s = on ? Math.max(0, parseFloat((sEl || {}).value) || 0) : 0;
    totalQ += q;
    totalS += q * s;
    paperQuotaRowPreview(i);
  });
  const total = document.getElementById('paperQuotaTotal');
  if (total) total.textContent = `共 ${totalQ} 题 · 满分 ${fmtScore(totalS)} 分`;
}

// 同步「所选范围里各题型可用题数」和配额输入框；resetDefaults=true 时按默认重置所有可用题型
function paperPanelSyncKinds(resetDefaults) {
  const scopes = paperScopes();
  const selSet = paperPanelSel || paperDefaultSel(scopes);
  const pool = paperPool(Array.from(selSet));
  const counts = paperKindCounts(pool);
  const kinds = paperPanelKinds.filter(k => (counts[k] || 0) > 0);
  const plan = paperDefaultPlan(kinds, pool);
  const selCount = document.getElementById('paperSelCount');
  if (selCount) selCount.textContent = selSet.size + ' / ' + scopes.length;
  const poolTotal = document.getElementById('paperPoolTotal');
  if (poolTotal) poolTotal.textContent = pool.length;

  paperPanelKinds.forEach((key, i) => {
    const onEl = document.getElementById('paperOn_' + i);
    const qEl = document.getElementById('paperQ_' + i);
    const sEl = document.getElementById('paperS_' + i);
    const avEl = document.getElementById('paperAvail_' + i);
    if (!onEl || !qEl || !sEl) return;
    const prevAvail = Number(onEl.getAttribute('data-avail') || 0);
    const avail = counts[key] || 0;
    if (avEl) avEl.textContent = avail > 0 ? `可用 ${avail} 题` : '无题';
    if (avail <= 0) {
      onEl.checked = false;
      onEl.disabled = true;
      qEl.value = 0;
      qEl.disabled = true;
      sEl.disabled = true;
    } else {
      onEl.disabled = false;
      sEl.disabled = false;
      const newlyAvail = prevAvail <= 0;
      if (resetDefaults || newlyAvail) {
        const dq = Math.min(avail, plan.quotas[key] || 0);
        onEl.checked = dq > 0;
        qEl.value = dq;
        sEl.value = plan.scores[key] || paperKindScoreDefault(pool, key);
      } else {
        let qv = Math.max(0, parseInt(qEl.value, 10) || 0);
        if (qv > avail) qv = avail;
        if (onEl.checked && qv < 1) qv = 1;
        qEl.value = qv;
        if (!(parseFloat(sEl.value) > 0)) sEl.value = paperKindScoreDefault(pool, key);
      }
      qEl.disabled = !onEl.checked;
      sEl.disabled = !onEl.checked;
    }
    onEl.setAttribute('data-avail', String(avail));
    paperQuotaRowPreview(i);
  });
  paperQuotaPreview();
}

function renderPaperPanel() {
  closePaperPanel();
  const scopes = paperScopes();
  const sel = paperPanelSel || paperDefaultSel(scopes);
  paperPanelSel = sel;
  const totalPool = paperPool(Array.from(sel)).length;
  paperPanelKinds = paperKindsInPool(paperPool(scopes.map(s => s.key)));

  const kpScopes = scopes.filter(s => s.kind !== 'fav');
  const favScopes = scopes.filter(s => s.kind === 'fav');
  const rowHtml = s => {
    const badges = [`${s.total} 题`, s.wrong ? `<span style="color:var(--danger);">错 ${s.wrong}</span>` : '', s.untried ? `没做 ${s.untried}` : '']
      .filter(Boolean).join(' · ');
    if (s.kind === 'fav') {
      return `<label class="paper-scope-row">
        <input type="checkbox" data-kp="${escapeHtml(s.key)}" ${sel.has(s.key) ? 'checked' : ''} onclick="paperSelClick(${jsStr(s.key)}, this.checked)">
        <span class="paper-scope-name">📁 ${escapeHtml(s.folder.name || '收藏夹')}</span>
        <span class="paper-scope-meta">${badges}</span>
      </label>`;
    }
    return `<label class="paper-scope-row">
      <input type="checkbox" data-kp="${escapeHtml(s.key)}" ${sel.has(s.key) ? 'checked' : ''} onclick="paperSelClick(${jsStr(s.key)}, this.checked)">
      <span class="paper-scope-name">${s.drill ? '🎯' : '📘'} ${escapeHtml(kpDisplayTitle(s.kp, '未命名'))}</span>
      <span class="paper-scope-meta">${badges}</span>
    </label>`;
  };
  const rows = kpScopes.map(rowHtml).join('');
  const favRows = favScopes.length
    ? `<div style="font-size:.78rem;color:var(--text-muted);margin:10px 0 3px;line-height:1.5;">📁 收藏夹也是可选范围：只勾收藏夹就抽一套夹内题；同时勾原练习组不会重复出题</div>${favScopes.map(rowHtml).join('')}`
    : '';

  const quotaInputs = paperPanelKinds.map((key, i) => `
    <div class="paper-quota-row">
      <label class="paper-quota-item paper-quota-check">
        <input type="checkbox" id="paperOn_${i}" onchange="paperQuotaKindToggle(${i})"> ${escapeHtml(paperKindLabel(key))}
      </label>
      <span class="paper-quota-avail" id="paperAvail_${i}"></span>
      <label class="paper-quota-item">题量
        <input type="number" id="paperQ_${i}" min="0" max="99" value="0" oninput="paperQuotaPreview()">
      </label>
      <label class="paper-quota-item">每题
        <input type="number" id="paperS_${i}" min="0.5" max="100" step="0.5" value="1" oninput="paperQuotaPreview()"> 分
      </label>
      <span class="paper-quota-sub" id="paperSub_${i}"></span>
    </div>`).join('');

  const html = `
  <div class="qv-overlay" id="paperOverlay" onclick="if(event.target===this) closePaperPanel()">
    <div class="qv-card paper-card">
      <h3>🎲 随机组卷</h3>
      <p class="paper-note">从题库里抽题拼一份卷子，本地计算，不花 API 费用。交卷后只记对错与次数，不改晋级进度。</p>

      <div class="paper-sec">
        <div class="paper-sec-head"><span>卷面名称</span></div>
        <div class="paper-inline">
          <input type="text" id="paperTitle" maxlength="60" value="${escapeHtml(paperDefaultTitle())}" style="flex:1;min-width:220px;" placeholder="给这份卷子起个名字">
        </div>
      </div>

      <div class="paper-sec">
        <div class="paper-sec-head">
          <span>抽题范围 · <span id="paperSelCount">${sel.size} / ${scopes.length}</span> · 共 <span id="paperPoolTotal">${totalPool}</span> 题</span>
          <span class="paper-sec-btns">
            <button class="btn btn-sm btn-ghost" onclick="paperPanelAll('all')">全选</button>
            <button class="btn btn-sm btn-ghost" onclick="paperPanelAll('drill')">只选练习组</button>
            ${favScopes.length ? `<button class="btn btn-sm btn-ghost" onclick="paperPanelAll('fav')" title="只勾收藏夹，抽一套夹内题">只选收藏夹</button>` : ''}
          </span>
        </div>
        <div class="paper-scope-list" id="paperScopeList">${rows}${favRows}</div>
      </div>

      <div class="paper-sec">
        <div class="paper-sec-head">
          <span>题型配额与分值</span>
          <label class="paper-inline"><input type="checkbox" id="paperQuotaMode" checked onchange="paperPanelQuotaMode()"> 按题型配额（默认）</label>
        </div>
        <div id="paperCountBox" class="paper-inline" style="display:none;">
          <input type="number" id="paperCount" min="1" max="200" value="${Math.min(20, totalPool || 20)}"> 题（不区分题型）
        </div>
        <div id="paperQuotaBox" class="paper-quota-box">
          <div class="paper-quota-head-note">勾选参与组卷的题型，并设置各题型题量与每题分值；按题池中实际出现的题型列出，默认按类别权重凑满 100 分，并优先沿用题库统一分值。</div>
          ${quotaInputs}
          <div class="paper-quota-total" id="paperQuotaTotal"></div>
        </div>
      </div>

      <div class="paper-sec">
        <div class="paper-sec-head"><span>抽题偏好</span></div>
        <div class="paper-inline">
          <select id="paperWeight">
            <option value="mixed">没做过的优先，错题加权（推荐）</option>
            <option value="wrong">错题优先</option>
            <option value="flat">完全随机，不偏袒</option>
          </select>
        </div>
        <div class="paper-inline"><label><input type="checkbox" id="paperCover" checked> 每个知识点至少抽 1 题（配额模式不生效）</label></div>
        <div class="paper-inline"><label><input type="checkbox" id="paperShuffle"> 打乱题目顺序（默认固定顺序：单选→判断→多选→共用选项→完型填空→填空→简答；其他主观题按名称排在后面）</label></div>
        <div class="paper-inline"><label><input type="checkbox" id="paperShuffleOpt" checked> 打乱选项顺序（单选题防背位置）</label></div>
      </div>

      <div class="paper-sec">
        <div class="paper-sec-head"><span>时长</span></div>
        <div class="paper-inline">
          <input type="number" id="paperLimit" min="0" max="300" value="0" style="width:88px;"> 分钟，0 或留空 = 不限时
          <div style="font-size:.76rem;color:var(--text-muted);margin-top:4px;width:100%;">限时内做完主动交卷；到点未交会自动交卷；中途切页或切到后台会暂停计时。</div>
        </div>
      </div>

      <div class="btn-row" style="justify-content:flex-end;margin-top:6px;">
        <button class="btn btn-ghost" onclick="closePaperPanel()">取消</button>
        <button class="btn btn-primary" onclick="paperGenerate()">🎲 生成并开始</button>
      </div>
    </div>
  </div>`;

  document.body.insertAdjacentHTML('beforeend', html);
  paperPanelSyncKinds(true);
  paperPanelQuotaMode();
  paperPanelSeen = new Set(scopes.filter(s => s.kind !== 'fav').map(s => s.key));
}

function paperGenerate() {
  const sel = paperPanelSel ? Array.from(paperPanelSel) : null;
  if (sel && !sel.length) { toast('先勾选至少一个范围', 'error'); return; }
  const pool = paperPool(sel);
  if (!pool.length) { toast('选中的范围里没有可判分的题', 'error'); return; }

  const titleEl = document.getElementById('paperTitle');
  const cfg = {
    scope: sel,
    title: (titleEl && String(titleEl.value || '').trim()) || paperDefaultTitle(),
    count: 20,
    quotas: null,
    scores: null,
    weight: (document.getElementById('paperWeight') || {}).value || 'mixed',
    cover: !!(document.getElementById('paperCover') || {}).checked,
    shuffle: !!(document.getElementById('paperShuffle') || {}).checked,
    shuffleOptions: !!(document.getElementById('paperShuffleOpt') || {}).checked,
    limitMin: Math.max(0, Number((document.getElementById('paperLimit') || {}).value) || 0)
  };

  if ((document.getElementById('paperQuotaMode') || {}).checked) {
    cfg.quotas = {};
    cfg.scores = {};
    let bad = false;
    paperPanelKinds.forEach((key, i) => {
      const onEl = document.getElementById('paperOn_' + i);
      if (!onEl || onEl.disabled || !onEl.checked) { cfg.quotas[key] = 0; return; }
      const n = Math.max(0, Math.floor(Number((document.getElementById('paperQ_' + i) || {}).value) || 0));
      if (n < 1) { bad = true; return; }
      cfg.quotas[key] = n;
      let s = parseFloat((document.getElementById('paperS_' + i) || {}).value);
      if (!isFinite(s) || s <= 0) s = paperKindScoreDefault(pool, key);
      cfg.scores[key] = s;
    });
    if (bad) { toast('已勾选的题型，题量至少为 1', 'error'); return; }
    cfg.count = paperQuotaTotal(cfg);
    if (!cfg.count) { toast('至少勾选一种题型，并设置题量', 'error'); return; }
  } else {
    cfg.count = Math.max(1, Number((document.getElementById('paperCount') || {}).value) || 20);
  }

  const items = paperPick(pool, cfg);
  if (!items.length) { toast('没抽到题，检查一下范围与题量', 'error'); return; }
  if (items.length < cfg.count) toast(`题库只够 ${items.length} 题（要 ${cfg.count} 题）`, 'warn');
  if (!paperCanStartNewDraft()) return;
  closePaperPanel();
  startPaper(items, cfg);
}

// ── 开考 ──

function startPaper(items, cfg, opts) {
  if (!items || !items.length) { toast('没有抽到题', 'error'); return; }
  if (typeof examIsActive === 'function' && examIsActive()) {
    const inPaper = typeof examActiveHasPaper === 'function' && examActiveHasPaper();
    const msg = inPaper
      ? '当前随机卷还没交卷。开始新卷会先暂存本卷草稿并结束当前作答，是否继续？'
      : '当前模拟考试还没交卷。开始新卷会退出本次考试，作答不会保留，是否继续？';
    if (!confirm(msg)) return;
  }
  if (typeof examStashActivePaper === 'function') examStashActivePaper();
  if (drillState && drillHasProgress(drillState)) drillSaveProgress();
  drillState = null;
  if (examState && examState.timer) clearInterval(examState.timer);

  const c = cfg || {};
  const o = opts || {};
  const title = o.title || c.title || paperDefaultTitle();
  const list = items.map(x => {
    const kind = paperKindOf(x.q);
    let view = c.shuffleOptions ? paperShuffleView(x.q) : null;
    const scoreOverride = paperScoreForKind(c.scores, kind);
    if (scoreOverride > 0) view = Object.assign({}, view || x.q, { score: scoreOverride });
    return {
      type: x.type,
      q: x.q,
      kpId: x.kpId,
      view,
      kind,
      optOrder: view && view._optOrder ? view._optOrder.slice() : null,
      scoreOverride
    };
  });
  const snaps = Object.assign({}, o.snaps || {});
  items.forEach(x => {
    if (x.q && x.q.id && !snaps[x.q.id]) {
      const xkp = (proj().kps || []).find(k => k && k.id === x.kpId) || null;
      const snap = reviewQuestionSnapshot(x.q, xkp);
      if (snap) snaps[x.q.id] = snap;
    }
  });
  const cfgCopy = JSON.parse(JSON.stringify(c));
  cfgCopy.title = title;
  const paper = {
    id: o.paperId || uid(),
    at: Date.now(),
    title,
    cfg: cfgCopy,
    attemptId: uid(),
    snaps,
    items: items.map(x => ({ qid: x.q.id, kpId: x.kpId, type: x.type }))
  };

  examState = {
    kpId: null,
    list,
    idx: 0,
    answers: {},
    attemptId: paper.attemptId,
    startedAt: Date.now(),
    elapsedMs: 0,
    submitted: false,
    result: null,
    timer: null,
    paper,
    limitMs: c.limitMin > 0 ? c.limitMin * 60000 : 0
  };
  document.getElementById('drillCard').style.display = 'none';
  document.getElementById('drillDone').style.display = 'none';
  document.getElementById('drillListCard').style.display = 'none';
  showExamCard();
  examState.timer = setInterval(examTick, 1000);
  renderExamQuestion();
  paperSaveDraft();
}

// ── 随机卷草稿：中途退出不交卷时保存在本地，回到列表可继续 ──
// 一个项目可以留多份未交卷草稿（上限 PAPER_DRAFT_MAX），新建卷不再覆盖旧的
const PAPER_DRAFT_MAX = 20;

// 当前项目的草稿列表；兼容旧版单份 paperDraft，自动搬进列表
function paperDraftsOf(p) {
  if (!p) return [];
  if (!Array.isArray(p.paperDrafts)) p.paperDrafts = [];
  if (p.paperDraft && Array.isArray(p.paperDraft.items) && p.paperDraft.items.length) {
    const old = p.paperDraft;
    if (!p.paperDrafts.some(d => d && d.id === old.id)) p.paperDrafts.push(old);
  }
  if (p.paperDraft !== undefined) delete p.paperDraft;
  if (p.paperDrafts.length) p.paperDrafts = p.paperDrafts.filter(d => d && Array.isArray(d.items) && d.items.length);
  return p.paperDrafts;
}

// 草稿满了就不再开新卷：提示先删旧的，不自动覆盖、不静默淘汰
function paperCanStartNewDraft() {
  if (paperDraftsOf(proj()).length < PAPER_DRAFT_MAX) return true;
  toast('未交卷草稿已有 ' + PAPER_DRAFT_MAX + ' 份，请先在「卷子记录」里删掉一份旧的，再组新卷', 'error');
  return false;
}

// 按 id 删掉一份草稿（不传 id 时删最后一份）；找不到返回 false
function paperRemoveDraft(p, draftId) {
  const drafts = paperDraftsOf(p);
  const i = draftId ? drafts.findIndex(x => x.id === draftId) : drafts.length - 1;
  if (i < 0) return false;
  drafts.splice(i, 1);
  return true;
}

// 草稿的用时文案：已用时（不限时）；设了总时长再加剩余时间
function paperDraftTimeText(d) {
  const used = Math.max(0, (d && d.elapsedMs) || 0) / 1000;
  const out = ['已用时 ' + examFmtTime(used)];
  const limit = (d && d.limitMs) || 0;
  if (limit > 0) out.push('剩余 ' + examFmtTime(Math.max(0, limit / 1000 - used)));
  return out.join(' · ');
}

// 把当前随机卷作答状态拷成一份草稿记录（含已累计的卷面用时，不含离开卷面的时间）
function paperDraftFromState(st, now) {
  const t = now === undefined ? Date.now() : now;
  return {
    id: st.paper.id || uid(),
    title: st.paper.title || (st.paper.cfg && st.paper.cfg.title) || paperDefaultTitle(),
    at: st.paper.at || t,
    updatedAt: t,
    idx: Math.max(0, st.idx || 0),
    answers: JSON.parse(JSON.stringify(st.answers || {})),
    limitMs: st.limitMs || 0,
    elapsedMs: Math.round(examElapsedMs(st, t)),
    cfg: JSON.parse(JSON.stringify(st.paper.cfg || {})),
    attemptId: st.paper.attemptId || st.attemptId || uid(),
    snaps: JSON.parse(JSON.stringify(st.paper.snaps || {})),
    items: (st.list || []).map(x => ({
      qid: x.q.id,
      kpId: x.kpId,
      type: x.type,
      optOrder: x.view && x.view._optOrder ? x.view._optOrder.slice() : null,
      scoreOverride: x.scoreOverride || 0
    }))
  };
}

let paperDraftTimer = null;

function paperSaveDraft() {
  if (paperDraftTimer) { clearTimeout(paperDraftTimer); paperDraftTimer = null; }
  const st = examState;
  if (!st || !st.paper || st.submitted || !st.list || !st.list.length) return;
  const p = proj();
  const now = Date.now();
  const rec = paperDraftFromState(st, now);
  const drafts = paperDraftsOf(p);
  const i = drafts.findIndex(d => d.id === rec.id);
  if (i >= 0) drafts[i] = rec; else drafts.push(rec);
  // 新建时已卡过上限，这里只做防御：真超了也只淘汰最久没动过的那份
  while (drafts.length > PAPER_DRAFT_MAX) {
    let oldest = 0;
    drafts.forEach((d, k) => { if ((d.updatedAt || 0) < (drafts[oldest].updatedAt || 0)) oldest = k; });
    drafts.splice(oldest, 1);
  }
  saveData(data);
  st.draftSavedAt = now;
  const savedEl = document.getElementById('examDraftState');
  if (savedEl) savedEl.textContent = ' · 草稿已保存 ' + examClockText(st.draftSavedAt);
}

function paperScheduleDraftSave() {
  if (typeof examState === 'undefined' || !examState || !examState.paper || examState.submitted) return;
  if (paperDraftTimer) clearTimeout(paperDraftTimer);
  paperDraftTimer = setTimeout(() => {
    paperDraftTimer = null;
    paperSaveDraft();
  }, 350);
}

function paperClearDraftAfterSubmit(paperId) {
  if (paperDraftTimer) { clearTimeout(paperDraftTimer); paperDraftTimer = null; }
  const p = proj();
  if (!p || !paperId) return;
  paperRemoveDraft(p, paperId);
}

function paperResumeDraft(draftId) {
  const p = proj();
  const drafts = paperDraftsOf(p);
  if (!drafts.length) { renderPaperHist(); return; }
  const di = draftId ? drafts.findIndex(x => x.id === draftId) : 0;
  if (draftId && di < 0) { renderPaperHist(); return; }
  const at = di >= 0 ? di : 0;
  const draftIdToOpen = drafts[at].id;
  if (typeof examIsActive === 'function' && examIsActive()) {
    const samePaper = !!(examState.paper && examState.paper.id === draftIdToOpen);
    if (!examState.paper) {
      if (!confirm('当前模拟考试还没交卷。继续这份草稿会退出本次考试，未交卷的作答不会保留。是否继续？')) return;
    } else {
      // 正在答的随机卷（无论是这一份还是另一份）先把最新作答写进草稿
      if (typeof examStashActivePaper === 'function') examStashActivePaper();
    }
  }
  const d = drafts.find(x => x && x.id === draftIdToOpen);
  if (!d) { renderPaperHist(); return; }
  const cfg = d.cfg || {};
  const list = [];
  let missing = 0;
  d.items.forEach(it => {
    const hit = paperFindQuestion(it.qid);
    if (!hit) { missing++; return; }
    let view = null;
    if (cfg.shuffleOptions && Array.isArray(it.optOrder)) view = paperShuffleView(hit.q, null, it.optOrder);
    const scoreOverride = Number(it.scoreOverride) || 0;
    if (scoreOverride > 0) view = Object.assign({}, view || hit.q, { score: scoreOverride });
    list.push({
      type: hit.type,
      q: hit.q,
      kpId: it.kpId || hit.kpId || '',
      view,
      kind: paperKindOf(hit.q),
      optOrder: view && view._optOrder ? view._optOrder.slice() : null,
      scoreOverride
    });
  });
  if (!list.length) {
    drafts.splice(at, 1);
    saveData(data);
    renderPaperHist();
    toast('草稿里的题目已不在题库中，无法继续', 'error');
    return;
  }
  if (missing) toast(`有 ${missing} 道题已不在题库中，已跳过`, 'warn');
  if (drillState && drillHasProgress(drillState)) drillSaveProgress();
  drillState = null;
  if (examState && examState.timer) clearInterval(examState.timer);
  const idx = Math.min(Math.max(0, Number(d.idx) || 0), list.length - 1);
  const attemptId = d.attemptId || uid();
  const snaps = Object.assign({}, d.snaps || {});
  list.forEach(x => {
    if (x.q && x.q.id && !snaps[x.q.id]) {
      const xkp = (proj().kps || []).find(k => k && k.id === x.kpId) || null;
      const snap = reviewQuestionSnapshot(x.q, xkp);
      if (snap) snaps[x.q.id] = snap;
    }
  });
  examState = {
    kpId: null,
    list,
    idx,
    answers: d.answers && typeof d.answers === 'object' ? d.answers : {},
    attemptId,
    startedAt: Date.now(),
    elapsedMs: Number(d.elapsedMs) || 0,
    submitted: false,
    result: null,
    timer: null,
    limitMs: d.limitMs || 0,
    paper: {
      id: d.id || uid(),
      at: d.at || Date.now(),
      title: d.title || cfg.title || paperDefaultTitle(),
      cfg,
      attemptId,
      snaps,
      items: list.map(x => ({ qid: x.q.id, kpId: x.kpId, type: x.type }))
    }
  };
  document.getElementById('drillCard').style.display = 'none';
  document.getElementById('drillDone').style.display = 'none';
  document.getElementById('drillListCard').style.display = 'none';
  showExamCard();
  examState.timer = setInterval(examTick, 1000);
  renderExamQuestion();
  paperSaveDraft();
}

function paperDiscardDraft(draftId) {
  const p = proj();
  const drafts = paperDraftsOf(p);
  if (!drafts.length) return;
  const draft = draftId ? drafts.find(x => x.id === draftId) : null;
  if (draftId && !draft) return;
  const title = draft ? (draft.title || (draft.cfg && draft.cfg.title) || '随机组卷') : '这份未交卷的随机卷草稿';
  if (!confirm('放弃草稿' + (draft ? '「' + title + '」' : '') + '？\n\n这份卷子还没交卷，放弃后作答和草稿都会删掉，没法恢复。')) return;
  paperRemoveDraft(p, draftId);
  saveData(data);
  renderPaperHist();
  toast('已放弃随机卷草稿', 'info');
}

// 一份卷子可以留下多次作答记录；旧版只有摘要的记录自动补成一条“旧记录”
const PAPER_ATTEMPT_MAX = 10;

function paperAttemptsOf(rec) {
  if (!rec) return [];
  if (Array.isArray(rec.attempts) && rec.attempts.length) return rec.attempts;
  if (rec.at) {
    return [{
      id: 'legacy:' + (rec.id || ''),
      at: rec.at,
      seconds: rec.seconds || 0,
      full: rec.full || 0,
      score: rec.score || 0,
      selfPending: rec.selfPending || 0,
      legacy: true,
      rows: null
    }];
  }
  return [];
}

// 交卷后把本次作答写进这份卷子的作答记录（主观题自评后也再调一次，同一 attempt 覆盖更新）
function paperSaveResult(paper, res) {
  const list = paperList();
  let rec = list.find(x => x.id === paper.id);
  const hadLegacy = !!(rec && (!Array.isArray(rec.attempts) || !rec.attempts.length) && rec.at);
  if (!rec) {
    rec = {
      id: paper.id,
      title: paper.title || (paper.cfg && paper.cfg.title) || '随机组卷',
      cfg: JSON.parse(JSON.stringify(paper.cfg || {})),
      snaps: {},
      attempts: [],
      at: res.at,
      seconds: res.seconds,
      items: []
    };
    list.unshift(rec);
  }
  // 改名后的卷名不能被旧 cfg.title 覆盖；旧记录没有 attempts 时先把摘要保留下来
  if (hadLegacy) rec.attempts = paperAttemptsOf(rec);
  else if (!Array.isArray(rec.attempts)) rec.attempts = [];
  rec.title = paper.title || rec.title || (rec.cfg && rec.cfg.title) || '随机组卷';
  rec.cfg = Object.assign({}, rec.cfg || {}, paper.cfg || {}, { title: rec.title });
  rec.snaps = rec.snaps && typeof rec.snaps === 'object' ? rec.snaps : {};
  Object.keys(paper.snaps || {}).forEach(qid => {
    if (!rec.snaps[qid]) rec.snaps[qid] = paper.snaps[qid];
  });
  const rows = attemptRowsFromResult(res);
  const items = rows.map(r => ({ qid: r.qid, kpId: r.kpId, type: r.type, tier: attemptRowTier(r) }));
  const attempt = {
    id: res.attemptId || paper.attemptId || uid(),
    at: res.at,
    seconds: res.seconds,
    full: res.totalFull,
    score: examResultScore(res),
    selfPending: res.rows.filter(r => !r.sc.auto && !r.selfTier).length,
    rows
  };
  const atts = rec.attempts || [];
  const idx = atts.findIndex(a => a && a.id === attempt.id);
  if (idx >= 0) atts[idx] = attempt; else atts.unshift(attempt);
  rec.attempts = atts.slice(0, PAPER_ATTEMPT_MAX);
  const latest = rec.attempts[0];
  rec.at = latest.at;
  rec.seconds = latest.seconds;
  rec.full = latest.full;
  rec.score = latest.score;
  rec.selfPending = latest.selfPending;
  rec.items = items;
  // 清理已经不在任何作答记录里的题目快照
  const alive = new Set();
  rec.attempts.forEach(a => (a.rows || []).forEach(r => { if (r.qid) alive.add(r.qid); }));
  Object.keys(rec.snaps).forEach(qid => { if (!alive.has(qid)) delete rec.snaps[qid]; });
  while (list.length > 20) list.pop();
}

// 交卷后「再抽一份」：沿用这份卷子的参数重新抽
function paperAgain() {
  const st = examState;
  if (!st || !st.paper) return;
  const cfg = st.paper.cfg || {};
  const pool = paperPool(cfg.scope || null);
  if (!pool.length) { toast('题库里已经找不到可抽的题了', 'error'); return; }
  const items = paperPick(pool, cfg);
  if (!items.length) { toast('没抽到题，检查一下范围与题量', 'error'); return; }
  if (!paperCanStartNewDraft()) return;
  startPaper(items, cfg);
}

// 进入答题界面时把「卷子记录」收起来，回到列表再放出来
function paperHistShow(on) {
  const el = document.getElementById('paperHistCard');
  if (!el) return;
  if (!on) { el.style.display = 'none'; return; }
  renderPaperHist();
}

// ── 卷子记录 ──

let paperHistExpanded = {};

function paperToggleAttempts(id) {
  paperHistExpanded[id] = !paperHistExpanded[id];
  renderPaperHist();
}

function renderPaperHist() {
  const card = document.getElementById('paperHistCard');
  const box = document.getElementById('paperHistList');
  if (!card || !box) return;
  const list = paperList().slice().sort((a, b) => (b.at || 0) - (a.at || 0));
  const drafts = paperDraftsOf(proj()).slice().sort((a, b) => (b.updatedAt || b.at || 0) - (a.updatedAt || a.at || 0));
  const draftsHtml = drafts.map(draft => {
    const dwhen = examDateTime(draft.updatedAt || draft.at || Date.now());
    let done = 0;
    draft.items.forEach(it => {
      const hit = paperFindQuestion(it.qid);
      if (!hit) return;
      if (typeof examAnswerEmpty === 'function' && !examAnswerEmpty((draft.answers || {})[hit.q.id], hit.q)) done++;
    });
    const did = jsStr(draft.id);
    return `<div class="paper-hist-row paper-draft-row">
      <div class="paper-hist-main">
        <div class="paper-hist-title-line"><strong>${escapeHtml(draft.title || (draft.cfg && draft.cfg.title) || '随机组卷')}</strong>
          <button class="btn btn-sm btn-ghost" onclick="paperRenamePrompt(${did})" title="重命名这份卷子">✎ 改名</button></div>
        <span class="paper-hist-meta">未交卷草稿 · 最后作答 ${dwhen} · 已答 ${done} / ${draft.items.length} 题 · ${paperDraftTimeText(draft)}</span>
      </div>
      <div class="btn-row">
        <button class="btn btn-sm btn-primary" onclick="paperResumeDraft(${did})" title="继续作答这份随机卷">▶ 继续作答</button>
        <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="paperDiscardDraft(${did})" title="放弃这份草稿">🗑</button>
      </div>
    </div>`;
  }).join('');
  if (!list.length && !draftsHtml) { card.style.display = 'none'; return; }
  card.style.display = '';
  box.innerHTML = draftsHtml + list.map(r => {
    const when = examDateTime(r.at);
    const atts = paperAttemptsOf(r);
    const latest = atts[0] || null;
    const latestRows = latest && Array.isArray(latest.rows) ? latest.rows : null;
    const n = latestRows ? latestRows.length : (r.items || []).length;
    const bad = latestRows
      ? attemptBadCount(latest)
      : (r.items || []).filter(it => it.tier === 'wrong' || it.tier === 'partial').length;
    const rid = jsStr(r.id);
    const title = escapeHtml(r.title || (r.cfg && r.cfg.title) || '随机组卷');
    const attemptsHtml = (atts.length > 1 && paperHistExpanded[r.id]) ? `<div class="paper-attempts">
      ${atts.map((a, ai) => {
        const hasRows = Array.isArray(a.rows) && a.rows.length;
        const abad = hasRows ? attemptBadCount(a) : 0;
        return `<div class="paper-attempt-row">
          <span class="paper-attempt-label">第 ${atts.length - ai} 次</span>
          <span>${examDateTime(a.at)}</span>
          <span><strong>${fmtScore(a.score)}</strong> / ${fmtScore(a.full)} 分</span>
          <span>用时 ${examFmtTime(a.seconds || 0)}</span>
          ${hasRows ? `<span>错/没全对 ${abad} 题</span>` : '<span style="color:var(--text-muted);">旧版记录（无逐题作答）</span>'}
          <span class="btn-row" style="margin:0;display:inline-flex;gap:6px;">
            ${hasRows ? `<button class="btn btn-sm btn-ghost" onclick="paperViewAttempt(${rid},${jsStr(a.id)})">查看答卷</button>` : ''}
            ${hasRows && abad ? `<button class="btn btn-sm btn-ghost" onclick="paperRetry(${rid},true,${jsStr(a.id)})">只重做错的（${abad}）</button>` : ''}
          </span>
        </div>`;
      }).join('')}
    </div>` : '';
    return `<div class="paper-hist-row">
      <div class="paper-hist-main">
        <div class="paper-hist-title-line">
          <strong>${title}</strong>
          <button class="btn btn-sm btn-ghost" onclick="paperRenamePrompt(${rid})" title="重命名这份卷子">✎ 改名</button>
        </div>
        <span class="paper-hist-meta">${when} · ${n} 题 · ${fmtScore(r.score)} / ${fmtScore(r.full)} 分 · 用时 ${examFmtTime(r.seconds || 0)}${bad ? ' · 错/没全对 ' + bad : ''}${atts.length > 1 ? ' · 共 ' + atts.length + ' 次作答' : ''}</span>
        ${attemptsHtml}
      </div>
      <div class="btn-row">
        ${latestRows ? `<button class="btn btn-sm btn-primary" onclick="paperViewAttempt(${rid},${jsStr(latest.id)})" title="回看最近一次作答的题目、你的作答和解析">📄 查看答卷</button>` : ''}
        ${atts.length > 1 ? `<button class="btn btn-sm btn-ghost" onclick="paperToggleAttempts(${rid})" title="展开这份卷子的历次作答">📜 作答记录（${atts.length}）</button>` : ''}
        <button class="btn btn-sm" onclick="paperRetry(${rid},false)" title="按这份卷子的题再考一遍（保留之前的作答记录）">🔁 重做整卷</button>
        ${bad ? `<button class="btn btn-sm btn-ghost" onclick="paperRetry(${rid},true)" title="只考最近一次做错或没全对的题">🎯 只重做错的</button>` : ''}
        <button class="btn btn-sm btn-ghost" style="color:var(--danger);" onclick="paperDelete(${rid})" title="删掉这份卷子及其全部作答记录">🗑</button>
      </div>
    </div>`;
  }).join('');
}

function paperViewAttempt(paperId, attemptId) {
  const rec = paperList().find(x => x.id === paperId);
  if (!rec) return;
  const atts = paperAttemptsOf(rec);
  const idx = atts.findIndex(a => a && a.id === attemptId);
  if (idx < 0) return;
  const a = atts[idx];
  if (!Array.isArray(a.rows) || !a.rows.length) {
    toast('这条旧记录只保存了成绩，没有保存逐题作答', 'info');
    return;
  }
  const bad = attemptBadCount(a);
  openAttemptReview(a, rec.snaps || {}, {
    title: (rec.title || (rec.cfg && rec.cfg.title) || '随机组卷') + ' · 第 ' + (atts.length - idx) + ' 次',
    retryHtml: bad ? `<button class="btn btn-sm btn-primary" onclick="closeAttemptReview();paperRetry(${jsStr(rec.id)},true,${jsStr(a.id)})">🎯 只重做错的（${bad} 题）</button>` : ''
  });
}

function paperRenamePrompt(id) {
  const p = proj();
  const rec = paperList().find(x => x.id === id);
  const draft = paperDraftsOf(p).find(d => d.id === id);
  if (!rec && !draft) return;
  const cur = (rec && (rec.title || (rec.cfg && rec.cfg.title))) || (draft && (draft.title || (draft.cfg && draft.cfg.title))) || '随机组卷';
  const v = prompt('重命名这份卷子（留空不会保存）：', cur);
  if (v === null) return;
  const clean = String(v).trim().slice(0, 60);
  if (!clean) { toast('名称不能为空', 'warn'); return; }
  if (clean === cur) return;
  if (rec) {
    rec.title = clean;
    rec.cfg = Object.assign({}, rec.cfg || {}, { title: clean });
  }
  if (draft) {
    draft.title = clean;
    draft.cfg = Object.assign({}, draft.cfg || {}, { title: clean });
  }
  if (examState && examState.paper && examState.paper.id === id) {
    examState.paper.title = clean;
    examState.paper.cfg = Object.assign({}, examState.paper.cfg || {}, { title: clean });
    const head = document.querySelector('#examHead .exam-kp-name');
    if (head) head.textContent = '🎲 ' + clean;
    if (examState.submitted && typeof renderExamResult === 'function') renderExamResult();
  }
  saveData(data);
  renderPaperHist();
  toast('已重命名为「' + clean + '」', 'success');
}

function paperRetry(id, onlyWrong, attemptId) {
  const rec = paperList().find(x => x.id === id);
  if (!rec) return;
  const atts = paperAttemptsOf(rec);
  const attempt = attemptId ? atts.find(a => a && a.id === attemptId) : atts[0];
  const sourceRows = attempt && Array.isArray(attempt.rows) ? attempt.rows : null;
  const items = [];
  let missing = 0;
  if (sourceRows) {
    sourceRows.forEach(row => {
      if (onlyWrong && !(attemptRowTier(row) === 'wrong' || attemptRowTier(row) === 'partial')) return;
      const hit = paperFindQuestion(row.qid);
      if (!hit) { missing++; return; }
      items.push(hit);
    });
  } else {
    (rec.items || []).forEach(it => {
      if (onlyWrong && !(it.tier === 'wrong' || it.tier === 'partial')) return;
      const hit = paperFindQuestion(it.qid);
      if (!hit) { missing++; return; }
      items.push(hit);
    });
  }
  if (!items.length) {
    toast(onlyWrong ? '这份卷子没有做错或没全对的题' : '原题已经不在题库里了，可能重新导入过', 'error');
    return;
  }
  if (missing) toast(`有 ${missing} 道题已不在题库里，已跳过`, 'warn');
  if (!paperCanStartNewDraft()) return;
  const title = rec.title || (rec.cfg && rec.cfg.title) || '随机组卷';
  startPaper(items, Object.assign({}, rec.cfg || {}, { scope: null, title }), {
    paperId: rec.id,
    title,
    snaps: rec.snaps || {}
  });
}

function paperDelete(id) {
  const list = paperList();
  const i = list.findIndex(x => x.id === id);
  if (i < 0) return;
  const rec = list[i];
  const title = rec.title || (rec.cfg && rec.cfg.title) || '随机组卷';
  const atts = paperAttemptsOf(rec).length;
  const attText = atts ? '它的 ' + atts + ' 次作答记录' : '它的作答记录';
  if (!confirm('删除卷子「' + title + '」？\n\n会删掉这份卷子和' + attText + '；题库里的题目不会受影响。删了没法恢复。')) return;
  list.splice(i, 1);
  saveData(data);
  renderPaperHist();
}

// ── 打印试卷（浏览器打印或另存为 PDF）──
// 纯函数：把卷面排成 A4 打印文档，返回整页 HTML（内联样式，不依赖主界面，单测可直接断言）
// items: examState.list（有 view 就按 view 印，选项顺序才与屏幕上一致）
// o: { title, kps, bank, answers }
function paperPrintHtml(items, o) {
  const opt = o || {};
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const list = (items || []).filter(x => x && x.q);
  const kps = opt.kps || [];
  const bank = opt.bank || {};
  const withAns = !!opt.answers;

  const imgHtml = (q, kpId) => {
    const kp = kps.find(k => k.id === kpId) || null;
    const imgs = (q && q.images && q.images.length) ? q.images : ((kp && kp.images) || []);
    const out = [];
    imgs.forEach(im => {
      const rec = bank[im.id];
      const src = rec && safeImageDataUrl(rec.dataUrl);
      if (src) out.push('<img src="' + esc(src) + '" alt="图' + esc(im.marker || '') + '">');
    });
    return out.length ? '<div class="pq-imgs">' + out.join('') + '</div>' : '';
  };

  const linesHtml = n => '<div class="pq-lines">' + Array.from({ length: n }).map(() => '<div class="ln"></div>').join('') + '</div>';

  const tagOf = q => {
    const kind = paperKindOf(q);
    if (kind === 'shared') return '共用选项题';
    if (kind === 'cloze') return '完形填空';
    if (kind === 'judge') return '判断题';
    if (kind === 'multi') return '多选题';
    if (kind === 'single') return '单选题';
    if (kind === 'fill') return '填空题';
    if (kind === 'short') return '简答题';
    return paperKindLabel(kind);
  };

  const optsHtml = (opts, cls, marks) => '<div class="' + (cls || 'pq-opts') + '">' + (opts || []).map((o2, i) => {
    const txt = normOptionText(o2);
    const hit = Array.isArray(marks) && marks.indexOf(txt) >= 0;
    return '<div class="pq-opt' + (hit ? ' pq-opt-correct' : '') + '"><span class="pq-letter">' + letters[i] + '．</span>' + esc(txt) + (hit ? '<span class="pq-mark">✓</span>' : '') + '</div>';
  }).join('') + '</div>';

  // 答案版里标记正确选项（题组类共用选项没法统一标，交给题下参考答案说明）
  const optMarksOf = q => {
    if (!withAns || !q || q.type !== 'choice' || isSharedGroup(q) || isClozeGroup(q)) return null;
    return choiceCorrectIndices(q).map(i => normOptionText((q.options || [])[i])).filter(Boolean);
  };

  const qHtml = (it, no) => {
    const q = it.view || it.q;
    const tag = tagOf(q);
    const parts = (q.type === 'short_answer' && q.parts && q.parts.length) ? q.parts : null;
    let body = '';
    if (parts) {
      if (q.lead) body += '<div class="pq-text">' + esc(q.lead) + '</div>';
      body += imgHtml(q, it.kpId);
      body += '<div class="pq-parts">' + parts.map((p, i) =>
        '<div class="pq-part"><div class="pq-part-q">' + esc(p.no || ('(' + (i + 1) + ')')) + ' ' + esc(p.text || '') + '</div>' + (withAns ? '' : linesHtml(3)) + '</div>').join('') + '</div>';
    } else {
      body += '<div class="pq-text">' + esc(q.text || '') + '</div>' + imgHtml(q, it.kpId);
      if (q.type === 'choice' && isSharedGroup(q)) {
        body += '<div class="pq-shared-note">共用选项：</div>' + optsHtml(q.options);
        body += (q.subs || []).map((s, i) => '<div class="pq-sub"><span>' + esc((s.subNo || ('(' + (i + 1) + ')')) + ' ' + (s.text || '')) + '</span><span class="pq-bracket">（　　　）</span></div>').join('');
      } else if (q.type === 'choice' && isClozeGroup(q)) {
        body += '<div class="pq-shared-note">每空从对应的一组里选一个：</div>';
        body += (q.subs || []).map((s, i) => '<div class="pq-sub"><div>' + esc((s.subNo || ('(' + (i + 1) + ')')) + ' 第 ' + (i + 1) + ' 空') + '</div>' + optsHtml(s.options, 'pq-opts pq-sub-opts') + '</div>').join('');
      } else if (q.type === 'choice') {
        body += optsHtml(q.options, null, optMarksOf(q));
      } else if (q.type === 'fill_blank') {
        if (withAns) {
          const arr = Array.isArray(q.answer) ? q.answer : [q.answer || '（原文没给答案）'];
          if ((q.blanks || []).length > 1) {
            body += '<div class="pq-blanks">' + q.blanks.map((b, i) => '空' + (i + 1) + '：<span class="pq-fill-ans">' + esc(arr[i] != null ? arr[i] : '') + '</span>').join('　　') + '</div>';
          } else {
            body += '<div class="pq-blanks">答：<span class="pq-fill-ans">' + esc(arr.join('；')) + '</span></div>';
          }
        } else if ((q.blanks || []).length > 1) {
          body += '<div class="pq-blanks">' + q.blanks.map((b, i) => '空' + (i + 1) + '：<span class="pq-ul"></span>').join('　　') + '</div>';
        } else {
          body += '<div class="pq-blanks">答：<span class="pq-ul pq-ul-wide"></span></div>';
        }
      } else if (!withAns) {
        body += linesHtml(5);
      }
    }
    const ansBlock = withAns ? ansInlineHtml(it) : '';
    return '<div class="pq' + (q.type === 'short_answer' ? ' pq-long' : '') + '"><div class="pq-no">' + no + '．<span class="pq-tag">（' + tag + '）</span></div>' + body + ansBlock + '</div>';
  };

  const choiceAnswer = q => {
    return esc(choiceCorrectDisplay(q, '　') || q.answer || '（原文没给答案）');
  };

  const shortAnswer = q => {
    if (q.parts && q.parts.length && q.partsAnswers && q.partsAnswers.length) {
      return q.parts.map((p, i) => '<div class="pq-ans-part"><span class="pq-ans-no">' + esc(p.no || ('(' + (i + 1) + ')')) + '</span> ' + esc(q.partsAnswers[i] || '（这一问的答案没能从原文拆出来，见整题答案）') + '</div>').join('');
    }
    return '<span class="pq-pre">' + esc(q.answer || '（原文没给答案）') + '</span>';
  };

  const ansInlineHtml = it => {
    const q = it.view || it.q;
    let a = '';
    if (q.type === 'choice' && isClozeGroup(q)) a = esc(clozeChoiceDisplay(q, '；'));
    else if (q.type === 'choice' && isSharedGroup(q)) a = esc(sharedChoiceDisplay(q, '；'));
    else if (q.type === 'choice') a = choiceAnswer(q);
    else if (q.type === 'fill_blank') a = '<span class="pq-pre">' + esc(Array.isArray(q.answer) ? q.answer.join('；') : (q.answer || '（原文没给答案）')) + '</span>';
    else a = shortAnswer(q);
    const expl = q.explanation ? '<div class="pq-ans-sub"><b>解析：</b>' + esc(q.explanation) + '</div>' : '';
    const know = q.knowledge ? '<div class="pq-ans-sub"><b>知识点：</b>' + esc(q.knowledge) + '</div>' : '';
    return '<div class="pq-inline-ans"><div class="pq-ans-main"><b>参考答案：</b>' + a + '</div>' + expl + know + '</div>';
  };

  const total = list.reduce((s, x) => s + examFullScore(x.view || x.q), 0);
  const d = new Date();
  const dateStr = (d.getFullYear()) + '年' + (d.getMonth() + 1) + '月' + (d.getDate()) + '日';
  const title = esc(opt.title || '随机组卷');
  const css = `
    @page { size: A4; margin: 15mm 14mm 16mm; }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; }
    body { font-family: "Times New Roman", "SimSun", "Songti SC", "Noto Serif CJK SC", serif; font-size: 10.5pt; line-height: 1.8; color: #000; }
    .pq-page { background: #fff; }
    .pq-head { text-align: center; border-bottom: 1.5pt solid #000; padding-bottom: 8pt; margin-bottom: 12pt; }
    .pq-head h1 { font-size: 16pt; margin: 0 0 8pt; letter-spacing: .08em; }
    .pq-meta { display: flex; justify-content: space-between; font-size: 10pt; max-width: 560pt; margin: 0 auto 4pt; }
    .pq-sub { font-size: 9pt; color: #333; }
    .pq { margin: 0 0 11pt; break-inside: avoid; page-break-inside: avoid; }
    .pq-long { break-inside: auto; page-break-inside: auto; }
    .pq-no { font-weight: bold; break-after: avoid; page-break-after: avoid; }
    .pq-tag { font-weight: normal; }
    .pq-text { white-space: pre-wrap; word-break: break-word; }
    .pq-imgs { margin: 4pt 0; }
    .pq-imgs img { display: block; max-width: 100%; max-height: 72mm; margin: 5pt auto; }
    .pq-opts { margin: 2pt 0 0 12pt; }
    .pq-opt { display: inline-block; vertical-align: top; margin-right: 18pt; max-width: 100%; }
    .pq-opt-correct { font-weight: 600; }
    .pq-mark { margin-left: 2pt; font-weight: bold; }
    .pq-letter { margin-right: 1pt; }
    .pq-shared-note { margin: 2pt 0 0 12pt; font-weight: bold; }
    .pq-sub { margin: 2pt 0 0 12pt; }
    .pq-bracket { margin-left: 8pt; }
    .pq-sub-opts { margin: 1pt 0 2pt 12pt; }
    .pq-blanks { margin: 4pt 0 0 12pt; }
    .pq-ul { display: inline-block; border-bottom: 1px solid #000; width: 96pt; height: 1.1em; vertical-align: baseline; }
    .pq-ul-wide { width: 220pt; }
    .pq-fill-ans { font-weight: 600; border-bottom: 1px solid #000; padding: 0 3pt; }
    .pq-part { margin: 2pt 0 0 12pt; }
    .pq-part-q { break-after: avoid; page-break-after: avoid; }
    .pq-lines { margin-top: 4pt; }
    .pq-lines .ln { border-bottom: .6pt solid #888; height: 24pt; }
    .pq-inline-ans { margin: 4pt 0 0 12pt; padding: 3pt 6pt; border-left: 2.5pt solid #000; background: #f2f2f2; font-size: 9.5pt; line-height: 1.65; break-inside: avoid; page-break-inside: avoid; }
    .pq-ans-main { font-weight: bold; }
    .pq-ans-main .pq-pre, .pq-ans-main .pq-ans-part { font-weight: normal; }
    .pq-pre { white-space: pre-wrap; }
    .pq-ans-part { margin-left: 12pt; }
    .pq-ans-sub { font-size: 9.5pt; color: #222; margin-top: 1pt; }
    @media screen {
      body { background: #e9e9e9; padding: 24px 0; }
      .pq-page { width: 210mm; min-height: 297mm; margin: 0 auto; padding: 15mm 14mm 16mm; box-shadow: 0 2px 14px rgba(0,0,0,.18); }
    }
    @media print { .pq-page { width: auto; padding: 0; margin: 0; } }
  `;

  const qs = list.map((it, i) => qHtml(it, i + 1)).join('');

  return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + title + ' 打印版</title><style>' + css + '</style></head><body><div class="pq-page">' +
    '<header class="pq-head"><h1>' + title + '</h1>' +
    '<div class="pq-meta"><span>姓名：____________</span><span>学号：____________</span><span>班级：____________</span><span>得分：________</span></div>' +
    '<div class="pq-sub">共 ' + list.length + ' 题 · 满分 ' + total + ' 分 · ' + dateStr + '</div></header>' +
    '<main>' + qs + '</main></div></body></html>';
}

// 用当前卷面打开打印窗口：题序、选项顺序与屏幕上这份卷子完全一致；可印空白卷或附答案版
function paperPrintWindow(answers) {
  const st = examState;
  if (!st || !st.list || !st.list.length) { toast('没有可打印的卷子', 'error'); return; }
  const kp0 = examKp();
  const kpMain = (st.kpId ? (proj().kps || []).find(k => k && k.id === st.kpId) : null) || kp0;
  const items = st.list.map(x => ({ q: x.q, view: x.view || null, kpId: x.kpId || (kp0 && kp0.id) || '' }));
  const title = st.paper
    ? (st.paper.title || (st.paper.cfg && st.paper.cfg.title) || '随机组卷')
    : (kpDisplayTitle(kpMain, '练习组') + ' · 模拟考试');
  const html = paperPrintHtml(items, { title: title, kps: proj().kps || [], bank: imageBank, answers: !!answers });
  const w = window.open('', '_paper_print');
  if (!w) { toast('打印窗口被浏览器拦截了，请允许弹出窗口后重试', 'error'); return; }
  w.document.open();
  w.document.write(html + '<script>window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},150);});<\/script>');
  w.document.close();
  toast(answers ? '已生成答案版打印页，可在打印窗口里存为 PDF' : '已生成空白试卷，可在打印窗口里存为 PDF', 'success');
}

// 页面关闭/刷新前兜底保存随机卷草稿（正常情况下点「退出（不交卷）」已经即时保存）
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('pagehide', function () {
    try {
      if (typeof examState !== 'undefined' && examState && examState.paper && !examState.submitted) {
        if (typeof examSaveInput === 'function' && document.getElementById('examBody')) examSaveInput();
        paperSaveDraft();
      }
    } catch (e) {}
  });
}
