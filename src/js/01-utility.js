// ──────────────────────────────────────
// 1. UTILITY
// ──────────────────────────────────────
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
// 放进 onclick/onchange 里当字符串参数用：先按 JS 字符串规则转义，再按 HTML 属性转义
function jsStr(v) {
  return escapeHtml(JSON.stringify(String(v == null ? '' : v)));
}
// 去掉题干开头遗留的题型标注，如「【单选题】」；只处理常见题型名，不动【材料】等前缀
function stripQuestionTypePrefix(text) {
  return String(text || '').replace(/^\s*[【［\[（(]\s*(?:单项选择题?|单项选择?|单选题?|多项选择题?|多项选择?|多选题?|选择题|不定项选择题?|判断题?|填空题?|简答题?|论述题?|计算题?|案例分析题?|名词解释)(?:\s*[,，;；][^】］\]）)]*)?\s*[】］\]）)]\s*/, '');
}
// 图片只接受常见位图的 base64 data URL，避免 SVG / 伪造属性混进 <img>
function safeImageDataUrl(v) {
  const s = String(v == null ? '' : v).trim();
  return /^data:image\/(?:png|jpe?g|gif|webp|bmp);base64,[A-Za-z0-9+/=\s]+$/i.test(s) ? s : '';
}
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }

// 自动备份的文件名：一眼看出是哪个项目、什么时候存的（比 iso 时间戳好认）
function backupFileName(projectName, when) {
  const d = when || new Date();
  const pad = n => String(n).padStart(2, '0');
  const safe = String(projectName || '未命名项目')
    .replace(/[\\/:*?"<>|\s]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || '未命名项目';
  return 'AI智记题库备份_' + safe + '_' +
    d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' +
    pad(d.getHours()) + pad(d.getMinutes()) + '.json';
}

// ──────────────────────────────────────
// 1.5 图片库：与主数据分开存，避免每次答题都序列化几 MB 的 base64
// ──────────────────────────────────────
const IMG_KEY = 'quiz_app_images';
let imageBank = {};
let imageBankStoredKeys = new Set();
async function loadImageBank() {
  let local = {};
  try { local = JSON.parse(localStorage.getItem(IMG_KEY) || '{}') || {}; } catch { local = {}; }
  try {
    const rows = await idbEntries('images');
    const fromDb = {};
    rows.forEach(r => { if (r.value && r.value.dataUrl) fromDb[r.key] = r.value; });
    imageBank = Object.assign({}, local, fromDb);
    imageBankStoredKeys = new Set(Object.keys(imageBank));
    // 把还留在 localStorage 的旧图片迁进 IDB，然后清掉那份大 JSON
    const missing = Object.keys(local).filter(k => !fromDb[k]);
    for (const k of missing) {
      try { await idbPut('images', k, local[k]); } catch (e) { /* 单张失败不影响其他 */ }
    }
    // IDB 已完整接管后，清掉 localStorage 里那份大 JSON，腾出配额
    const allInDb = Object.keys(local).every(k => fromDb[k]);
    if (Object.keys(fromDb).length && allInDb) {
      try { localStorage.removeItem(IMG_KEY); } catch (e) {}
    }
  } catch (e) {
    imageBank = local;  // IDB 不可用就继续用 localStorage
    imageBankStoredKeys = new Set(Object.keys(imageBank));
  }
}
function saveImageBank() {
  const keys = Object.keys(imageBank);
  // 删除的图片要从 IDB 和 localStorage 都清掉，否则越攒越多
  Array.from(imageBankStoredKeys).forEach(k => {
    if (!Object.prototype.hasOwnProperty.call(imageBank, k)) idbDel('images', k).catch(() => {});
  });
  keys.forEach(k => { idbPut('images', k, imageBank[k]).catch(() => {}); });
  try { localStorage.setItem(IMG_KEY, JSON.stringify(imageBank)); }
  catch (e) { /* 图片总量超过 localStorage 配额就只靠 IndexedDB */ }
  imageBankStoredKeys = new Set(keys);
  return true;
}
// 一个知识点（含组级图片）引用的图片 id
function kpImageIds(kp) {
  const ids = new Set();
  ['choice', 'fill_blank', 'short_answer'].forEach(t => {
    ((kp && kp.questions && kp.questions[t]) || []).forEach(q => {
      (q.images || []).forEach(im => { if (im && im.id) ids.add(String(im.id)); });
    });
  });
  ((kp && kp.images) || []).forEach(im => { if (im && im.id) ids.add(String(im.id)); });
  return ids;
}
function projectImageIds(p) {
  const ids = new Set();
  ((p && p.kps) || []).forEach(kp => kpImageIds(kp).forEach(id => ids.add(id)));
  return ids;
}

// 题目快照（答卷回看/随机卷记录里存的精简题）引用的图片 id
function snapshotImageIds(snap) {
  const ids = new Set();
  if (snap && Array.isArray(snap.images)) {
    snap.images.forEach(im => { if (im && im.id) ids.add(String(im.id)); });
  }
  return ids;
}

// 一组题目快照表（{ qid: snap }）里引用的全部图片 id
function snapsMapImageIds(snaps) {
  const ids = new Set();
  if (!snaps || typeof snaps !== 'object') return ids;
  Object.keys(snaps).forEach(k => snapshotImageIds(snaps[k]).forEach(id => ids.add(id)));
  return ids;
}

// 项目内所有仍被保留的数据（题目、组级图、模考快照、卷子记录快照、草稿快照）引用的图片 id
// 删除/清空回收图片时用它判断“还有没有用”，避免删掉后历史答卷里的图裂开
function projectRetainedImageIds(p) {
  const ids = projectImageIds(p);
  ((p && p.kps) || []).forEach(kp => {
    snapsMapImageIds(kp && kp.examSnaps).forEach(id => ids.add(id));
  });
  ((p && p.papers) || []).forEach(rec => snapsMapImageIds(rec && rec.snaps).forEach(id => ids.add(id)));
  const drafts = ((p && p.paperDrafts) || []).concat(p && p.paperDraft ? [p.paperDraft] : []);
  drafts.forEach(d => snapsMapImageIds(d && d.snaps).forEach(id => ids.add(id)));
  return ids;
}

// 某项目里“除了被删知识点 kpId 以外的题库条目外”仍保留的图片引用
function retainedImageIdsExcludingKp(p, excludeKpId) {
  const ids = new Set();
  ((p && p.kps) || []).forEach(kp => {
    if (!kp || kp.id === excludeKpId) return;
    kpImageIds(kp).forEach(id => ids.add(id));
    snapsMapImageIds(kp.examSnaps).forEach(id => ids.add(id));
  });
  ((p && p.papers) || []).forEach(rec => snapsMapImageIds(rec && rec.snaps).forEach(id => ids.add(id)));
  const drafts = ((p && p.paperDrafts) || []).concat(p && p.paperDraft ? [p.paperDraft] : []);
  drafts.forEach(d => snapsMapImageIds(d && d.snaps).forEach(id => ids.add(id)));
  return ids;
}

function imageMimeByName(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bmp') return 'image/bmp';
  return 'image/jpeg';
}

// ──────────────────────────────────────
// 1.6 多选题 / 共用选项题：判定、答案归一、判分（刷题与练习共用）
// ──────────────────────────────────────
// 这道选择题是不是多选：有 multi 标记就听标记（false 也算数，不再反推——
// 选项原文里自带分号（如「5000㎡；2500㎡」）时，靠答案里的分号反推会把单选题误判成多选）；
// 只有老数据完全没写 multi 字段时，才从答案写法反推
function isMultiQuestion(q) {
  if (!q || q.type !== 'choice' || q.judge) return false;
  if (q.multi === true) return true;
  if (q.multi === false) return false;
  const a = String(q.answer || '').trim();
  if (!a) return false;
  const opts = (q.options || []).map(o => normalizeForMatch(normOptionText(o))).filter(Boolean);
  // 答案整段就是某一个选项的原文：单选（哪怕选项里带分号）
  const whole = normalizeForMatch(a);
  if (opts.some(o => o === whole)) return false;
  const letters = a.replace(/[\s,，、；;．.\-]/g, '').toUpperCase();
  if (/^[A-Z]{2,}$/.test(letters)) {
    const n = (q.options || []).length;
    const idxs = letters.split('').map(l => l.charCodeAt(0) - 65);
    if (idxs.every(i => i >= 0 && i < n) && new Set(idxs).size >= 2) return true;
  }
  // 多个选项原文用；连接：拆开后要能分别对上两个以上不同的选项，才算多选
  if (/[；;]/.test(a) && opts.length > 1) {
    const parts = a.split(/[；;]/).map(s => normalizeForMatch(s)).filter(Boolean);
    const hitIdx = parts.map(p => {
      const exact = opts.findIndex(o => o === p);
      if (exact >= 0) return exact;
      return opts.findIndex(o => o.includes(p) || p.includes(o));
    });
    if (parts.length >= 2 && hitIdx.every(i => i >= 0) && new Set(hitIdx).size >= 2) return true;
  }
  return false;
}

// 把各种写法的答案统一成「正确选项原文数组」
// 兼容：ABC / A、C / "选项原文；选项原文" / 单个选项原文
function multiAnswerTexts(q) {
  const opts = (q.options || []).map(normOptionText);
  const a = String(q.answer || '').trim();
  if (!a) return [];
  const letters = a.replace(/[\s,，、；;．.\-]/g, '').toUpperCase();
  if (/^[A-Z]+$/.test(letters)) {
    const idxs = letters.split('').map(l => l.charCodeAt(0) - 65);
    if (idxs.every(i => i >= 0 && i < opts.length)) return idxs.map(i => opts[i]).filter(Boolean);
  }
  const parts = a.split(/[；;、,，]/).map(s => s.trim()).filter(Boolean);
  const hits = [];
  parts.forEach(p => {
    const norm = normalizeForMatch(p);
    if (!norm) return;
    const hit = opts.find(o => normalizeForMatch(o) === norm)
      || opts.find(o => normalizeForMatch(o).includes(norm) || norm.includes(normalizeForMatch(o)));
    if (hit && !hits.some(x => normalizeForMatch(x) === normalizeForMatch(hit))) hits.push(hit);
  });
  if (hits.length) return hits;
  const whole = opts.find(o => normalizeForMatch(o) === normalizeForMatch(a));
  return whole ? [whole] : [];
}

// 多选判分：全对才算对。返回 { ok, missed（漏选）, extra（错选/多选）, tier }
// tier 是熟练度档位：full 全对 / partial 没选错但漏选 / wrong 选错了或一个都没选
function gradeMulti(pickedTexts, correctTexts) {
  const norm = s => normalizeForMatch(s);
  const c = (correctTexts || []).map(norm).filter(Boolean);
  const p = (pickedTexts || []).map(norm).filter(Boolean);
  const missed = (correctTexts || []).filter((t, i) => c[i] && !p.includes(c[i]));
  const extra = (pickedTexts || []).filter((t, i) => p[i] && !c.includes(p[i]));
  const ok = c.length > 0 && missed.length === 0 && extra.length === 0;
  let tier = 'full';
  if (!ok) tier = (extra.length === 0 && p.length > 0) ? 'partial' : 'wrong';
  return { ok, missed, extra, tier };
}

// 多选答案的字母写法（用于回显"正确答案：A、C"）
function answerLettersOf(q, correctTexts) {
  const opts = (q.options || []).map(normOptionText);
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return (correctTexts || []).map(t => {
    const i = opts.findIndex(o => normalizeForMatch(o) === normalizeForMatch(t));
    return i >= 0 ? letters[i] : '';
  }).filter(Boolean);
}

// 选项字母只作索引：展示答案时必须和选项原文成对，且按当前卷面顺序排列
function optionLetterAt(i) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return i >= 0 && i < letters.length ? letters[i] : String((i || 0) + 1);
}

// 单选题 / 多选题的正确选项下标，统一按当前 q.options 的顺序升序返回
function choiceCorrectIndices(q) {
  if (!q || q.type !== 'choice') return [];
  const opts = (q.options || []).map(normOptionText).filter(Boolean);
  if (!opts.length) return [];
  if (isMultiQuestion(q)) {
    const texts = multiAnswerTexts(q);
    const out = [];
    texts.forEach(t => {
      const n = normalizeForMatch(t);
      let i = opts.findIndex(o => normalizeForMatch(o) === n);
      if (i < 0) i = opts.findIndex(o => normalizeForMatch(o).includes(n) || n.includes(normalizeForMatch(o)));
      if (i >= 0 && !out.includes(i)) out.push(i);
    });
    return out.sort((a, b) => a - b);
  }
  const raw = String(q.answer || '').trim();
  if (!raw) return [];
  const norm = normalizeForMatch(normOptionText(raw));
  let idx = opts.findIndex(o => normalizeForMatch(o) === norm);
  if (idx < 0) {
    const m = raw.match(/^[（(]?\s*([A-Za-z])(?![A-Za-z])/);
    if (m) {
      const i = m[1].toUpperCase().charCodeAt(0) - 65;
      if (i >= 0 && i < opts.length) idx = i;
    }
  }
  return idx >= 0 ? [idx] : [];
}

// 用户选中的选项下标：传入作答里的字母数组，按当前卷面顺序升序
function choicePickedIndices(q, pickedLetters) {
  const opts = (q && q.options) || [];
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const out = [];
  (pickedLetters || []).forEach(L => {
    const i = letters.indexOf(String(L || '').trim().toUpperCase());
    if (i >= 0 && i < opts.length && !out.includes(i)) out.push(i);
  });
  return out.sort((a, b) => a - b);
}

// 选项下标 → "A．选项原文"，字母始终和原文绑定
function choiceIndicesText(q, indices, sep) {
  const opts = (q && q.options) || [];
  const joiner = sep === undefined ? '、' : sep;
  return (indices || []).map(i => {
    const txt = normOptionText(opts[i] === undefined ? '' : opts[i]);
    return optionLetterAt(i) + '．' + txt;
  }).filter(s => !/^[A-Z]．$/.test(s)).join(joiner);
}

// 单选题 / 多选题的正确答案展示：按当前卷面顺序，字母 + 原文
function choiceCorrectDisplay(q, sep) {
  const idxs = choiceCorrectIndices(q);
  if (idxs.length) return choiceIndicesText(q, idxs, sep);
  return String((q && q.answer) || '');
}

// 共用选项题整组答案展示：每小题都带字母和共用选项原文
function sharedChoiceDisplay(q, sep) {
  const opts = ((q && q.options) || []).map(normOptionText);
  const joiner = sep === undefined ? '；' : sep;
  return ((q && q.subs) || []).map((s, i) => {
    const idx = sharedSubAnswerIdx(q, s);
    const no = s.subNo || ('(' + (i + 1) + ')');
    return no + (idx >= 0 ? optionLetterAt(idx) + '．' + (opts[idx] || '') : '（未定）');
  }).join(joiner);
}

// 完型填空整组答案展示：每个空带自己那组选项的字母和原文
function clozeChoiceDisplay(q, sep) {
  const joiner = sep === undefined ? '；' : sep;
  return ((q && q.subs) || []).map((s, i) => {
    const idx = clozeSubAnswerIdx(s);
    const opts = ((s && s.options) || []).map(normOptionText);
    const no = s.subNo || ('(' + (i + 1) + ')');
    return no + (idx >= 0 ? optionLetterAt(idx) + '．' + (opts[idx] || '') : '（未定）');
  }).join(joiner);
}

// 历史答卷只存一份精简的题目快照，避免后续改题库后旧记录对不上
// 若题目本身没绑图而所属练习组/知识点有组级图，把组级图也存进快照，删组后回看仍能看图
function reviewQuestionSnapshot(q, kp) {
  if (!q || typeof q !== 'object') return null;
  const keys = ['id', 'type', 'originType', 'judge', 'multi', 'text', 'options', 'answer', 'explanation', 'knowledge', 'blanks', 'subs', 'parts', 'partsAnswers', 'lead', 'images', 'score', 'num', 'shared', 'kind'];
  const out = {};
  keys.forEach(k => {
    if (q[k] === undefined) return;
    try { out[k] = JSON.parse(JSON.stringify(q[k])); }
    catch (e) { out[k] = q[k]; }
  });
  if ((!out.images || !out.images.length) && kp && Array.isArray(kp.images) && kp.images.length) {
    try { out.images = JSON.parse(JSON.stringify(kp.images)); }
    catch (e) { out.images = kp.images; }
  }
  return out;
}

// ── 共用选项题：整组就是一道题 ──
// 库里存成：一份共用选项 q.options + 若干小题 q.subs（每小题一个答案），
// 这样抽取出来的题数与原文件一致，不会因为拆小题而多出几道。
// 题组式完型填空也是 q.subs，但每个空自带一组选项，不算共用选项题（见 isClozeGroup）
function isSharedGroup(q) {
  return !!(q && q.type === 'choice' && !q.judge && Array.isArray(q.subs) && q.subs.length > 0
    && !(q.subs[0] && Array.isArray(q.subs[0].options) && q.subs[0].options.length > 0));
}

// ── 题组式完型填空：一篇短文里若干个空，每空各有四个选项（整组算一道题）──
// 库里存成 q.subs[i] = { subNo, options:[...], answer:'B' }，q.options 为空。
// 和共用选项题的区别只有一条：共用选项题所有小题共用一份选项，这里每空各有一组。
function isClozeGroup(q) {
  return !!(q && q.type === 'choice' && !q.judge && Array.isArray(q.subs) && q.subs.length > 0
    && q.subs[0] && Array.isArray(q.subs[0].options) && q.subs[0].options.length > 0);
}

// 某一空的答案在它自己那组选项里的下标。答案兼容 'B' / 'B. 人与自然' / '人与自然'
function clozeSubAnswerIdx(sub) {
  const opts = ((sub && sub.options) || []).map(normOptionText);
  const raw = String((sub && sub.answer) || '').trim();
  if (!raw || !opts.length) return -1;
  const lead = raw.match(/^[（(]?\s*([A-Za-z])\b/);
  if (lead) {
    const i = lead[1].toUpperCase().charCodeAt(0) - 65;
    if (i >= 0 && i < opts.length) return i;
  }
  const n = normalizeForMatch(raw);
  if (!n) return -1;
  let i = opts.findIndex(o => normalizeForMatch(o) === n);
  if (i < 0) i = opts.findIndex(o => normalizeForMatch(o).includes(n) || n.includes(normalizeForMatch(o)));
  return i;
}

// 题组式完型填空判分：pickedIdx 与空一一对应（没选记 -1）
// 返回 { ok, tier, perSub:[{subNo,options,pickedIdx,correctIdx,ok}], right, total }
function gradeClozeGroup(q, pickedIdx) {
  const subs = (q && q.subs) || [];
  const perSub = subs.map((s, i) => {
    const correctIdx = clozeSubAnswerIdx(s);
    const p = Array.isArray(pickedIdx) && pickedIdx[i] !== undefined ? pickedIdx[i] : -1;
    return {
      subNo: s.subNo || ('(' + (i + 1) + ')'),
      options: (s.options || []).map(normOptionText),
      pickedIdx: p,
      correctIdx,
      ok: correctIdx >= 0 && p >= 0 && p === correctIdx
    };
  });
  const total = perSub.length;
  const right = perSub.filter(s => s.ok).length;
  let tier = 'full';
  if (right !== total) tier = (right > 0 && total > 0 && right / total >= 0.5) ? 'partial' : 'wrong';
  return { ok: total > 0 && right === total, tier, perSub, right, total };
}

// 题组式完型填空的答案汇总写法："(1)B (2)C …"（每空用的是它自己那组选项的字母）
function clozeAnswerString(q) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  return ((q && q.subs) || []).map((s, i) => {
    const idx = clozeSubAnswerIdx(s);
    return (s.subNo || ('(' + (i + 1) + ')')) + (idx >= 0 ? letters[idx] : '?');
  }).join(' ');
}

// 小题答案 → 共用选项里的下标。兼容 "A" / "A. 土地所有权" / "土地所有权"
function sharedSubAnswerIdx(q, sub) {
  const opts = ((q && q.options) || []).map(normOptionText);
  const raw = String((sub && sub.answer) || '').trim();
  if (!raw || !opts.length) return -1;
  const onlyLetter = raw.match(/^[（(]?\s*([A-Za-z])\s*[)）]?\s*[.．、)）]?\s*$/);
  if (onlyLetter) {
    const i = onlyLetter[1].toUpperCase().charCodeAt(0) - 65;
    return i >= 0 && i < opts.length ? i : -1;
  }
  const leadLetter = raw.match(/^[（(]?\s*([A-Za-z])\s*[)）]?\s*[.．、)）]\s*\S/);
  if (leadLetter) {
    const i = leadLetter[1].toUpperCase().charCodeAt(0) - 65;
    if (i >= 0 && i < opts.length) return i;
  }
  const n = normalizeForMatch(raw);
  if (!n) return -1;
  let i = opts.findIndex(o => normalizeForMatch(o) === n);
  if (i < 0) i = opts.findIndex(o => normalizeForMatch(o).includes(n) || n.includes(normalizeForMatch(o)));
  return i;
}

// 共用选项题判分：pickedIdx 与小题一一对应（没选记 -1）
// 返回 { ok, tier, perSub:[{subNo,text,pickedIdx,correctIdx,ok}], right, total, allAnswered }
function gradeSharedGroup(q, pickedIdx) {
  const subs = (q && q.subs) || [];
  const perSub = subs.map((s, i) => {
    const correctIdx = sharedSubAnswerIdx(q, s);
    const p = Array.isArray(pickedIdx) && pickedIdx[i] !== undefined ? pickedIdx[i] : -1;
    return {
      subNo: s.subNo || ('(' + (i + 1) + ')'),
      text: s.text || '',
      pickedIdx: p,
      correctIdx,
      ok: correctIdx >= 0 && p >= 0 && p === correctIdx
    };
  });
  const total = perSub.length;
  const right = perSub.filter(s => s.ok).length;
  const allAnswered = perSub.every(s => s.pickedIdx >= 0);
  let tier = 'full';
  if (right !== total) tier = (right > 0 && total > 0 && right / total >= 0.5) ? 'partial' : 'wrong';
  return { ok: total > 0 && right === total, tier, perSub, right, total, allAnswered };
}

// 整组答案的汇总写法："(1)A (2)B (3)C"，给题库查看器和导出用
function sharedAnswerString(q) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const subs = (q && q.subs) || [];
  return subs.map((s, i) => {
    const idx = sharedSubAnswerIdx(q, s);
    return (s.subNo || ('(' + (i + 1) + ')')) + (idx >= 0 ? letters[idx] : '?');
  }).join(' ');
}

// 反过来：把 "(1)A (2)B" / "1A 2B" / "A B C" 拆回每小题的答案字母（按小题顺序）
function parseSharedAnswerString(str, count) {
  const s = String(str || '').trim();
  const n = count || 0;
  if (!s) return [];
  const numbered = [];
  const re = /[（(]?\s*(\d{1,3})\s*[)）]?\s*[:：]?\s*([A-Za-z])(?![A-Za-z])/g;
  let m;
  while ((m = re.exec(s))) numbered.push({ no: parseInt(m[1], 10), letter: m[2].toUpperCase() });
  if (numbered.length) {
    const arr = [];
    for (let i = 0; i < (n || numbered.length); i++) arr.push('');
    numbered.forEach(o => { if (o.no >= 1 && o.no <= arr.length) arr[o.no - 1] = o.letter; });
    return arr;
  }
  const letters = s.replace(/[^A-Za-z]/g, '').toUpperCase().split('');
  return letters.slice(0, n || letters.length);
}

// ── 主观题的小问切分（案例分析 / 组合题 / 资料题 / 计算题常见）──
// 只认「(1) (2) (3)…」这种括号编号（全角半角都行），且必须从 1 开始连续递增；
// 不足两问就返回 null —— 宁可整段显示，也不乱切（如答案里 (1)~(9) 分点那种）
function splitSubParts(text) {
  const s = String(text == null ? '' : text).replace(/\r/g, '');
  const re = /[（(]\s*([1-9]\d?)\s*[)）]/g;
  const hits = [];
  let m;
  while ((m = re.exec(s))) hits.push({ n: Number(m[1]), start: m.index, end: m.index + m[0].length });
  if (hits.length < 2) return null;
  let best = null;
  for (let i = 0; i < hits.length; i++) {
    if (hits[i].n !== 1) continue;
    const seq = [hits[i]];
    let want = 2;
    for (let j = i + 1; j < hits.length; j++) {
      if (hits[j].n === want) { seq.push(hits[j]); want++; }
    }
    if (seq.length >= 2 && (!best || seq.length > best.length)) best = seq;
  }
  if (!best) return null;
  const lead = s.slice(0, best[0].start).trim();
  const parts = best.map((h, i) => {
    const to = (i + 1 < best.length) ? best[i + 1].start : s.length;
    return { no: '(' + h.n + ')', text: s.slice(h.end, to).trim() };
  });
  if (!parts.every(p => p.text)) return null;
  return { lead, parts };
}

// 参考答案按同样的小问编号拆开；同一编号出现多次（"(1)" 后又跟 "（1）"）就并进同一问
function splitSubAnswers(answer, count) {
  const s = String(answer == null ? '' : answer).replace(/\r/g, '');
  const n = Math.max(1, Number(count) || 0);
  if (!s || !n) return null;
  const re = /[（(]\s*([1-9]\d?)\s*[)）]/g;
  const hits = [];
  let m;
  while ((m = re.exec(s))) hits.push({ n: Number(m[1]), start: m.index, end: m.index + m[0].length });
  if (!hits.length) return null;
  const seg = {};
  hits.forEach((h, i) => {
    if (h.n < 1 || h.n > n) return;
    const to = (i + 1 < hits.length) ? hits[i + 1].start : s.length;
    const t = s.slice(h.end, to)
      .replace(/^[\s:：、,，;；]+/, '')
      .replace(/\s*答\s*案[：:]\s*$/, '')
      .trim();
    if (!t) return;
    seg[h.n] = seg[h.n] ? (seg[h.n] + ' ' + t).trim() : t;
  });
  const out = [];
  for (let k = 1; k <= n; k++) out.push((seg[k] || '').trim());
  if (!out.some(x => x)) return null;
  return out;
}

// 判分档位的统一说法（刷题、练习、反馈共用）
function tierLabel(tier) {
  return tier === 'full' ? '全对' : tier === 'partial' ? '部分对' : '全错';
}

// 压到最长边 900px 的 JPEG，一张通常 60–120KB，够模型看清，也不至于撑爆本地存储
async function imageBytesToDataUrl(bytes, mime) {
  try {
    const blob = new Blob([bytes], { type: mime });
    const bitmap = await createImageBitmap(blob);
    const max = 900;
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (bitmap.close) bitmap.close();
    return canvas.toDataURL('image/jpeg', 0.72);
  } catch (e) {
    return null;  // SVG 等浏览器解不了的格式直接跳过，不阻塞文字解析
  }
}
