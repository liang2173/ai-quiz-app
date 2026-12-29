// ──────────────────────────────────────
// 16. EXAM（模拟考试）+ 标准题库 JSON 导入
//
// 和「练习」共用同一套题目渲染与熟练度记账，只换会话策略：
//   练习    ：即时反馈、按熟练度重排、错题当场重做
//   模拟考试：固定题序、计时、交卷后统一看解析、算总分、记成绩历史
// ──────────────────────────────────────

// ── 16.1 题目主体渲染（练习与模拟考试共用）──
// o.ns   元素 id 与处理函数名的前缀（'drill' / 'exam'）
// o.mode 'exam' 时不画提交按钮，输入框实时存答案
// o.kp   题目所属的练习组（题目没绑图时回退用组上的图）
function questionImagesHtml(q, kp) {
  const imgs = (q && q.images && q.images.length) ? q.images : ((kp && kp.images) || []);
  const parts = [];
  imgs.forEach(im => {
    const rec = imageBank[im.id];
    const src = rec && safeImageDataUrl(rec.dataUrl);
    if (src) {
      parts.push('<img src="' + escapeHtml(src) + '" alt="图' + escapeHtml(im.marker || '') + '" title="图' + escapeHtml(im.marker || '') + '">');
    }
  });
  return parts.length ? '<div class="q-images">' + parts.join('') + '</div>' : '';
}

// 主观题：材料（lead）+ 小问。整题仍算一道，题数不变；图片插在材料之后、小问之前
function stemPartsHtml(q, imagesHtml) {
  let h = '';
  if (q.lead) h += `<div class="question-text subq-lead">${escapeHtml(stripQuestionTypePrefix(q.lead))}</div>`;
  if (imagesHtml) h += imagesHtml;
  h += '<div class="subq-list">' + (q.parts || []).map(p => `
    <div class="subq-item"><span class="subq-no">${escapeHtml(p.no)}</span><span class="subq-text">${escapeHtml(p.text)}</span></div>`).join('') + '</div>';
  return h;
}

// 逐小问的参考答案；哪一问没从原文拆出来就明说，不假装有答案
function subPartsAnswerHtml(q) {
  const parts = q.parts || [];
  const ans = q.partsAnswers || [];
  return '<div class="subq-ans-list">' + parts.map((p, i) => `
    <div class="subq-ans-item"><span class="subq-no">${escapeHtml(p.no)}</span><span class="subq-ans-text">${escapeHtml(ans[i] || '（这一问的答案没能从原文拆出来，见整题答案）')}</span></div>`).join('') + '</div>';
}

function questionBodyHtml(q, o) {
  const opt = o || {};
  const ns = opt.ns || 'drill';
  const exam = opt.mode === 'exam';
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const typeLabel = questionTypeLabel(q.type, q);
  const shared = q.type === 'choice' && isSharedGroup(q);
  const cloze = q.type === 'choice' && isClozeGroup(q);
  const multi = q.type === 'choice' && !shared && !cloze && isMultiQuestion(q);
  const oninput = exam ? ' oninput="examSaveInput()"' : '';
  const submitLabel = opt.submitLabel || '提交';

  const badgeLabel = typeLabel + (exam ? ' · 本题 ' + fmtScore(examFullScore(q)) + ' 分' : '');
  let html = `<div class="question-type-badge ${badgeClass(q.type, q)}" style="display:inline-block;margin-bottom:8px;">${escapeHtml(badgeLabel)}</div>`;
  if (shared) {
    html += `<div><span class="shared-note">🔗 共用选项题 · 共 ${q.subs.length} 小题（整组算一道题）</span></div>`;
  } else if (q.shared) {
    const parts = ['🔗 共用选项题'];
    if (q.shared.subNo) parts.push('小题 ' + q.shared.subNo);
    if (q.shared.groupSize) parts.push('共 ' + q.shared.groupSize + ' 小题');
    html += `<div><span class="shared-note">${escapeHtml(parts.join(' · '))}</span></div>`;
  }
  if (!exam && q.num) html += `<div style="font-size:.75rem;color:var(--text-muted);margin-bottom:4px;">原题号 ${escapeHtml(q.num)}</div>`;
  const parts = (q.type === 'short_answer' && q.parts && q.parts.length) ? q.parts : null;
  if (parts) {
    html += `<div style="font-size:.75rem;color:var(--text-muted);margin-bottom:6px;">共 ${parts.length} 问（整题算一道题）</div>`;
    html += stemPartsHtml(q, questionImagesHtml(q, opt.kp));
  } else {
    html += `<div class="question-text">${escapeHtml(stripQuestionTypePrefix(q.text))}</div>`;
    html += questionImagesHtml(q, opt.kp);
  }

  if (shared) {
    const opts = (q.options || []).map(normOptionText);
    html += '<div class="multi-hint">每小题从下面这份共用选项里选一个' + (exam ? '' : '，选完点「提交」') + '</div>';
    html += '<div class="shared-opts">' + opts.map((o2, i) => `
      <div class="shared-opt-line"><span class="shared-opt-letter">${letters[i]}</span><span>${escapeHtml(o2)}</span></div>`
    ).join('') + '</div>';
    q.subs.forEach((s, i) => {
      html += `<div class="shared-sub" data-sub="${i}">
        <div class="shared-sub-text">${escapeHtml((s.subNo || ('(' + (i + 1) + ')')) + ' ' + (s.text || ''))}</div>
        <div class="shared-sub-btns">` + opts.map((o2, k) => `
          <button class="option-btn" data-sub="${i}" data-letter="${letters[k]}" onclick="${ns}PickShared(${i},'${letters[k]}')"><span class="opt-letter">${letters[k]}</span></button>`
        ).join('') + `</div>
        <div class="shared-sub-result" id="${ns}SharedResult-${i}"></div>
      </div>`;
    });
    if (!exam) {
      html += `<div class="btn-row drill-submit-row" style="margin-top:10px;">
        <button class="btn btn-primary" onclick="${ns}Submit()">${submitLabel}</button>
        <button class="btn btn-ghost" onclick="${ns}Submit(true)">我忘了</button>
      </div>`;
    }
  } else if (cloze) {
    const subs = q.subs || [];
    html += `<div><span class="shared-note">🧩 完型填空 · 共 ${subs.length} 空（整组算一道题）</span></div>`;
    html += '<div class="multi-hint">短文里的 1、2、3… 对应下面各空，每个空只能从自己那组选项里选一个' + (exam ? '' : '，选完点「提交」') + '</div>';
    subs.forEach((s, i) => {
      const opts = (s.options || []).map(normOptionText);
      html += `<div class="shared-sub cloze-sub" data-sub="${i}">
        <div class="shared-sub-text">${escapeHtml((s.subNo || ('(' + (i + 1) + ')')) + ' 第 ' + (i + 1) + ' 空')}</div>
        <div class="shared-sub-btns cloze-opts">` + opts.map((o2, k) => `
          <button class="option-btn" data-sub="${i}" data-letter="${letters[k]}" onclick="${ns}PickShared(${i},'${letters[k]}')"><span class="opt-letter">${letters[k]}</span><span>${escapeHtml(o2)}</span></button>`
        ).join('') + `</div>
        <div class="shared-sub-result" id="${ns}SharedResult-${i}"></div>
      </div>`;
    });
    if (!exam) {
      html += `<div class="btn-row drill-submit-row" style="margin-top:10px;">
        <button class="btn btn-primary" onclick="${ns}Submit()">${submitLabel}</button>
        <button class="btn btn-ghost" onclick="${ns}Submit(true)">我忘了</button>
      </div>`;
    }
  } else if (q.type === 'choice') {
    if (multi) html += '<div class="multi-hint">多选题 · 可选多个选项' + (exam ? '' : '，选完点「提交」，全对才算对') + '</div>';
    html += '<div class="options-list">' + (q.options || []).map((o2, i) => `
      <button class="option-btn${multi ? ' multi-opt' : ''}" data-letter="${letters[i]}" onclick="${multi ? ns + "Toggle('" + letters[i] + "')" : ns + "Choose('" + letters[i] + "')"}">
        <span class="opt-letter">${letters[i]}</span><span>${escapeHtml(normOptionText(o2))}</span>
      </button>`).join('') + '</div>';
    if (multi && !exam) {
      html += `<div class="btn-row drill-submit-row" style="margin-top:10px;">
        <button class="btn btn-primary" onclick="${ns}Submit()">${submitLabel}</button>
        <button class="btn btn-ghost" onclick="${ns}Submit(true)">我忘了</button>
      </div>`;
    }
  } else if (q.type === 'fill_blank') {
    const blanks = q.blanks || [];
    if (blanks.length > 1) {
      html += '<div id="' + ns + 'Blanks">' + blanks.map((b, i) => `
        <div class="multi-blank-row">
          <span class="blank-label">空${i + 1}</span>
          <input type="text" class="multi-blank-input" data-index="${i}" placeholder="输入第${i + 1}个空的答案..." autocomplete="off"${oninput}>
        </div>`).join('') + '</div>';
    } else {
      html += `<div class="input-wrap"><input type="text" id="${ns}Text" placeholder="输入答案..." autocomplete="off"${oninput}></div>`;
    }
    if (!exam) {
      html += `<div class="btn-row drill-submit-row" style="margin-top:10px;">
        <button class="btn btn-primary" onclick="${ns}Submit()">${submitLabel}</button>
        <button class="btn btn-ghost" onclick="${ns}Submit(true)">我忘了</button>
      </div>`;
    }
  } else {
    if (parts) {
      // 每问一个小框，整题仍一个总分
      html += '<div class="subq-ans-list">' + parts.map((p, i) => `
        <div class="subq-ans-row"><span class="subq-ans-no">${escapeHtml(p.no)}</span><textarea class="subq-ans-input" data-part="${i}" placeholder="第 ${i + 1} 问作答（可留空）"${oninput}></textarea></div>`).join('') + '</div>';
    } else {
      html += `<div class="input-wrap"><textarea id="${ns}Area" placeholder="先自己写一遍，再看参考答案"${oninput}></textarea></div>`;
    }
    if (!exam) {
      html += `<div class="btn-row drill-submit-row" style="margin-top:10px;">
        <button class="btn btn-primary" onclick="${ns}Submit()">提交并看答案</button>
        <button class="btn btn-ghost" onclick="${ns}Submit(true)">我忘了</button>
      </div>`;
    }
  }
  return html;
}

// ── 16.2 熟练度记账（练习与模拟考试共用）──
// 只动题目自身和全局统计，不碰会话状态（错题重排、当场重做那些归练习管）
// tier：'full' 全对 / 'partial' 部分对 / 'wrong' 全错
function masteryRecord(q, tier) {
  const t = tier || 'wrong';
  q.tries = (q.tries || 0) + 1;
  if (t === 'full') q.correct = (q.correct || 0) + 1;
  if (t === 'partial') q.partial = (q.partial || 0) + 1;
  q.lastWrong = t === 'wrong';
  q.lastPartial = t === 'partial';
  const p = proj();
  p.stats.count = (p.stats.count || 0) + 1;
  p.stats.attempts = (p.stats.attempts || 0) + 1;
  if (t === 'full') p.stats.correct = (p.stats.correct || 0) + 1;
  if (t === 'partial') p.stats.partial = (p.stats.partial || 0) + 1;
  p.lastActiveAt = Date.now();
}

// ── 16.3 标准题库 JSON 解析 ──
// 认得的学习通题型写法 → 内部种类。同义词表放在一起，别人换个平台只要加一行
function jsonTypeKind(type) {
  const t = String(type || '').replace(/\s+/g, '');
  if (!t) return '';
  if (/^单选/.test(t) || t === '选择题' || /^判断/.test(t)) return 'single';
  if (/^多选/.test(t) || t === '不定项') return 'multi';
  if (/共用选项|^题组/.test(t)) return 'shared';
  if (/^填空/.test(t)) return 'fill';
  if (/完型填空|完形填空/.test(t)) return 'cloze';
  if (/案例分析|组合题|资料题|计算题|简答|名词解释|论述|问答/.test(t)) return 'subjective';
  return '';
}

// 填空题答案里的编号拆成多个空："(1) 甲\n(2) 乙"、"(1)\n甲\n(2)\n乙" 都能拆
function parseBlanksFromAnswer(answer) {
  const s = String(answer == null ? '' : answer).replace(/\r/g, '').trim();
  if (!s) return [];
  const re = /[（(]\s*(\d{1,3})\s*[)）]/g;
  const marks = [];
  let m;
  while ((m = re.exec(s))) marks.push({ start: m.index, end: m.index + m[0].length });
  if (marks.length < 2) return [];
  const out = [];
  marks.forEach((mk, i) => {
    const from = mk.end;
    const to = (i + 1 < marks.length) ? marks[i + 1].start : s.length;
    const seg = s.slice(from, to).replace(/^[\s:：、,，;；]+/, '').replace(/[\s。.;；,，]+$/, '').trim();
    if (seg) out.push(seg);
  });
  return out.length >= 2 ? out : [];
}

// 一道原始题目 → 内部统一格式。不分配 id，方便在沙箱里单测
function normalizeQuestionItem(raw, idx) {
  const res = { ok: false, item: null, reason: '' };
  if (!raw || typeof raw !== 'object') { res.reason = '不是题目对象'; return res; }
  const kind = jsonTypeKind(raw.type);
  if (!kind) { res.reason = '不认识的题型：' + (raw.type || '(空)'); return res; }

  // body：字符串直接拼，{img:N} 记成图片占位
  const bodyParts = [];
  const images = [];
  const inlineImages = [];
  const body = Array.isArray(raw.body) ? raw.body : (raw.body == null ? [] : [raw.body]);
  body.forEach(part => {
    if (part && typeof part === 'object') {
      if (part.img !== undefined && part.img !== null) {
        const v = part.img;
        const inlineUrl = typeof v === 'string' ? safeImageDataUrl(v)
          : (v && typeof v === 'object' ? safeImageDataUrl(v.dataUrl) : '');
        // 图自带 base64（一站式 JSON）：直接收下，不用再配 imgN 文件
        if (inlineUrl) {
          inlineImages.push({
            dataUrl: inlineUrl,
            marker: images.length + inlineImages.length + 1,
            name: (v && typeof v === 'object' && v.name) ? String(v.name) : ''
          });
        } else {
          images.push(String(v));
        }
      } else if (part.text) bodyParts.push(String(part.text));
    } else if (part != null) {
      bodyParts.push(String(part));
    }
  });
  const text = bodyParts.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const analysis = Array.isArray(raw.analysis) ? raw.analysis.join('\n') : String(raw.analysis || '');
  const knowledgeList = Array.isArray(raw.knowledge) ? raw.knowledge.map(x => String(x == null ? '' : x).trim()).filter(Boolean) : null;
  const knowledge = knowledgeList ? knowledgeList.join('、') : String(raw.knowledge || '');
  // 可选 kpText：该知识点的完整背诵正文，与卡片标题（knowledge → content）分离存放
  const kpText = String(raw.kpText != null ? raw.kpText : (raw.kpContent != null ? raw.kpContent : '')).trim();
  const answer = String(raw.answer == null ? '' : raw.answer).trim();
  const score = parseFloat(raw.score);

  const item = {
    no: raw.no != null ? String(raw.no) : String((idx || 0) + 1),
    originType: String(raw.type || '').trim(),
    kind,
    text,
    images,
    inlineImages,
    score: (isFinite(score) && score > 0) ? score : 0,
    answer,
    explanation: analysis.trim(),
    knowledge: knowledge.trim(),
    knowledgeCount: knowledgeList ? knowledgeList.length : (knowledge.trim() ? 1 : 0),
    kpText,
    options: [],
    subs: null,
    blanks: null,
    multi: false,
    needsAnswer: !answer
  };

  if (kind === 'single' || kind === 'multi') {
    item.options = (Array.isArray(raw.options) ? raw.options : []).map(o => normOptionText(o)).filter(Boolean);
    item.multi = kind === 'multi';
    if (!item.options.length) { res.reason = '选择题没有选项'; return res; }
  } else if (kind === 'shared') {
    const subs = (Array.isArray(raw.subquestions) ? raw.subquestions : []).map(s => String(s == null ? '' : s).trim()).filter(Boolean);
    item.options = (Array.isArray(raw.options) ? raw.options : []).map(o => normOptionText(o)).filter(Boolean);
    if (!subs.length) { res.reason = '共用选项题没有小题'; return res; }
    if (!item.options.length) { res.reason = '共用选项题没有选项'; return res; }
    const letters = parseSharedAnswerString(answer, subs.length);
    item.subs = subs.map((s, i) => {
      const m = s.match(/^[（(]\s*(\d{1,3})\s*[)）]\s*/);
      return {
        subNo: m ? '(' + m[1] + ')' : ('(' + (i + 1) + ')'),
        text: m ? s.slice(m[0].length).trim() : s,
        answer: letters[i] || ''
      };
    });
    if (answer && letters.some(x => !x)) item.needsAnswer = true;
  } else if (kind === 'fill') {
    const blanks = parseBlanksFromAnswer(answer);
    if (blanks.length) item.blanks = blanks;
  } else if (kind === 'cloze') {
    // 题组式完型填空：短文里若干空，每空自带一组选项（gestalt）
    const gestalt = (Array.isArray(raw.gestalt) ? raw.gestalt : [])
      .filter(g => g && Array.isArray(g.options) && g.options.length);
    if (gestalt.length) {
      const ansLetters = parseSharedAnswerString(answer, gestalt.length);
      item.subs = gestalt.map((g, i) => ({
        subNo: String(g.no || ('(' + (i + 1) + ')')),
        text: '',
        options: (Array.isArray(g.options) ? g.options : []).map(o => normOptionText(o)).filter(Boolean),
        answer: ansLetters[i] || ''
      }));
      if (!item.subs.every(s => s.answer)) item.needsAnswer = true;
    } else {
      const blanks = parseBlanksFromAnswer(answer);
      if (blanks.length) item.blanks = blanks;
    }
  } else if (kind === 'subjective') {
    // 案例分析 / 组合题 / 资料题 / 计算题：题干里有 (1)(2)(3) 的切成小问，整题仍算一道
    const sp = splitSubParts(text);
    if (sp) {
      item.lead = sp.lead;
      item.parts = sp.parts;
      const pa = splitSubAnswers(answer, sp.parts.length);
      if (pa) item.partsAnswers = pa;
    }
  }

  res.ok = true;
  res.item = item;
  return res;
}

// 整份 JSON → { ok, total, items, unsupported, kinds, err }
function parseQuestionJSON(text) {
  let raw;
  try { raw = JSON.parse(text); }
  catch (e) { return { ok: false, err: '不是合法的 JSON：' + String(e && e.message || e) }; }
  let list = null;
  if (Array.isArray(raw)) list = raw;
  else if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.questions)) list = raw.questions;
    else if (Array.isArray(raw.items)) list = raw.items;
    else if (Array.isArray(raw.data)) list = raw.data;
  }
  if (!list) return { ok: false, err: '没找到题目数组（需要顶层就是数组，或带 questions / items / data 字段）' };

  const items = [];
  const unsupported = [];
  const kinds = {};
  list.forEach((r, i) => {
    const res = normalizeQuestionItem(r, i);
    if (!res.ok) {
      unsupported.push({
        no: (r && r.no != null) ? String(r.no) : String(i + 1),
        type: (r && r.type) ? String(r.type) : '',
        reason: res.reason
      });
      return;
    }
    items.push(res.item);
    kinds[res.item.kind] = (kinds[res.item.kind] || 0) + 1;
  });
  return { ok: true, total: list.length, items, unsupported, kinds };
}

// 一道内部统一格式的题 → 可放进 questions.choice / fill_blank / short_answer 的题目对象
// bindImage(images) 由导入器提供：把 ["1","2"] 换成 [{id,name,marker}]
function buildJSONQuestion(it, idx, title, bindImage) {
  const base = {
    id: uid(), type: '', text: it.text, explanation: it.explanation || '',
    streak: 0, understandOnly: false,
    order: idx,
    num: it.no,
    tries: 0, correct: 0, lastWrong: false, lastPartial: false,
    score: it.score || 0,
    originType: it.originType || '',
    knowledge: it.knowledge || ''
  };
  if (it.needsAnswer) base.needsAnswer = true;
  const imgs = bindImage ? bindImage(it.images || []) : null;
  const allImgs = (imgs || []).slice();
  // 自带 base64 的图：直接进图片库，一个 JSON 就够，不用再选图
  (it.inlineImages || []).forEach((im, k) => {
    const id = im.imageId || ('json:' + (title || 'inline') + ':inline' + (k + 1) + ':' + uid());
    const nm = im.name || ('图' + (im.marker || k + 1));
    imageBank[id] = { dataUrl: im.dataUrl, name: nm };
    allImgs.push({ id, name: nm, marker: im.marker || (k + 1) });
  });
  if (allImgs.length) base.images = allImgs;

  if (it.kind === 'single' || it.kind === 'multi') {
    return {
      type: 'choice',
      q: Object.assign({}, base, {
        type: 'choice',
        options: it.options.slice(),
        answer: it.needsAnswer ? '' : it.answer,
        judge: false,
        multi: it.kind === 'multi'
      })
    };
  }
  if (it.kind === 'shared') {
    const q = Object.assign({}, base, {
      type: 'choice',
      options: it.options.slice(),
      answer: '',
      judge: false,
      multi: false,
      subs: it.subs.map(s => ({ subNo: s.subNo, text: s.text, answer: s.answer, explanation: '' }))
    });
    q.answer = it.needsAnswer ? '' : sharedAnswerString(q);
    return { type: 'choice', q };
  }
  if (it.kind === 'cloze' && it.subs && it.subs.length) {
    // 题组式完型填空：整组算一道题，每空各有一组选项
    const q = Object.assign({}, base, {
      type: 'choice',
      options: [],
      answer: '',
      judge: false,
      multi: false,
      subs: it.subs.map(s => ({
        subNo: s.subNo, text: '', options: (s.options || []).slice(),
        answer: s.answer, explanation: ''
      }))
    });
    q.answer = it.needsAnswer ? '' : clozeAnswerString(q);
    return { type: 'choice', q };
  }
  if (it.kind === 'fill' || it.kind === 'cloze') {
    return {
      type: 'fill_blank',
      q: Object.assign({}, base, {
        type: 'fill_blank',
        answer: it.needsAnswer ? '' : it.answer,
        blanks: (it.blanks && it.blanks.length) ? it.blanks.slice() : null
      })
    };
  }
  const q = Object.assign({}, base, {
    type: 'short_answer',
    answer: it.needsAnswer ? '' : it.answer,
    keywords: []
  });
  if (it.parts && it.parts.length) {
    q.lead = it.lead || '';
    q.parts = it.parts.map(p => ({ no: p.no, text: p.text }));
    if (it.partsAnswers && it.partsAnswers.length === it.parts.length) q.partsAnswers = it.partsAnswers.slice();
  }
  return { type: 'short_answer', q };
}

function jsonHasKnowledge(items) {
  return (items || []).some(it => String((it && it.knowledge) || '').trim());
}

// 按 knowledge 分组，保留题目在原文件里首次出现的顺序
function jsonKnowledgeGroups(items) {
  const map = new Map();
  (items || []).forEach((it, idx) => {
    const knowledge = String((it && it.knowledge) || '').trim();
    const key = knowledge || '__unlabeled__';
    if (!map.has(key)) map.set(key, { knowledge, items: [] });
    map.get(key).items.push({ it, idx });
  });
  return Array.from(map.values());
}

function jsonKnowledgeGroupCount(items) {
  return jsonHasKnowledge(items) ? jsonKnowledgeGroups(items).length : 0;
}

// 「按知识点导入刷题」的准入检查：刷题是三级晋级（选择→填空→简答），只收按三级题组出的 AI 题库。
// 三个条件全过才放行（用真实题库对照过：AI 生成的遥感题库 / 学习通导出的周次作业）：
//   1. 每道题只挂一个知识点出处（knowledge 是单个字符串，或只有一个元素的数组）
//   2. 题型只用刷题支持的：单选（含判断）、多选、填空、简答（名词解释、论述等归简答）；
//      共用选项、完型填空、带小问的主观题不收；带图题可收（刷题与练习引擎优先渲染题级 q.images）
//   3. 按出处分组后，至少一半的知识点组包含两种以上受支持的题型（防"一堆单题知识点标签"）
function jsonStudyEligibility(items, unsupportedCount) {
  const list = items || [];
  const res = { ok: false, reasons: [], total: list.length, groups: 0, crossType: 0, noKnowledge: 0, multiKnowledge: 0, hasParts: 0, hasImages: 0, badKinds: [] };
  if (!list.length) { res.reasons.push('没有可导入的题目'); return res; }
  const allowed = ['single', 'multi', 'fill', 'subjective'];
  const kindName = { shared: '共用选项题', cloze: '完型填空' };
  const badCount = {};
  const groups = new Map();
  list.forEach(it => {
    const k = String((it && it.knowledge) || '').trim();
    const kc = (it.knowledgeCount == null) ? (k ? 1 : 0) : it.knowledgeCount;
    if (!k || !kc) res.noKnowledge++;
    else if (kc > 1) res.multiKnowledge++;
    if (allowed.indexOf(it.kind) < 0) {
      const label = kindName[it.kind] || ('不支持的题型（' + (it.originType || '未知') + '）');
      badCount[label] = (badCount[label] || 0) + 1;
    }
    if (it.kind === 'subjective' && it.parts && it.parts.length) res.hasParts++;
    if ((it.images && it.images.length) || (it.inlineImages && it.inlineImages.length)) res.hasImages++;
    if (k && kc === 1 && allowed.indexOf(it.kind) >= 0) {
      if (!groups.has(k)) groups.set(k, new Set());
      groups.get(k).add(it.kind);
    }
  });
  res.groups = groups.size;
  groups.forEach(set => { if (set.size >= 2) res.crossType++; });
  res.badKinds = Object.keys(badCount).map(k => k + '×' + badCount[k]);
  if (unsupportedCount > 0) res.reasons.push(`有 ${unsupportedCount} 题认不出题型`);
  if (res.noKnowledge) res.reasons.push(`有 ${res.noKnowledge} 题没有知识点出处`);
  if (res.multiKnowledge) res.reasons.push(`有 ${res.multiKnowledge} 题同时挂了多个知识点`);
  if (res.badKinds.length) res.reasons.push('有刷题不收的题型：' + res.badKinds.join('、'));
  if (res.hasParts) res.reasons.push(`有 ${res.hasParts} 道带小问的主观题`);
  if (!res.groups) res.reasons.push('没有能按知识点分组的内容');
  else if (res.crossType * 2 < res.groups) res.reasons.push(`知识点不成套（${res.groups} 个知识点里只有 ${res.crossType} 个包含两种以上题型）`);
  res.ok = res.reasons.length === 0;
  return res;
}

// 内部统一格式 → 一个练习组（一份作业一个组，不晋级、不斩杀，方便整份重做/模拟考）
function buildJSONKP(items, title, bindImage) {
  const questions = { choice: [], fill_blank: [], short_answer: [] };
  (items || []).forEach((it, idx) => {
    const built = buildJSONQuestion(it, idx, title, bindImage);
    questions[built.type].push(built.q);
  });

  const kp = {
    id: uid(),
    content: title + '（练习组）',
    tags: ['导入题库', 'JSON'],
    questions,
    currentLevel: 'choice',
    _peakLevel: null,
    streak: 0,
    weight: 100,
    hidden: false,
    killedAt: null,
    _wasCorrectBefore: false,
    inWrongBook: false,
    wrongCycles: 0,
    masteredAt: null,
    reviewInterval: DEFAULT_REVIEW_DAYS,
    reviewEase: 1.8,
    reviewPasses: 0,
    imported: true,
    drill: true,
    drillRounds: 0,
    examHistory: []
  };
  kp.currentLevel = getLevelOrder(kp)[0] || 'choice';
  return kp;
}

// 带 knowledge 出处的知识点题库 → 按知识点拆成常规 KP，进入「刷题」走选择→填空→简答晋级
function buildJSONKPs(items, title, bindImage) {
  const out = [];
  jsonKnowledgeGroups(items).forEach(group => {
    const questions = { choice: [], fill_blank: [], short_answer: [] };
    group.items.forEach(({ it, idx }) => {
      const built = buildJSONQuestion(it, idx, title, bindImage);
      questions[built.type].push(built.q);
    });
    const order = getLevelOrder({ questions });
    if (!order.length) return;
    const kpText = group.items.map(x => String((x.it && x.it.kpText) || '').trim()).find(Boolean) || '';
    out.push({
      id: uid(),
      content: group.knowledge || (title + ' · 未标注出处'),
      kpText,
      tags: ['导入题库', 'JSON'],
      source: title,
      questions,
      currentLevel: order[0],
      _peakLevel: null,
      streak: 0,
      weight: 100,
      hidden: false,
      killedAt: null,
      _wasCorrectBefore: false,
      inWrongBook: false,
      wrongCycles: 0,
      masteredAt: null,
      reviewInterval: DEFAULT_REVIEW_DAYS,
      reviewEase: 1.8,
      reviewPasses: 0,
      imported: true,
      drill: false,
      examHistory: []
    });
  });
  return out;
}

// ── 16.4 JSON 导入界面 ──
let _jsonState = { files: [], images: {} };

function jsonReset() {
  _jsonState = { files: [], images: {} };
  const a = document.getElementById('jsonFileInput');
  const b = document.getElementById('jsonImgInput');
  if (a) a.value = '';
  if (b) b.value = '';
  const pv = document.getElementById('jsonPreview');
  if (pv) pv.innerHTML = '';
  const st = document.getElementById('jsonStatus');
  if (st) st.textContent = '';
}

function jsonClearSelection() {
  const n = (_jsonState.files || []).length;
  if (!n) { jsonReset(); return; }
  if (!confirm('清空已选的 ' + n + ' 份题库文件？\n\n只会清掉这次导入预览里选的文件，不会影响已经导入的题库。')) return;
  jsonReset();
}

async function jsonFilesChosen(ev) {
  const files = Array.from((ev && ev.target && ev.target.files) || []);
  if (!files.length) return;
  const st = document.getElementById('jsonStatus');
  if (st) st.textContent = '正在读取并压缩内嵌图片…';
  _jsonState.files = [];
  for (const f of files) {
    const base = f.name.replace(/\.[^.]+$/, '');
    const rec = { name: f.name, base, fid: uid(), parsed: null };
    let parsed;
    try { parsed = parseQuestionJSON(await f.text()); }
    catch (e) { parsed = { ok: false, err: '读取失败：' + String(e && e.message || e) }; }
    if (parsed && parsed.ok) {
      try { await normalizeJsonInlineImages(parsed, rec.fid); } catch (e) {}
    }
    rec.parsed = parsed;
    _jsonState.files.push(rec);
  }
  if (st) st.textContent = '';
  renderJsonPreview();
}

// 把内嵌 base64 图片统一压到最长边 900px JPEG（与原图比 base64 不会越压越大，同一份 JSON 里同一张图只存一份 imageBank id）；
// 无法解码的坏图从 inlineImages 移除并记入 it.badImages，由预览与导入拦截点名提示
async function normalizeJsonInlineImages(parsed, fid) {
  const cache = new Map();
  const idByUrl = new Map();
  let imgSeq = 0;
  const compressOne = dataUrl => {
    if (cache.has(dataUrl)) return cache.get(dataUrl);
    const p = (async () => {
      try {
        const m = String(dataUrl).match(/^data:image\/[a-z0-9.+-]+;base64,([\s\S]+)$/i);
        if (!m) return null;
        const bin = atob(m[1].replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return await imageBytesToDataUrl(bytes, 'image/jpeg');
      } catch (e) { return null; }
    })();
    cache.set(dataUrl, p);
    return p;
  };
  for (const it of (parsed && parsed.items) || []) {
    const list = Array.isArray(it.inlineImages) ? it.inlineImages : [];
    const keep = [];
    for (const im of list) {
      const out = await compressOne(im.dataUrl);
      if (!out) { it.badImages = (it.badImages || 0) + 1; continue; }
      im.dataUrl = out;
      if (!idByUrl.has(out)) idByUrl.set(out, 'json:' + (fid || 'inline') + ':inline' + (++imgSeq));
      im.imageId = idByUrl.get(out);
      keep.push(im);
    }
    it.inlineImages = keep;
  }
}

async function jsonImagesChosen(ev) {
  const files = Array.from((ev && ev.target && ev.target.files) || []);
  if (!files.length) return;
  let ok = 0;
  let bad = 0;
  for (const f of files) {
    // 用完整去后缀文件名做 key，不再砍掉前缀，避免两份 JSON 各自的 img1.png 互相覆盖
    const key = f.name.replace(/\.[^.]+$/, '');
    try {
      const buf = await f.arrayBuffer();
      const dataUrl = await imageBytesToDataUrl(new Uint8Array(buf), imageMimeByName(f.name));
      if (dataUrl) { _jsonState.images[key] = { dataUrl, name: f.name }; ok++; }
      else bad++;
    } catch (e) { bad++; }
  }
  const st = document.getElementById('jsonStatus');
  if (st) st.textContent = `旧版配图读入 ${ok} 张` + (bad ? `，${bad} 张读不了（格式不支持）` : '') + '。按文件名 imgN 或「文件名_imgN」与 {"img": N} 配对。';
  renderJsonPreview();
}

function jsonImageKey(fileBase, n) {
  const raw = String(n == null ? '' : n).trim();
  const ns = raw.replace(/^img/i, '');
  const k1 = String(fileBase || '') + '_img' + ns;
  const k2 = 'img' + ns;
  const k3 = ns;
  if (_jsonState.images[k1]) return k1;
  if (_jsonState.images[k2]) return k2;
  if (_jsonState.images[k3]) return k3;
  return '';
}

// 返回这份解析结果里缺图的题目清单（纯函数，便于单测）：外部占位没配上图片、图片写的是链接/路径、内嵌图数据损坏
function jsonMissingImageRows(parsed, hasExtImg) {
  const out = [];
  if (!parsed || !parsed.ok) return out;
  (parsed.items || []).forEach(it => {
    const parts = [];
    const unpaired = (it.images || []).filter(n => !(hasExtImg && hasExtImg(n)));
    if (unpaired.length) {
      const looksLikeUrlOrPath = unpaired.some(v => /^(https?:|data:|blob:|\/|\\|[a-zA-Z]:\\)/i.test(String(v)) || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(v)));
      if (looksLikeUrlOrPath) {
        parts.push('有 ' + unpaired.length + ' 处图片写的是网址/本机路径/文件名，不是内嵌图片数据（如 ' + escapeJsonBrief(unpaired[0]) + '）');
      } else {
        parts.push('有 ' + unpaired.length + ' 处图片占位未配上图片文件（' + unpaired.map(n => 'img' + String(n).replace(/^img/i, '')).join('、') + '）');
      }
    }
    if (it.badImages > 0) parts.push('有 ' + it.badImages + ' 张内嵌图片数据损坏、无法读取');
    if (parts.length) out.push({ no: String(it.no || ''), label: '第 ' + String(it.no || '—') + ' 题', reasons: parts.join('；') });
  });
  return out;
}

function escapeJsonBrief(s) {
  const t = String(s == null ? '' : s);
  return t.length > 40 ? t.slice(0, 40) + '…' : t;
}

// 给 AI Agent 的出题提示词：没有 API Key 时，把它连同资料发给任意 Agent，按仓库里的 AGENTS.md 规范出 JSON
function agentPromptText() {
  return [
    '请先读这两份项目说明（工作流程和完整 JSON 字段规范）：',
    'SKILL.md：https://raw.githubusercontent.com/liang2173/ai-quiz-app/master/SKILL.md',
    'AGENTS.md：https://raw.githubusercontent.com/liang2173/ai-quiz-app/master/AGENTS.md',
    '（仓库主页 https://github.com/liang2173/ai-quiz-app ，在线使用 https://liang2173.github.io/ai-quiz-app/ ）',
    '',
    '我是这个刷题应用的用户。请按 SKILL.md / AGENTS.md 里「把用户的资料出成题库 JSON」的规范，把我接下来发给你的资料（课堂录音/转写稿、带划记批注的 PDF 教材、讲义、课件、作业、思考题、往年题或截图）整理成可以直接导入的标准题库 JSON。',
    '要求：',
    '1. 只依据我给的内容出题；资料里找不到答案就留空，绝不编答案；老师批注、页码、标题、图注、记忆要点等提示语不是考点，不要为它们出题，也不要漏掉真正考点；',
    '2. 先列一份简短的考点清单（考点、出处章节/页码/原文句或录音时间点、依据、建议题型）给我确认，听不清或没覆盖到的标“待核对”；我确认后再出题，我说“直接出”就跳过这步；',
    '3. 每道题用 knowledge 字段标注出处，同一考点用完全相同的 knowledge 字符串，并尽量配齐 单选 / 填空 / 简答 三级题型（缺哪级就按已有题型出）；',
    '4. 带图题必须把图片直接内嵌进 JSON：题干 body 数组里写 {"img": "data:image/jpeg;base64,..."}（不要用 {"img": 1} 配外部图片文件，不要写网盘链接、本机路径或网络图片 URL）。如果你有运行代码/处理文件的能力，请把图片先压到最长边 900px、JPEG 格式再转 base64，最终直接交付一个自带图片的 .json 文件给我，并告诉我只需导入这一个文件；',
    '4.5 每个考点尽量附带可选字段 kpText（字符串）：写这个考点完整的原文段落或背诵要点（多行用 \n 分行，可含公式与易错提醒），同一 knowledge 下的每道题写相同的 kpText（或至少在该组一道题上写全）；程序会把它单独放进知识点的「查看原知识点」展开区，卡片标题仍然只显示 knowledge 短名称；',
    '4.6 填空题三条铁律（防泄底、防字数矛盾、防判分打架）：①横线内要填的答案词绝不出现在题干括号提示里，严禁写（填“某答案”）这类直接报答案的提示；需要二选一只限定范围时写成（填左或右）这种不带引号列词的格式，且题干前半句不要已经把答案原词写出来让学生照抄；②非必要不写“填X字”字数提示，若写必须按横线内实际要填的答案字数核对（“三个字”与“三字”同义，别数到题干已有的词上），提示词写错不如不写；③解析 analysis 里若说“填A或B均可/也可写B”，必须把 A 和 B 一起用中文逗号写进 answer（如 "A，B"），否则程序只认 answer 里的词，会出现解析说对但判分判错；',
    '5. 最后输出一个合法 JSON（放在代码块里；如果你能生成文件，优先直接给 .json 文件），并提醒我保存为 .json 后在「导入 → 导入题库 JSON」里选文件导入即可，不需要另外选图片；',
    '6. 出完自己核对一遍：单选只有一个正确项、多选至少两个正确项、答案能对上选项原文、题型用词符合规范。',
    '',
    '我的资料如下：'
  ].join('\n');
}

function copyAgentPrompt() {
  const txt = agentPromptText();
  const okMsg = '已复制。把它和讲义/作业一起发给任意 AI Agent，拿到 JSON 再回来导入';
  const fallback = () => {
    let copied = false;
    try {
      const ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      copied = !!(document.execCommand && document.execCommand('copy'));
      ta.remove();
    } catch (e) {}
    if (copied) { toast(okMsg, 'success'); return; }
    if (typeof window.prompt === 'function') window.prompt('浏览器不支持一键复制，请手动全选复制下面这段提示词：', txt);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => toast(okMsg, 'success'), fallback);
  } else {
    fallback();
  }
}

function renderJsonPreview() {
  const box = document.getElementById('jsonPreview');
  if (!box) return;
  const files = _jsonState.files;
  if (!files.length) { box.innerHTML = ''; return; }

  const kindName = { single: '单选', multi: '多选', shared: '共用选项', fill: '填空', cloze: '完型填空', subjective: '主观题' };
  const rows = files.map(f => {
    const p = f.parsed;
    if (!p.ok) return `<div class="json-file-row"><strong>${escapeHtml(f.name)}</strong> · <span style="color:var(--danger);">${escapeHtml(p.err)}</span></div>`;
    const kinds = Object.keys(p.kinds).map(k => `${kindName[k] || k} ${p.kinds[k]}`).join('、');
    const needAns = p.items.filter(x => x.needsAnswer).length;
    const missRows = jsonMissingImageRows(p, n => !!jsonImageKey(f.base, n));
    const missNames = missRows.slice(0, 20).map(r => '第 ' + (r.no || '?') + ' 题').join('、') + (missRows.length > 20 ? ` 等 ${missRows.length} 题` : '');
    const missHtml = missRows.length ? `<div style="margin-top:6px;padding:8px 10px;border:1px solid var(--danger);border-radius:8px;background:rgba(220,38,38,.06);font-size:.8rem;color:var(--danger);line-height:1.65;">
      <div><strong>⚠ 缺图拦截：${missRows.length} 道题缺图片，本次会拦住导入（题号：${escapeHtml(missNames)}）</strong></div>
      <details style="margin-top:4px;"><summary style="cursor:pointer;">查看每题具体缺图原因</summary>
        ${missRows.map(r => `<div>· ${escapeHtml(r.label)}：${escapeHtml(r.reasons)}</div>`).join('')}
      </details>
      <div style="margin-top:4px;color:var(--text-secondary);">处理办法：推荐重新生成时让 AI 把图片以 <code>{"img": "data:image/jpeg;base64,..."}</code> 直接写进 JSON；若是旧版 <code>{"img": N}</code> 文件，请在上方「支持的 JSON 格式」底部的「旧版兼容」里选好对应图片，预览不再提示缺图后就能正常导入。</div>
    </div>` : '';
    const unsup = p.unsupported.length
      ? `<details style="margin-top:4px;"><summary style="font-size:.78rem;cursor:pointer;">暂不支持 ${p.unsupported.length} 题（点开看原因）</summary>` +
        p.unsupported.map(u => `<div style="font-size:.78rem;color:var(--text-muted);">第 ${escapeHtml(u.no)} 题 · ${escapeHtml(u.type || '无题型')} · ${escapeHtml(u.reason)}</div>`).join('') +
        '</details>'
      : '';
    const kGroups = jsonKnowledgeGroupCount(p.items);
    const elig = jsonStudyEligibility(p.items, p.unsupported.length);
    const routeLine = !kGroups
      ? '没有 knowledge 出处字段 → 整份作为练习组（不晋级）'
      : (elig.ok
        ? `按 knowledge 拆成 ${kGroups} 个知识点 → 刷题（选择→填空→简答晋级）`
        : `不符合刷题的三级题库结构 → 只能作为整份练习组导入（${escapeHtml(elig.reasons.join('；'))}）`);
    const kpTextGroups = new Set(p.items.filter(x => x.kpText && x.knowledge).map(x => x.knowledge)).size;
    const kpTextLine = kpTextGroups ? `<div style="font-size:.78rem;color:var(--success);margin-top:2px;">📖 已为 ${kpTextGroups} 个知识点内置完整「原知识点」正文（答题后可展开查看；已导入的同名知识点会原地补全正文、保留刷题进度）</div>` : '';
    return `<div class="json-file-row">
      <div><strong>${escapeHtml(f.name)}</strong> · 识别 ${p.items.length}/${p.total} 题</div>
      <div style="font-size:.8rem;color:var(--text-secondary);">${escapeHtml(kinds || '—')}</div>
      <div style="font-size:.8rem;color:var(--text-secondary);">${routeLine}</div>
      ${kpTextLine}
      ${needAns ? `<div style="font-size:.8rem;color:var(--warning);">待补答案 ${needAns} 题（导入后可在题库里补）</div>` : ''}
      ${missHtml}
      ${unsup}
    </div>`;
  }).join('');

  const total = files.reduce((s, f) => s + (f.parsed.ok ? f.parsed.items.length : 0), 0);
  const okFiles = files.filter(f => f.parsed.ok && f.parsed.items.length);
  // 整批都符合三级题库结构才给「按知识点导入刷题」；只要有一份不合格，就只留整份练习组
  const badFiles = okFiles.filter(f => !jsonStudyEligibility(f.parsed.items, f.parsed.unsupported.length).ok);
  const studyFiles = okFiles.filter(f => jsonHasKnowledge(f.parsed.items));
  const studyGroups = studyFiles.reduce((s, f) => s + jsonKnowledgeGroupCount(f.parsed.items), 0);
  const studyTotal = studyFiles.reduce((s, f) => s + f.parsed.items.length, 0);
  const canStudy = studyGroups > 0 && badFiles.length === 0;
  const importBtns = canStudy
    ? `<button class="btn btn-primary" onclick="importJsonToBank('study')">按知识点导入刷题（${studyGroups} 个知识点 · ${studyTotal} 题 · 三级晋级）</button>
       <button class="btn btn-ghost" onclick="importJsonToBank('drill')" title="不拆知识点、不晋级，整份原题反复刷和模拟考试">作为整份练习组导入（不晋级）</button>`
    : `<button class="btn btn-primary" onclick="importJsonToBank('drill')">导入为练习组（共 ${total} 题）</button>` +
      (studyGroups > 0 ? `<div style="font-size:.78rem;color:var(--warning);margin-top:6px;">有文件不符合刷题的三级题库结构，本次整批只能作为练习组导入。</div>` : '');
  const updateLabel = canStudy
    ? `<label style="display:flex;align-items:flex-start;gap:6px;font-size:.8rem;color:var(--text-secondary);margin-bottom:8px;cursor:pointer;line-height:1.5;"><input type="checkbox" id="jsonUpdateExisting" style="margin-top:3px;flex-shrink:0;">同名知识点已存在时，同步更新题目/答案/解析（用于题库错题勘误；保留原刷题进度、晋级层级与错题标记）</label>`
    : '';
  box.innerHTML = rows + `<div style="margin-top:10px;">
    ${updateLabel}
    ${importBtns}
    <button class="btn btn-ghost" onclick="jsonClearSelection()">清空</button>
  </div>`;
}

// 原地同步已有卡片的题目内容（题干/选项/答案/多空/解析），完整保留 id、连对、作答统计、仅了解与卡片进度
function syncExistingKpContent(existKp, newKp) {
  let changed = 0;
  const types = ['choice', 'fill_blank', 'short_answer'];
  types.forEach(t => {
    if (!existKp.questions) existKp.questions = {};
    if (!Array.isArray(existKp.questions[t])) existKp.questions[t] = [];
    const oldList = existKp.questions[t];
    const newList = (newKp.questions && newKp.questions[t]) || [];
    const used = new Set();
    newList.forEach(nq => {
      const norm = s => String(s || '').replace(/\s+/g, '');
      let idx = oldList.findIndex((oq, i) => !used.has(i) && norm(oq.text) === norm(nq.text));
      if (idx < 0) idx = oldList.findIndex((oq, i) => !used.has(i));
      if (idx < 0) {
        oldList.push(nq);
        changed++;
        return;
      }
      used.add(idx);
      const oq = oldList[idx];
      const before = JSON.stringify([oq.text, oq.options, oq.answer, oq.blanks, oq.explanation, oq.multi, oq.judge]);
      oq.text = nq.text;
      if (t === 'choice') {
        oq.options = (nq.options || []).slice();
        oq.multi = !!nq.multi;
        oq.judge = !!nq.judge;
        if (nq.subs) oq.subs = nq.subs; else delete oq.subs;
      }
      oq.answer = nq.answer;
      oq.blanks = nq.blanks ? nq.blanks.slice() : null;
      oq.explanation = nq.explanation || '';
      if (nq.score) oq.score = nq.score;
      if (nq.originType) oq.originType = nq.originType;
      if (nq.images && nq.images.length) oq.images = nq.images;
      if (nq.needsAnswer) oq.needsAnswer = true; else delete oq.needsAnswer;
      const after = JSON.stringify([oq.text, oq.options, oq.answer, oq.blanks, oq.explanation, oq.multi, oq.judge]);
      if (before !== after) changed++;
    });
  });
  return changed;
}

function importJsonToBank(mode) {
  const files = _jsonState.files.filter(f => f.parsed.ok && f.parsed.items.length);
  if (!files.length) { toast('没有可导入的题目', 'error'); return; }
  // 缺图硬拦截：只要有一份可导入文件存在缺图题，整次导入全部取消（不混入任何残题），并点名具体题号与原因
  const missFiles = [];
  files.forEach(f => {
    const rows = jsonMissingImageRows(f.parsed, n => !!jsonImageKey(f.base, n));
    if (rows.length) missFiles.push({ name: f.name, rows });
  });
  if (missFiles.length) {
    const lines = ['本次导入已取消（一道题都没有写入）。', '', '原因：以下题库里有题目缺图片，直接导入会变成缺图残题：', ''];
    missFiles.forEach(m => {
      lines.push('📄 ' + m.name + '（共 ' + m.rows.length + ' 题缺图）');
      m.rows.slice(0, 25).forEach(r => lines.push('  · ' + r.label + '：' + r.reasons));
      if (m.rows.length > 25) lines.push('  · ……另有 ' + (m.rows.length - 25) + ' 题，详见页面预览里的缺图清单');
      lines.push('');
    });
    lines.push('怎么处理：', '1）最省事：把资料发给 AI Agent 时用它直接输出【自带内嵌图片】的 JSON（题干里写 {"img": "data:image/jpeg;base64,..."}），拿到后重新选择 JSON 导入即可；', '2）如果这是以前生成的旧版文件（题干里只有 {"img": 1} 这样的数字占位）：点上方「支持的 JSON 格式（点开看）」→ 底部「旧版兼容」→ 选好对应的图片文件，预览里的红色缺图提示消失后再点导入。');
    alert(lines.join('\n'));
    toast('已拦住本次导入：有 ' + missFiles.reduce((s, m) => s + m.rows.length, 0) + ' 道题缺图片', 'error');
    return;
  }
  if (mode === 'study') {
    const bad = files.find(f => !jsonStudyEligibility(f.parsed.items, f.parsed.unsupported.length).ok);
    if (bad) {
      const why = jsonStudyEligibility(bad.parsed.items, bad.parsed.unsupported.length).reasons.join('；');
      toast('不符合刷题的三级题库结构（' + why + '），请改用「导入为练习组」', 'error');
      return;
    }
  }
  const p = proj();
  const forceDrill = mode === 'drill';
  const studyKPs = [];
  const drillKPs = [];
  files.forEach(f => {
    const bindImage = nums => {
      const out = [];
      (nums || []).forEach(n => {
        const key = jsonImageKey(f.base, n);
        if (!key) return;
        const rec = _jsonState.images[key];
        const id = 'json:' + (f.fid || f.base) + ':img' + String(n).replace(/^img/i, '');
        imageBank[id] = { dataUrl: rec.dataUrl, name: rec.name };
        out.push({ id, name: rec.name, marker: String(n).replace(/^img/i, '') });
      });
      return out;
    };
    if (!forceDrill && jsonHasKnowledge(f.parsed.items) && jsonStudyEligibility(f.parsed.items, f.parsed.unsupported.length).ok) {
      buildJSONKPs(f.parsed.items, f.base, bindImage).forEach(kp => studyKPs.push(kp));
    } else {
      drillKPs.push(buildJSONKP(f.parsed.items, f.base, bindImage));
    }
  });
  saveImageBank();
  // 同一份题库再导一次：同名知识点不重复建卡片；若这次 JSON 带了新的 kpText 正文，原地补全旧卡片的原知识点正文（不动题目与刷题进度）
  const existedByContent = new Map();
  p.kps.filter(k => !k.drill).forEach(k => {
    const key = String(k.content || '').trim();
    if (!existedByContent.has(key)) existedByContent.set(key, k);
  });
  const updateExisting = typeof document !== 'undefined' && document.getElementById
    ? !!((document.getElementById('jsonUpdateExisting') || {}).checked)
    : false;
  let dupSkipped = 0, kpTextBackfilled = 0, contentSynced = 0, updatedKpCount = 0;
  const freshStudy = [];
  studyKPs.forEach(kp => {
    const key = String(kp.content || '').trim();
    const exist = existedByContent.get(key);
    if (exist) {
      if (kp.kpText && String(exist.kpText || '').trim() !== kp.kpText) {
        exist.kpText = kp.kpText;
        kpTextBackfilled++;
      }
      if (updateExisting) {
        const nChg = syncExistingKpContent(exist, kp);
        contentSynced += nChg;
        updatedKpCount++;
      }
      dupSkipped++;
      return;
    }
    existedByContent.set(key, kp);
    freshStudy.push(kp);
  });
  const hadRegular = p.kps.some(k => !k.drill);
  if (freshStudy.length) {
    assignBatches(freshStudy);
    freshStudy.forEach(kp => p.kps.push(kp));
    if (!hadRegular) p.activeBatch = freshStudy[0].batch || 1;
  }
  drillKPs.forEach(kp => p.kps.push(kp));
  saveData(data);
  const parts = [];
  if (freshStudy.length) {
    const n = freshStudy.reduce((s, kp) => s + (kp.questions.choice?.length || 0) + (kp.questions.fill_blank?.length || 0) + (kp.questions.short_answer?.length || 0), 0);
    parts.push(`已按知识点导入 ${freshStudy.length} 个知识点（${n} 题）到刷题`);
  }
  if (dupSkipped) parts.push(`跳过 ${dupSkipped} 个已存在的知识点`);
  if (kpTextBackfilled) parts.push(`已为 ${kpTextBackfilled} 个已导入的知识点补全「原知识点」正文（原刷题进度保留）`);
  if (updateExisting) parts.push(contentSynced
    ? `已同步更新 ${updatedKpCount} 个已导入知识点的题目/答案/解析（共 ${contentSynced} 题有变化，原刷题进度保留）`
    : '已核对已导入知识点，题目内容均为最新（原刷题进度保留）');
  if (drillKPs.length) {
    const n = drillKPs.reduce((s, k) => s + drillAllQuestions(k).length, 0);
    parts.push(`已导入 ${drillKPs.length} 个练习组（${n} 题）`);
  }
  if (!parts.length) parts.push('没有新题目可导入');
  toast(parts.join('；'), (freshStudy.length || drillKPs.length || updateExisting) ? 'success' : 'info');
  jsonReset();
  renderBank();
  renderDrillList();
  if (freshStudy.length || kpTextBackfilled || updateExisting) {
    if (typeof updateBatchSelect === 'function') updateBatchSelect();
    if (typeof renderStudy === 'function') renderStudy();
  }
}

// ── 16.5 模拟考试会话 ──
let examState = null;

// 这道题在模拟考试里值多少分：题目自带分值优先，没有就按题型给默认分
function examFullScore(q) {
  const s = parseFloat(q && q.score);
  if (isFinite(s) && s > 0) return s;
  if (q && q.type === 'choice') {
    if (isClozeGroup(q)) return Math.max(1, (q.subs || []).length);
    if (isSharedGroup(q)) return 3;
    return isMultiQuestion(q) ? 2 : 1;
  }
  if (q && q.type === 'fill_blank') return 2;
  return 5;
}

// 一道题的得分。ans = { picked:[字母], shared:[下标], text:'', blanks:[] }
// 客观题：多选漏选（没选错）给一半分、错选 0 分；共用选项按答对小题数比例给分；多空按空数比例给分
// 主观题：不自动判分，返回 auto:false，等交卷后自评
function examScoreQuestion(q, ans) {
  const a = ans || {};
  const full = examFullScore(q);
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const out = { earned: 0, full, tier: 'wrong', auto: true, note: '' };

  if (q.type === 'choice' && isClozeGroup(q)) {
    const g = gradeClozeGroup(q, a.shared || []);
    out.tier = g.tier;
    out.earned = g.total ? full * g.right / g.total : 0;
    out.note = `答对 ${g.right}/${g.total} 空`;
    out.detail = g;
    return out;
  }

  if (q.type === 'choice' && isSharedGroup(q)) {
    const g = gradeSharedGroup(q, a.shared || []);
    out.tier = g.tier;
    out.earned = g.total ? full * g.right / g.total : 0;
    out.note = `答对 ${g.right}/${g.total} 小题`;
    out.detail = g;
    return out;
  }

  if (q.type === 'choice' && isMultiQuestion(q)) {
    const opts = (q.options || []).map(normOptionText);
    const correctTexts = multiAnswerTexts(q);
    const pickedTexts = (a.picked || []).map(L => opts[letters.indexOf(L)]).filter(Boolean);
    const g = gradeMulti(pickedTexts, correctTexts);
    out.tier = g.tier;
    out.earned = g.ok ? full : ((g.extra.length === 0 && pickedTexts.length > 0) ? full / 2 : 0);
    out.detail = g;
    out.note = g.ok ? '全对' : (g.extra.length === 0 && pickedTexts.length > 0 ? '漏选，给一半分' : '有错选，0 分');
    return out;
  }

  if (q.type === 'choice') {
    const opts = (q.options || []).map(normOptionText);
    const answerContent = normOptionText(q.answer);
    let correctIdx = opts.findIndex(o => o === answerContent);
    if (correctIdx === -1) correctIdx = letters.indexOf(String(q.answer || '').trim().charAt(0).toUpperCase());
    // 没选就是没选：不能拿 '' 去 indexOf，否则会被当成 A
    const pickedLetter = String((a.picked || [])[0] || '').trim();
    const pickedIdx = pickedLetter ? letters.indexOf(pickedLetter) : -1;
    const ok = correctIdx >= 0 && pickedIdx >= 0 && pickedIdx === correctIdx;
    out.tier = ok ? 'full' : 'wrong';
    out.earned = ok ? full : 0;
    out.correctIdx = correctIdx;
    out.pickedIdx = pickedIdx;
    return out;
  }

  if (q.type === 'fill_blank') {
    const blanks = q.blanks || [];
    if (blanks.length > 1) {
      const user = (a.blanks || []);
      const results = blanks.map((c, i) => checkFillAnswer(user[i] || '', c));
      const right = results.filter(Boolean).length;
      out.tier = right === blanks.length ? 'full' : (right > 0 ? 'partial' : 'wrong');
      out.earned = full * right / blanks.length;
      out.note = `答对 ${right}/${blanks.length} 空`;
      out.blankResults = results;
      return out;
    }
    const ok = checkFillAnswer(a.text || '', q.answer);
    out.tier = ok ? 'full' : 'wrong';
    out.earned = ok ? full : 0;
    return out;
  }

  out.auto = false;
  out.tier = null;
  out.earned = null;
  return out;
}

function examAnswerEmpty(a, q) {
  if (!a) return true;
  if (q.type === 'choice' && (isSharedGroup(q) || isClozeGroup(q))) return !(a.shared || []).some(x => x >= 0);
  if (q.type === 'choice') return !(a.picked || []).length;
  if (q.type === 'fill_blank') {
    const blanks = q.blanks || [];
    if (blanks.length > 1) return !(a.blanks || []).some(x => String(x || '').trim());
    return !String(a.text || '').trim();
  }
  if (q.type === 'short_answer' && q.parts && q.parts.length) {
    return !(a.parts || []).some(x => String(x || '').trim());
  }
  return !String(a.text || '').trim();
}

function examAnswerText(q, a) {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const ans = a || {};
  if (q.type === 'choice' && isClozeGroup(q)) {
    return (q.subs || []).map((s, i) => {
      const opts = (s.options || []).map(normOptionText);
      const idx = (ans.shared || [])[i];
      return (s.subNo || ('(' + (i + 1) + ')')) + (idx >= 0 ? optionLetterAt(idx) + '．' + (opts[idx] || '') : ' 没选');
    }).join('；');
  }
  if (q.type === 'choice' && isSharedGroup(q)) {
    const opts = (q.options || []).map(normOptionText);
    return (q.subs || []).map((s, i) => {
      const idx = (ans.shared || [])[i];
      return (s.subNo || ('(' + (i + 1) + ')')) + (idx >= 0 ? optionLetterAt(idx) + '．' + (opts[idx] || '') : ' 没选');
    }).join('；');
  }
  if (q.type === 'choice') {
    const idxs = choicePickedIndices(q, ans.picked);
    return idxs.length ? choiceIndicesText(q, idxs, '、') : '没选';
  }
  if (q.type === 'fill_blank') {
    const blanks = q.blanks || [];
    if (blanks.length > 1) return (ans.blanks || []).map((v, i) => `空${i + 1}：${String(v || '').trim() || '未作答'}`).join('；');
    return String(ans.text || '').trim() || '未作答';
  }
  if (q.type === 'short_answer' && q.parts && q.parts.length) {
    return (q.parts || []).map((p, i) => {
      const v = String(((ans.parts) || [])[i] || '').trim();
      return (p.no || ('(' + (i + 1) + ')')) + (v || '未作答');
    }).join('；');
  }
  return String(ans.text || '').trim() || '未作答';
}

// 选择题参考答案统一格式：字母只作索引，必须跟当前卷面的选项原文成对出现
function examCorrectAnswerText(q) {
  if (!q) return '';
  if (q.type === 'choice' && isClozeGroup(q)) return clozeChoiceDisplay(q) || (q.answer || '（原文没给答案）');
  if (q.type === 'choice' && isSharedGroup(q)) return sharedChoiceDisplay(q) || (q.answer || '（原文没给答案）');
  if (q.type === 'choice') return choiceCorrectDisplay(q) || (q.answer || '（原文没给答案）');
  return String(q.answer || '') || '（原文没给答案）';
}

// 模拟考试的行归属：历史答卷也按行上的 kpId 找原练习组，不依赖当前 examState
function examRowKpOf(r, fallbackKp) {
  if (r && r.kpId) {
    const hit = (proj().kps || []).find(k => k && k.id === r.kpId);
    if (hit) return hit;
    // 行上写明了所属组但该组已不在题库：不回退到别的组，避免借用别组的配图
    return (fallbackKp && fallbackKp.id === r.kpId) ? fallbackKp : null;
  }
  return fallbackKp || null;
}

// 把一次交卷结果压成可长期保存的作答记录（题目快照另存，避免重复膨胀）
function attemptRowFromResultRow(r) {
  const q = (r && r.q) || {};
  const view = (r && r.view) || null;
  const sc = (r && r.sc) || {};
  const row = {
    qid: q.id || '',
    kpId: (r && r.kpId) || '',
    type: q.type || '',
    optOrder: view && Array.isArray(view._optOrder) ? view._optOrder.slice() : null,
    a: JSON.parse(JSON.stringify((r && r.a) || {})),
    sc: {
      earned: sc.earned,
      full: sc.full,
      tier: sc.tier,
      auto: sc.auto,
      note: sc.note || ''
    },
    selfTier: (r && r.selfTier) || null,
    selfRatio: r && r.selfRatio !== undefined ? r.selfRatio : null
  };
  if (sc.correctIdx !== undefined) row.sc.correctIdx = sc.correctIdx;
  if (sc.pickedIdx !== undefined) row.sc.pickedIdx = sc.pickedIdx;
  if (Array.isArray(sc.blankResults)) row.sc.blankResults = sc.blankResults.slice();
  return row;
}

function attemptRowsFromResult(res) {
  return ((res && res.rows) || []).map(attemptRowFromResultRow);
}

function attemptRowTier(row) {
  if (!row) return '';
  return row.selfTier || (row.sc && row.sc.tier) || row.tier || '';
}

function attemptBadCount(attempt) {
  const rows = (attempt && attempt.rows) || [];
  return rows.filter(r => {
    const t = attemptRowTier(r);
    return t === 'wrong' || t === 'partial';
  }).length;
}

// 历史作答记录 → 结果页可直接渲染的结构：优先用当时的题目快照，缺失时再回退当前题库
function attemptResFromStored(attempt, snaps, fallbackKp) {
  const rows = ((attempt && attempt.rows) || []).map(row => {
    let q = null;
    if (row.qid) {
      if (snaps && snaps[row.qid]) q = snaps[row.qid];
      if (!q && typeof paperFindQuestion === 'function') {
        const hit = paperFindQuestion(row.qid);
        if (hit) q = hit.q;
      }
    }
    if (!q) return {
      missing: true, row, q: null, view: null, kpId: row.kpId || '',
      a: row.a || {}, sc: row.sc || { earned: 0, full: 0, tier: 'wrong', auto: true, note: '' },
      selfTier: row.selfTier || null, selfRatio: row.selfRatio
    };
    // 快照存的是原始题，按当时保存的选项顺序还原成卷面视图
    let view = null;
    if (Array.isArray(row.optOrder) && typeof paperShuffleView === 'function') {
      view = paperShuffleView(q, null, row.optOrder);
    }
    return {
      q, view, kpId: row.kpId || (fallbackKp && fallbackKp.id) || '',
      a: row.a || {},
      sc: row.sc || { earned: 0, full: 0, tier: 'wrong', auto: true, note: '' },
      selfTier: row.selfTier || null, selfRatio: row.selfRatio
    };
  });
  return {
    at: (attempt && attempt.at) || 0,
    seconds: (attempt && attempt.seconds) || 0,
    rows,
    totalFull: attempt && attempt.full !== undefined ? attempt.full : rows.reduce((s, r) => s + ((r.sc && r.sc.full) || 0), 0),
    selfPending: (attempt && attempt.selfPending) || 0
  };
}

function examDateTime(ts) {
  const d = new Date(ts || Date.now());
  return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

// 结果页/答卷回顾的选项列表：显示当前卷面全部选项，标出正确项与我的选择
function reviewChoiceOptionsHtml(q, a) {
  if (!q || q.type !== 'choice') return '';
  const ans = a || {};
  if (isSharedGroup(q)) {
    const opts = (q.options || []).map(normOptionText);
    const optHtml = opts.map((o, i) => `<div class="review-opt"><span class="opt-letter">${optionLetterAt(i)}</span><span>${escapeHtml(o)}</span></div>`).join('');
    const subs = (q.subs || []).map((s, i) => `<div class="review-sub-line">${escapeHtml((s.subNo || ('(' + (i + 1) + ')')) + ' ' + (s.text || ''))}</div>`).join('');
    return `<div class="review-opt-list">${optHtml}</div>${subs}`;
  }
  if (isClozeGroup(q)) {
    return (q.subs || []).map((s, i) => {
      const opts = (s.options || []).map(normOptionText);
      const ci = clozeSubAnswerIdx(s);
      const pi = Number((ans.shared || [])[i]);
      const optHtml = opts.map((o, k) => {
        const isC = k === ci;
        const isP = k === pi;
        return `<div class="review-opt${isC ? ' is-correct' : ''}${isP ? ' is-picked' : ''}"><span class="opt-letter">${optionLetterAt(k)}</span><span>${escapeHtml(o)}</span>${isC ? '<span class="review-opt-tag correct">正确答案</span>' : ''}${isP ? '<span class="review-opt-tag mine">我的选择</span>' : ''}</div>`;
      }).join('');
      return `<div class="review-sub-block"><div class="review-sub-line">${escapeHtml((s.subNo || ('(' + (i + 1) + ')')) + ' 第 ' + (i + 1) + ' 空')}</div><div class="review-opt-list">${optHtml}</div></div>`;
    }).join('');
  }
  const opts = (q.options || []).map(normOptionText);
  const correctIdx = choiceCorrectIndices(q);
  const pickedIdx = choicePickedIndices(q, ans.picked);
  const optHtml = opts.map((o, i) => {
    const isC = correctIdx.includes(i);
    const isP = pickedIdx.includes(i);
    return `<div class="review-opt${isC ? ' is-correct' : ''}${isP ? ' is-picked' : ''}"><span class="opt-letter">${optionLetterAt(i)}</span><span>${escapeHtml(o)}</span>${isC ? '<span class="review-opt-tag correct">正确答案</span>' : ''}${isP ? '<span class="review-opt-tag mine">我的选择</span>' : ''}</div>`;
  }).join('');
  return `<div class="review-opt-list">${optHtml}</div>`;
}

// 结果页、当前答卷、历史答卷共用同一套逐题渲染（历史回顾不显示主观题给分输入框）
function examRowsHtml(res, opts) {
  const o = opts || {};
  const onlyBad = !!o.onlyBad;
  const editable = !!o.editable;
  const fallbackKp = o.kp || null;
  const rowsHtml = ((res && res.rows) || []).map((r, i) => {
    const tier = r.selfTier || (r.sc && r.sc.tier);
    if (onlyBad && !(tier === 'wrong' || tier === 'partial')) return '';
    if (r.missing || !r.q) {
      return `<div class="exam-row">
        <div class="exam-row-head">
          <span class="question-type-badge">题目已不在题库中</span>
          <span style="font-size:.8rem;color:var(--text-muted);">第 ${i + 1} 题</span>
        </div>
        <div class="exam-ans">这是旧版记录或题目已被删除，只能保留当时的作答摘要。</div>
      </div>`;
    }
    const q = r.view || r.q;
    const rkp = examRowKpOf(r, fallbackKp);
    const typeLabel = questionTypeLabel(q.type, q);
    const mine = examAnswerText(q, r.a);
    const right = q.type === 'short_answer' && q.parts && q.parts.length && q.partsAnswers
      ? subPartsAnswerHtml(q)
      : escapeHtml(examCorrectAnswerText(q));
    const scoreLine = r.sc.auto
      ? `<span class="exam-score ${r.sc.tier}">${fmtScore(r.sc.earned)} / ${fmtScore(r.sc.full)} 分</span>`
      : (r.selfTier
        ? `<span class="exam-score ${r.selfTier}">已给分（${tierLabel(r.selfTier)}）· ${fmtScore(r.sc.earned)} / ${fmtScore(r.sc.full)} 分</span>`
        : `<span class="exam-score pending">待给分 · 满分 ${fmtScore(r.sc.full)}</span>`);
    const selfBtns = (editable && !r.sc.auto) ? `
      <div class="btn-row" style="margin-top:8px;align-items:center;">
        <span style="font-size:.82rem;color:var(--text-muted);">对照参考答案给自己填分（0 ~ ${fmtScore(r.sc.full)} 分，踩中得分点就给分，答错不倒扣）：</span>
        <input type="number" id="examSelf-${escapeHtml(q.id)}" class="exam-self-input" min="0" max="${fmtScore(r.sc.full)}" step="0.5" value="${r.selfTier ? fmtScore(r.sc.earned) : ''}" placeholder="0~${fmtScore(r.sc.full)}" onchange="examSelfCustom(${jsStr(q.id)})">
        <span style="font-size:.82rem;color:var(--text-muted);">/ ${fmtScore(r.sc.full)} 分</span>
      </div>` : '';
    const optsHtml = reviewChoiceOptionsHtml(q, r.a);
    const qaBtn = o.allowQa ? `<div style="margin-top:8px;"><button class="btn btn-sm btn-ghost" onclick="openExamQaOverlay(${i})" title="按需调用 AI 精讲本题；这道题以前生成过解析会直接复用，不重复调用">🔍 深度解析</button></div>` : '';
    return `<div class="exam-row">
      <div class="exam-row-head">
        <span class="question-type-badge ${badgeClass(q.type, q)}">${escapeHtml(typeLabel)}</span>
        <span style="font-size:.8rem;color:var(--text-muted);">第 ${i + 1} 题${q.num ? ' · 原题号 ' + escapeHtml(q.num) : ''}</span>
        ${scoreLine}
      </div>
      ${(q.type === 'short_answer' && q.parts && q.parts.length) ? stemPartsHtml(q, questionImagesHtml(q, rkp)) : `<div class="question-text">${escapeHtml(q.text)}</div>${questionImagesHtml(q, rkp)}`}
      ${optsHtml}
      <div class="exam-ans"><span class="exam-ans-label">我的作答</span>${escapeHtml(mine)}</div>
      <div class="exam-ans"><span class="exam-ans-label">参考答案</span>${right}</div>
      ${r.sc.note ? `<div style="font-size:.8rem;color:var(--text-muted);">${escapeHtml(r.sc.note)}</div>` : ''}
      ${q.explanation ? `<div style="font-size:.85rem;color:var(--text-secondary);margin-top:4px;">解析：${escapeHtml(q.explanation)}</div>` : ''}
      ${q.knowledge ? `<div style="font-size:.8rem;color:var(--text-muted);margin-top:4px;">知识点：${escapeHtml(q.knowledge)}</div>` : ''}
      ${selfBtns}
      ${qaBtn}
    </div>`;
  }).filter(Boolean).join('');
  return rowsHtml || (onlyBad ? '<p style="color:var(--text-muted);padding:16px 0;">这一次没有做错或没全对的题。</p>' : '');
}

// 某一道题属于哪个练习组。单组考试整卷同一个组；随机卷每道题各回各家
function examKpOf(item) {
  const st = examState;
  if (!st) return null;
  const id = (item && item.kpId) || st.kpId;
  return proj().kps.find(k => k.id === id) || null;
}

function examKp() {
  return examKpOf(examState && examState.list[examState.idx]);
}

function examIsActive() {
  return !!(examState && !examState.submitted && !examState.result
    && Array.isArray(examState.list) && examState.list.length > 0);
}
function examActiveHasPaper() {
  return !!(examState && !examState.submitted && examState.paper);
}

function startExam(kpId) {
  const kp = proj().kps.find(k => k.id === kpId);
  if (!kp) return;
  const list = drillAllQuestions(kp).filter(x => !x.q.needsAnswer);
  if (!list.length) { toast('这组没有能判分的题（可能都待补答案）', 'error'); return; }
  if (examIsActive()) {
    const inPaper = typeof examActiveHasPaper === 'function' && examActiveHasPaper();
    const msg = inPaper
      ? '当前随机卷还没交卷。开始新考试会先暂存本卷草稿并结束当前作答，是否继续？'
      : '当前模拟考试还没交卷。开始新考试会退出本次考试，作答不会保留，是否继续？';
    if (!confirm(msg)) return;
  }
  if (typeof examStashActivePaper === 'function') examStashActivePaper();
  if (examState && examState.timer) clearInterval(examState.timer);
  if (drillState && drillHasProgress(drillState)) drillSaveProgress();   // 去考试前把练习进度留住
  drillState = null;
  examState = {
    kpId, list, idx: 0, answers: {},
    attemptId: uid(),
    startedAt: Date.now(), elapsedMs: 0, submitted: false, result: null, timer: null
  };
  document.getElementById('drillCard').style.display = 'none';
  document.getElementById('drillDone').style.display = 'none';
  document.getElementById('drillListCard').style.display = 'none';
  showExamCard();
  examState.timer = setInterval(examTick, 1000);
  renderExamQuestion();
}

function showExamCard() {
  document.getElementById('drillListCard').style.display = 'none';
  document.getElementById('drillCard').style.display = 'none';
  document.getElementById('drillDone').style.display = 'none';
  document.getElementById('examResult').style.display = 'none';
  document.getElementById('examCard').style.display = '';
  paperHistShow(false);
}

function showExamResultCard() {
  document.getElementById('drillListCard').style.display = 'none';
  document.getElementById('drillCard').style.display = 'none';
  document.getElementById('drillDone').style.display = 'none';
  document.getElementById('examCard').style.display = 'none';
  document.getElementById('examResult').style.display = '';
  paperHistShow(false);
}

function exitExam() {
  closeExamQaOverlay(false);
  const st = examState;
  if (st && st.paper && !st.submitted) {
    try { if (document.getElementById('examBody')) examSaveInput(); } catch (e) {}
    if (typeof paperSaveDraft === 'function') paperSaveDraft();
  }
  if (st && st.timer) clearInterval(st.timer);
  examState = null;
  document.getElementById('examCard').style.display = 'none';
  document.getElementById('examResult').style.display = 'none';
  document.getElementById('drillListCard').style.display = '';
  renderDrillList();
  renderPaperHist();
  if (typeof updateTopBar === 'function') updateTopBar();
  if (st && st.paper && !st.submitted) toast('已保存随机卷草稿，可在列表里继续作答', 'info');
}

function examFmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
}

// 已用时（毫秒）：只累计真正在卷面上的时间；中途退出/暂存后不计，恢复作答接着累计
// elapsedMs 是之前几段累计的时间，startedAt 是当前这段的起点；交卷后只看 elapsedMs
function examElapsedMs(st, now) {
  if (!st) return 0;
  const base = st.elapsedMs || 0;
  if (st.submitted || !st.startedAt) return base;
  const t = now === undefined ? Date.now() : now;
  return base + Math.max(0, t - st.startedAt);
}

// 暂停计时：把当前这段用时并入 elapsedMs，startedAt 置 0 表示当前没在计时段内
function examPauseTimer(st, now) {
  if (!st || st.submitted) return;
  if (st.startedAt) st.elapsedMs = examElapsedMs(st, now);
  st.startedAt = 0;
}

function examResumeTimer(st, now) {
  if (!st || st.submitted || st.startedAt) return;
  st.startedAt = now === undefined ? Date.now() : now;
}

function pauseExamClock() {
  const st = examState;
  if (!st || st.submitted) return;
  examPauseTimer(st);
  if (st.timer) { clearInterval(st.timer); st.timer = null; }
}

function resumeExamClock() {
  const st = examState;
  if (!st || st.submitted || !examIsActive()) return;
  examResumeTimer(st);
  if (!st.timer) st.timer = setInterval(examTick, 1000);
}

// 当前是否正停留在考试卷面上（其他标签页、弹层遮挡都不算在卷面）
function examOnScreen() {
  if (typeof document === 'undefined') return false;
  const tabBtn = document.querySelector('.tab-btn.active');
  if (!tabBtn || tabBtn.dataset.tab !== 'drill') return false;
  const view = document.getElementById('view-drill');
  const card = document.getElementById('examCard');
  if (!view || view.style.display === 'none' || !card || card.style.display === 'none') return false;
  return examIsActive();
}

// 把正在答的随机卷存成草稿（不动 examState，调用方决定后续是退出还是继续）
function examStashActivePaper() {
  const st = examState;
  if (!st || !st.paper || st.submitted || st.result) return false;
  try { if (document.getElementById('examBody')) examSaveInput(); } catch (e) {}
  if (typeof paperSaveDraft === 'function') paperSaveDraft();
  return true;
}

// 离开卷面（切标签页/页面隐藏）：保存输入、暂停计时、随机卷存草稿
function leaveExamView() {
  const st = examState;
  if (!st || st.submitted) return;
  try { if (document.getElementById('examBody')) examSaveInput(); } catch (e) {}
  pauseExamClock();
  if (st.paper && typeof paperSaveDraft === 'function') paperSaveDraft();
}

// 回到练习页：还在考的接着计时显示卷面，已交卷的显示结果页
function returnExamView() {
  const st = examState;
  if (!st) return false;
  if (st.submitted || st.result) {
    showExamResultCard();
    renderExamResult();
    return true;
  }
  resumeExamClock();
  showExamCard();
  renderExamQuestion();
  return true;
}

// 当前这场考试有没有用到某个知识点/练习组（随机卷每题各属一组）
function examUsesKp(kpId) {
  const st = examState;
  if (!st || !kpId) return false;
  if (st.kpId === kpId) return true;
  return (st.list || []).some(x => x && x.kpId === kpId);
}

// 计时：不限时正着数；设了总时长就倒数，到点自动交卷
function examTimerText() {
  const st = examState;
  if (!st) return '00:00';
  const elapsed = examElapsedMs(st) / 1000;
  if (st.limitMs > 0) return '剩余 ' + examFmtTime(Math.max(0, Math.ceil(st.limitMs / 1000 - elapsed)));
  return examFmtTime(elapsed);
}

function examTick() {
  const st = examState;
  if (!st || st.submitted) return;
  const el = document.getElementById('examTimer');
  if (el) el.textContent = examTimerText();
  const topEl = document.getElementById('examTopTimer');
  if (topEl) topEl.textContent = examTimerText();
  if (st.limitMs > 0 && examElapsedMs(st) >= st.limitMs) {
    toast('时间到，自动交卷', 'info');
    examSubmit(true);
  }
}

function examClockText(ts) {
  const d = new Date(ts);
  const pad = n => String(n).padStart(2, '0');
  return pad(d.getHours()) + ':' + pad(d.getMinutes());
}
function examTopBarInfo() {
  if (!examState || examState.submitted || !Array.isArray(examState.list) || !examState.list.length) return null;
  const total = examState.list.length;
  const answered = examState.list.filter(x => !examAnswerEmpty(examState.answers[x.q.id], x.q)).length;
  const cur = examState.list[examState.idx] || examState.list[0];
  const full = examState.list.reduce((s, x) => s + examFullScore(x.view || x.q), 0);
  return {
    idx: Math.min(total, (examState.idx || 0) + 1),
    total,
    answered,
    full,
    curScore: examFullScore(cur.view || cur.q),
    timer: examTimerText(),
    paper: !!examState.paper
  };
}
function renderExamTopBar() {
  // 只有停留在练习页卷面上时才把顶栏让给考试；切去别的页不残留考试计时
  const view = document.getElementById('view-drill');
  const card = document.getElementById('examCard');
  if (!view || view.style.display === 'none' || !card || card.style.display === 'none') return false;
  const tabBtn = document.querySelector('.tab-btn.active');
  if (tabBtn && tabBtn.dataset && tabBtn.dataset.tab !== 'drill') return false;
  const info = examTopBarInfo();
  if (!info) return false;
  const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  setText('progressText', '已答 ' + info.answered + '/' + info.total);
  const fill = document.getElementById('progressFill');
  if (fill) fill.style.width = (info.total ? info.answered / info.total * 100 : 0) + '%';
  const la = document.getElementById('lastActive');
  if (la) {
    la.style.display = '';
    la.innerHTML = (info.paper ? '本卷' : '模拟考试') + ' · 满分 ' + escapeHtml(fmtScore(info.full)) +
      ' 分 · ⏱ <span id="examTopTimer">' + escapeHtml(info.timer) + '</span>';
  }
  setText('todayCount', info.idx + '/' + info.total);
  setText('todayLabel', '当前题');
  setText('accuracyVal', fmtScore(info.curScore) + '分');
  setText('accuracyLabel', '本题分值');
  return true;
}

function renderExamQuestion() {
  const st = examState;
  if (!st) { exitExam(); return; }
  const kp = examKp();
  const cur = st.list[st.idx];
  const view = cur.view || cur.q;
  const q = cur.q;
  const answered = st.list.filter(x => !examAnswerEmpty(st.answers[x.q.id], x.q)).length;
  const fullScore = st.list.reduce((s, x) => s + examFullScore(x.view || x.q), 0);
  const headName = st.paper
    ? '🎲 ' + escapeHtml(st.paper.title || (st.paper.cfg && st.paper.cfg.title) || '随机卷')
    : escapeHtml(kpDisplayTitle(kp, '练习组'));

  document.getElementById('examHead').innerHTML = `
    <div class="quiz-head-row">
      <div class="quiz-head-info">
        <strong class="exam-kp-name">${headName}</strong><span class="exam-kp-sep"> · </span>第 ${st.idx + 1}/${st.list.length} 题<span class="exam-answered"> · 已答 ${answered}/${st.list.length}</span> · 满分 ${fmtScore(fullScore)} 分
        · ⏱ <span id="examTimer" class="quiz-timer">${examTimerText()}</span>${st.paper ? `<span id="examDraftState" style="font-size:.75rem;color:var(--text-muted);">${st.draftSavedAt ? ' · 草稿已保存 ' + escapeHtml(examClockText(st.draftSavedAt)) : ''}</span>` : ''}
      </div>
      <span class="quiz-head-btns">
        ${st.paper ? `<button class="btn btn-sm btn-ghost" onclick="paperPrintWindow(false)" title="按这份卷子的题序和选项顺序打印空白卷，可用纸笔作答">🖨 打印空白卷</button>` : ''}
        <button class="btn btn-sm btn-primary" onclick="examSubmit()">交卷</button>
        <button class="btn btn-sm btn-ghost" onclick="exitExam()" title="${st.paper ? '保存草稿并返回列表，之后可从「卷子记录」继续作答（计时暂停）' : '退出本次模拟考试并返回列表（未交卷作答不保留）'}">${st.paper ? '暂存并退出' : '退出（不交卷）'}</button>
      </span>
    </div>`;

  document.getElementById('examBody').innerHTML = questionBodyHtml(view, { ns: 'exam', mode: 'exam', kp });
  examRestoreAnswer();

  const last = st.idx >= st.list.length - 1;
  document.getElementById('examNav').innerHTML = `
    <button class="btn btn-ghost" onclick="examPrev()" ${st.idx === 0 ? 'disabled' : ''}>← 上一题</button>
    <button class="btn" onclick="examNext()" ${last ? 'disabled' : ''}>下一题 →</button>`;

  document.getElementById('examSheet').innerHTML = st.list.map((x, i) => {
    const done = !examAnswerEmpty(st.answers[x.q.id], x.q);
    return `<button class="exam-dot${done ? ' done' : ''}${i === st.idx ? ' cur' : ''}" onclick="examJump(${i})" title="第 ${i + 1} 题">${i + 1}</button>`;
  }).join('');
  if (typeof updateTopBar === 'function') updateTopBar();
}

function examBlankAnswer(q) {
  const a = { picked: [], shared: [], text: '', blanks: [] };
  if (q.type === 'choice' && (isSharedGroup(q) || isClozeGroup(q))) a.shared = new Array(q.subs.length).fill(-1);
  if (q.type === 'fill_blank' && (q.blanks || []).length > 1) a.blanks = new Array(q.blanks.length).fill('');
  if (q.type === 'short_answer' && q.parts && q.parts.length) a.parts = new Array(q.parts.length).fill('');
  return a;
}

function examAnswerOf(q) {
  const st = examState;
  if (!st.answers[q.id]) st.answers[q.id] = examBlankAnswer(q);
  return st.answers[q.id];
}

function examRestoreAnswer() {
  const st = examState;
  if (!st) return;
  const q = st.list[st.idx].q;
  const a = st.answers[q.id];
  if (!a) return;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (q.type === 'choice' && (isSharedGroup(q) || isClozeGroup(q))) {
    (a.shared || []).forEach((idx, i) => {
      if (idx < 0) return;
      const row = document.querySelector('#examBody .shared-sub[data-sub="' + i + '"]');
      if (!row) return;
      row.querySelectorAll('.option-btn').forEach(b => {
        b.classList.toggle('selected', b.getAttribute('data-letter') === letters[idx]);
      });
    });
  } else if (q.type === 'choice') {
    (a.picked || []).forEach(L => {
      const b = document.querySelector('#examBody .option-btn[data-letter="' + L + '"]');
      if (b) b.classList.add('selected');
    });
  } else if (q.type === 'fill_blank' && (q.blanks || []).length > 1) {
    const inputs = document.querySelectorAll('#examBlanks .multi-blank-input');
    (a.blanks || []).forEach((v, i) => { if (inputs[i]) inputs[i].value = v || ''; });
  } else if (q.type === 'short_answer' && q.parts && q.parts.length) {
    const boxes = document.querySelectorAll('#examBody .subq-ans-input');
    (a.parts || []).forEach((v, i) => { if (boxes[i]) boxes[i].value = v || ''; });
  } else {
    const el = document.getElementById(q.type === 'fill_blank' ? 'examText' : 'examArea');
    if (el) el.value = a.text || '';
  }
}

function examChoose(letter) {
  const st = examState;
  if (!st || st.submitted) return;
  const q = st.list[st.idx].q;
  const a = examAnswerOf(q);
  a.picked = [letter];
  document.querySelectorAll('#examBody .option-btn').forEach(b => {
    b.classList.toggle('selected', b.getAttribute('data-letter') === letter);
  });
  renderExamSheet();
  if (typeof paperScheduleDraftSave === 'function') paperScheduleDraftSave();
}

function examToggle(letter) {
  const st = examState;
  if (!st || st.submitted) return;
  const q = st.list[st.idx].q;
  const a = examAnswerOf(q);
  const i = a.picked.indexOf(letter);
  if (i >= 0) a.picked.splice(i, 1); else a.picked.push(letter);
  a.picked.sort();
  const b = document.querySelector('#examBody .option-btn[data-letter="' + letter + '"]');
  if (b) b.classList.toggle('selected', i < 0);
  renderExamSheet();
  if (typeof paperScheduleDraftSave === 'function') paperScheduleDraftSave();
}

function examPickShared(subIdx, letter) {
  const st = examState;
  if (!st || st.submitted) return;
  const q = st.list[st.idx].q;
  if (!isSharedGroup(q) && !isClozeGroup(q)) return;
  const a = examAnswerOf(q);
  const row = document.querySelector('#examBody .shared-sub[data-sub="' + subIdx + '"]');
  if (!row) return;
  const btn = row.querySelector('.option-btn[data-letter="' + letter + '"]');
  if (!btn) return;
  const already = btn.classList.contains('selected');
  row.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
  if (!already) btn.classList.add('selected');
  a.shared[subIdx] = already ? -1 : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(letter);
  renderExamSheet();
  if (typeof paperScheduleDraftSave === 'function') paperScheduleDraftSave();
}

function examSaveInput() {
  const st = examState;
  if (!st || st.submitted) return;
  const q = st.list[st.idx].q;
  const a = examAnswerOf(q);
  if (q.type === 'fill_blank' && (q.blanks || []).length > 1) {
    const inputs = document.querySelectorAll('#examBlanks .multi-blank-input');
    a.blanks = Array.from(inputs).map(i => i.value);
  } else if (q.type === 'short_answer' && q.parts && q.parts.length) {
    const boxes = document.querySelectorAll('#examBody .subq-ans-input');
    a.parts = Array.from(boxes).map(b => b.value);
    a.text = a.parts.join('\n');
  } else {
    const el = document.getElementById(q.type === 'fill_blank' ? 'examText' : 'examArea');
    a.text = el ? el.value : '';
  }
  renderExamSheet();
  if (typeof paperScheduleDraftSave === 'function') paperScheduleDraftSave();
}

function renderExamSheet() {
  const st = examState;
  if (!st) return;
  const box = document.getElementById('examSheet');
  if (!box) return;
  const answered = st.list.filter(x => !examAnswerEmpty(st.answers[x.q.id], x.q)).length;
  const head = document.getElementById('examHead');
  if (head) {
    const ansEl = head.querySelector('.exam-answered');
    if (ansEl) ansEl.textContent = ` · 已答 ${answered}/${st.list.length}`;
  }
  box.innerHTML = st.list.map((x, i) => {
    const done = !examAnswerEmpty(st.answers[x.q.id], x.q);
    return `<button class="exam-dot${done ? ' done' : ''}${i === st.idx ? ' cur' : ''}" onclick="examJump(${i})" title="第 ${i + 1} 题">${i + 1}</button>`;
  }).join('');
  if (typeof updateTopBar === 'function') updateTopBar();
}

function examJump(i) {
  const st = examState;
  if (!st || st.submitted) return;
  if (i < 0 || i >= st.list.length) return;
  st.idx = i;
  renderExamQuestion();
  if (typeof paperScheduleDraftSave === 'function') paperScheduleDraftSave();
}

function examPrev() { const st = examState; if (st) examJump(st.idx - 1); }
function examNext() { const st = examState; if (st) examJump(st.idx + 1); }

function examSubmit(force) {
  const st = examState;
  if (!st || st.submitted) return;
  const kp = examKp();
  examSaveInput();
  const blank = st.list.filter(x => examAnswerEmpty(st.answers[x.q.id], x.q)).length;
  if (!force && blank > 0) {
    if (!confirm(`还有 ${blank} 题没作答，确定交卷吗？`)) return;
  }
  if (st.timer) clearInterval(st.timer);
  // 交卷前先把本段用时并进累计值，之后 submitted=true 时 examElapsedMs 就只看累计值
  const usedMs = examElapsedMs(st);
  st.elapsedMs = usedMs;
  st.submitted = true;

  const rows = st.list.map(x => {
    const view = x.view || x.q;
    const a = st.answers[x.q.id] || examBlankAnswer(view);
    const sc = examScoreQuestion(view, a);
    return { q: x.q, view: x.view || null, kpId: x.kpId || st.kpId, a, sc, selfTier: null };
  });
  // 记账写回原题（随机卷用的是选项乱序的副本，不能记到副本上）
  rows.forEach(r => { if (r.sc.auto) masteryRecord(r.q, r.sc.tier); });

  st.result = {
    at: Date.now(),
    attemptId: st.attemptId || (st.attemptId = uid()),
    seconds: Math.floor(usedMs / 1000),
    rows,
    totalFull: rows.reduce((s, r) => s + r.sc.full, 0),
    selfPending: rows.filter(r => !r.sc.auto).length
  };
  if (st.paper) {
    paperSaveResult(st.paper, st.result);
    if (typeof paperClearDraftAfterSubmit === 'function') paperClearDraftAfterSubmit(st.paper.id);
  } else if (kp) pushExamHistory(kp, st.result);
  saveData(data);
  updateTopBar();
  showExamResultCard();
  renderExamResult();
}

function examResultScore(res) {
  let earned = 0;
  res.rows.forEach(r => {
    if (r.sc.auto) earned += r.sc.earned || 0;
    else if (r.selfTier) earned += r.sc.earned || 0;
  });
  return earned;
}

function pushExamHistory(kp, res) {
  if (!Array.isArray(kp.examHistory)) kp.examHistory = [];
  if (!kp.examSnaps || typeof kp.examSnaps !== 'object' || Array.isArray(kp.examSnaps)) kp.examSnaps = {};
  (res.rows || []).forEach(r => {
    if (r.q && r.q.id && !kp.examSnaps[r.q.id]) {
      const snap = reviewQuestionSnapshot(r.q, kp);
      if (snap) kp.examSnaps[r.q.id] = snap;
    }
  });
  kp.examHistory.push({
    id: res.attemptId || uid(),
    at: res.at,
    seconds: res.seconds,
    full: res.totalFull,
    score: examResultScore(res),
    selfPending: res.selfPending,
    rows: attemptRowsFromResult(res)
  });
  while (kp.examHistory.length > 20) kp.examHistory.shift();
  // 快照只保留还在历史记录里的题，避免删题后越积越多
  const alive = new Set();
  kp.examHistory.forEach(h => (h.rows || []).forEach(r => { if (r.qid) alive.add(r.qid); }));
  Object.keys(kp.examSnaps).forEach(qid => { if (!alive.has(qid)) delete kp.examSnaps[qid]; });
}

function syncExamHistory() {
  const st = examState;
  if (!st || !st.result) return;
  if (st.paper) { paperSaveResult(st.paper, st.result); return; }
  const kp = examKp();
  if (!kp || !Array.isArray(kp.examHistory) || !kp.examHistory.length) return;
  const hit = kp.examHistory.slice().reverse().find(h => h.id === st.result.attemptId)
    || kp.examHistory[kp.examHistory.length - 1];
  if (!hit) return;
  hit.score = examResultScore(st.result);
  hit.selfPending = st.result.rows.filter(r => !r.sc.auto && !r.selfTier).length;
  hit.full = st.result.totalFull;
  hit.seconds = st.result.seconds;
  hit.rows = attemptRowsFromResult(st.result);
}

function renderExamResult() {
  const st = examState;
  const kp = examKp();
  const box = document.getElementById('examResult');
  if (!st || !st.result || !box) return;
  const isPaper = !!st.paper;
  const res = st.result;
  const score = examResultScore(res);
  const autoRows = res.rows.filter(r => r.sc.auto);
  const autoRight = autoRows.filter(r => r.sc.tier === 'full').length;
  const pending = res.rows.filter(r => !r.sc.auto && !r.selfTier).length;
  const badCount = res.rows.filter(r => {
    const t = r.selfTier || (r.sc && r.sc.tier);
    return t === 'wrong' || t === 'partial';
  }).length;

  const rowsHtml = examRowsHtml(res, { editable: true, kp, allowQa: true });

  const hist = (!isPaper && kp ? (kp.examHistory || []) : []).slice(-10).reverse().map(h => {
    const when = examDateTime(h.at);
    return `<div class="exam-hist-row">
      <span>${when}</span>
      <span><strong>${fmtScore(h.score)}</strong> / ${fmtScore(h.full)} 分</span>
      <span>用时 ${examFmtTime(h.seconds)}</span>
      ${h.selfPending ? `<span style="color:var(--warning);">还有 ${h.selfPending} 题未给分</span>` : ''}
      ${Array.isArray(h.rows) && h.rows.length
        ? `<button class="btn btn-sm btn-ghost" onclick="examViewHistory(${jsStr(kp.id)},${jsStr(h.id)})">查看答卷</button>`
        : `<span style="font-size:.78rem;color:var(--text-muted);">旧记录（无逐题作答）</span>`}
    </div>`;
  }).join('');

  box.innerHTML = `
    <h3 style="margin-bottom:6px;">📝 交卷完成</h3>
    <p style="color:var(--text-secondary);font-size:.9rem;margin-bottom:10px;">
      ${isPaper ? '🎲 ' + escapeHtml(st.paper.title || (st.paper.cfg && st.paper.cfg.title) || '随机卷') : escapeHtml(kpDisplayTitle(kp, '练习组'))} · 共 ${res.rows.length} 题 · 用时 ${examFmtTime(res.seconds)}
    </p>
    <div class="exam-summary">
      <div class="exam-sum-item"><div class="num">${fmtScore(score)}</div><div class="lbl">得分 / ${fmtScore(res.totalFull)}</div></div>
      <div class="exam-sum-item"><div class="num">${autoRows.length ? Math.round(autoRight / autoRows.length * 100) + '%' : '-'}</div><div class="lbl">客观题全对率</div></div>
      <div class="exam-sum-item"><div class="num">${pending}</div><div class="lbl">待给分</div></div>
    </div>
    ${pending ? `<p style="font-size:.85rem;color:var(--warning);margin-bottom:10px;">还有 ${pending} 道主观题没填分：往下翻，对照参考答案直接在输入框里填写得分（0 ~ 满分）。踩中得分点就给分，答错不倒扣；填完会记进熟练度。</p>` : ''}
    <div class="btn-row" style="margin-bottom:14px;">
      ${isPaper
        ? `<button class="btn btn-primary" onclick="paperAgain()">🎲 再抽一份</button>
           <button class="btn btn-ghost" onclick="exitExam()">返回列表</button>
           ${badCount ? `<button class="btn" onclick="paperRetry(${jsStr(st.paper.id)}, true)">🎯 只重做错的（${badCount} 题）</button>` : ''}`
        : `${kp ? `<button class="btn btn-primary" onclick="startExam(${jsStr(kp.id)})">🔁 再做一遍</button>` : ''}
           <button class="btn btn-ghost" onclick="exitExam()">返回列表</button>
           ${kp ? `<button class="btn btn-ghost" onclick="startDrill(${jsStr(kp.id)},'weak')">🎯 去练没全对的</button>` : ''}`}
      <button class="btn btn-ghost" onclick="paperPrintWindow(false)" title="按这份卷子的题序和选项顺序打印空白卷">🖨 打印空白卷</button>
      <button class="btn btn-ghost" onclick="paperPrintWindow(true)" title="卷子后面另起一页附参考答案与解析">🖨 打印答案版</button>
    </div>
    <h4 style="margin:6px 0;">逐题解析 <span style="font-weight:400;font-size:.78rem;color:var(--text-muted);">· 点每题下方「🔍 深度解析」可让 AI 精讲；同题以前生成过会直接显示，不再重复调用</span></h4>  ${rowsHtml}
    ${isPaper
      ? `<p style="font-size:.85rem;color:var(--text-muted);margin-top:14px;">这份卷子的本次作答已存进「🎲 卷子记录」，之后可以回看答卷、重做整卷或只重做错的。</p>`
      : `<h4 style="margin:14px 0 6px;">成绩历史（最近 ${Math.min(10, ((kp && kp.examHistory) || []).length)} 次）</h4>
         ${hist || '<p style="font-size:.85rem;color:var(--text-muted);">还没有历史记录</p>'}`}`;
}

// ── 历史答卷回顾（随机卷和练习组模拟考共用）──
let examReviewState = null;

function openAttemptReview(attempt, snaps, info) {
  if (!attempt || !Array.isArray(attempt.rows) || !attempt.rows.length) {
    toast('这条旧记录只保存了成绩，没有保存逐题作答', 'info');
    return;
  }
  const opts = info || {};
  examReviewState = {
    attempt,
    snaps: snaps || {},
    info: opts,
    res: attemptResFromStored(attempt, snaps || {}, opts.kp || null),
    onlyBad: false
  };
  renderAttemptReviewOverlay();
}

// 考试结果页/答卷回顾里深度解析用哪份题对象（纯函数，便于单测）：
// 题库原题还在且内容与这份卷面一致 → 用原题（共享刷题/练习已生成的解析，新生成的也写回原题）；
// 原题已改或已删 → 用这份记录的持久快照对象（解析存在快照里，不污染新题也不丢）
function resolveExamQaQuestion(hitQ, snapQ, snapObj) {
  if (hitQ && (!snapQ || (typeof qaFingerprint !== 'function' || qaFingerprint(hitQ) === qaFingerprint(snapQ)))) return hitQ;
  if (snapObj) return snapObj;
  return hitQ || snapQ || null;
}

function examQaSnapObjForRow(r, fromReview) {
  if (!r || !r.q) return null;
  const qid = r.q.id;
  if (fromReview) return (examReviewState && examReviewState.snaps) ? (examReviewState.snaps[qid] || null) : null;
  const st = examState;
  if (!st) return null;
  if (st.paper) {
    const rec = (proj().papers || []).find(x => x && x.id === st.paper.id);
    return rec && rec.snaps ? (rec.snaps[qid] || null) : null;
  }
  const kp = proj().kps.find(k => k && k.id === (r.kpId || st.kpId));
  return kp && kp.examSnaps ? (kp.examSnaps[qid] || null) : null;
}

function openExamQaOverlay(rowIdx) {
  const fromReview = !!examReviewState;
  const res = fromReview ? examReviewState.res : (examState && examState.result);
  const r = res && res.rows && res.rows[rowIdx];
  if (!r || !r.q) { toast('这道题的题目快照缺失，无法解析', 'info'); return; }
  const hit = (typeof paperFindQuestion === 'function') ? paperFindQuestion(r.q.id) : null;
  const targetQ = resolveExamQaQuestion(hit && hit.q, r.q, examQaSnapObjForRow(r, fromReview));
  if (!targetQ) { toast('找不到这道题的内容，无法解析', 'info'); return; }

  const prevQ = (typeof qaCurQ !== 'undefined') ? qaCurQ : null;
  const prevHostId = (typeof qaCurHostId !== 'undefined') ? qaCurHostId : 'drillBody';
  const prevHost = document.getElementById(prevHostId);
  const prevHadBar = !!(prevHost && prevHost.querySelector('#qaBar'));
  closeExamQaOverlay(false);

  const ov = document.createElement('div');
  ov.id = 'examQaOverlay';
  ov.className = 'qv-overlay';
  ov.innerHTML = `<div class="qv-card exam-review-card" role="dialog" aria-label="单题深度解析" style="max-width:760px;">
    <div class="exam-review-head">
      <h3 style="margin:0;font-size:1rem;">🔍 深度解析 · 第 ${rowIdx + 1} 题</h3>
      <button class="btn btn-sm" onclick="closeExamQaOverlay()">✕ 关闭</button>
    </div>
    <div class="exam-review-body">
      <div class="question-text" style="margin-bottom:10px;">${escapeHtml(targetQ.text || '（无题干）')}</div>
      <div data-qa-host id="examQaHost"></div>
    </div>
  </div>`;
  ov._prevQa = { q: prevQ, hostId: prevHostId, hadBar: prevHadBar };
  ov.onclick = function (e) { if (e.target === ov) closeExamQaOverlay(); };
  document.body.appendChild(ov);
  if (typeof qaMount === 'function') qaMount(targetQ, 'examQaHost');
}

function closeExamQaOverlay(restore) {
  const old = document.getElementById('examQaOverlay');
  const prev = old && old._prevQa;
  if (old) old.remove();
  if (restore === false) return;
  if (typeof qaClearHosts === 'function') qaClearHosts();
  if (prev && prev.hadBar && prev.q && typeof qaMount === 'function') qaMount(prev.q, prev.hostId);
}

function closeAttemptReview() {
  closeExamQaOverlay(false);
  examReviewState = null;
  const ov = document.getElementById('examReviewOverlay');
  if (ov) ov.remove();
}

function attemptReviewToggleBad(flag) {
  if (!examReviewState) return;
  examReviewState.onlyBad = !!flag;
  renderAttemptReviewOverlay();
}

function renderAttemptReviewOverlay() {
  const st = examReviewState;
  if (!st) return;
  let ov = document.getElementById('examReviewOverlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'examReviewOverlay';
    ov.className = 'qv-overlay';
    document.body.appendChild(ov);
  }
  const info = st.info || {};
  const a = st.attempt;
  const bad = attemptBadCount(a);
  const pending = (a.rows || []).filter(r => !r.sc || (!r.sc.auto && !r.selfTier)).length;
  ov.innerHTML = `<div class="qv-card exam-review-card" role="dialog" aria-label="答卷回顾">
    <div class="exam-review-head">
      <div>
        <h3 style="margin:0 0 4px;">📄 ${escapeHtml(info.title || '答卷回顾')}</h3>
        <div class="paper-hist-meta">${examDateTime(a.at)} · <strong>${fmtScore(a.score)}</strong> / ${fmtScore(a.full)} 分 · 用时 ${examFmtTime(a.seconds || 0)}${bad ? ` · 错/没全对 ${bad} 题` : ''}${pending ? ` · ${pending} 题未给分` : ''}</div>
      </div>
      <div class="btn-row" style="margin:0;flex-wrap:wrap;">
        ${bad ? `<button class="btn btn-sm btn-ghost" onclick="attemptReviewToggleBad(${!st.onlyBad})">${st.onlyBad ? '显示全部' : '只看错题/没全对'}</button>` : ''}
        ${info.retryHtml || ''}
        <button class="btn btn-sm" onclick="closeAttemptReview()">✕ 关闭</button>
      </div>
    </div>
    <div class="exam-review-body">${examRowsHtml(st.res, { editable: false, kp: info.kp || null, onlyBad: st.onlyBad, allowQa: true })}</div>
  </div>`;
}

function examViewHistory(kpId, histId) {
  const kp = (proj().kps || []).find(k => k && k.id === kpId);
  if (!kp) return;
  const h = (kp.examHistory || []).find(x => x && x.id === histId);
  if (!h) return;
  openAttemptReview(h, kp.examSnaps || {}, {
    title: kpDisplayTitle(kp, '练习组') + ' · 模拟考试',
    kp,
    retryHtml: `<button class="btn btn-sm btn-primary" onclick="closeAttemptReview();startExam(${jsStr(kp.id)})">🔁 再做一遍</button>`
  });
}

function openDrillExamHistory(kpId) {
  const kp = (proj().kps || []).find(k => k && k.id === kpId);
  if (!kp) return;
  const hist = (kp.examHistory || []).slice().reverse();
  let ov = document.getElementById('drillHistOverlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'drillHistOverlay';
    ov.className = 'qv-overlay';
    document.body.appendChild(ov);
  }
  const rows = hist.map(h => {
    const bad = Array.isArray(h.rows) ? attemptBadCount(h) : 0;
    return `<div class="exam-hist-row">
      <span>${examDateTime(h.at)}</span>
      <span><strong>${fmtScore(h.score)}</strong> / ${fmtScore(h.full)} 分</span>
      <span>用时 ${examFmtTime(h.seconds || 0)}</span>
      ${h.rows ? `<span>错/没全对 ${bad} 题</span>` : '<span style="color:var(--text-muted);">旧记录</span>'}
      ${Array.isArray(h.rows) && h.rows.length
        ? `<button class="btn btn-sm btn-ghost" onclick="examViewHistory(${jsStr(kp.id)},${jsStr(h.id)})">查看答卷</button>`
        : ''}
    </div>`;
  }).join('');
  ov.innerHTML = `<div class="qv-card exam-review-card" role="dialog" aria-label="模考记录">
    <div class="exam-review-head">
      <h3 style="margin:0;">📜 ${escapeHtml(kpDisplayTitle(kp, '练习组'))} · 模考记录</h3>
      <button class="btn btn-sm" onclick="closeDrillExamHistory()">✕ 关闭</button>
    </div>
    <div class="exam-review-body">${rows || '<p style="color:var(--text-muted);">还没有模考记录。</p>'}</div>
  </div>`;
}

function closeDrillExamHistory() {
  const ov = document.getElementById('drillHistOverlay');
  if (ov) ov.remove();
}

function fmtScore(n) {
  const v = Math.round((Number(n) || 0) * 10) / 10;
  return String(v);
}

// 主观题自评：对照参考答案自己填分（0 ~ 满分），答错不倒扣（真实阅卷也是这样）
// 得分比例 → 熟练度档位：接近满分算全对，有分就算部分对，0 分才算全错
function examSelfTierByRatio(ratio) {
  if (ratio >= 0.9) return 'full';
  return ratio > 0 ? 'partial' : 'wrong';
}

// 改自评时不重复记账：把旧档位的贡献撤掉，再按新档位记一次
function masteryRevise(q, oldTier, newTier) {
  if (oldTier === newTier) return;
  const p = proj();
  if (oldTier === 'full') { q.correct = Math.max(0, (q.correct || 0) - 1); p.stats.correct = Math.max(0, (p.stats.correct || 0) - 1); }
  if (oldTier === 'partial') { q.partial = Math.max(0, (q.partial || 0) - 1); p.stats.partial = Math.max(0, (p.stats.partial || 0) - 1); }
  if (newTier === 'full') { q.correct = (q.correct || 0) + 1; p.stats.correct = (p.stats.correct || 0) + 1; }
  if (newTier === 'partial') { q.partial = (q.partial || 0) + 1; p.stats.partial = (p.stats.partial || 0) + 1; }
  q.lastWrong = newTier === 'wrong';
  q.lastPartial = newTier === 'partial';
}

// 把一道主观题按比例给分，并回填熟练度（首次给分才记账）
function examSelfApply(row, ratio) {
  const full = row.sc.full || 0;
  const r = Math.max(0, Math.min(1, ratio));
  const earned = Math.round(full * r * 10) / 10;
  const tier = examSelfTierByRatio(earned / (full || 1));
  if (row.selfTier) masteryRevise(row.q, row.selfTier, tier);
  else masteryRecord(row.q, tier);
  row.selfTier = tier;
  row.selfRatio = r;
  row.sc.earned = earned;
  row.sc.tier = tier;
}

// 自己填分（0 ~ 满分）：回填分数与熟练度，重复修改不重复记账
function examSelfCustom(qId) {
  const st = examState;
  if (!st || !st.result) return;
  const row = st.result.rows.find(r => r.q.id === qId);
  const el = document.getElementById('examSelf-' + qId);
  if (!row || row.sc.auto || !el) return;
  const full = row.sc.full || 0;
  let v = parseFloat(el.value);
  if (!isFinite(v)) v = 0;
  v = Math.max(0, Math.min(full, v));
  examSelfApply(row, full ? v / full : 0);
  syncExamHistory();
  saveData(data);
  updateTopBar();
  const y = window.scrollY;
  renderExamResult();
  window.scrollTo(0, y);
}

// 切到后台/最小化时暂停计时（兑现“离开卷面不计时”）；回到卷面才恢复，切去了别的标签页不自动恢复
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('visibilitychange', function () {
    if (typeof examIsActive !== 'function' || !examIsActive()) return;
    if (document.visibilityState === 'hidden') {
      leaveExamView();
    } else if (examOnScreen()) {
      resumeExamClock();
    }
  });
  window.addEventListener('pagehide', function () {
    if (typeof examIsActive === 'function' && examIsActive()) pauseExamClock();
  });
  window.addEventListener('pageshow', function () {
    if (typeof examIsActive === 'function' && examIsActive() && examOnScreen()) resumeExamClock();
  });
}
