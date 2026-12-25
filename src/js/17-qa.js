// ── 17. 单题深度解析（按需调用）──
// 只有点了「深度解析」并确认，才发一次请求；解析存在题目对象上，跟着项目一起进 localStorage 和备份

const QA_SYSTEM_PROMPT = `你是一位课程助教，正在给学生逐题精讲。
题库里的题目、选项和答案都是 AI 从讲义和作业里抽取的，可能有错漏：答案和选项对不上、多选却只给了一个答案、题干漏了前提、两个选项其实都成立，这些都可能出现。
所以你必须先核对、再讲解，绝不能顺着一个错误答案硬讲。讲解的目标是让学生自己能判断这道题值不值得信。
程序显示题目时会把选项顺序随机打乱，所以讲解时提到选项一律引用选项原文（可以加引号），不要用 A、B、C、D 之类的字母指代。
篇幅分配上，「考点」这一段要讲透：把这道题背后的概念、它在课程里的位置、为什么容易考，都交代清楚；其余各段保持简短。`;

let qaBusy = false;
let qaChatBusy = false;

const QA_CHAT_SYSTEM_PROMPT = `你是一位课程助教，学生正在就刚看到的一道题追问。
上面已经给过这份题目的解析；回答要接着解析往下说，不要重复解析全文，200 字以内，能举例就举例。
程序里的选项顺序是随机打乱的，提到选项同样引用选项原文，不要用 A、B、C、D 之类的字母指代。
题库和解析都是 AI 生成的，可能有错漏。如果你发现题目答案或解析本身有问题，直接指出来并说明依据，不要为了圆场去编。
学生问的和这道题无关时，用一句话提醒回到题目，别跑题。`;

// 内容指纹：题干、选项、答案任何一处变了，旧解析就算过期
function qaFingerprint(q) {
  const src = [
    q.text || '',
    (q.options || []).join('|'),
    q.answer || '',
    q.type || '',
    (q.subs || []).map(s => (s.text || '') + '=' + (s.answer || '')).join('|')
  ].join('§');
  let h = 0;
  for (let i = 0; i < src.length; i++) {
    h = (h * 31 + src.charCodeAt(i)) | 0;
  }
  return String(h >>> 0);
}

// 取缓存：没有就 null；指纹对不上标 stale（照样显示，但提示是旧版）
function qaCacheOf(q) {
  const c = q && q.qa;
  if (!c || !c.txt) return null;
  return { txt: c.txt, at: c.at || 0, model: c.model || '', stale: c.hash !== qaFingerprint(q) };
}

function qaTimeLabel(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

// 选项只列原文、不编号：程序里选项顺序会随机打乱，用字母指代会和屏幕对不上
function qaOptionLines(options, indent) {
  const pad = indent || '  ';
  return (options || []).map(normOptionText).filter(Boolean).map(o => pad + '· ' + o);
}

// 选择题的标注答案换成选项原文（字母换算成原文；多选用「；」连起来）
function qaChoiceAnswerText(q) {
  const list = (q.options || []).map(normOptionText).filter(Boolean);
  const raw = String(q.answer || '').trim();
  if (!raw) return '未标注';
  if (isMultiQuestion(q)) {
    const arr = multiAnswerTexts(q);
    if (arr.length) return arr.join('；');
  }
  const t = normOptionText(raw);
  if (list.indexOf(t) >= 0) return t;
  const letters = raw.replace(/[\s,，、；;．.\-]/g, '').toUpperCase();
  if (/^[A-Z]+$/.test(letters)) {
    const arr = letters.split('').map(l => list[l.charCodeAt(0) - 65]).filter(Boolean);
    if (arr.length === letters.length && arr.length) return arr.join('；');
  }
  return raw;
}

// 把题目拼成给模型的上下文
function qaQuestionDigest(q) {
  const lines = [];
  const shared = q.type === 'choice' && isSharedGroup(q);
  const cloze = q.type === 'choice' && isClozeGroup(q);
  lines.push('【题型】' + questionTypeLabel(q.type, q));
  lines.push('【题干】' + (q.text || '（无题干）'));
  if (shared) {
    lines.push('【共用选项】（选项不编号）');
    lines.push(...qaOptionLines(q.options));
    lines.push('【小题】');
    (q.subs || []).forEach((s, i) => {
      const idx = sharedSubAnswerIdx(q, s);
      const ans = idx >= 0 ? normOptionText((q.options || [])[idx]) : (s.answer || '未标注');
      lines.push('  ' + (s.subNo || ('(' + (i + 1) + ')')) + ' ' + (s.text || '') + '　标注答案：' + ans);
    });
  } else if (cloze) {
    lines.push('【完型填空】每空从自己那组选项里选一个（选项不编号）');
    (q.subs || []).forEach((s, i) => {
      lines.push('  ' + (s.subNo || ('(' + (i + 1) + ')')) + ' 第 ' + (i + 1) + ' 空的选项：');
      lines.push(...qaOptionLines(s.options, '    '));
      const idx = clozeSubAnswerIdx(s);
      const ans = idx >= 0 ? normOptionText((s.options || [])[idx]) : (s.answer || '未标注');
      lines.push('    标注答案：' + ans);
    });
  } else if (q.type === 'choice') {
    const opts = (q.options || []).map(normOptionText).filter(Boolean);
    if (opts.length) {
      lines.push('【选项】（选项不编号，顺序不固定）');
      lines.push(...qaOptionLines(opts));
    }
    lines.push('【标注答案】' + qaChoiceAnswerText(q));
  } else {
    lines.push('【标注答案】' + (q.answer || '未标注'));
  }
  if (q.explanation) lines.push('【题库原解析（可能不全，只作参考）】' + q.explanation);
  lines.push('');
  // 第三段按题型换写法：选择题逐项讲，填空题按空讲依据，简答/主观题按得分点讲
  const thirdLine = q.type === 'choice'
    ? '3. 逐项：正确项为什么对，其余每一项错在哪（多选题要逐个选项说明属于还是不属于；提到选项引用原文，不写字母）。'
    : q.type === 'fill_blank'
      ? '3. 每空依据：逐个空说明为什么填这个答案、容易出现哪种写错；多个空就按空逐一讲。'
      : '3. 得分点：对照参考答案，把答案拆成几条得分点，说明每条在讲什么、答到哪一步算踩中；有多个小问的按小问分开说。';
  const firstLine = q.type === 'choice'
    ? '1. 核对：题干、选项、答案是否自洽。发现问题就用「⚠ 疑点：」开头写清楚，并说明判断依据；没问题就写「核对无异常：」加一句理由。'
    : '1. 核对：题干与标注答案是否自洽。发现问题就用「⚠ 疑点：」开头写清楚，并说明判断依据；没问题就写「核对无异常：」加一句理由。';
  lines.push('请按下面五段回答，纯文本，不要用 # 和 * 这类 Markdown 符号，不要重复题干原话，提到选项或答案一律引用原文、不要用字母指代，总长 460 字以内：');
  lines.push(firstLine);
  lines.push('2. 考点：这一段是重点，允许比其他段长，写 3～4 句。先说这道题落在哪条概念或制度上（点名）；再交代它在课程里的位置——属于哪个板块、用来解决什么问题、和哪部分内容连着；最后说清这个点为什么值得考、最容易在哪一步想错。交代背景即可，不要展开成教科书。');
  lines.push(thirdLine);
  lines.push('4. 易混：最容易和哪个概念记混，区别在哪。');
  lines.push('5. 记牢：一句话，不超过 30 字。');
  return lines.join('\n');
}

// 题面底部那条栏 + 解析面板（有缓存就直接展开，不再花钱）
function qaBarHtml(q) {
  const c = qaCacheOf(q);
  if (!c) {
    return `<div class="qa-bar" id="qaBar">
      <button class="btn btn-ghost qa-btn" onclick="qaClick()">🔍 深度解析</button>
      <span class="qa-tip">点一次才调一次 AI；生成后存在本地，不会再重复调用</span>
    </div>
    <div class="qa-panel" id="qaPanel" hidden></div>`;
  }
  const tip = c.stale
    ? '<span class="qa-tip qa-warn">⚠ 题目改过，这份解析是旧版本</span>'
    : '<span class="qa-tip">已生成 · ' + qaTimeLabel(c.at) + '</span>';
  const asks = (q.qaChat || []).filter(m => m.r === 'u').length;
  return `<div class="qa-bar" id="qaBar">
      <button class="btn btn-ghost qa-btn" onclick="qaToggle()">收起解析</button>
      ${tip}
    </div>
    <div class="qa-panel" id="qaPanel">
      <div class="qa-panel-head">
        <span class="qa-panel-meta">深度解析${c.model ? ' · ' + escapeHtml(c.model) : ''}</span>
        <span class="qa-panel-tools">
          <button class="qa-link" onclick="qaChatToggle()">💬 追问${asks ? ' (' + asks + ')' : ''}</button>
          <button class="qa-link" onclick="qaCopy()">📋 复制</button>
          <button class="qa-link" onclick="qaClick(true)">↻ 重新生成</button>
        </span>
      </div>
      <div class="qa-panel-body">${escapeHtml(c.txt)}</div>
      <div class="qa-chat" id="qaChat" hidden>
        <div class="qa-chat-list" id="qaChatList"></div>
        <div class="qa-chat-input">
          <textarea id="qaChatText" rows="2" placeholder="就这道题继续问，比如：这两个选项到底差在哪？"></textarea>
          <button class="btn btn-primary" onclick="qaAsk()">发送</button>
        </div>
      </div>
    </div>`;
}

// 答完才挂解析条：题目主体渲染时还没有"已作答"这回事，所以放在判分之后
// 练习和刷题各有各的容器，同一时刻只留一份，避免 id 撞车后按钮点到别人家
let qaCurQ = null;
let qaCurHostId = 'drillBody';

function qaMount(q, hostId) {
  const host = document.getElementById(hostId || 'drillBody');
  if (!host) return;
  qaCurQ = q;
  qaCurHostId = host.id;
  // 只摘掉别处的解析条，别动人家的题面
  document.querySelectorAll('[data-qa-host]').forEach(h => {
    if (h.id === host.id) return;
    h.querySelectorAll('#qaBar, #qaPanel').forEach(el => el.remove());
  });
  if (host.querySelector('#qaBar')) return;
  host.insertAdjacentHTML('beforeend', qaBarHtml(q));
}

function qaClearHosts() {
  qaCurQ = null;
  document.querySelectorAll('[data-qa-host]').forEach(h => {
    h.querySelectorAll('#qaBar, #qaPanel').forEach(el => el.remove());
  });
}

// 当前挂着解析条的那道题（练习和刷题共用，挂载时记住）
function qaCurrentQuestion() {
  return qaCurQ;
}

function qaRefreshBar(q) {
  const bar = document.getElementById('qaBar');
  if (!bar) return;
  // 旧面板要先拆掉，否则新的插进来会留一份"正在解析…"的残影
  const old = document.getElementById('qaPanel');
  if (old) old.remove();
  bar.outerHTML = qaBarHtml(q);
}

function qaToggle() {
  const p = document.getElementById('qaPanel');
  if (!p) return;
  p.hidden = !p.hidden;
  const b = document.querySelector('#qaBar .qa-btn');
  if (b) b.textContent = p.hidden ? '📄 展开解析' : '收起解析';
}

// 入口：有缓存就折叠/展开，没缓存先弹确认框，避免误点花钱
function qaClick(force) {
  const q = qaCurrentQuestion();
  if (!q) return;
  const c = qaCacheOf(q);
  if (c && !force) { qaToggle(); return; }
  qaConfirmOpen(!!c);
}

function qaConfirmOpen(isRegen) {
  if (document.getElementById('qaConfirmOverlay')) return;
  const o = document.createElement('div');
  o.className = 'qv-overlay';
  o.id = 'qaConfirmOverlay';
  o.innerHTML = `<div class="overlay-card qa-confirm">
    <div style="font-size:1.9rem;line-height:1;">🔍</div>
    <h3>${isRegen ? '重新生成这道题的解析？' : '这道题要调用一次 AI 解析'}</h3>
    <p>${isRegen
      ? '会重新调用一次 AI（这次会再花一次），用当前题目内容覆盖这份解析。<br>之前聊过的追问记录会保留。'
      : '会按这道题做一次 AI 解析：核对题目自洽、讲考点，并按题型讲清选项、每空依据或得分点，再给易混点和记法。<br>生成后存在本地，以后再看不再调用；只有点「重新生成」才会再花一次。'}</p>
    <div class="btn-row" style="justify-content:center;margin-top:0;">
      <button class="btn btn-ghost" onclick="qaConfirmClose()">先不用</button>
      <button class="btn btn-primary" onclick="qaRun()">开始解析</button>
    </div>
  </div>`;
  document.body.appendChild(o);
  o.onclick = function (e) { if (e.target === o) o.remove(); };
}

function qaConfirmClose() {
  const o = document.getElementById('qaConfirmOverlay');
  if (o) o.remove();
}

async function qaRun() {
  const q = qaCurrentQuestion();
  if (!q || qaBusy) return;
  qaConfirmClose();
  if (!(settings.apiKey || '').trim()) {
    if (typeof closeExamQaOverlay === 'function') closeExamQaOverlay(false);
    toast('请先在「设置」页填写 API Key', 'error');
    switchTab('settings');
    return;
  }
  const panel = document.getElementById('qaPanel');
  if (!panel) return;
  panel.hidden = false;
  panel.innerHTML = '<div class="qa-panel-head"><span class="qa-panel-meta">正在解析…</span></div><div class="qa-panel-body" id="qaStreamBody"></div>';
  const box = document.getElementById('qaStreamBody');
  if (panel.scrollIntoView) panel.scrollIntoView({ block: 'nearest' });

  qaBusy = true;
  let buf = '';
  try {
    const result = await streamChatCompletion({
      model: settings.model || 'deepseek-chat',
      messages: [
        { role: 'system', content: QA_SYSTEM_PROMPT },
        { role: 'user', content: qaQuestionDigest(q) }
      ],
      temperature: 0.3,
      stream: true
    }, function (full) {
      // 注意：接口回调给的是「目前累计的全文」，不是增量
      buf = full;
      if (box) { box.textContent = buf; }
    });
    if (result && result.content) buf = result.content;
    if (!buf.trim()) throw new Error('接口没有返回内容，换个模型再试');
    q.qa = { txt: buf.trim(), at: Date.now(), model: settings.model || '', hash: qaFingerprint(q) };
    saveData(data);
    qaRefreshBar(q);
    toast('解析已存到本地，下次直接看');
  } catch (e) {
    if (box) {
      box.textContent = (buf ? buf + '\n\n' : '') + '⚠ ' + (e && e.message ? e.message : e);
    }
    const meta = panel.querySelector('.qa-panel-meta');
    if (meta) meta.textContent = '解析失败';
  } finally {
    qaBusy = false;
  }
}

// 题库/列表里也能看已生成的解析（不触发调用）
function qaHasCache(q) {
  return !!qaCacheOf(q);
}

// ── 追问：解析归解析，对话另存 ──
// 解析是"可复用的文本"，对话是"一次性的思考过程"，混在一起复制出去会很难看，
// 所以 q.qa.txt 单独一份，追问记在 q.qaChat，默认折叠、不跟着复制走。

function qaChatSlice(list, max) {
  return (list || []).slice(-(max || 40));
}

// 追问用的上下文：题目 + 这份解析（不含历史对话，历史在后面单独拼）
function qaContextBlock(q) {
  const lines = ['【题目】', qaQuestionDigest(q).split('\n\n')[0], '', '【已经生成的解析】', (q.qa && q.qa.txt) || ''];
  return lines.join('\n');
}

function qaChatToggle() {
  const box = document.getElementById('qaChat');
  if (!box) return;
  const q = qaCurrentQuestion();
  if (box.hidden) {
    box.hidden = false;
    qaChatRender(q);
    const ta = document.getElementById('qaChatText');
    if (ta) ta.focus();
  } else {
    box.hidden = true;
  }
}

function qaChatRender(q) {
  const list = document.getElementById('qaChatList');
  if (!list || !q) return;
  const msgs = q.qaChat || [];
  let html = '';
  if (q.qaChatAt && q.qa && q.qa.at !== q.qaChatAt) {
    html += '<div class="qa-chat-note">⚠ 这些追问是在上一版解析上问的，解析已经重新生成过</div>';
  }
  if (!msgs.length) {
    html += '<div class="qa-chat-empty">还没有追问。解析看不明白的地方，直接在这里问。</div>';
  }
  msgs.forEach(m => {
    html += `<div class="qa-msg ${m.r === 'u' ? 'me' : 'ai'}">${escapeHtml(m.t)}</div>`;
  });
  list.innerHTML = html;
  list.scrollTop = list.scrollHeight;
}

async function qaAsk() {
  const q = qaCurrentQuestion();
  if (!q || !q.qa || qaChatBusy) return;
  const ta = document.getElementById('qaChatText');
  if (!ta) return;
  const text = (ta.value || '').trim();
  if (!text) { ta.focus(); return; }
  if (!(settings.apiKey || '').trim()) {
    if (typeof closeExamQaOverlay === 'function') closeExamQaOverlay(false);
    toast('请先在「设置」页填写 API Key', 'error');
    switchTab('settings');
    return;
  }
  ta.value = '';
  if (!Array.isArray(q.qaChat)) q.qaChat = [];
  if (!q.qaChatAt) q.qaChatAt = q.qa.at || 0;
  q.qaChat.push({ r: 'u', t: text });
  qaChatRender(q);

  const list = document.getElementById('qaChatList');
  const bubble = document.createElement('div');
  bubble.className = 'qa-msg ai';
  bubble.textContent = '正在想…';
  list.appendChild(bubble);
  list.scrollTop = list.scrollHeight;

  qaChatBusy = true;
  let buf = '';
  try {
    const msgs = [
      { role: 'system', content: QA_CHAT_SYSTEM_PROMPT },
      { role: 'user', content: qaContextBlock(q) }
    ];
    qaChatSlice(q.qaChat).forEach(m => {
      msgs.push({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t });
    });
    const res = await streamChatCompletion({
      model: settings.model || 'deepseek-chat',
      messages: msgs,
      temperature: 0.5,
      stream: true
    }, function (full) {
      buf = full;      // 回调给的是累计全文
      bubble.textContent = buf;
      list.scrollTop = list.scrollHeight;
    });
    if (res && res.content) buf = res.content;
    if (!buf.trim()) throw new Error('接口没有返回内容，换个模型再试');
    q.qaChat.push({ r: 'a', t: buf.trim() });
    q.qaChat = qaChatSlice(q.qaChat);
    saveData(data);
    qaChatRender(q);
    // 追问条数变了，标题上的角标跟着更新（面板是 bar 的兄弟节点，不是子节点）
    const btn = document.querySelector('#qaPanel .qa-panel-tools .qa-link');
    if (btn) {
      const n = q.qaChat.filter(m => m.r === 'u').length;
      btn.textContent = '💬 追问' + (n ? ' (' + n + ')' : '');
    }
  } catch (e) {
    bubble.textContent = '⚠ ' + (e && e.message ? e.message : e);
    bubble.classList.add('qa-err');
    // 这句提问留着，失败的回复不入库，重问一次就行
  } finally {
    qaChatBusy = false;
  }
}

function qaCopy() {
  const q = qaCurrentQuestion();
  if (!q || !q.qa) return;
  const txt = q.qa.txt || '';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(
      () => toast('解析已复制'),
      () => toast('复制失败，手动选中文字吧', 'error')
    );
  } else {
    toast('这个浏览器不支持一键复制，手动选中吧', 'error');
  }
}