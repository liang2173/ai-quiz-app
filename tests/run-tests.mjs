// 核心纯函数回归测试：node tests/run-tests.mjs
// 直接从 src/js 分片里抽取函数源码，在 vm 沙箱里跑，不需要浏览器和第三方依赖
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(ROOT, 'src/js', f), 'utf8');

// 抽一个顶层函数：从 "function name(" 到下一个顶格 "}"
function fn(file, name) {
  const src = read(file);
  const start = src.indexOf(`function ${name}(`);
  assert(start >= 0, `找不到函数 ${name} (${file})`);
  const end = src.indexOf('\n}', start);
  assert(end > start, `函数 ${name} 没有正常结束`);
  return src.slice(start, end + 2);
}

const levelRankLine = read('10-import-export.js').match(/const LEVEL_RANK = [^\n]+;/)[0];
const splitPromptDecl = read('05-ai-generator.js').match(/const SPLIT_SYSTEM_PROMPT = `[\s\S]*?`;/)[0];
const segmentSplitPromptDecl = read('05-ai-generator.js').match(/const SEGMENT_SPLIT_SYSTEM_PROMPT = `[\s\S]*?`;/)[0];
const segmentMaxDecl = read('05-ai-generator.js').match(/const SEG_MAX_LEN = [^\n]+;/)[0];
const segmentKpMaxDecl = read('05-ai-generator.js').match(/const SEG_KP_MAX_CHARS = [^\n]+;/)[0];
const systemPromptDecl = read('05-ai-generator.js').match(/const SYSTEM_PROMPT = `[\s\S]*?`;/)[0];

const src = [
  levelRankLine,
  splitPromptDecl,
  segmentSplitPromptDecl,
  segmentMaxDecl,
  segmentKpMaxDecl,
  systemPromptDecl,
  fn('01-utility.js', 'uid'),
  fn('01-utility.js', 'escapeHtml'),
  fn('01-utility.js', 'jsStr'),
  fn('01-utility.js', 'stripQuestionTypePrefix'),
  fn('01-utility.js', 'safeImageDataUrl'),
  fn('01-utility.js', 'kpImageIds'),
  fn('01-utility.js', 'projectImageIds'),
  fn('08-study.js', 'normalizeFillText'),
  fn('08-study.js', 'levenshtein'),
  fn('08-study.js', 'checkFillAnswer'),
  fn('08-study.js', 'consumeCorrectionCredit'),
  fn('05-ai-generator.js', 'normOptionText'),
  fn('05-ai-generator.js', 'dedupeBy'),
  fn('05-ai-generator.js', 'validateAndRepair'),
  fn('10-import-export.js', 'loadImagesFrom'),
  fn('10-import-export.js', 'hasBackupImageMap'),
  fn('10-import-export.js', 'splitIntoChunks'),
  fn('10-import-export.js', 'mergeProgressItem'),
  fn('10-import-export.js', 'countEffectiveChars'),
  fn('10-import-export.js', 'estimateKnowledgePoints'),
  fn('10-import-export.js', 'splitChunkInHalf'),
  read('13-extract.js').match(/const EXTRACT_QSTART_RE = [^\n]+;/)[0],
  read('13-extract.js').match(/const EXTRACT_LINE_DECOR_RE = [^\n]+;/)[0],
  read('13-extract.js').match(/const EXTRACT_QHEAD_RE = [^\n]+;/)[0],
  read('13-extract.js').match(/const EXTRACT_QHEAD_HINT_RE = [^\n]+;/)[0],
  read('13-extract.js').match(/const EXTRACT_QSTART_STRONG_RE = [^\n]+;/)[0],
  read('13-extract.js').match(/const EXTRACT_QSTART_WEAK_RE = [^\n]+;/)[0],
  read('13-extract.js').match(/const JUDGE_TRUE = [^\n]+;/)[0],
  read('13-extract.js').match(/const JUDGE_FALSE = [^\n]+;/)[0],
  read('13-extract.js').match(/const EX_RISK_RE = [^\n]+;/)[0],
  read('04-engine.js').match(/const DEFAULT_REVIEW_DAYS = [^\n]+;/)[0],
  fn('04-engine.js', 'answerableQs'), fn('01-utility.js', 'isClozeGroup'), fn('01-utility.js', 'isSharedGroup'), fn('01-utility.js', 'sharedSubAnswerIdx'), fn('01-utility.js', 'clozeSubAnswerIdx'), fn('01-utility.js', 'sharedAnswerString'), fn('01-utility.js', 'clozeAnswerString'),
  fn('04-engine.js', 'isPendingKP'),
  fn('07-ui-state.js', 'topBarProgressModel'),
  fn('04-engine.js', 'getLevelOrder'),
  fn('04-engine.js', 'normalizeCurrentLevel'),
  fn('04-engine.js', 'previousLevelOf'),
  fn('04-engine.js', 'classifyLevelQuestions'),
  fn('04-engine.js', 'failReviewDue'),
  fn('04-engine.js', 'questionTypeLabel'),
  fn('13-extract.js', 'normalizeForMatch'),
  fn('13-extract.js', 'stripLineDecor'),
  fn('13-extract.js', 'scanQuestionHeads'),
  fn('13-extract.js', 'splitOversizedBlock'),
  fn('13-extract.js', 'splitForExtract'),
  fn('13-extract.js', 'countQuestionNumbers'),
  fn('13-extract.js', 'computeMissingNumbers'),
  fn('13-extract.js', 'dedupeExtractItems'),
  fn('13-extract.js', '_snippetNeedles'),
  fn('13-extract.js', '_locateInRange'),
  fn('13-extract.js', '_snippetIn'),
  fn('13-extract.js', 'findSourceSnippet'),
  fn('13-extract.js', 'verifyExtracted'),
  fn('13-extract.js', 'parseExtractResult'),
  fn('13-extract.js', 'exIsRisk'),
  fn('13-extract.js', 'buildExtractedKP'),
  fn('13-drill.js', 'drillAllQuestions'),
  fn('13-drill.js', 'kpDisplayTitle'),
  fn('13-drill.js', 'drillAnswerable'),
  fn('13-drill.js', 'drillGroupStats'),
  fn('13-drill.js', 'drillGroupProgressText'),
  fn('13-drill.js', 'drillTierRank'),
  fn('13-drill.js', 'drillSortByTier'),
  fn('13-drill.js', 'drillSessionSnapshot'),
  fn('13-drill.js', 'drillSnapProgress'),
  fn('13-drill.js', 'drillRetryGap'),
  fn('13-drill.js', 'drillRetryPos'),
  fn('13-drill.js', 'drillSessionRestore'),
  fn('13-drill.js', 'drillFolderSnapMatches'),
  fn('13-drill.js', 'drillViewOf'),
  read('13-favorites.js').match(/const FAV_DEFAULT_NAME = [^\n]+;/)[0],
  fn('13-favorites.js', 'favFolders'),
  fn('13-favorites.js', 'favUniqueName'),
  fn('13-favorites.js', 'favCreateFolder'),
  fn('13-favorites.js', 'favRenameFolder'),
  fn('13-favorites.js', 'favRemoveFolder'),
  fn('13-favorites.js', 'favHasItem'),
  fn('13-favorites.js', 'favSetItem'),
  fn('13-favorites.js', 'favQuestionFolders'),
  fn('13-favorites.js', 'favIsQuestion'),
  fn('13-favorites.js', 'favRemoveKpRefs'),
  fn('13-favorites.js', 'favResolveItems'),
  fn('13-favorites.js', 'favFolderStats'),
  fn('13-favorites.js', 'favFolderProgressText'),
  fn('13-favorites.js', 'favSourceKey'),
  fn('13-favorites.js', 'favMergeFromProject'),
  fn('10-import-export.js', 'drillStats'),
  read('04-engine.js').match(/const RESPAWN_DAYS = [^\n]+;/)[0],
  fn('06-manual.js', 'parseManualText'),
  read('05-ai-generator.js').match(/const DEFAULT_BASE_URL = [^\n]+;/)[0],
  fn('05-ai-generator.js', 'normalizeBaseUrl'),
  fn('05-ai-generator.js', 'getBaseUrl'),
  fn('05-ai-generator.js', 'chatCompletionsUrl'),
  fn('05-ai-generator.js', 'stripCodeFences'),
  fn('05-ai-generator.js', 'parseSSE'),
  fn('05-ai-generator.js', 'describeApiError'),
  fn('05-ai-generator.js', '_repairStringEscaping'),
  fn('05-ai-generator.js', '_salvageTopObjects'),
  fn('05-ai-generator.js', '_salvageQuestionObjects'),
  fn('05-ai-generator.js', 'safeParseJSON'),
  fn('05-ai-generator.js', 'parseSplitResult'),
  fn('05-ai-generator.js', 'splitTextSegments'),
  fn('05-ai-generator.js', 'formatSegmentsForPrompt'),
  fn('05-ai-generator.js', 'isAutoSkipSegmentText'),
  fn('05-ai-generator.js', 'parseSegmentSplitResult'),
  fn('05-ai-generator.js', 'buildKPQuestionsPrompt'),
  fn('05-ai-generator.js', 'mergeKPsToOne'),
  fn('02-docx.js', 'formatDocxTableRow'),
  fn('01-utility.js', 'isMultiQuestion'),
  fn('01-utility.js', 'multiAnswerTexts'),
  fn('01-utility.js', 'gradeMulti'),
  fn('01-utility.js', 'answerLettersOf'),
  fn('01-utility.js', 'optionLetterAt'),
  fn('01-utility.js', 'choiceCorrectIndices'),
  fn('01-utility.js', 'choicePickedIndices'),
  fn('01-utility.js', 'choiceIndicesText'),
  fn('01-utility.js', 'choiceCorrectDisplay'),
  fn('01-utility.js', 'sharedChoiceDisplay'),
  fn('01-utility.js', 'clozeChoiceDisplay'),
  fn('01-utility.js', 'reviewQuestionSnapshot'),
  fn('13-extract.js', 'normalizeSourceText'),
  fn('13-extract.js', 'findLoose'),
  fn('13-extract.js', 'findLooseFrom'),
  fn('13-extract.js', 'locateAnchor'),
  fn('13-extract.js', 'blockStartAt'),
  fn('13-extract.js', 'extendSharedStart'),
  fn('13-extract.js', 'buildStructurePlan'),
  fn('13-extract.js', 'sharedGroupSnippet'),
  fn('13-extract.js', 'findSharedStem'),
  fn('13-extract.js', 'sharedSubOrder'),
  fn('13-extract.js', 'mergeSharedItems'),
  fn('13-extract.js', 'buildSharedGroupItem'),
  fn('01-utility.js', 'isSharedGroup'),
  fn('01-utility.js', 'isClozeGroup'),
  fn('01-utility.js', 'clozeSubAnswerIdx'),
  fn('01-utility.js', 'gradeClozeGroup'),
  fn('01-utility.js', 'clozeAnswerString'),
  fn('01-utility.js', 'sharedSubAnswerIdx'),
  fn('01-utility.js', 'gradeSharedGroup'),
  fn('01-utility.js', 'sharedAnswerString'),
  fn('01-utility.js', 'parseSharedAnswerString'),
  fn('01-utility.js', 'splitSubParts'),
  fn('01-utility.js', 'splitSubAnswers'),
  fn('01-utility.js', 'tierLabel'),
  fn('01-utility.js', 'backupFileName'),
  fn('16-exam.js', 'jsonTypeKind'),
  fn('16-exam.js', 'parseBlanksFromAnswer'),
  fn('16-exam.js', 'normalizeQuestionItem'),
  fn('16-exam.js', 'parseQuestionJSON'),
  fn('16-exam.js', 'buildJSONQuestion'),
  fn('16-exam.js', 'jsonHasKnowledge'),
  fn('16-exam.js', 'jsonKnowledgeGroups'),
  fn('16-exam.js', 'jsonKnowledgeGroupCount'),
  fn('16-exam.js', 'jsonStudyEligibility'),
  fn('16-exam.js', 'buildJSONKP'),
  fn('16-exam.js', 'buildJSONKPs'),
  fn('16-exam.js', 'agentPromptText'),
  fn('16-exam.js', 'examFullScore'),
  fn('16-exam.js', 'examScoreQuestion'),
  fn('16-exam.js', 'examAnswerText'),
  fn('16-exam.js', 'examCorrectAnswerText'),
  fn('16-exam.js', 'reviewChoiceOptionsHtml'),
  fn('16-exam.js', 'attemptRowFromResultRow'),
  fn('16-exam.js', 'attemptRowsFromResult'),
  fn('16-exam.js', 'attemptRowTier'),
  fn('16-exam.js', 'attemptBadCount'),
  fn('16-exam.js', 'attemptResFromStored'),
  fn('16-exam.js', 'examDateTime'),
  fn('16-exam.js', 'examSelfTierByRatio'),
  fn('17-qa.js', 'qaFingerprint'),
  fn('17-qa.js', 'qaCacheOf'),
  fn('17-qa.js', 'qaChatSlice'),
  fn('17-qa.js', 'qaOptionLines'),
  fn('17-qa.js', 'qaChoiceAnswerText'),
  fn('17-qa.js', 'qaQuestionDigest'),
  read('18-paper.js').match(/const PAPER_KINDS = \[[\s\S]*?\];/)[0],
  read('18-paper.js').match(/const PAPER_DEFAULT_QUOTA = [^\n]+;/)[0],
  read('18-paper.js').match(/const PAPER_DEFAULT_SCORE = [^\n]+;/)[0],
  read('18-paper.js').match(/const PAPER_FAMILY_POINTS = [^\n]+;/)[0],
  read('18-paper.js').match(/const PAPER_FAMILY_SCORE = [^\n]+;/)[0],
  read('18-paper.js').match(/const PAPER_KIND_SORT = [^\n]+;/)[0],
  fn('18-paper.js', 'paperKindFamily'),
  fn('18-paper.js', 'paperKindLabel'),
  fn('18-paper.js', 'paperKindSortNum'),
  fn('18-paper.js', 'paperKindCompare'),
  fn('18-paper.js', 'paperKindDefaultScore'),
  fn('18-paper.js', 'paperScoreForKind'),
  fn('18-paper.js', 'paperKindBaseQuota'),
  fn('18-paper.js', 'paperKindOf'),
  fn('18-paper.js', 'paperKindsInPool'),
  fn('18-paper.js', 'paperQuotaTotal'),
  fn('18-paper.js', 'paperKindCounts'),
  fn('18-paper.js', 'paperKindScoreDefault'),
  fn('18-paper.js', 'paperDefaultPlan'),
  fn('18-paper.js', 'paperWeight'),
  fn('18-paper.js', 'paperWeightedOne'),
  fn('18-paper.js', 'paperShuffleArr'),
  fn('18-paper.js', 'paperPick'),
  fn('18-paper.js', 'paperShuffleView'),
  fn('18-paper.js', 'paperScopesOf'),
  fn('18-paper.js', 'paperDefaultSel'),
  fn('18-paper.js', 'paperPoolOf'),
  fn('16-exam.js', 'examFmtTime'),
  fn('16-exam.js', 'examElapsedMs'),
  read('18-paper.js').match(/const PAPER_DRAFT_MAX = [^\n]+;/)[0],
  fn('18-paper.js', 'paperDefaultTitle'),
  fn('18-paper.js', 'paperAttemptsOf'),
  fn('18-paper.js', 'paperDraftsOf'),
  fn('18-paper.js', 'paperRemoveDraft'),
  fn('18-paper.js', 'paperDraftTimeText'),
  fn('18-paper.js', 'paperDraftFromState'),
  fn('18-paper.js', 'paperPrintHtml'),
  fn('03-store.js', 'todayKey'),
  fn('03-store.js', 'ensureToday'),
  fn('03-store.js', 'snapshotForSave'),
  fn('15-boot.js', 'normalizeKpDrill'),
  fn('10-import-export.js', 'drillFullStats'),
  fn('01-utility.js', 'snapshotImageIds'),
  fn('01-utility.js', 'snapsMapImageIds'),
  fn('01-utility.js', 'projectRetainedImageIds'),
  fn('01-utility.js', 'retainedImageIdsExcludingKp'),
  fn('16-exam.js', 'examPauseTimer'),
  fn('16-exam.js', 'examResumeTimer'),
  fn('16-exam.js', 'examRowKpOf'),
  fn('10-import-export.js', 'mergeClone'),
  fn('10-import-export.js', 'collectProjectImages'),
  fn('10-import-export.js', 'mergeExtraSummaryText'),
  fn('10-import-export.js', 'remapStatsByQid'),
  fn('10-import-export.js', 'mergeExamHistoryRecords'),
  fn('10-import-export.js', 'mergePapersRecordsInto'),
  fn('10-import-export.js', 'mergePaperDraftsInto'),
  fn('10-import-export.js', 'mergeDrillSessionsInto'),
  fn('08-study.js', 'printWrongbookAnswerText'),
  fn('08-study.js', 'printWrongbookQuestionLines'),
  fn('16-exam.js', 'questionImagesHtml'),
  fn('16-exam.js', 'jsonMissingImageRows'),
  fn('16-exam.js', 'escapeJsonBrief'),
  fn('16-exam.js', 'resolveExamQaQuestion'),
  fn('08-study.js', 'understandBtnState'),
].join('\n');

const ctx = vm.createContext({ console, Date, Math, String, Array, Set, Object, Map, JSON, settings: {}, imageBank: {} });
vm.runInContext(src, ctx);

const {
  normalizeFillText, levenshtein, checkFillAnswer, consumeCorrectionCredit, normOptionText,
  validateAndRepair, splitIntoChunks, mergeProgressItem, countEffectiveChars, estimateKnowledgePoints, splitChunkInHalf,
  normalizeForMatch, splitForExtract, countQuestionNumbers,
  findSourceSnippet, verifyExtracted, parseExtractResult,
  answerableQs, isPendingKP, getLevelOrder, classifyLevelQuestions, buildExtractedKP,
  drillAllQuestions, drillAnswerable, drillGroupStats, drillGroupProgressText, drillTierRank, drillSortByTier,
  drillSessionSnapshot, drillSnapProgress, drillRetryGap, drillRetryPos, drillSessionRestore, drillFolderSnapMatches, drillViewOf, drillStats, parseManualText,
  favFolders, favUniqueName, favCreateFolder, favRenameFolder, favRemoveFolder, favHasItem, favSetItem,
  favQuestionFolders, favIsQuestion, favRemoveKpRefs, favResolveItems, favFolderStats, favFolderProgressText, favSourceKey, favMergeFromProject,
  paperScopesOf, paperDefaultSel, paperPoolOf,
  normalizeBaseUrl, getBaseUrl, chatCompletionsUrl, stripCodeFences, parseSSE, describeApiError,
  stripLineDecor, scanQuestionHeads, splitOversizedBlock, computeMissingNumbers, safeParseJSON, dedupeExtractItems,
  parseSplitResult, buildKPQuestionsPrompt, mergeKPsToOne,
  splitTextSegments, formatSegmentsForPrompt, isAutoSkipSegmentText, parseSegmentSplitResult, formatDocxTableRow,
  isMultiQuestion, multiAnswerTexts, gradeMulti, answerLettersOf,
  optionLetterAt, choiceCorrectIndices, choicePickedIndices, choiceIndicesText, choiceCorrectDisplay,
  sharedChoiceDisplay, clozeChoiceDisplay, reviewQuestionSnapshot, kpDisplayTitle, normalizeSourceText,
  findLoose, locateAnchor, blockStartAt, buildStructurePlan,
  extendSharedStart, sharedGroupSnippet, findSharedStem, mergeSharedItems, buildSharedGroupItem,
  isSharedGroup, sharedSubAnswerIdx, gradeSharedGroup, sharedAnswerString, parseSharedAnswerString, tierLabel,
  splitSubParts, splitSubAnswers,
  backupFileName,
  isClozeGroup, clozeSubAnswerIdx, gradeClozeGroup, clozeAnswerString,
  jsonTypeKind, parseBlanksFromAnswer, normalizeQuestionItem, parseQuestionJSON, agentPromptText, examFullScore, examScoreQuestion,
  examCorrectAnswerText, examAnswerText, reviewChoiceOptionsHtml,
  attemptRowFromResultRow, attemptRowsFromResult, attemptRowTier, attemptBadCount, attemptResFromStored, examDateTime,
  buildJSONQuestion, jsonHasKnowledge, jsonKnowledgeGroups, jsonKnowledgeGroupCount, jsonStudyEligibility, buildJSONKP, buildJSONKPs,
  examSelfTierByRatio, qaFingerprint, qaCacheOf, qaChatSlice,
  qaOptionLines, qaChoiceAnswerText, qaQuestionDigest,
  paperKindFamily, paperKindLabel, paperKindSortNum, paperKindCompare, paperKindDefaultScore, paperScoreForKind, paperKindBaseQuota,
  paperKindOf, paperKindsInPool, paperQuotaTotal, paperKindCounts, paperKindScoreDefault, paperDefaultPlan,
  paperWeight, paperWeightedOne, paperShuffleArr, paperPick, paperShuffleView,
  paperPrintHtml, paperAttemptsOf, paperDraftsOf, paperRemoveDraft, paperDraftTimeText, paperDraftFromState, examFmtTime, examElapsedMs,
  escapeHtml, jsStr, stripQuestionTypePrefix, safeImageDataUrl, kpImageIds, projectImageIds, normalizeCurrentLevel, previousLevelOf, failReviewDue, questionTypeLabel, todayKey, ensureToday, snapshotForSave,
  loadImagesFrom, hasBackupImageMap,
  normalizeKpDrill, topBarProgressModel,
  snapshotImageIds, projectRetainedImageIds, retainedImageIdsExcludingKp,
  examPauseTimer, examResumeTimer, examRowKpOf,
  mergeExamHistoryRecords, mergePapersRecordsInto, mergePaperDraftsInto, mergeDrillSessionsInto,
  printWrongbookAnswerText, printWrongbookQuestionLines, drillFullStats, remapStatsByQid,
  collectProjectImages, mergeExtraSummaryText,
  questionImagesHtml, jsonMissingImageRows, resolveExamQaQuestion, understandBtnState
} = ctx;

let passed = 0;
function test(name, f) {
  try { f(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '：' + e.message); process.exitCode = 1; }
}

console.log('\n[1] 填空判分');
test('全角转半角、去标点、转小写', () => {
  assert.equal(normalizeFillText('　ＡＢＣ！'), 'abc');
});
test('编辑距离', () => {
  assert.equal(levenshtein('kitten', 'sitting'), 3);
});
test('精确匹配 + 忽略标点', () => {
  assert.equal(checkFillAnswer('用地面积。', '用地面积'), true);
  assert.equal(checkFillAnswer('绿地与广场用地', '绿地与广场用地'), true);
});
test('多答案用逗号分隔', () => {
  assert.equal(checkFillAnswer('广场', '绿地与广场用地，广场'), true);
});
test('短答案不放水（2 字错 1 字判错）', () => {
  assert.equal(checkFillAnswer('南就', '南京'), false);
});
test('长答案容忍个别错字', () => {
  assert.equal(checkFillAnswer('土地与设施的利用效果', '土地与设施的利用效率'), true);
});
test('“答案有误”纠错：答对的题只改答案键不补记答对，答错的题才补记一次', () => {
  // 答对后点纠错：面板不会置 _correctingAfterWrong（或为 false），不补记
  const qRight = { answer: '甲', _correctingAfterWrong: false };
  assert.equal(consumeCorrectionCredit(qRight), false);
  assert.equal(consumeCorrectionCredit({ answer: '甲' }), false);
  assert.equal(consumeCorrectionCredit(null), false);
  // 答错后点纠错：补记一次答对，标记只能消费一次
  const qWrong = { answer: '甲', _correctingAfterWrong: true };
  assert.equal(consumeCorrectionCredit(qWrong), true);
  assert.equal(qWrong._correctingAfterWrong, undefined);
  assert.equal(consumeCorrectionCredit(qWrong), false);
});

console.log('\n[2] 题目质检');
test('选项去字母前缀', () => {
  assert.equal(normOptionText('A. 选项甲'), '选项甲');
  assert.equal(normOptionText('B、选项乙'), '选项乙');
  assert.equal(normOptionText('E. 选项戊'), '选项戊');
  assert.equal(normOptionText('F．选项己'), '选项己');
  assert.equal(normOptionText('G. 选项庚'), '选项庚');
  assert.equal(normOptionText('Z、选项癸'), '选项癸');
});
test('选项答案归一 + 剔不合格题 + 补关键词', () => {
  const kps = [{
    content: '容积率是地上建筑面积与用地面积的比值。',
    tags: ['开发强度', '  ', '指标', 'a', 'b'],
    questions: {
      choice: [
        { text: '容积率是什么的比值？', options: ['A. 地上建筑面积与用地面积', 'B. 绿地与用地', 'C. 基底与用地'], answer: 'A', explanation: '' },
        { text: '只有 1 个选项的题', options: ['唯一'], answer: '唯一' }
      ],
      fill_blank: [
        { text: '容积率等于地上建筑面积与____之比。', answer: '用地面积' },
        { text: '没有下划线的填空题', answer: '随便' }
      ],
      short_answer: [
        { text: '容积率过高有什么问题？', answer: '采光变差，基础设施压力大，交通拥堵。', keywords: [] }
      ]
    }
  }, {
    content: '太短',
    questions: {}
  }];

  const { kps: out, stats } = validateAndRepair(kps);
  assert.equal(out.length, 1);
  assert.equal(out[0].questions.choice.length, 1);
  assert.equal(out[0].questions.choice[0].answer, '地上建筑面积与用地面积');
  assert.ok(out[0].questions.choice[0].options[0].startsWith('A. '));
  assert.equal(out[0].questions.fill_blank.length, 1);
  assert.equal(out[0].questions.fill_blank[0].blanks.length, 1);
  assert.equal(out[0].questions.fill_blank[0].blanks[0], '用地面积');
  assert.ok(out[0].questions.short_answer[0].keywords.length >= 2);
  assert.equal(out[0].tags.length, 4);
  assert.ok(stats.choiceFixed >= 1);
  assert.ok(stats.choiceDropped >= 1);
  assert.ok(stats.fillDropped >= 1);
  assert.equal(stats.kpDropped, 1);
});

console.log('\n[3] 文本分片');
test('长文本切成多片且不超上限', () => {
  const text = Array.from({ length: 40 }, (_, i) => `第${i + 1}段：` + '内容'.repeat(30)).join('\n\n');
  const chunks = splitIntoChunks(text);
  assert.ok(chunks.length > 1, '应该切成多片');
  assert.ok(chunks.every(c => c.length <= 3000), '每片不应超过 3000 字');
  assert.ok(chunks.join('\n').includes('第40段'), '最后一段内容不应丢失');
});
test('有章节/小节标题的文档按整节切块，不把一节切成两半', () => {
  const secs = Array.from({ length: 8 }, (_, i) =>
    `（${'一二三四五六七八'[i]}）第${i + 1}节标题\n` + ('正文内容'.repeat(110)));
  const text = ['第1章 概述', ...secs].join('\n\n');
  const chunks = splitIntoChunks(text);
  assert.ok(chunks.length >= 2, '应该切成多块');
  assert.equal(estimateKnowledgePoints(text), 8, '考点数按小节标题估算');
  chunks.forEach(c => {
    const heads = [...c.matchAll(/（[一二三四五六七八]）第\d+节标题/g)].map(m => m[0]);
    heads.forEach(h => {
      const idx = c.indexOf(h);
      const after = c.slice(idx + h.length).trim();
      assert.ok(after.length > 50, `小节标题「${h}」不应和它的正文被拆到两块`);
    });
  });
});
test('过长分块按段落对半拆，单句也有兜底', () => {
  const chunk = Array.from({ length: 10 }, (_, i) => `第${i + 1}段：` + '甲'.repeat(80)).join('\n\n');
  const parts = splitChunkInHalf(chunk);
  assert.equal(parts.length, 2);
  assert.ok(parts[0].length + parts[1].length < chunk.length + 4);
  assert.ok(parts[0].includes('第1段') && parts[1].includes('第10段'));
  const onePara = '这是一个很长的句子。'.repeat(30);
  const p2 = splitChunkInHalf(onePara);
  assert.equal(p2.length, 2, '单段长文按句子拆');
  assert.equal(splitChunkInHalf('太短').length, 0);
});

console.log('\n[4] 进度合并');
test('等级取高、掌握时间取晚、错题取并集、连对取多', () => {
  const kp = {
    currentLevel: 'choice', masteredAt: null, weight: 100, hidden: false, killedAt: null,
    inWrongBook: false, wrongCycles: 0, _peakLevel: 'fill_blank',
    questions: { choice: [{ id: 'q1', streak: 1 }], fill_blank: [], short_answer: [] }
  };
  mergeProgressItem(kp, {
    level: 'mastered', peak: 'short_answer', weight: 120, hidden: true, killedAt: 2000,
    masteredAt: 3000, inWrongBook: true, wrongCycles: 2, streaks: { q1: 2 }
  });
  assert.equal(kp.currentLevel, 'mastered');
  assert.equal(kp.masteredAt, 3000);
  assert.equal(kp.weight, 120);
  assert.equal(kp.hidden, true);
  assert.equal(kp.inWrongBook, true);
  assert.equal(kp.wrongCycles, 2);
  assert.equal(kp.questions.choice[0].streak, 2);
  assert.equal(kp._peakLevel, 'short_answer');
});

console.log('\n[5] AI 抽取：归一化与分块');
test('核对归一化忽略空白、标点、全角', () => {
  assert.equal(normalizeForMatch('　ＡＢＣ，１２３。'), 'abc123');
});
test('按题号分块，不把一道题切成两半', () => {
  const text = [
    '1、下列关于容积率的说法正确的是（ ）',
    'A. 越高越好',
    'B. 等于地上建筑面积除以用地面积',
    '答案：B',
    '2、绿地率的分母是什么？',
    'A. 用地面积',
    'B. 建筑面积',
    '答案：A'
  ].join('\n');
  const chunks = splitForExtract(text, 30);
  assert.ok(chunks.length >= 2, '应该分成多块');
  chunks.forEach(c => {
    const hasStem = /容积率|绿地率/.test(c);
    const hasAns = /答案/.test(c);
    assert.ok(!(hasStem && !hasAns && c.split('\n').length < 3), '题干和答案不该被拆开');
  });
  assert.equal(countQuestionNumbers(text), 2);
});

console.log('\n[6] AI 抽取：逐字核对');
const SRC = [
  '1、下列关于容积率的说法，正确的是（ ）',
  'A. 容积率越高越好',
  'B. 容积率等于地上建筑面积除以用地面积',
  'C. 容积率与绿地率是同一个指标',
  '答案：B',
  '解析：容积率反映开发强度。'
].join('\n');

test('原样照抄的题核对通过', () => {
  const r = verifyExtracted({
    type: 'choice', text: '下列关于容积率的说法，正确的是（ ）',
    options: ['容积率越高越好', '容积率等于地上建筑面积除以用地面积', '容积率与绿地率是同一个指标'],
    answer: '容积率等于地上建筑面积除以用地面积', needsAnswer: false
  }, SRC);
  assert.equal(r.ok, true);
  assert.equal(r.issues.length, 0);
});

test('改写措辞的题被标红', () => {
  const r = verifyExtracted({
    type: 'choice', text: '下列关于容积率的表述，正确的是（ ）',
    options: ['容积率越高越好'], answer: '', needsAnswer: true
  }, SRC);
  assert.equal(r.ok, false);
  assert.ok(r.issues.some(m => m.includes('题干在原文中找不到')));
});

test('编造的选项被标红', () => {
  const r = verifyExtracted({
    type: 'choice', text: '下列关于容积率的说法，正确的是（ ）',
    options: ['容积率越高越好', '容积率由政府按需分配'],
    answer: '', needsAnswer: true
  }, SRC);
  assert.equal(r.ok, false);
  assert.ok(r.issues.some(m => m.includes('选项 B')));
});

test('原文片段能定位到题干与选项', () => {
  const snippet = findSourceSnippet(SRC, {
    type: 'choice', text: '下列关于容积率的说法，正确的是（ ）',
    options: ['容积率越高越好', '容积率等于地上建筑面积除以用地面积'],
    answer: '容积率等于地上建筑面积除以用地面积'
  });
  assert.ok(snippet.includes('容积率的说法'));
  assert.ok(snippet.includes('用地面积'));
});

console.log('\n[7] AI 抽取：结果规整');
test('字母答案映射到选项原文，选项去掉字母前缀', () => {
  const items = parseExtractResult({
    questions: [{
      number: '1', type: 'choice',
      text: '下列关于容积率的说法，正确的是（ ）',
      options: ['A. 容积率越高越好', 'B. 容积率等于地上建筑面积除以用地面积', 'C. 容积率与绿地率是同一个指标'],
      answer: 'B', explanation: '容积率反映开发强度。'
    }]
  }, SRC, 0);
  assert.equal(items.length, 1);
  assert.equal(items[0].options[0], '容积率越高越好');
  assert.equal(items[0].answer, '容积率等于地上建筑面积除以用地面积');
  assert.equal(items[0].needsAnswer, false);
  assert.equal(items[0].ok, true);
  assert.ok(items[0].snippet.includes('答案：B'));
});

test('没有答案的题标记待补答案且不算核对通过', () => {
  const items = parseExtractResult({
    questions: [{ type: 'choice', text: '下列关于容积率的说法，正确的是（ ）', options: ['容积率越高越好', '容积率与绿地率是同一个指标'], answer: null }]
  }, SRC, 0);
  assert.equal(items[0].needsAnswer, true);
  assert.equal(items[0].ok, true, '没答案不算改写问题');
});

test('判断题转成两选项选择题', () => {
  const src = '2、容积率越高开发强度越大。（ ）\n答案：对';
  const items = parseExtractResult({
    questions: [{ type: 'judge', text: '容积率越高开发强度越大。（ ）', answer: '对' }]
  }, src, 0);
  assert.equal(items[0].judge, true);
  assert.equal(items[0].options.join('|'), '正确|错误');
  assert.equal(items[0].answer, '正确');
  assert.equal(items[0].ok, true);
});

test('填空题按空拆分答案', () => {
  const src = '3、容积率等于____与____之比。\n答案：地上建筑面积；用地面积';
  const items = parseExtractResult({
    questions: [{ type: 'fill_blank', text: '容积率等于____与____之比。', answer: '地上建筑面积；用地面积' }]
  }, src, 0);
  assert.equal(items[0].blanks.length, 2);
  assert.equal(items[0].blanks[1], '用地面积');
  assert.equal(items[0].ok, true);
});

test('答案对不上选项时标记待补答案并说明原因', () => {
  const items = parseExtractResult({
    questions: [{ type: 'choice', text: '下列关于容积率的说法，正确的是（ ）', options: ['容积率越高越好', '容积率与绿地率是同一个指标'], answer: 'D' }]
  }, SRC, 0);
  assert.equal(items[0].needsAnswer, true);
  assert.ok(items[0].issues.some(m => m.includes('对不上选项')));
});

console.log('\n[8] 待补答案：入库后不参与刷题');
test('有答案的题正常进入等级序列', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: '题干一', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' }
  ], '第一章', 1);
  assert.equal(kp.imported, true);
  assert.equal(kp.questions.choice.length, 1);
  assert.equal(getLevelOrder(kp).join(','), 'choice');
  assert.equal(isPendingKP(kp), false);
});

test('全部没答案的知识点被挂起，不进等级序列', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: '题干一', options: ['甲', '乙'], answer: '', needsAnswer: true, explanation: '' }
  ], '', 2);
  assert.equal(kp.questions.choice[0].needsAnswer, true);
  assert.equal(isPendingKP(kp), true);
  assert.equal(getLevelOrder(kp).length, 0);
});

test('同一知识点里没答案的题被过滤掉', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: '有答案', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'choice', text: '没答案', options: ['甲', '乙'], answer: '', needsAnswer: true, explanation: '' }
  ], '', 3);
  assert.equal(kp.questions.choice.length, 2);
  assert.equal(answerableQs(kp.questions.choice).length, 1);
  assert.equal(isPendingKP(kp), false);
  assert.equal(getLevelOrder(kp).join(','), 'choice');
});

console.log('\n[9] 预览默认勾选规则');
test('疑似改写的题默认不勾选', () => {
  const src = '1. 下列关于国土空间规划的说法正确的是（ ）\nA. 甲\nB. 乙\n答案：B';
  const items = parseExtractResult({
    questions: [{ number: '1', type: 'choice', text: '下列关于国土空间规划的原则正确的是（ ）', options: ['A. 甲', 'B. 乙'], answer: 'B' }]
  }, src, 0);
  assert.equal(items[0].ok, false);
  assert.equal(items[0]._checked, false);
});

test('待补答案的题默认照常勾选入库', () => {
  const src = '1. 下列关于国土空间规划的说法正确的是（ ）\nA. 甲\nB. 乙';
  const items = parseExtractResult({
    questions: [{ number: '1', type: 'choice', text: '下列关于国土空间规划的说法正确的是（ ）', options: ['A. 甲', 'B. 乙'], answer: null }]
  }, src, 0);
  assert.equal(items[0].needsAnswer, true);
  assert.equal(items[0]._checked, true);
});

console.log('\n[10] 练习模式（导入题库）');
test('练习组按原题顺序出题，不按题型重排', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: '题1', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'fill_blank', text: '题2____', answer: '乙', needsAnswer: false, explanation: '' },
    { type: 'choice', text: '题3', options: ['甲', '乙'], answer: '乙', needsAnswer: false, explanation: '' }
  ], '第一章', 1);
  assert.equal(drillAllQuestions(kp).map(x => x.q.text).join('|'), '题1|题2____|题3');
});

test('待补答案的题不进练习', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: '有答案', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'choice', text: '没答案', options: ['甲', '乙'], answer: '', needsAnswer: true, explanation: '' }
  ], '', 2);
  assert.equal(drillAllQuestions(kp).length, 2);
  assert.equal(drillAnswerable(kp).length, 1);
  assert.equal(drillAnswerable(kp)[0].q.text, '有答案');
});

test('练习组统计：题数 / 错题 / 轮数', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: 'A', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'choice', text: 'B', options: ['甲', '乙'], answer: '乙', needsAnswer: false, explanation: '' }
  ], '', 3);
  kp.questions.choice[0].tries = 3; kp.questions.choice[0].correct = 1; kp.questions.choice[0].lastWrong = true;
  kp.drillRounds = 2;
  const s = drillGroupStats(kp);
  assert.equal(s.total, 2);
  assert.equal(s.wrong, 1);
  assert.equal(s.tried, 1);
  assert.equal(s.seen, 1);
  assert.equal(s.mastered, 0);
  assert.equal(drillGroupProgressText(kp), '已作答 1/2（完成首轮） · 已掌握 0/2（全对达标）');
  kp.questions.choice[1].tries = 1; kp.questions.choice[1].correct = 1;
  const s2 = drillGroupStats(kp);
  assert.equal(s2.seen, 2);
  assert.equal(s2.mastered, 1);
  assert.equal(drillGroupProgressText(kp), '已作答 2/2（完成首轮） · 已掌握 1/2（全对达标）');
  kp.questions.choice[1].lastPartial = true;
  assert.equal(drillGroupStats(kp).mastered, 0);
  assert.equal(drillGroupProgressText(kp), '已作答 2/2（完成首轮） · 已掌握 0/2（全对达标）');
  assert.equal(s.rounds, 2);
});

test('熟练度分层：没做过的不算会，排在全对前面', () => {
  assert.equal(drillTierRank({ tries: 2, lastWrong: true }), 0);
  assert.equal(drillTierRank({ tries: 2, lastPartial: true }), 1);
  assert.equal(drillTierRank({ tries: 0 }), 2);
  assert.equal(drillTierRank({ tries: 1 }), 3);
  const list = [
    { q: { id: 'ok', tries: 3 } },
    { q: { id: 'new', tries: 0 } },
    { q: { id: 'bad', tries: 2, lastWrong: true } }
  ];
  assert.equal(drillSortByTier(list).map(x => x.q.id).join(','), 'bad,new,ok');
});

test('练习进度存档：刚答完就退出，下次从下一题接着', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: '题1', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'choice', text: '题2', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'choice', text: '题3', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' }
  ], '', 5);
  const list = drillAllQuestions(kp).map((x, i) => ({ type: x.type, q: x.q, orig: i }));
  const snap = drillSessionSnapshot({
    kpId: kp.id, mode: 'seq', list, idx: 1, answered: true, covered: [0],
    wrongIds: [list[0].q.id], partialIds: [], baseCount: 3, retries: 0
  });
  assert.equal(snap.ids.length, 3);
  assert.equal(snap.answered, true);
  const prog1 = drillSnapProgress(snap); assert.equal(prog1.done, 1); assert.equal(prog1.total, 3);
  const back = drillSessionRestore(snap, kp);
  assert.equal(back.idx, 2);
  assert.equal(back.list[2].q.text, '题3');
  assert.equal(back.list[2].orig, 2);
  assert.equal(back.answered, false);
  assert.equal(back.resumed, true);
  assert.equal(back.resumeAt, 2);
  assert.deepEqual(back.covered, [0]);
  assert.equal(back.wrongIds.length, 1);
});

test('本轮进度：答错插回来的重做不占用题数名额', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: '题1', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'choice', text: '题2', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' },
    { type: 'choice', text: '题3', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' }
  ], '', 8);
  const list = drillAllQuestions(kp).map((x, i) => ({ type: x.type, q: x.q, orig: i }));
  const retry = { type: 'choice', q: list[0].q, retry: true, orig: 0 };
  list.splice(2, 0, retry);
  const snap = drillSessionSnapshot({
    kpId: kp.id, mode: 'seq', list, idx: 2, answered: false, covered: [0, 1],
    wrongIds: [list[0].q.id], partialIds: [], baseCount: 3, retries: 1
  });
  assert.equal(snap.ids.length, 4);
  assert.equal(snap.ids[2].retry, true);
  assert.equal(snap.ids[2].orig, 0);
  const prog2 = drillSnapProgress(snap); assert.equal(prog2.done, 2); assert.equal(prog2.total, 3);
});

test('错题重做插在几道之后，不攒到队尾', () => {
  for (let i = 0; i < 60; i++) {
    const pos = drillRetryPos(0, 47);
    assert.ok(pos >= 3 && pos <= 9, '第 1 题答错，重做应落在第 4～10 位，实际第 ' + (pos + 1) + ' 位');
  }
  assert.equal(drillRetryPos(3, 5), 5);
  assert.equal(drillRetryPos(0, 2), 2);
});

test('题目换过（题目 id 对不上）时旧进度作废', () => {
  const oldKp = buildExtractedKP([
    { type: 'choice', text: '旧题', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' }
  ], '', 6);
  const newKp = buildExtractedKP([
    { type: 'choice', text: '新题', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' }
  ], '', 7);
  const list = drillAllQuestions(oldKp).map(x => ({ type: x.type, q: x.q }));
  const snap = drillSessionSnapshot({ kpId: oldKp.id, mode: 'seq', list, idx: 0, answered: true, wrongIds: [], partialIds: [], baseCount: 1, retries: 0 });
  assert.equal(drillSessionRestore(snap, newKp), null);
});

test('进度卡带上练习记录', () => {
  const kp = buildExtractedKP([
    { type: 'choice', text: 'A', options: ['甲', '乙'], answer: '甲', needsAnswer: false, explanation: '' }
  ], '', 4);
  const q = kp.questions.choice[0];
  q.tries = 5; q.correct = 4; q.lastWrong = true;
  const st = drillStats(kp);
  assert.equal(st[q.id].join(','), '5,4,1');
});

console.log('\n[11] 手动导入也进练习模式');
test('手动导入按每组题数切分成练习组', () => {
  const text = [
    '中国的首都是哪里？|北京',
    '1+1等于几？=2',
    '地球自转方向是？|自西向东',
    '水的化学式是？|H2O'
  ].join('\n');
  const groups = parseManualText(text, 2);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].drill, true);
  assert.equal(groups[0].content.indexOf('手动导入'), 0);
  assert.equal(groups[0].questions.short_answer.length, 2);
  assert.equal(groups[1].questions.short_answer.length, 2);
  assert.equal(groups[0].content.indexOf('1/2') > 0, true);
});

test('手动导入保留原题顺序', () => {
  const text = [
    '以下哪个是编程语言？',
    'A. Java',
    'B. 英语',
    '答案：A',
    '中国的首都是哪里？|北京'
  ].join('\n');
  const groups = parseManualText(text, 10);
  assert.equal(groups.length, 1);
  const order = drillAllQuestions(groups[0]).map(x => x.q.order).join(',');
  assert.equal(order, '0,1');
  assert.equal(drillAllQuestions(groups[0])[0].q.type, 'choice');
});

test('没写答案的题标成待补答案，不再瞎猜第一个选项', () => {
  const text = [
    '以下哪个是编程语言？',
    'A. Java',
    'B. 英语',
    'C. 数学'
  ].join('\n');
  const groups = parseManualText(text, 10);
  const q = groups[0].questions.choice[0];
  assert.equal(q.needsAnswer, true);
  assert.equal(q.answer, '');
  assert.equal(drillAnswerable(groups[0]).length, 0);
});

test('填空题多空时按空拆答案', () => {
  const text = '国土空间规划分为____、____和详细规划。|总体规划；专项规划';
  const groups = parseManualText(text, 10);
  const q = groups[0].questions.fill_blank[0];
  assert.equal(q.blanks.join('|'), '总体规划|专项规划');
});

console.log('\n[12] 接口地址可配置（换网关也能用）');

test('没填接口地址时默认走 DeepSeek 官方', () => {
  assert.equal(normalizeBaseUrl(''), 'https://api.deepseek.com');
  assert.equal(normalizeBaseUrl(null), 'https://api.deepseek.com');
  assert.equal(normalizeBaseUrl('   '), 'https://api.deepseek.com');
});

test('第三方平台（智谱）的地址原样保留', () => {
  assert.equal(normalizeBaseUrl('https://open.bigmodel.cn/api/paas/v4'), 'https://open.bigmodel.cn/api/paas/v4');
  assert.equal(chatCompletionsUrl(), 'https://api.deepseek.com/chat/completions');
  ctx.settings.baseUrl = 'https://open.bigmodel.cn/api/paas/v4';
  assert.equal(chatCompletionsUrl(), 'https://open.bigmodel.cn/api/paas/v4/chat/completions');
  ctx.settings.baseUrl = '';
});

test('豆包（火山方舟）的 /api/v3 地址拼接正确', () => {
  assert.equal(normalizeBaseUrl('https://ark.cn-beijing.volces.com/api/v3'), 'https://ark.cn-beijing.volces.com/api/v3');
  ctx.settings.baseUrl = 'https://ark.cn-beijing.volces.com/api/v3';
  assert.equal(chatCompletionsUrl(), 'https://ark.cn-beijing.volces.com/api/v3/chat/completions');
  ctx.settings.baseUrl = '';
});

test('粘贴成完整端点、结尾带斜杠、漏了协议都能归一', () => {
  assert.equal(normalizeBaseUrl('https://api.deepseek.com/v1/chat/completions'), 'https://api.deepseek.com/v1');
  assert.equal(normalizeBaseUrl('https://dashscope.aliyuncs.com/compatible-mode/v1/'), 'https://dashscope.aliyuncs.com/compatible-mode/v1');
  assert.equal(normalizeBaseUrl('dashscope.aliyuncs.com/compatible-mode/v1'), 'https://dashscope.aliyuncs.com/compatible-mode/v1');
  assert.equal(normalizeBaseUrl(' https://api.deepseek.com /v1 '), 'https://api.deepseek.com/v1');
});

test('网关不支持流式时，SSE 文本也能拼出正文', () => {
  const sse = [
    'data: {"choices":[{"delta":{"content":"{\\"a\\":"}}]}',
    'data: {"choices":[{"delta":{"content":"1}"}}]}',
    'data: [DONE]'
  ].join('\n');
  assert.equal(parseSSE(sse), '{"a":1}');
  assert.equal(parseSSE('{"choices":[{"message":{"content":"hi"}}]}'), '');
});

test('去掉模型输出里的代码围栏', () => {
  assert.equal(stripCodeFences('```json\n{"a":1}\n```'), '{"a":1}');
  assert.equal(stripCodeFences('{"a":1}'), '{"a":1}');
});

test('报错要能一眼看出是 Key 还是地址的问题', () => {
  const e401 = describeApiError(401, '{"error":{"message":"Unauthorized"}}', 'https://x/v1/chat/completions');
  assert.equal(e401.indexOf('401') > 0, true);
  assert.equal(e401.indexOf('Key 无效') > 0, true);
  assert.equal(e401.indexOf('https://x/v1/chat/completions') > 0, true);
  const e404 = describeApiError(404, 'not found', 'https://x/v1/chat/completions');
  assert.equal(e404.indexOf('接口地址不对') > 0, true);
  const e500 = describeApiError(500, '{"error":"模型不存在！"}', 'https://x');
  assert.equal(e500.indexOf('模型不存在') > 0, true);
});

console.log('\n[13] 学习通导出格式：题头识别与切块（第二周作业的教训）');

// 真实作业里的题头长这样：markdown 粗体包着题号 + （题型，分值）
const XT = [
  '**国土空间规划原理2026　第二周作业**',
  '共47题　满分100分',
  '**1. （单选题，1分）**',
  '【单选题】关于土地的属性特征说法错误的是( )',
  'A. 甲选项',
  'B. 乙选项',
  '**正确答案：**A',
  '**2. （填空题，2分）**',
  '土地是由____和____组成的。',
  '**参考答案：**',
  '(1) 气候(2) 自然经济综合体',
  '**3. （案例分析题，5分）**',
  '1. 阅读以下材料，回答问题。',
  '【材料】某东部城市拟规划建设高新区。',
  '（1）结合材料，分析该案例体现了土地哪些特性。',
  '（2）说明国土空间规划为什么必须对土地发展权作出规定。',
  '**参考答案：**',
  '（1）体现了自然特性和经济特性。',
  '（2）因为发展权配置是规划的核心任务。'
].join('\n');

test('带 ** 装饰的题头能认出来，题数不再漏数', () => {
  const scan = scanQuestionHeads(XT);
  assert.equal(scan.mode, 'head');
  assert.equal(scan.count, 3);
  assert.equal(scan.numbers.join(','), '1,2,3');
  assert.equal(countQuestionNumbers(XT), 3);
});

test('大题内部的 "1. 阅读以下材料" 不会被当成新题', () => {
  const chunks = splitForExtract(XT, 1800);
  assert.equal(chunks.length, 1, '这么短的文本应该只成一段');
  const blocks = splitForExtract(XT, 60);
  blocks.forEach(c => {
    assert.ok(!/阅读以下材料/.test(c) || /案例分析题/.test(c), '材料题不该被从题头切开');
  });
});

test('子问（1）（2）和参考答案留在同一道题里', () => {
  const chunks = splitForExtract(XT, 400);
  const caseChunk = chunks.find(c => /案例分析题/.test(c));
  assert.ok(caseChunk, '应该有一段包含案例分析题');
  assert.ok(/（1）结合材料/.test(caseChunk), '子问要跟着材料在一起');
  assert.ok(/（2）说明国土空间规划/.test(caseChunk), '第二个子问也要在一起');
  assert.ok(/参考答案/.test(caseChunk), '参考答案也要在一起');
});

test('按题头切开后，每段都从题头开始', () => {
  const chunks = splitForExtract(XT, 120);
  chunks.forEach((c, i) => {
    const first = c.split('\n')[0];
    const ok = /^\*\*\d+\.\s*（/.test(first) || /共\d+题/.test(first) || /国土空间规划原理2026/.test(first);
    assert.ok(ok, '第 ' + (i + 1) + ' 段首行不是题头：' + first);
  });
});

test('没有任何题号的超长文本也会被硬切开，不会一次塞 6000 字', () => {
  const long = new Array(40).fill('这是一段没有任何题号的说明文字，用来撑爆单段长度。').join('\n');
  const chunks = splitForExtract(long, 500);
  assert.ok(chunks.length >= 3, '应该被切成多段，实际 ' + chunks.length);
  chunks.forEach(c => assert.ok(c.length <= 1000, '单段不该超过硬上限，实际 ' + c.length));
});

test('单行超长时按句号切开，续段带提示', () => {
  const oneLine = new Array(30).fill('这是一句话。').join('');
  const parts = splitOversizedBlock([oneLine], 100, '7');
  assert.ok(parts.length >= 2, '应该被切开，实际 ' + parts.length);
  parts.slice(1).forEach(p => assert.ok(p.indexOf('接上一题') >= 0, '续段要带提示'));
});

test('漏题时能算出缺了哪些题号', () => {
  const r = computeMissingNumbers([1, 2, 3, 4, 5], [{ number: '1' }, { number: '2' }, { number: '5' }]);
  assert.equal(r.missing.join(','), '3,4');
  const full = computeMissingNumbers([1, 2], [{ number: '1' }, { number: '2' }]);
  assert.equal(full.missing.length, 0);
});

test('同一道题号优先定位到自己的原文片段（不再串题）', () => {
  const dup = [
    '**1. （单选题，1分）**',
    '下列说法正确的是( )',
    'A. 甲',
    'B. 乙',
    '**正确答案：**A',
    '**2. （单选题，1分）**',
    '下列说法正确的是( )',
    'A. 丙',
    'B. 丁',
    '**正确答案：**B'
  ].join('\n');
  const s2 = findSourceSnippet(dup, { number: '2', type: 'choice', text: '下列说法正确的是( )', options: ['丙', '丁'], answer: '丁' });
  assert.ok(s2.indexOf('丙') > 0, '第 2 题的片段应该带丙');
  assert.ok(s2.indexOf('甲') < 0, '不该把第 1 题的选项混进来');
});

test('定位不到原文的题：不算核对通过、默认不勾选', () => {
  const items = parseExtractResult({
    questions: [{ number: '9', type: 'choice', text: '原文里根本没有这道题', options: ['甲', '乙'], answer: '甲' }]
  }, XT, 0, XT);
  assert.equal(items.length, 1);
  assert.equal(items[0].snippet, '');
  assert.equal(items[0].ok, false);
  assert.equal(items[0]._checked, false);
  assert.ok(items[0].issues.some(m => m.indexOf('未能在原文中定位') >= 0));
});

test('模型输出被截断时，已写完的题目要抢救出来', () => {
  const truncated = '{"questions":[{"number":"1","type":"choice","text":"甲题","options":["A","B"],"answer":"A"},{"number":"2","type":"choice","text":"乙题","options":["C","D"],"answer":"C"},{"number":"3","type":"choice","text":"我国现行的土地所';
  const r = safeParseJSON(truncated, truncated);
  assert.ok(r && r._salvaged, '应该走抢救分支');
  assert.equal(r.questions.length, 2);
  assert.equal(r.questions[1].text, '乙题');
});

test('正常 JSON 不受影响', () => {
  const ok = safeParseJSON('{"questions":[{"text":"甲"}],"skipped":[]}', '');
  assert.equal(ok.questions.length, 1);
  assert.equal(ok._salvaged, undefined);
});

test('知识点生成器输出被截断时，已写完的 knowledge_points 要抢救出来', () => {
  const truncated = '{"knowledge_points":[{"id":"kp_001","content":"甲知识点","questions":{"choice":[{"text":"甲题","options":["A","B"],"answer":"A"}],"fill_blank":[],"short_answer":[]}},{"id":"kp_002","content":"乙知识点","questions":{"choice":[],"fill_blank":[],"short_answer":[]}},{"id":"kp_003","content":"写到一半的';
  const r = safeParseJSON(truncated, truncated);
  assert.ok(r && r._salvaged, '应该走抢救分支');
  assert.equal(r.knowledge_points.length, 2);
  assert.equal(r.knowledge_points[1].content, '乙知识点');
});

test('多选题答案 ABC 映射成选项原文，不再被判成"对不上选项"', () => {
  const src = [
    '**29. （多选题，2分）**',
    '土地用途管制的目标包括( )',
    'A. 全社会土地利用整体利益最大化',
    'B. 保障粮食安全',
    'C. 消除不利外部性',
    'D. 实现土地私有化',
    'E. 最大限度增加建设用地供给',
    '**参考答案：**ABC'
  ].join('\n');
  const items = parseExtractResult({
    questions: [{
      number: '29', type: 'choice',
      text: '土地用途管制的目标包括( )',
      options: ['A. 全社会土地利用整体利益最大化', 'B. 保障粮食安全', 'C. 消除不利外部性', 'D. 实现土地私有化', 'E. 最大限度增加建设用地供给'],
      answer: 'ABC'
    }]
  }, src, 0, src);
  assert.equal(items.length, 1);
  assert.equal(items[0].multi, true);
  assert.equal(items[0].needsAnswer, false);
  assert.equal(items[0].answer, '全社会土地利用整体利益最大化；保障粮食安全；消除不利外部性');
  assert.equal(items[0].ok, true, '逐项都能在原文里找到：' + items[0].issues.join('；'));
  assert.equal(items[0]._checked, true);
});

test('填空题答案写成 (1) 气候(2) 自然经济综合体 时不会被误判成"答案找不到"', () => {
  const src = [
    '**30. （填空题，2分）**',
    '土地是由地球陆地表面一定立体空间范围内的____、土壤等自然要素组成的复杂的____。',
    '**参考答案：**',
    '(1) 气候(2) 自然经济综合体'
  ].join('\n');
  const items = parseExtractResult({
    questions: [{
      number: '30', type: 'fill_blank',
      text: '土地是由地球陆地表面一定立体空间范围内的____、土壤等自然要素组成的复杂的____。',
      answer: '气候；自然经济综合体'
    }]
  }, src, 0, src);
  assert.equal(items[0].needsAnswer, false);
  assert.equal(items[0].ok, true, '不该报答案找不到：' + items[0].issues.join('；'));
  assert.equal(items[0]._checked, true);
});

test('答案真的编造了照样能查出来', () => {
  const src = '**1. （填空题，2分）**\n土地是____。\n**参考答案：**\n(1) 气候';
  const items = parseExtractResult({
    questions: [{ number: '1', type: 'fill_blank', text: '土地是____。', answer: '气候；宇宙射线' }]
  }, src, 0, src);
  assert.equal(items[0].ok, false);
  assert.ok(items[0].issues.some(m => m.indexOf('答案在原文中找不到') >= 0));
});

test('同一题号同一题干只留一份', () => {
  const items = [
    { number: '5', type: 'choice', text: '下列说法正确的是( )' },
    { number: '5', type: 'choice', text: '下列说法正确的是( )' },
    { number: '6', type: 'choice', text: '下列说法正确的是( )' }
  ];
  const out = dedupeExtractItems(items);
  assert.equal(out.length, 2);
  assert.equal(out[0].number, '5');
  assert.equal(out[1].number, '6');
});

test('片段从第 9 题开始也认得出题头（分段后的文本照样能定位）', () => {
  const frag = [
    '**9. （单选题，1分）**',
    '下列说法正确的是( )',
    'A. 甲',
    'B. 乙',
    '**正确答案：**A',
    '**10. （多选题，2分）**',
    '下列属于土地特性的有( )',
    'A. 丙',
    'B. 丁',
    '**参考答案：**AB'
  ].join('\n');
  const scan = scanQuestionHeads(frag);
  assert.equal(scan.mode, 'head');
  assert.equal(scan.numbers.join(','), '9,10');
  const s10 = findSourceSnippet(frag, { number: '10', type: 'choice', text: '下列属于土地特性的有( )', options: ['丙', '丁'], answer: '丙；丁' });
  assert.ok(s10.indexOf('丙') > 0, '第 10 题片段要带丙');
  assert.ok(s10.indexOf('甲') < 0, '不该混进第 9 题的选项');
});

test('括号里没有题型/分值字样的不算题头', () => {
  const txt = ['1.（备注）', '2.（备注）', '3.（备注）'].join('\n');
  assert.notEqual(scanQuestionHeads(txt).mode, 'head');
});

console.log('\n[14] 原文归一化 / 多选题 / 共用选项题');

test('去掉 Word 里并不存在的 ** 加粗标记，题头能认出来', () => {
  const raw = [
    '**1. （单选题，1分）**', '下列说法正确的是( )', 'A. 甲', 'B. 乙', '**正确答案：**A',
    '**2. （多选题，2分）**', '下列属于土地特性的有( )', 'A. 丙', 'B. 丁', '**参考答案：**AB'
  ].join('\n');
  const clean = normalizeSourceText(raw);
  assert.equal(clean.indexOf('**'), -1, '不该残留 **');
  assert.ok(clean.indexOf('1. （单选题，1分）') >= 0);
  const scan = scanQuestionHeads(clean);
  assert.equal(scan.mode, 'head');
  assert.equal(scan.numbers.join(','), '1,2');
});

test('归一化不动下划线空位 ____', () => {
  const clean = normalizeSourceText('土地是由____、土壤组成的____。');
  assert.equal(clean, '土地是由____、土壤组成的____。');
});

test('归一化去掉行首 # 和 >', () => {
  const clean = normalizeSourceText('# 一、名词解释\n> 1. 国土空间规划');
  assert.equal(clean, '一、名词解释\n1. 国土空间规划');
});

test('多选题判定：标记 / 字母串 / 分号连接都能认', () => {
  const opts = ['甲', '乙', '丙'];
  assert.equal(isMultiQuestion({ type: 'choice', options: opts, answer: '甲；乙', multi: true }), true);
  assert.equal(isMultiQuestion({ type: 'choice', options: opts, answer: 'ABC' }), true);
  assert.equal(isMultiQuestion({ type: 'choice', options: opts, answer: 'A、C' }), true);
  assert.equal(isMultiQuestion({ type: 'choice', options: opts, answer: '甲；乙' }), true);
  assert.equal(isMultiQuestion({ type: 'choice', options: opts, answer: '甲' }), false);
  assert.equal(isMultiQuestion({ type: 'choice', options: opts, answer: 'A' }), false);
  assert.equal(isMultiQuestion({ type: 'choice', judge: true, options: ['正确', '错误'], answer: '正确' }), false);
  assert.equal(isMultiQuestion({ type: 'choice', options: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], answer: 'AH' }), true);
  assert.equal(isMultiQuestion({ type: 'choice', options: ['正确', '错误'], answer: 'TRUE' }), false);
});

test('单选不被选项原文里的分号误判成多选（第8周第4、20题实测）', () => {
  // 第4题：正确项 C 原文里带半角分号
  const opts4 = [
    '非农业人口工作和生活地域即为“城镇”，农业人口工作和生活地域即为“乡村”',
    '在国有土地上建设区域为“城镇”，在集体所有土地上建设地区和集体所有土地上非建设区为“乡村”',
    '“城镇”是指我国市镇建制和行政区域基础区域，包括城区和镇区;“乡村”是指城镇以外其他区域',
    '从事二、三产业地域即为“城镇”，从事第一产业地域即为“乡村”'
  ];
  const q4 = { type: 'choice', options: opts4, answer: 'C', multi: false };
  assert.equal(isMultiQuestion(q4), false);
  const v4 = paperShuffleView(q4, () => 0.42);
  assert.ok(v4, '选项应该能乱序');
  assert.equal(isMultiQuestion(v4), false);   // 乱序后答案是带分号的选项原文，不能再被当多选
  // 第20题：四个选项原文都带全角分号
  const opts20 = ['5000㎡；2500㎡', '2500㎡；5000㎡', '5000㎡；5000㎡', '10000㎡；5000㎡'];
  const q20 = { type: 'choice', options: opts20, answer: 'A', multi: false };
  assert.equal(isMultiQuestion(q20), false);
  const v20 = paperShuffleView(q20, () => 0.42);
  assert.ok(v20, '选项应该能乱序');
  assert.equal(isMultiQuestion(v20), false);
  // 没写 multi 的老数据：答案整段就是带分号的某一个选项，也按单选
  assert.equal(isMultiQuestion({ type: 'choice', options: opts20, answer: 'A' }), false);
  assert.equal(isMultiQuestion({ type: 'choice', options: opts20, answer: '5000㎡；2500㎡' }), false);
  // 明确标了单选就不再反推；真是多选的照旧认得出
  assert.equal(isMultiQuestion({ type: 'choice', options: ['甲', '乙', '丙'], answer: '甲；乙', multi: false }), false);
  assert.equal(isMultiQuestion({ type: 'choice', options: ['甲', '乙', '丙'], answer: '甲；乙' }), true);
});

test('多选答案归一：字母串 / 顿号 / 选项原文都能落到选项上', () => {
  const q = { type: 'choice', options: ['A. 甲', 'B. 乙', 'C. 丙'], answer: 'AC' };
  assert.equal(multiAnswerTexts(q).join('|'), '甲|丙');
  assert.equal(multiAnswerTexts({ ...q, answer: 'A、C' }).join('|'), '甲|丙');
  assert.equal(multiAnswerTexts({ ...q, answer: '甲；丙' }).join('|'), '甲|丙');
  assert.equal(multiAnswerTexts({ ...q, answer: '甲，丙' }).join('|'), '甲|丙');
  assert.equal(answerLettersOf(q, ['甲', '丙']).join(''), 'AC');
});

test('多选判分：全对才算对，漏选/错选都能说清', () => {
  const correct = ['甲', '丙'];
  assert.equal(gradeMulti(['甲', '丙'], correct).ok, true);
  const miss = gradeMulti(['甲'], correct);
  assert.equal(miss.ok, false);
  assert.equal(miss.missed.join('|'), '丙');
  assert.equal(miss.extra.length, 0);
  const extra = gradeMulti(['甲', '乙', '丙'], correct);
  assert.equal(extra.ok, false);
  assert.equal(extra.extra.join('|'), '乙');
  assert.equal(gradeMulti([], correct).ok, false);
});

test('抽取：多选题答案 ABC 映射成选项原文并标 multi', () => {
  const src = [
    '10. （多选题，2分）',
    '下列属于土地特性的有( )',
    'A. 位置固定',
    'B. 面积有限',
    'C. 用途多样',
    'D. 数量无限',
    '正确答案：ABC'
  ].join('\n');
  const items = parseExtractResult({
    questions: [{
      number: '10', type: 'multi',
      text: '下列属于土地特性的有( )',
      options: ['位置固定', '面积有限', '用途多样', '数量无限'],
      answer: 'ABC'
    }]
  }, src, 0, src);
  assert.equal(items[0].multi, true);
  assert.equal(items[0].answer, '位置固定；面积有限；用途多样');
  assert.equal(items[0].needsAnswer, false);
  assert.equal(items[0].ok, true, items[0].issues.join('；'));
});

test('抽取：模型标多选但只对上一个答案时给出提醒', () => {
  const src = ['11. （多选题，2分）', '下列说法正确的有( )', 'A. 甲', 'B. 乙', '正确答案：AB'].join('\n');
  const items = parseExtractResult({
    questions: [{ number: '11', type: 'multi', text: '下列说法正确的有( )', options: ['甲', '乙'], answer: '甲' }]
  }, src, 0, src);
  assert.equal(items[0].multi, true);
  assert.ok(items[0].issues.some(m => m.indexOf('只识别出 1 个正确答案') >= 0));
});

test('抽取：共用选项题的小题带上 sub_no / group_size', () => {
  const src = [
    '47. （共用选项题，5分）',
    '（1）-（5）题共用备选答案',
    'A. 甲', 'B. 乙', 'C. 丙',
    '(1) 第一小题', '答案：A',
    '(2) 第二小题', '答案：B'
  ].join('\n');
  const items = parseExtractResult({
    questions: [
      { number: '47', type: 'choice', text: '(1) 第一小题', options: ['甲', '乙', '丙'], answer: 'A', shared_options: true, sub_no: '(1)', group_size: 5 },
      { number: '47', type: 'choice', text: '(2) 第二小题', options: ['甲', '乙', '丙'], answer: 'B', shared_options: true, sub_no: '(2)', group_size: 5 }
    ]
  }, src, 0, src);
  assert.equal(items.length, 2);
  assert.equal(items[0].shared.subNo, '(1)');
  assert.equal(items[0].shared.groupSize, 5);
  assert.equal(items[1].answer, '乙');
});

test('入库：多选标记和共用选项信息都保留', () => {
  const kp = buildExtractedKP([
    { type: 'choice', number: '10', text: '题干', options: ['甲', '乙'], answer: '甲；乙', multi: true, shared: { subNo: '(1)', groupSize: 5 }, explanation: '' }
  ], '章节', 1, '');
  const q = kp.questions.choice[0];
  assert.equal(q.multi, true);
  assert.equal(q.shared.subNo, '(1)');
  assert.equal(isMultiQuestion(q), true);
});

console.log('\n[15] AI 结构识别：按锚点切块');

test('宽松查找忽略空白差异', () => {
  const text = '下列关于 国土空间规划 的说法，正确的是';
  assert.ok(findLoose(text, '下列关于国土空间规划的说法') >= 0);
  assert.equal(findLoose(text, '完全不存在的文字片段'), -1);
});

test('锚点定位：优先从指定位置往后找', () => {
  const text = '第一题的题干在这里\n第二题的题干在这里';
  assert.equal(locateAnchor(text, '第一题的题干在这里', 0), 0);
  assert.equal(locateAnchor(text, '第二题的题干在这里', 0), 10);
  assert.equal(locateAnchor(text, '第一题的题干在这里', 1), 0, '往后找不到就退回全文再找');
  assert.equal(locateAnchor(text, '太短', 0), -1, '短锚点不在行首就不认，避免乱定位');
});

test('短锚点（名词解释）：只在行首或题头后找，不吃选项行和答案行', () => {
  const text = [
    '34. （名词解释，3分）', '土地', '参考答案：土地是地球陆地表层……',
    '35. （名词解释，3分）土地产权', '参考答案：……',
    '36. （名词解释，3分）', '土地利用', '参考答案：……'
  ].join('\n');
  const hit = locateAnchor(text, '土地', 0);
  assert.ok(hit > 0, '应该能找到');
  assert.equal(text.slice(hit, hit + 2), '土地');
  const hit2 = locateAnchor(text, '土地产权', 0);
  assert.ok(hit2 > hit, '题头后面的短题干也要能定位');
  const hit3 = locateAnchor(text, '土地利用', 0);
  assert.ok(hit3 > hit2);
  // 「【名词解释】土地产权」这种题型前缀 + 短题干
  const withTag = ['35. （名词解释，3分）', '', '【名词解释】土地产权', '', '**参考答案：**……'].join('\n');
  assert.ok(locateAnchor(withTag, '土地产权', 0) > 0, '题型前缀后的短题干也要能定位');
  // 选项行里的短词不该被当成题目起点
  const withOpt = ['1. （单选题）', '下列说法正确的是', 'A. 土地', 'B. 气候'].join('\n');
  assert.equal(locateAnchor(withOpt, '土地', 0), -1);
});

test('题目起点把题头行一起带上', () => {
  const text = '12. （单选题，1分）\n下列说法正确的是( )\nA. 甲';
  const idx = text.indexOf('下列说法');
  const start = blockStartAt(text, idx);
  assert.equal(text.slice(start, start + 12), '12. （单选题，1分）');
});

test('按 AI 锚点切块：每段都从题头开始，题号清单正确', () => {
  const text = [
    '1. （单选题，1分）', '下列关于容积率的说法正确的是( )', 'A. 越高越好', 'B. 地上建筑面积除以用地面积', '正确答案：B',
    '2. （多选题，2分）', '下列属于土地特性的有( )', 'A. 位置固定', 'B. 面积有限', 'C. 数量无限', '正确答案：AB',
    '3. （填空题，2分）', '土地是由____和____组成的。', '参考答案：气候；土壤'
  ].join('\n');
  const scan = {
    questions: [
      { no: '1', type: '单选题', anchor: '下列关于容积率的说法正确的是' },
      { no: '2', type: '多选题', anchor: '下列属于土地特性的有' },
      { no: '3', type: '填空题', anchor: '土地是由____和____组成的' }
    ]
  };
  const plan = buildStructurePlan(text, scan, 1800);
  assert.equal(plan.located, 3);
  assert.equal(plan.locateRate, 1);
  assert.equal(plan.numbers.join(','), '1,2,3');
  assert.equal(plan.chunks.length, 1, '三道题都很短，应合成一段');
  assert.equal(plan.chunks[0].expectNos.join(','), '1,2,3');
  // 每道题的块都从题头开始
  plan.chunks[0].blocks.forEach(b => {
    assert.ok(/^\d+\.\s*（/.test(b.text), '块应以题头开头：' + b.text.slice(0, 20));
  });
});

test('按 AI 锚点切块：共用选项题整组只切一块（题头 + 选项 + 全部小题）', () => {
  const text = [
    '47. （共用选项题，5分）',
    '（1）-（5）题共用备选答案',
    'A. 位置固定', 'B. 面积有限', 'C. 用途多样',
    '(1) 土地的自然特性是', '答案：A',
    '(2) 土地的经济特性是', '答案：B'
  ].join('\n');
  // 模型仍按小题各报一条：应被收回到同一个大题起点，合成一块
  const scan = {
    questions: [
      { no: '47', type: '共用选项题', anchor: '(1) 土地的自然特性是', shared: true, options_anchor: 'A. 位置固定' },
      { no: '47', type: '共用选项题', anchor: '(2) 土地的经济特性是', shared: true, options_anchor: 'A. 位置固定' }
    ]
  };
  const plan = buildStructurePlan(text, scan, 1800);
  assert.equal(plan.asked, 2);
  assert.equal(plan.located, 2, '两条都定位成功');
  assert.equal(plan.numbers.join(','), '47', '整组只算一个题号');
  const all = plan.chunks.map(c => c.text).join('\n');
  assert.equal(plan.chunks.length, 1);
  assert.ok(all.indexOf('47. （共用选项题，5分）') === 0, '块应从大题题头开始');
  assert.ok(all.indexOf('A. 位置固定') >= 0, '共用选项要在块里');
  assert.ok(all.indexOf('(1) 土地的自然特性是') >= 0);
  assert.ok(all.indexOf('(2) 土地的经济特性是') >= 0);
});

test('按 AI 锚点切块：共用选项题整组只报一条（锚点在大题说明行）', () => {
  const text = [
    '47. （共用选项题，5分）',
    '共用选项题（每小题从A—E选项中选出一个最恰当的答案，选项可重复选用或不选）',
    '(1)-(5) 题共用备选答案：',
    'A. 土地所有权B. 土地使用权', 'C. 土地经营权D. 土地发展权', 'E. 土地抵押权',
    '(1) 以土地所有权为核心', '答案：A',
    '(2) 以土地使用权为核心', '答案：B'
  ].join('\n');
  const scan = {
    questions: [
      { no: '47', type: '共用选项题', anchor: '共用选项题（每小题从A—E选项中选出一个最恰当的答案', shared: true, options_anchor: 'A. 土地所有权B. 土地使用权' }
    ]
  };
  const plan = buildStructurePlan(text, scan, 1800);
  assert.equal(plan.located, 1);
  const block = plan.chunks[0].blocks[0].text;
  assert.ok(block.indexOf('47. （共用选项题，5分）') === 0, '起点要带上大题题头');
  assert.ok(block.indexOf('E. 土地抵押权') >= 0, '共用选项要都在块里');
  assert.ok(block.indexOf('(2) 以土地使用权为核心') >= 0);
});

test('锚点定位不到时不会瞎切：定位率如实返回', () => {
  const text = '1. （单选题，1分）\n下列说法正确的是( )\nA. 甲';
  const scan = { questions: [{ no: '1', anchor: '下列说法正确的是' }, { no: '2', anchor: '原文里根本没有这句话' }] };
  const plan = buildStructurePlan(text, scan, 1800);
  assert.equal(plan.asked, 2);
  assert.equal(plan.located, 1);
  assert.equal(plan.locateRate, 0.5);
});

test('题头与题干之间隔了空行也能把题头带上', () => {
  const text = '12. （单选题，1分）\n\n下列说法正确的是( )\nA. 甲';
  const idx = text.indexOf('下列说法');
  const start = blockStartAt(text, idx);
  assert.equal(text.slice(start, start + 12), '12. （单选题，1分）');
});

test('共用选项题收回到大题起点时，不会把上一题吞进来', () => {
  const text = [
    '1. （单选题，1分）', '下列说法正确的是( )', 'A. 位置固定', 'B. 面积有限', '正确答案：A',
    '2. （共用选项题，2分）',
    '（1）-（2）题共用备选答案',
    'A. 位置固定', 'B. 面积有限', 'C. 用途多样',
    '(1) 土地的自然特性是', '答案：A',
    '(2) 土地的经济特性是', '答案：B'
  ].join('\n');
  const scan = {
    questions: [
      { no: '2', type: '共用选项题', anchor: '(1) 土地的自然特性是', shared: true, options_anchor: 'A. 位置固定' },
      { no: '2', type: '共用选项题', anchor: '(2) 土地的经济特性是', shared: true, options_anchor: 'A. 位置固定' }
    ]
  };
  const plan = buildStructurePlan(text, scan, 1800);
  const first = plan.chunks[0].blocks[0].text;
  assert.ok(first.indexOf('2. （共用选项题，2分）') === 0, '从大题题头开始');
  assert.ok(first.indexOf('C. 用途多样') >= 0, '应带上共用选项');
  assert.equal(first.indexOf('1. （单选题，1分）'), -1, '不该把上一题整段吞进来');
  assert.ok(first.length < 400, '整组块应该很短，实际 ' + first.length);
});

test('extendSharedStart：往前只收选项行/共用说明行/题头行', () => {
  const text = [
    '上一题最后一行解析',
    '47. （共用选项题，5分）',
    '共用选项题（每小题从A—E选项中选出一个最恰当的答案）',
    'A. 土地所有权B. 土地使用权',
    '(1) 以土地所有权为核心'
  ].join('\n');
  const start = extendSharedStart(text, text.indexOf('(1) 以土地所有权'));
  assert.equal(text.slice(start).split('\n')[0], '47. （共用选项题，5分）');
  assert.equal(text.slice(start).indexOf('上一题最后一行解析'), -1);
});

console.log('\n[16] 共用选项题整组一道题 + 熟练度三档');

const GROUP_SRC = [
  '47. （共用选项题，5分）',
  '共用选项题（每小题从A—E选项中选出一个最恰当的答案，选项可重复选用或不选）',
  '(1)-(5) 题共用备选答案：',
  'A. 土地所有权B. 土地使用权',
  'C. 土地经营权D. 土地发展权',
  'E. 土地抵押权',
  '(1) 以土地所有权为核心的是',
  '(2) 以土地使用权为核心的是',
  '(3) 以土地经营权为核心的是',
  '(4) 以土地发展权为核心的是',
  '(5) 以土地抵押权为核心的是',
  '参考答案：(1)A (2)B (3)C (4)D (5)E',
  '答案解析：【共用选项题】1. 以土地所有权为核心的是 答案：A 解析：所有权是根本',
  '【共用选项题】2. 以土地使用权为核心的是 答案：B 解析：使用权可流转',
  '【共用选项题】3. 以土地经营权为核心的是 答案：C 解析：三权分置',
  '【共用选项题】4. 以土地发展权为核心的是 答案：D 解析：开发增值',
  '【共用选项题】5. 以土地抵押权为核心的是 答案：E 解析：担保物权'
].join('\n');

test('抽取：模型按整组输出 subquestions → 只算一道题', () => {
  const items = parseExtractResult({
    questions: [{
      number: '47', type: 'choice',
      text: '共用选项题（每小题从A—E选项中选出一个最恰当的答案，选项可重复选用或不选）',
      options: ['土地所有权', '土地使用权', '土地经营权', '土地发展权', '土地抵押权'],
      answer: '(1)A (2)B (3)C (4)D (5)E',
      shared_options: true, group_size: 5,
      subquestions: [
        { sub_no: '(1)', text: '(1) 以土地所有权为核心的是', answer: 'A', explanation: '所有权是根本' },
        { sub_no: '(2)', text: '(2) 以土地使用权为核心的是', answer: 'B', explanation: '使用权可流转' },
        { sub_no: '(3)', text: '(3) 以土地经营权为核心的是', answer: 'C', explanation: '三权分置' },
        { sub_no: '(4)', text: '(4) 以土地发展权为核心的是', answer: 'D', explanation: '开发增值' },
        { sub_no: '(5)', text: '(5) 以土地抵押权为核心的是', answer: 'E', explanation: '担保物权' }
      ]
    }]
  }, GROUP_SRC, 0, GROUP_SRC);
  assert.equal(items.length, 1, '整组只应产生一道题');
  const it = items[0];
  assert.equal(it.subs.length, 5);
  assert.equal(it.answer, '(1)A (2)B (3)C (4)D (5)E');
  assert.equal(it.needsAnswer, false);
  assert.equal(it.ok, true, it.issues.join('；'));
  assert.equal(isSharedGroup(it), true);
  assert.ok(it.snippet && it.snippet.indexOf('A. 土地所有权B. 土地使用权') >= 0, '片段要带上共用选项');
  assert.ok(it.snippet.indexOf('(5) 以土地抵押权为核心的是') >= 0, '片段要带上最后一个小题');
});

test('抽取：模型仍按小题拆开 → 合并回整组一道题（题数与原文件一致）', () => {
  const opts = ['土地所有权', '土地使用权', '土地经营权', '土地发展权', '土地抵押权'];
  const raw = {
    questions: [
      { number: '47', type: 'choice', text: '(1) 以土地所有权为核心的是', options: opts, answer: 'A', shared_options: true, sub_no: '(1)', group_size: 5 },
      { number: '47', type: 'choice', text: '(2) 以土地使用权为核心的是', options: opts, answer: 'B', shared_options: true, sub_no: '(2)', group_size: 5 },
      { number: '47', type: 'choice', text: '(3) 以土地经营权为核心的是', options: opts, answer: 'C', shared_options: true, sub_no: '(3)', group_size: 5 },
      { number: '47', type: 'choice', text: '(4) 以土地发展权为核心的是', options: opts, answer: 'D', shared_options: true, sub_no: '(4)', group_size: 5 },
      { number: '47', type: 'choice', text: '(5) 以土地抵押权为核心的是', options: opts, answer: 'E', shared_options: true, sub_no: '(5)', group_size: 5 }
    ]
  };
  const parsed = parseExtractResult(raw, GROUP_SRC, 0, GROUP_SRC);
  assert.equal(parsed.length, 5, '解析阶段仍是 5 条小题');
  const merged = mergeSharedItems(parsed, GROUP_SRC);
  assert.equal(merged.length, 1, '合并后整组只算一道题');
  const it = merged[0];
  assert.equal(it.subs.length, 5);
  assert.equal(it.subs.map(s => s.subNo).join(','), '(1),(2),(3),(4),(5)');
  assert.equal(it.answer, '(1)A (2)B (3)C (4)D (5)E');
  assert.equal(it.ok, true, it.issues.join('；'));
  assert.equal(it.number, '47');
  assert.ok(it.text.indexOf('共用选项题（每小题') === 0, '大题说明应取自原文：' + it.text);
  assert.equal(it._syntheticStem, false, '原文里找得到说明行，不算程序补的');
});

test('合并：只有部分小题被拆出来时，缺答案的小题标"待补答案"', () => {
  const opts = ['土地所有权', '土地使用权'];
  const src = ['1. （共用选项题，2分）', '共用选项题（每小题从A—B选项中选出一个）', 'A. 甲B. 乙',
    '(1) 第一小题', '(2) 第二小题', '参考答案：(1)A (2)B'].join('\n');
  const parsed = parseExtractResult({
    questions: [
      { number: '1', type: 'choice', text: '(1) 第一小题', options: opts, answer: 'A', shared_options: true, sub_no: '(1)' },
      { number: '1', type: 'choice', text: '(2) 第二小题', options: opts, answer: '', shared_options: true, sub_no: '(2)' }
    ]
  }, src, 0, src);
  const merged = mergeSharedItems(parsed, src);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].needsAnswer, true);
  assert.ok(merged[0].issues.some(m => m.indexOf('没识别出答案') >= 0));
});

test('整组核对：小题题干被改写时能查出来', () => {
  const opts = ['土地所有权', '土地使用权'];
  const src = ['47. （共用选项题，2分）', '共用选项题（每小题从A—B选项中选出一个）', 'A. 甲B. 乙',
    '(1) 第一小题', '(2) 第二小题', '参考答案：(1)A (2)B'].join('\n');
  const items = parseExtractResult({
    questions: [{
      number: '47', type: 'choice', text: '共用选项题（每小题从A—B选项中选出一个）', options: opts,
      answer: '(1)A (2)B', shared_options: true,
      subquestions: [
        { sub_no: '(1)', text: '(1) 第一小题', answer: 'A' },
        { sub_no: '(2)', text: '(2) 被模型改写过的题干', answer: 'B' }
      ]
    }]
  }, src, 0, src);
  assert.equal(items[0].ok, false);
  assert.ok(items[0].issues.some(m => m.indexOf('小题 (2)') >= 0));
  assert.equal(items[0]._checked, false, '疑似改写的题默认不勾选');
});

test('整组片段：从大题说明到最后一个小题的解析，不越过下一题', () => {
  const src = GROUP_SRC + '\n48. （单选题，1分）\n下一题的题干\nA. 甲\n答案：A';
  const item = {
    type: 'choice', number: '47',
    text: '共用选项题（每小题从A—E选项中选出一个最恰当的答案，选项可重复选用或不选）',
    options: ['土地所有权', '土地使用权', '土地经营权', '土地发展权', '土地抵押权'],
    subs: [
      { subNo: '(1)', text: '(1) 以土地所有权为核心的是' },
      { subNo: '(5)', text: '(5) 以土地抵押权为核心的是' }
    ]
  };
  const sn = sharedGroupSnippet(src, item);
  assert.ok(sn.indexOf('共用选项题（每小题') >= 0, '要带上大题说明');
  assert.ok(sn.indexOf('E. 土地抵押权') >= 0, '要带上共用选项');
  assert.ok(sn.indexOf('(5) 以土地抵押权为核心的是') >= 0);
  assert.ok(sn.indexOf('答案：E') >= 0, '要带上最后一个小题的答案解析');
  assert.equal(sn.indexOf('48. （单选题，1分）'), -1, '不能越过下一题');
});

test('判分：共用选项题整组三档（全对 / 部分对 / 全错）', () => {
  const q = {
    type: 'choice', options: ['甲', '乙', '丙'], judge: false,
    subs: [
      { subNo: '(1)', text: '一', answer: '甲' },
      { subNo: '(2)', text: '二', answer: '乙' },
      { subNo: '(3)', text: '三', answer: '丙' },
      { subNo: '(4)', text: '四', answer: '甲' }
    ]
  };
  assert.equal(isSharedGroup(q), true);
  const full = gradeSharedGroup(q, [0, 1, 2, 0]);
  assert.equal(full.tier, 'full');
  assert.equal(full.ok, true);
  assert.equal(full.right, 4);
  const partial = gradeSharedGroup(q, [0, 1, 2, 1]);
  assert.equal(partial.tier, 'partial');
  assert.equal(partial.ok, false);
  assert.equal(partial.right, 3);
  const low = gradeSharedGroup(q, [1, 1, 0, 1]);
  assert.equal(low.right, 1);
  assert.equal(low.tier, 'wrong', '对得少于一半算全错');
  const none = gradeSharedGroup(q, [-1, -1, -1, -1]);
  assert.equal(none.tier, 'wrong');
  assert.equal(none.allAnswered, false);
  assert.equal(tierLabel('full'), '全对');
  assert.equal(tierLabel('partial'), '部分对');
  assert.equal(tierLabel('wrong'), '全错');
});

test('整组答案写法：字母串 ↔ 每小题答案互转', () => {
  const q = {
    type: 'choice', options: ['甲', '乙', '丙'],
    subs: [{ subNo: '(1)', text: '一', answer: '甲' }, { subNo: '(2)', text: '二', answer: '丙' }]
  };
  assert.equal(sharedAnswerString(q), '(1)A (2)C');
  const letters = parseSharedAnswerString('(1)A (2)C', 2);
  assert.equal(letters.join(''), 'AC');
  assert.equal(sharedSubAnswerIdx(q, { answer: 'B' }), 1);
  assert.equal(sharedSubAnswerIdx(q, { answer: '乙' }), 1);
  assert.equal(sharedSubAnswerIdx(q, { answer: 'B. 乙' }), 1);
  assert.equal(sharedSubAnswerIdx(q, { answer: '原文里没有' }), -1);
});

test('入库：共用选项题整组存成一道题，小题答案落到选项原文', () => {
  const kp = buildExtractedKP([{
    type: 'choice', number: '47',
    text: '共用选项题（每小题从A—E选项中选出一个最恰当的答案）',
    options: ['土地所有权', '土地使用权'],
    shared: { groupNo: '47', groupSize: 2 },
    subs: [
      { subNo: '(1)', text: '(1) 第一小题', answer: 'A', explanation: '解析一' },
      { subNo: '(2)', text: '(2) 第二小题', answer: 'B', explanation: '解析二' }
    ],
    answer: '(1)A (2)B', explanation: ''
  }], '章节', 1, '');
  assert.equal(kp.questions.choice.length, 1, '整组只入库一道题');
  const q = kp.questions.choice[0];
  assert.equal(isSharedGroup(q), true);
  assert.equal(q.subs.length, 2);
  assert.equal(q.subs[0].answer, '土地所有权');
  assert.equal(q.subs[1].answer, '土地使用权');
  assert.equal(q.answer, '(1)A (2)B');
  assert.equal(q.needsAnswer, undefined);
});

console.log('\n[17] 标准题库 JSON 导入 + 模拟作业计分');
test('题型写法映射（学习通的各种叫法都认）', () => {
  assert.equal(jsonTypeKind('单选题'), 'single');
  assert.equal(jsonTypeKind('多选题'), 'multi');
  assert.equal(jsonTypeKind('共用选项题'), 'shared');
  assert.equal(jsonTypeKind('填空题'), 'fill');
  assert.equal(jsonTypeKind('完型填空题'), 'cloze');
  assert.equal(jsonTypeKind('完形填空'), 'cloze');
  assert.equal(jsonTypeKind('案例分析题'), 'subjective');
  assert.equal(jsonTypeKind('组合题'), 'subjective');
  assert.equal(jsonTypeKind('资料题'), 'subjective');
  assert.equal(jsonTypeKind('计算题'), 'subjective');
  assert.equal(jsonTypeKind('名词解释'), 'subjective');
  assert.equal(jsonTypeKind('简答'), 'subjective');
  assert.equal(jsonTypeKind('连线题'), '');
});

test('填空答案按编号拆成多个空（两种写法都认）', () => {
  assert.equal(
    parseBlanksFromAnswer('(1) 城市连绵区\n(2) 城市群\n(3) 都市圈\n(4) 全球城市区域。').join('|'),
    '城市连绵区|城市群|都市圈|全球城市区域'
  );
  assert.equal(parseBlanksFromAnswer('(1)\n农业人口\n(2)\n非农业地域').join('|'), '农业人口|非农业地域');
  assert.equal(parseBlanksFromAnswer('只有一个答案').length, 0);
  assert.equal(parseBlanksFromAnswer('').length, 0);
});

test('单选：选项去字母前缀、分值、解析、知识点', () => {
  const r = normalizeQuestionItem({
    no: 1, type: '单选题', score: '1',
    body: ['【单选题】区域的基本特征不包括哪一点( )'],
    options: ['A. 整体性', 'B. 结构性', 'C. 动态性', 'D. 稳定性'],
    answer: 'D', analysis: ['解析一'], knowledge: ['区域的概念与特征']
  }, 0);
  assert.equal(r.ok, true);
  assert.equal(r.item.kind, 'single');
  assert.deepEqual(r.item.options, ['整体性', '结构性', '动态性', '稳定性']);
  assert.equal(r.item.score, 1);
  assert.equal(r.item.explanation, '解析一');
  assert.equal(r.item.knowledge, '区域的概念与特征');
  assert.equal(r.item.needsAnswer, false);
  assert.equal(r.item.multi, false);
});

test('题干里的 {img:N} 记成图片占位，文字照样拼起来', () => {
  const r = normalizeQuestionItem({
    no: 26, type: '案例分析题', score: '6.2',
    body: ['题干文字', { img: 1 }, '问题：（1）指出问题'],
    answer: '（1）主要问题'
  }, 0);
  assert.equal(r.ok, true);
  assert.equal(r.item.kind, 'subjective');
  assert.equal(r.item.images.join('|'), '1');
  assert.equal(r.item.score, 6.2);
  assert.ok(r.item.text.includes('题干文字'));
  assert.ok(r.item.text.includes('问题：（1）'));
});

test('共用选项题：小题编号、题干、答案字母', () => {
  const r = normalizeQuestionItem({
    no: 25, type: '共用选项题', score: '3',
    body: ['说明'], options: ['A. 佩鲁', 'B. 陆大道', 'C. 戈特曼'],
    subquestions: ['(1) 提出增长极理论的是', '(2) 提出四阶段理论的是'],
    shared_note: '共用备选答案', answer: '(1)A (2)B'
  }, 0);
  assert.equal(r.ok, true);
  assert.equal(r.item.subs.length, 2);
  assert.equal(r.item.subs[0].subNo, '(1)');
  assert.equal(r.item.subs[0].text, '提出增长极理论的是');
  assert.equal(r.item.subs[0].answer, 'A');
  assert.equal(r.item.subs[1].answer, 'B');
  assert.equal(r.item.needsAnswer, false);
});

test('没答案的题标成待补答案，答案不完整的共用选项题也是', () => {
  const a = normalizeQuestionItem({ no: 1, type: '简答题', body: ['题干'], answer: '' }, 0);
  assert.equal(a.item.needsAnswer, true);
  const b = normalizeQuestionItem({
    no: 2, type: '共用选项题', body: ['说明'], options: ['A. 甲', 'B. 乙'],
    subquestions: ['(1) 一', '(2) 二'], answer: '(1)A'
  }, 0);
  assert.equal(b.item.needsAnswer, true);
});

test('题组式完型填空（每空带选项）解析成每个空一组选项', () => {
  const r = normalizeQuestionItem({
    no: 33, type: '完型填空', score: '16', body: ['短文 1 和 2 的空'],
    gestalt: [
      { no: '(1)', options: ['A. 甲', 'B. 乙', 'C. 丙', 'D. 丁'] },
      { no: '(2)', options: ['A. 甲乙', 'B. 乙乙', 'C. 丙丙', 'D. 丁丁'] }
    ],
    answer: '(1) B (2) C'
  }, 0);
  assert.equal(r.ok, true);
  assert.equal(r.item.kind, 'cloze');
  assert.equal(r.item.subs.length, 2);
  assert.equal(r.item.subs[0].subNo, '(1)');
  assert.equal(r.item.subs[0].options.length, 4);
  assert.equal(r.item.subs[0].options[0], '甲');
  assert.equal(r.item.subs[0].answer, 'B');
  assert.equal(r.item.subs[1].answer, 'C');
  assert.equal(r.item.needsAnswer, false);
});

test('题组式完型填空判分：按答对空数比例，全对才是全对', () => {
  const q = {
    type: 'choice',
    options: [],
    subs: [
      { subNo: '(1)', options: ['甲', '乙', '丙', '丁'], answer: 'B' },
      { subNo: '(2)', options: ['甲乙', '乙乙', '丙丙', '丁丁'], answer: 'C' }
    ]
  };
  assert.equal(isClozeGroup(q), true);
  assert.equal(isSharedGroup(q), false);
  const g1 = gradeClozeGroup(q, [1, 2]);
  assert.equal(g1.right, 2);
  assert.equal(g1.tier, 'full');
  const g2 = gradeClozeGroup(q, [1, -1]);
  assert.equal(g2.right, 1);
  assert.equal(g2.tier, 'partial');
  const g3 = gradeClozeGroup(q, [-1, -1]);
  assert.equal(g3.right, 0);
  assert.equal(g3.tier, 'wrong');
  assert.equal(clozeAnswerString(q), '(1)B (2)C');
});

// ── 主观题的小问切分 ──
test('小问切分：材料 + (1)(2)(3) 切成三问，材料留在 lead', () => {
  const t = '阅读以下材料，回答问题。\n【材料】某地情况……\n（1）分析特点。\n（2）说明原因。\n（3）提出建议。';
  const r = splitSubParts(t);
  assert.equal(!!r, true);
  assert.equal(r.lead.indexOf('【材料】') >= 0, true);
  assert.equal(r.parts.length, 3);
  assert.equal(r.parts[0].no, '(1)');
  assert.equal(r.parts[0].text, '分析特点。');
  assert.equal(r.parts[2].text, '提出建议。');
});

test('小问切分：只有一问或编号不连续时不切，宁可整段显示', () => {
  assert.equal(splitSubParts('简述城市空间布局的一般原则。'), null);
  assert.equal(splitSubParts('（1）只有一个问。'), null);
  assert.equal(splitSubParts('材料。\n（1）甲。\n（3）丙。'), null);
});

test('小问切分：正文里的「1. 阅读材料」这类引导编号不算小问', () => {
  const r = splitSubParts('1. 阅读以下材料，回答问题。\n材料内容。\n（1）第一问。\n（2）第二问。');
  assert.equal(r.parts.length, 2);
  assert.equal(r.lead.indexOf('1. 阅读') === 0, true);
});

test('答案按小问拆开；同一编号出现两次就并进同一问', () => {
  const r = splitSubAnswers('(1)\n（1）自然特性：固定性。\n答案：\n(2)\n（2）理由：发展权须规划配置。', 2);
  assert.equal(r[0].indexOf('固定性') >= 0, true);
  assert.equal(r[0].indexOf('答案：') === -1, true);
  assert.equal(r[1].indexOf('发展权') >= 0, true);
  assert.equal(splitSubAnswers('整段答案不分问。', 2), null);
});

test('案例分析题：整题还是一道，题干拆成三问，答案逐问对齐', () => {
  const r = normalizeQuestionItem({
    no: 44, type: '案例分析题', score: '5',
    body: ['1. 阅读以下材料，回答问题。\n【材料】某市……\n（1）分析特性。\n（2）说明为什么。\n（3）评价并建议。'],
    answer: '（1）自然特性：固定性。（2）因为发展权属于国家。（3）不合理，建议按规划控制。'
  }, 0);
  assert.equal(r.ok, true);
  assert.equal(r.item.kind, 'subjective');
  assert.equal(r.item.parts.length, 3);
  assert.equal(r.item.partsAnswers.length, 3);
  assert.equal(r.item.partsAnswers[0].indexOf('固定性') >= 0, true);
  assert.equal(r.item.partsAnswers[2].indexOf('建议按规划控制') >= 0, true);
});

test('简答题只有一问：不切小问，答案整段保留', () => {
  const r = normalizeQuestionItem({ no: 40, type: '简答题', body: ['简述自然资源与自然环境的区别。'], answer: '整段答案。' }, 0);
  assert.equal(r.item.parts, undefined);
  assert.equal(r.item.partsAnswers, undefined);
});

test('整份 JSON：顶层数组、题数对得上、暂支持的单独列出', () => {
  const json = JSON.stringify([
    { no: 1, type: '单选题', score: '1', body: ['题一'], options: ['A. 甲', 'B. 乙'], answer: 'A' },
    { no: 2, type: '多选题', score: '2', body: ['题二'], options: ['A. 甲', 'B. 乙', 'C. 丙'], answer: 'ABC' },
    { no: 3, type: '连线题', body: ['题三'], answer: 'x' }
  ]);
  const p = parseQuestionJSON(json);
  assert.equal(p.ok, true);
  assert.equal(p.total, 3);
  assert.equal(p.items.length, 2);
  assert.equal(p.unsupported.length, 1);
  assert.equal(p.kinds.single, 1);
  assert.equal(p.kinds.multi, 1);
});

test('带 questions / items 字段的对象也认；不是 JSON 或没有题目数组时报错', () => {
  const p = parseQuestionJSON(JSON.stringify({ questions: [{ no: 1, type: '单选题', body: ['题'], options: ['A. 甲', 'B. 乙'], answer: 'A' }] }));
  assert.equal(p.ok, true);
  assert.equal(p.items.length, 1);
  assert.equal(parseQuestionJSON('{oops').ok, false);
  assert.equal(parseQuestionJSON('{"a":1}').ok, false);
});

test('分值：题目自带优先，没有就按题型给默认分', () => {
  assert.equal(examFullScore({ type: 'choice', score: '6' }), 6);
  assert.equal(examFullScore({ type: 'choice', multi: true, answer: 'AB' }), 2);
  assert.equal(examFullScore({ type: 'choice', options: ['甲', '乙'], answer: '甲' }), 1);
  assert.equal(examFullScore({ type: 'fill_blank' }), 2);
  assert.equal(examFullScore({ type: 'short_answer' }), 5);
});

test('模拟作业计分：单选对错', () => {
  const q = { type: 'choice', options: ['整体性', '结构性', '动态性', '稳定性'], answer: 'D', score: 1 };
  assert.equal(examScoreQuestion(q, { picked: ['D'] }).earned, 1);
  assert.equal(examScoreQuestion(q, { picked: ['A'] }).earned, 0);
  assert.equal(examScoreQuestion(q, { picked: [] }).earned, 0);
});

test('模拟作业计分：多选全对满分 / 漏选给一半 / 错选 0 分', () => {
  const q = { type: 'choice', multi: true, options: ['甲', '乙', '丙', '丁'], answer: 'AB', score: 2 };
  const full = examScoreQuestion(q, { picked: ['A', 'B'] });
  assert.equal(full.earned, 2);
  assert.equal(full.tier, 'full');
  const miss = examScoreQuestion(q, { picked: ['A'] });
  assert.equal(miss.earned, 1, '漏选给一半分');
  assert.equal(miss.tier, 'partial');
  const extra = examScoreQuestion(q, { picked: ['A', 'B', 'C'] });
  assert.equal(extra.earned, 0, '有错选就是 0 分');
  assert.equal(extra.tier, 'wrong');
  assert.equal(examScoreQuestion(q, { picked: [] }).earned, 0);
});

test('模拟作业计分：共用选项按答对小题数比例给分', () => {
  const q = {
    type: 'choice', options: ['佩鲁', '陆大道', '戈特曼'], score: 3,
    subs: [
      { subNo: '(1)', text: '一', answer: 'A' },
      { subNo: '(2)', text: '二', answer: 'B' },
      { subNo: '(3)', text: '三', answer: 'C' }
    ]
  };
  assert.equal(examScoreQuestion(q, { shared: [0, 1, 2] }).earned, 3);
  assert.equal(examScoreQuestion(q, { shared: [0, 1, -1] }).earned, 2);
  assert.equal(examScoreQuestion(q, { shared: [-1, -1, -1] }).earned, 0);
});

test('模拟考试计分：多空按答对空数比例给分', () => {
  const q = { type: 'fill_blank', blanks: ['城市连绵区', '城市群'], answer: '(1) 城市连绵区\n(2) 城市群', score: 4 };
  assert.equal(examScoreQuestion(q, { blanks: ['城市连绵区', '城市群'] }).earned, 4);
  assert.equal(examScoreQuestion(q, { blanks: ['城市连绵区', '错'] }).earned, 2);
  assert.equal(examScoreQuestion(q, { blanks: ['', ''] }).earned, 0);
});

test('主观题不自动判分，留给交卷后自评', () => {
  const r = examScoreQuestion({ type: 'short_answer', answer: '参考答案', score: 5 }, { text: '我写的' });
  assert.equal(r.auto, false);
  assert.equal(r.earned, null);
  assert.equal(r.full, 5);
});

test('主观题自评按踩点给分：得分比例 → 熟练度档位', () => {
  // 熟练度：接近满分算全对，有分就算部分对，0 分才算全错（答错不倒扣）
  assert.equal(examSelfTierByRatio(1), 'full');
  assert.equal(examSelfTierByRatio(0.95), 'full');
  assert.equal(examSelfTierByRatio(0.75), 'partial');
  assert.equal(examSelfTierByRatio(0.4), 'partial');
  assert.equal(examSelfTierByRatio(0.05), 'partial');
  assert.equal(examSelfTierByRatio(0), 'wrong');
});

test('刷题选题：冷却中的题不算达标，整批都在冷却时单独标出', () => {
  const mk = (id, streak) => ({ id, streak });
  // 全在冷却池：不能算 done（否则会跳级），要放到 cooling 里等放松
  const c1 = classifyLevelQuestions([mk('a', 1)], 2, ['a']);
  assert.equal(c1.done, false);
  assert.equal(c1.fresh.length, 0);
  assert.equal(c1.cooling.length, 1);
  // 有不在池里的题：可直接选
  const c2 = classifyLevelQuestions([mk('a', 1), mk('b', 1)], 2, ['a']);
  assert.equal(c2.fresh.length, 1);
  assert.equal(c2.fresh[0].id, 'b');
  assert.equal(c2.cooling.length, 1);
  // 都达标了（连对够了）才是 done
  const c3 = classifyLevelQuestions([mk('a', 2), mk('b', 3)], 2, ['a', 'b']);
  assert.equal(c3.done, true);
  assert.equal(c3.fresh.length + c3.cooling.length, 0);
  // 题组式完型不进刷题池
  const cloze = { id: 'z', type: 'choice', subs: [{ options: ['A. 甲', 'B. 乙'] }] };
  assert.equal(answerableQs([cloze, { id: 'n', needsAnswer: true }, { id: 'ok', type: 'choice', options: ['甲', '乙'], answer: '甲' }]).length, 1);
});

test('存盘快照：当前题和题目上的运行态字段不进存档，知识点自己的进度字段保留', () => {
  const d = {
    activeProjectId: 'p1',
    currentKP: { id: 'k1' },
    currentQuestion: { id: 'q1' },
    projects: [{
      id: 'p1',
      kps: [
        { id: 'k1', content: '甲', _peakLevel: 'short_answer', _wasCorrectBefore: true, questions: {
          choice: [{ id: 'q1', text: '甲？', streak: 1, _shuffledAnswer: 'B', _letterMap: { A: 'B' }, _multi: false }],
          fill_blank: [], short_answer: []
        } },
        { id: 'k2', content: '无题知识点' }
      ]
    }]
  };
  const snap = snapshotForSave(d);
  assert.equal(snap.currentKP, undefined);
  assert.equal(snap.currentQuestion, undefined);
  const kp = snap.projects[0].kps[0];
  assert.equal(kp._peakLevel, 'short_answer');
  assert.equal(kp._wasCorrectBefore, true);
  const q = kp.questions.choice[0];
  assert.equal(q.streak, 1);
  assert.equal(q._shuffledAnswer, undefined);
  assert.equal(q._letterMap, undefined);
  assert.equal(kp.questions.fill_blank.length, 0);
  // 原对象不受影响
  assert.equal(d.projects[0].kps[0].questions.choice[0]._shuffledAnswer, 'B');
  assert.equal(d.currentKP.id, 'k1');
});

test('备份文件名：项目名 + 本地时间，比 iso 时间戳好认', () => {
  const d = new Date(2026, 11, 10, 21, 8);
  assert.equal(backupFileName('国土空间规划', d), 'AI智记题库备份_国土空间规划_20261210-2108.json');
});

test('备份文件名：路径非法字符替换、空项目名兜底', () => {
  const d = new Date(2026, 0, 2, 3, 4);
  assert.equal(backupFileName('a/b:c d', d), 'AI智记题库备份_a_b_c_d_20260102-0304.json');
  assert.equal(backupFileName('', d), 'AI智记题库备份_未命名项目_20260102-0304.json');
});

test('带 knowledge 出处的 JSON 按知识点拆成常规 KP，走选择→填空→简答晋级', () => {
  const raw = [
    { no: 1, type: '单选', body: ['甲的定义是？'], options: ['A', 'B', 'C', 'D'], answer: 'A', knowledge: '第1章·（一）甲' },
    { no: 2, type: '填空', body: ['甲是____。'], answer: 'A', knowledge: '第1章·（一）甲' },
    { no: 3, type: '简答', body: ['简述甲。'], answer: '甲的定义', knowledge: '第1章·（一）甲' },
    { no: 4, type: '单选', body: ['乙属于？'], options: ['甲', '乙'], answer: '乙', knowledge: '第1章·（二）乙' }
  ];
  const parsed = parseQuestionJSON(JSON.stringify(raw));
  assert.equal(parsed.ok, true);
  assert.equal(jsonHasKnowledge(parsed.items), true);
  assert.equal(jsonKnowledgeGroupCount(parsed.items), 2);
  const kps = buildJSONKPs(parsed.items, '第1章样题', null);
  assert.equal(kps.length, 2);
  assert.equal(kps[0].content, '第1章·（一）甲');
  assert.equal(kps[0].drill, false);
  assert.equal(kps[0].currentLevel, 'choice');
  assert.deepEqual(Array.from(getLevelOrder(kps[0])), ['choice', 'fill_blank', 'short_answer']);
  assert.equal(kps[0].questions.choice.length, 1);
  assert.equal(kps[0].questions.fill_blank.length, 1);
  assert.equal(kps[0].questions.short_answer.length, 1);
  assert.deepEqual(Array.from(getLevelOrder(kps[1])), ['choice']);
});

test('缺哪一级就跳过哪一级，不会卡死', () => {
  const parsed = parseQuestionJSON(JSON.stringify([
    { no: 1, type: '简答', body: ['简述乙。'], answer: '乙的答案', knowledge: '第1章·（二）乙' }
  ]));
  const kps = buildJSONKPs(parsed.items, '第1章样题', null);
  assert.equal(kps.length, 1);
  assert.equal(kps[0].currentLevel, 'short_answer');
  assert.deepEqual(Array.from(getLevelOrder(kps[0])), ['short_answer']);
});

test('没有 knowledge 的整卷 JSON 仍作为练习组（不晋级、不斩杀）', () => {
  const parsed = parseQuestionJSON(JSON.stringify([
    { no: 1, type: '单选', body: ['整卷题'], options: ['甲', '乙'], answer: '乙' }
  ]));
  assert.equal(jsonHasKnowledge(parsed.items), false);
  assert.equal(jsonKnowledgeGroupCount(parsed.items), 0);
  const kp = buildJSONKP(parsed.items, '期末卷', null);
  assert.equal(kp.drill, true);
  assert.equal(kp.content, '期末卷（练习组）');
  assert.equal(kp.questions.choice.length, 1);
});

test('准入刷题：三级题组（单选/多选/填空/简答）整份通过', () => {
  const parsed = parseQuestionJSON(JSON.stringify([
    { no: 1, type: '单选', body: ['甲的定义是？'], options: ['A', 'B', 'C', 'D'], answer: 'A', knowledge: '第1章·（一）甲' },
    { no: 2, type: '多选', body: ['甲包括？'], options: ['A. 子', 'B. 丑', 'C. 寅'], answer: 'A、B', knowledge: '第1章·（一）甲' },
    { no: 3, type: '填空', body: ['甲是____。'], answer: 'A', knowledge: '第1章·（一）甲' },
    { no: 4, type: '简答', body: ['简述甲。'], answer: '甲的定义', knowledge: '第1章·（一）甲' },
    { no: 5, type: '单选', body: ['乙属于？'], options: ['甲', '乙'], answer: '乙', knowledge: ['第1章·（二）乙'] },
    { no: 6, type: '填空', body: ['乙是____。'], answer: '乙', knowledge: '第1章·（二）乙' }
  ]));
  const chk = jsonStudyEligibility(parsed.items, parsed.unsupported.length);
  assert.equal(chk.ok, true);
  assert.equal(chk.groups, 2);
  assert.equal(chk.crossType, 2);
  assert.equal(chk.multiKnowledge, 0);
  assert.equal(chk.reasons.length, 0);
});

test('准入刷题：成卷题库（部分题没出处、挂多个知识点、混着完型/共用选项/小问/图题）被拒', () => {
  const parsed = parseQuestionJSON(JSON.stringify([
    { no: 1, type: '单选题', body: ['甲'], options: ['A. 子', 'B. 丑'], answer: 'A', knowledge: ['城镇化的动力'] },
    { no: 2, type: '完形填空', body: ['短文'], gestalt: [{ no: '(1)', options: ['A. 子', 'B. 丑'] }], answer: '(1)A', knowledge: ['城镇化的动力'] },
    { no: 3, type: '共用选项题', body: ['说明'], options: ['A. 甲', 'B. 乙'], subquestions: ['(1) 一', '(2) 二'], answer: '(1)A (2)B', knowledge: '城镇化的动力' },
    { no: 4, type: '简答题', body: ['材料：（1）问题一（2）问题二'], answer: '（1）答一（2）答二', knowledge: '城镇化的动力' },
    { no: 5, type: '单选题', body: ['看图', { img: 1 }], options: ['A. 子', 'B. 丑'], answer: 'A', knowledge: '城镇化的动力' },
    { no: 6, type: '单选题', body: ['乙'], options: ['A. 子', 'B. 丑'], answer: 'A', knowledge: ['知识点A', '知识点B'] },
    { no: 7, type: '单选题', body: ['丙'], options: ['A. 子', 'B. 丑'], answer: 'A' }
  ]));
  const chk = jsonStudyEligibility(parsed.items, parsed.unsupported.length);
  assert.equal(chk.ok, false);
  assert.equal(chk.noKnowledge, 1);
  assert.equal(chk.multiKnowledge, 1);
  assert.equal(chk.hasParts, 1);
  assert.equal(chk.hasImages, 1);
  assert.equal(chk.badKinds.join('、').includes('完型填空'), true);
  assert.equal(chk.badKinds.join('、').includes('共用选项题'), true);
  assert.equal(chk.reasons.some(r => r.includes('没有知识点出处')), true);
  assert.equal(chk.reasons.some(r => r.includes('多个知识点')), true);
  assert.equal(chk.reasons.some(r => r.includes('带小问')), true);
  assert.equal(chk.reasons.some(r => r.includes('带图')), false); // 带图本身不再拒绝进刷题（其余条件不合格才拒）
});

test('准入刷题：知识点多半是单题组（只有一种题型）时不放行；认不出的题也计入不合格', () => {
  const parsed = parseQuestionJSON(JSON.stringify([
    { no: 1, type: '单选', body: ['甲'], options: ['A. 子', 'B. 丑'], answer: 'A', knowledge: '点一' },
    { no: 2, type: '单选', body: ['乙'], options: ['A. 子', 'B. 丑'], answer: 'A', knowledge: '点二' },
    { no: 3, type: '单选', body: ['丙'], options: ['A. 子', 'B. 丑'], answer: 'A', knowledge: '点三' },
    { no: 4, type: '单选', body: ['丁'], options: ['A. 子', 'B. 丑'], answer: 'A', knowledge: '点四' },
    { no: 5, type: '填空', body: ['戊____'], answer: '戊', knowledge: '点四' }
  ]));
  const chk = jsonStudyEligibility(parsed.items, 0);
  assert.equal(chk.ok, false);
  assert.equal(chk.groups, 4);
  assert.equal(chk.crossType, 1);
  assert.equal(chk.reasons.some(r => r.includes('知识点不成套')), true);
  const chk2 = jsonStudyEligibility(parsed.items, 2);
  assert.equal(chk2.ok, false);
  assert.equal(chk2.reasons.some(r => r.includes('认不出题型')), true);
  assert.equal(jsonStudyEligibility([], 0).ok, false);
});

test('启动迁移：带 source 的知识点不会被误标成练习组，旧练习组仍保留', () => {
  assert.equal(normalizeKpDrill({ source: '第1章', imported: true, drill: true, tags: ['导入题库', 'JSON'] }).drill, false);
  assert.equal(normalizeKpDrill({ source: '第1章', imported: true, tags: ['导入题库', 'JSON'] }).drill, false);
  assert.equal(normalizeKpDrill({ imported: true, tags: ['导入题库', 'JSON'] }).drill, true);
  assert.equal(normalizeKpDrill({ tags: ['手动导入'] }).drill, true);
  assert.equal(normalizeKpDrill({ drill: true, tags: [] }).drill, true);
  assert.equal(normalizeKpDrill({ tags: [] }).drill, false);
});

console.log('\n[18] 深度解析缓存');
test('内容指纹：题目、选项、答案任何一处变了就不一样', () => {
  const base = { text: '以下哪些属于甲类？', options: ['甲', '乙', '丙'], answer: 'AB', type: 'choice' };
  assert.equal(qaFingerprint(base), qaFingerprint(Object.assign({}, base)));
  assert.notEqual(qaFingerprint(base), qaFingerprint(Object.assign({}, base, { answer: 'AC' })));
  assert.notEqual(qaFingerprint(base), qaFingerprint(Object.assign({}, base, { options: ['甲', '乙', '丁'] })));
  assert.notEqual(qaFingerprint(base), qaFingerprint(Object.assign({}, base, { text: '以下哪些属于乙类？' })));
});

test('解析缓存：没生成过返回空，指纹对不上标成旧版本', () => {
  const q = { text: '题干', options: ['甲', '乙'], answer: 'A', type: 'choice' };
  assert.equal(qaCacheOf(q), null);
  q.qa = { txt: '解析正文', at: 1, model: 'deepseek-chat', hash: qaFingerprint(q) };
  const hit = qaCacheOf(q);
  assert.equal(hit.txt, '解析正文');
  assert.equal(hit.stale, false);
  q.answer = 'B';
  assert.equal(qaCacheOf(q).stale, true);   // 答案改了，旧解析不能再当准
  assert.equal(qaCacheOf(q).txt, '解析正文'); // 但旧文字不立刻丢
});

test('解析上下文：选项不编号、答案换成原文、第三段按题型换写法', () => {
  // 单选：字母答案换成选项原文，选项行不带 A. B. 前缀
  const choice = { type: 'choice', text: '规划实施评估按阶段分为？', options: ['规划实施之前的评估', '一致性评估与绩效性评估', '规划实施之后的评估'], answer: 'B' };
  const d1 = qaQuestionDigest(choice);
  assert.ok(d1.includes('【标注答案】一致性评估与绩效性评估'));
  assert.ok(d1.includes('  · 规划实施之前的评估'));
  assert.ok(!/\n\s*[A-D][.．、]\s/.test(d1));
  assert.ok(d1.includes('3. 逐项：'));
  assert.ok(d1.includes('1. 核对：题干、选项、答案是否自洽'));
  // 多选：答案用「；」连原文
  const multi = { type: 'choice', text: '多选题干', options: ['甲', '乙', '丙'], answer: 'AC', multi: true };
  const d2 = qaQuestionDigest(multi);
  assert.ok(d2.includes('【标注答案】甲；丙'));
  assert.ok(!/\n\s*[A-C][.．、]\s/.test(d2));
  // 填空：不出现「逐项」，改成「每空依据」
  const fill = { type: 'fill_blank', text: '绿地与____用地属于绿地与开敞空间用地。', answer: '广场' };
  const d3 = qaQuestionDigest(fill);
  assert.ok(d3.includes('3. 每空依据：'));
  assert.ok(!d3.includes('逐项'));
  assert.ok(d3.includes('1. 核对：题干与标注答案是否自洽'));
  // 简答/主观：改成「得分点」
  const short = { type: 'short_answer', text: '简述三级三类规划体系。', answer: '（1）……（2）……' };
  const d4 = qaQuestionDigest(short);
  assert.ok(d4.includes('3. 得分点：'));
  assert.ok(!d4.includes('逐项'));
  // 共用选项：小题的字母答案落回选项原文
  const shared = { type: 'choice', text: '共用题干', options: ['甲', '乙', '丙'], answer: '(1)A', subs: [{ subNo: '(1)', text: '小题一', answer: 'A' }] };
  const d5 = qaQuestionDigest(shared);
  assert.ok(d5.includes('小题一　标注答案：甲'));
  assert.ok(!/\n\s*[A-C][.．、]\s/.test(d5));
  // 完型：每空列出自己的选项原文和标注答案原文
  const cloze = { type: 'choice', text: '短文①____②____', options: [], answer: '(1)B', subs: [{ subNo: '(1)', text: '', options: ['甲', '乙'], answer: 'B' }] };
  const d6 = qaQuestionDigest(cloze);
  assert.ok(d6.includes('    · 乙'));
  assert.ok(d6.includes('    标注答案：乙'));
  assert.ok(d6.includes('3. 逐项：'));
});

test('追问记录：只留最近 40 条，老的自动丢，不撑爆本地存储', () => {
  const long = [];
  for (let i = 0; i < 60; i++) long.push({ r: i % 2 ? 'a' : 'u', t: '第' + i + '条' });
  const cut = qaChatSlice(long);
  assert.equal(cut.length, 40);
  assert.equal(cut[0].t, '第20条');
  assert.equal(cut[39].t, '第59条');
  assert.equal(qaChatSlice([]).length, 0);
  assert.equal(qaChatSlice(null).length, 0);
});

console.log('\n[19] 随机组卷');

// 造一批题：kp1 有 6 道单选 + 2 道填空，kp2 有 4 道单选 + 1 道简答
function makePool() {
  const pool = [];
  for (let i = 0; i < 6; i++) pool.push({ kpId: 'kp1', type: 'choice', q: { id: 'a' + i, type: 'choice', text: '题' + i, options: ['甲', '乙', '丙'], answer: '甲' } });
  for (let i = 0; i < 2; i++) pool.push({ kpId: 'kp1', type: 'fill_blank', q: { id: 'f' + i, type: 'fill_blank', text: '填' + i, answer: '答案' } });
  for (let i = 0; i < 4; i++) pool.push({ kpId: 'kp2', type: 'choice', q: { id: 'b' + i, type: 'choice', text: '二' + i, options: ['甲', '乙', '丙'], answer: '乙' } });
  pool.push({ kpId: 'kp2', type: 'short_answer', q: { id: 's0', type: 'short_answer', text: '简答', answer: '参考答案' } });
  return pool;
}
// 固定序列的伪随机，保证测试可复现
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

test('题型归类：单选 / 判断 / 多选 / 题组 / 填空 / 简答与主观题型', () => {
  assert.equal(paperKindOf({ type: 'choice', options: ['甲', '乙'], answer: '甲' }), 'single');
  assert.equal(paperKindOf({ type: 'choice', multi: true, options: ['甲', '乙'], answer: 'AB' }), 'multi');
  assert.equal(paperKindOf({ type: 'choice', subs: [{ text: '小题' }], options: ['甲', '乙'], answer: '甲' }), 'shared');
  assert.equal(paperKindOf({ type: 'choice', subs: [{ text: '小题', options: ['甲', '乙'] }], options: ['甲', '乙'], answer: '甲' }), 'cloze');
  assert.equal(paperKindOf({ type: 'choice', judge: true, options: ['正确', '错误'], answer: '正确' }), 'judge');
  assert.equal(paperKindOf({ type: 'choice', originType: '判断题', options: ['正确', '错误'], answer: '正确' }), 'judge');
  assert.equal(paperKindOf({ type: 'fill_blank', answer: 'x' }), 'fill');
  assert.equal(paperKindOf({ type: 'short_answer', answer: 'x' }), 'short');
  assert.equal(paperKindOf({ type: 'short_answer', originType: '简答题', answer: 'x' }), 'short');
  assert.equal(paperKindOf({ type: 'short_answer', originType: '名词解释', answer: 'x' }), 'short:名词解释');
  assert.equal(paperKindOf(null), 'single');
  assert.equal(paperKindLabel('judge'), '判断');
  assert.equal(paperKindLabel('shared'), '共用选项');
  assert.equal(paperKindLabel('short:名词解释'), '名词解释');
  assert.equal(paperKindFamily('judge'), 'objective');
  assert.equal(paperKindFamily('shared'), 'multi');
  assert.equal(paperKindFamily('short:名词解释'), 'subjective');
  const kinds = paperKindsInPool([
    { q: { type: 'short_answer', originType: '名词解释' } },
    { q: { type: 'short_answer' } },
    { q: { type: 'choice', judge: true } },
    { q: { type: 'choice', options: ['甲', '乙'], answer: '甲' } },
    { q: { type: 'choice', subs: [{ text: '小题' }] } },
    { q: { type: 'choice', subs: [{ text: '小题', options: ['甲', '乙'] }] } },
    { q: { type: 'choice', multi: true, options: ['甲', '乙'], answer: 'AB' } },
    { q: { type: 'fill_blank' } }
  ]);
  assert.deepEqual(kinds, ['single', 'judge', 'multi', 'shared', 'cloze', 'fill', 'short', 'short:名词解释']);
});

test('默认配额按题型类别分 100 分，单选 2 分、判断 1 分、其他主观题单列', () => {
  const plan = paperDefaultPlan(['single', 'judge', 'multi', 'shared', 'cloze', 'fill', 'short', 'short:名词解释']);
  assert.equal(plan.scores.single, 2);
  assert.equal(plan.scores.judge, 1);
  assert.equal(plan.scores.multi, 4);
  assert.equal(plan.scores.shared, 4);
  assert.equal(plan.scores.cloze, 4);
  assert.equal(plan.scores.fill, 2);
  assert.equal(plan.scores.short, 10);
  assert.equal(plan.scores['short:名词解释'], 10);
  const total = Object.keys(plan.quotas).reduce((s, k) => s + plan.quotas[k] * plan.scores[k], 0);
  assert.equal(total, 100);
  assert.ok(plan.quotas['short'] >= 1 && plan.quotas['short:名词解释'] >= 1, '两种主观题都应分到题');
  const onlyJudge = paperDefaultPlan(['judge']);
  assert.equal(onlyJudge.scores.judge, 1);
  assert.equal(onlyJudge.quotas.judge, 100);
  const noFill = paperDefaultPlan(['single', 'multi', 'short']);
  assert.equal(noFill.quotas.fill, undefined);
  assert.equal(noFill.quotas.single * noFill.scores.single + noFill.quotas.multi * noFill.scores.multi + noFill.quotas.short * noFill.scores.short, 100);
  const noSingle = paperDefaultPlan(['multi', 'short']);
  assert.equal(noSingle.scores.multi, 4);
  assert.equal(noSingle.scores.short, 10);
  const multiTotal = noSingle.quotas.multi * noSingle.scores.multi + noSingle.quotas.short * noSingle.scores.short;
  assert.equal(multiTotal, 100);
  const threeFams = paperDefaultPlan(['single', 'fill', 'short']);
  assert.equal(threeFams.quotas.single * threeFams.scores.single + threeFams.quotas.fill * threeFams.scores.fill + threeFams.quotas.short * threeFams.scores.short, 100);
});

test('默认配额会覆盖全部主观题型并凑满 100 分', () => {
  const kinds = ['single', 'judge', 'multi', 'fill', 'short', 'short:名词解释', 'short:论述', 'short:案例分析'];
  const plan = paperDefaultPlan(kinds);
  kinds.forEach(k => assert.ok(plan.quotas[k] >= 1, k + ' 应至少分到 1 题'));
  const total = kinds.reduce((s, k) => s + plan.quotas[k] * plan.scores[k], 0);
  assert.equal(total, 100);
});

test('默认配额优先沿用原题库统一分值，并仍凑满 100 分', () => {
  const pool = [
    { kpId: 'k', type: 'choice', q: { id: 's1', type: 'choice', options: ['甲', '乙'], answer: '甲', score: 3 } },
    { kpId: 'k', type: 'fill_blank', q: { id: 'f1', type: 'fill_blank', text: '填', answer: 'x', score: 4 } },
    { kpId: 'k', type: 'short_answer', q: { id: 'a1', type: 'short_answer', text: '简', answer: 'y', score: 8 } }
  ];
  const plan = paperDefaultPlan(['single', 'fill', 'short'], pool);
  assert.equal(plan.scores.single, 3);
  assert.equal(plan.scores.fill, 4);
  assert.equal(plan.scores.short, 8);
  assert.equal(plan.quotas.single * 3 + plan.quotas.fill * 4 + plan.quotas.short * 8, 100);
  assert.ok(plan.quotas.single >= 1 && plan.quotas.fill >= 1 && plan.quotas.short >= 1);
});

test('抽题：题量够就刚好抽满，且不重复', () => {
  const pool = makePool();
  const items = paperPick(pool, { count: 8, weight: 'flat' }, seeded(7));
  assert.equal(items.length, 8);
  const ids = new Set(items.map(x => x.q.id));
  assert.equal(ids.size, 8, '同一道题不能出现两次');
});

test('抽题：题量超过题库就全给，不会重复凑数', () => {
  const pool = makePool();
  const items = paperPick(pool, { count: 99, weight: 'flat', shuffle: false }, seeded(3));
  assert.equal(items.length, 13);
  assert.equal(new Set(items.map(x => x.q.id)).size, 13);
});

test('抽题：覆盖开关保证每个知识点至少 1 题', () => {
  const pool = makePool();
  const items = paperPick(pool, { count: 4, weight: 'flat', cover: true }, seeded(11));
  const kps = new Set(items.map(x => x.kpId));
  assert.equal(kps.size, 2, '两个知识点都要出现');
  assert.equal(items.length, 4);
});

test('按题型配额抽题：各类数量按配额来，某类不够就少给', () => {
  const pool = makePool();
  const items = paperPick(pool, { quotas: { single: 3, multi: 0, fill: 1, short: 5 }, weight: 'flat' }, seeded(5));
  const kinds = items.map(x => paperKindOf(x.q));
  assert.equal(kinds.filter(k => k === 'single').length, 3);
  assert.equal(kinds.filter(k => k === 'fill').length, 1);
  assert.equal(kinds.filter(k => k === 'short').length, 1, '简答只有 1 道，不能凭空多出');
  assert.equal(kinds.join(','), 'single,single,single,fill,short', '默认按题型固定顺序');
});

test('按细分题型配额抽题：判断、共用选项、完型和自主题型分别计数', () => {
  const pool = [
    { kpId: 'k', type: 'choice', q: { id: 's1', type: 'choice', text: '单选', options: ['甲', '乙'], answer: '甲' } },
    { kpId: 'k', type: 'choice', q: { id: 'j1', type: 'choice', originType: '判断题', text: '判断', options: ['正确', '错误'], answer: '正确' } },
    { kpId: 'k', type: 'choice', q: { id: 'p1', type: 'choice', text: '共用', options: ['甲', '乙'], answer: '甲', subs: [{ text: '小题1' }, { text: '小题2' }] } },
    { kpId: 'k', type: 'choice', q: { id: 'c1', type: 'choice', text: '完型', options: ['甲', '乙'], answer: '甲', subs: [{ text: '小题', options: ['甲', '乙'] }] } },
    { kpId: 'k', type: 'short_answer', q: { id: 'n1', type: 'short_answer', originType: '名词解释', text: '名词', answer: '答案' } }
  ];
  const items = paperPick(pool, { quotas: { single: 0, judge: 1, shared: 1, cloze: 1, 'short:名词解释': 1, fill: 0, multi: 0, short: 0 }, weight: 'flat' }, seeded(5));
  assert.deepEqual(Array.from(items, x => paperKindOf(x.q)), ['judge', 'shared', 'cloze', 'short:名词解释']);
  const items2 = paperPick(pool, { quotas: { single: 1, judge: 0, shared: 0, cloze: 0, 'short:名词解释': 0, fill: 0, multi: 0, short: 0 }, weight: 'flat' }, seeded(5));
  assert.deepEqual(Array.from(items2, x => x.q.id), ['s1'], '单选配额只抽单选，不漏进判断');
  const legacy = paperPick(pool, { quotas: { single: 2, multi: 2 }, weight: 'flat' }, seeded(5));
  assert.equal(legacy.filter(x => paperKindOf(x.q) === 'single' || paperKindOf(x.q) === 'judge').length, 2, '旧存档 single 配额兼容判断');
  assert.equal(legacy.filter(x => ['multi', 'shared', 'cloze'].indexOf(paperKindOf(x.q)) >= 0).length, 2, '旧存档 multi 配额兼容题组');
});

test('题型统计与默认分值：按题型计数、同分沿用、混分用默认', () => {
  const counts = paperKindCounts(makePool());
  assert.equal(counts.single, 10);
  assert.equal(counts.multi, 0);
  assert.equal(counts.fill, 2);
  assert.equal(counts.short, 1);
  const same = [
    { kpId: 'k', type: 'fill_blank', q: { id: 'x1', type: 'fill_blank', score: 4, answer: 'a' } },
    { kpId: 'k', type: 'fill_blank', q: { id: 'x2', type: 'fill_blank', score: 4, answer: 'b' } }
  ];
  assert.equal(paperKindScoreDefault(same, 'fill'), 4);
  assert.equal(paperKindScoreDefault(makePool(), 'single'), 2);
  const mixed = same.concat([{ kpId: 'k', type: 'fill_blank', q: { id: 'x3', type: 'fill_blank', score: 6, answer: 'c' } }]);
  assert.equal(paperKindScoreDefault(mixed, 'fill'), 2);
  assert.equal(paperScoreForKind({ single: 3, multi: 5, fill: 2, short: 8 }, 'judge'), 3);
  assert.equal(paperScoreForKind({ single: 3, multi: 5, fill: 2, short: 8 }, 'shared'), 5);
  assert.equal(paperScoreForKind({ single: 3, multi: 5, fill: 2, short: 8 }, 'short:名词解释'), 8);
  assert.equal(paperScoreForKind({ judge: 2, multi: 5 }, 'judge'), 2);
});

test('抽题默认按题型固定顺序，显式 shuffle 才乱序', () => {
  const rank = k => ['single', 'multi', 'fill', 'short'].indexOf(k);
  const fixed = paperPick(makePool(), { count: 99, weight: 'flat' }, seeded(3));
  const ranks = fixed.map(x => rank(paperKindOf(x.q)));
  assert.deepEqual(ranks, ranks.slice().sort((a, b) => a - b), '单选→多选/题组→填空→简答');
  const shuffled = paperPick(makePool(), { count: 99, weight: 'flat', shuffle: true }, seeded(3));
  assert.equal(shuffled.length, 13);
  assert.ok(shuffled.map(x => rank(paperKindOf(x.q))).some((v, i, a) => i > 0 && v < a[i - 1]), 'shuffle=true 应打乱题型顺序');
});

test('选项乱序：草稿按保存的选项顺序恢复同一排列', () => {
  const q = { id: 'q-order', type: 'choice', text: '题干', options: ['甲', '乙', '丙', '丁'], answer: 'B' };
  const v1 = paperShuffleView(q, seeded(2));
  assert.ok(v1 && Array.isArray(v1._optOrder));
  const v2 = paperShuffleView(q, seeded(99), v1._optOrder);
  assert.ok(v2);
  assert.deepEqual(v2.options, v1.options);
  assert.deepEqual(v2._optOrder, v1._optOrder);
  assert.equal(v2.answer, v1.answer);
});

test('抽题权重：没做过的权重大于做错的，做错大于做对过', () => {
  assert.ok(paperWeight({ tries: 0 }, 'mixed') > paperWeight({ tries: 3, lastWrong: true }, 'mixed'));
  assert.ok(paperWeight({ tries: 3, lastWrong: true }, 'mixed') > paperWeight({ tries: 3 }, 'mixed'));
  assert.equal(paperWeight({ tries: 0 }, 'flat'), 1);
  assert.equal(paperWeight({ tries: 9, lastWrong: true }, 'flat'), 1, '完全随机模式不偏袒');
  assert.ok(paperWeight({ tries: 9, lastWrong: true }, 'wrong') > paperWeight({ tries: 9 }, 'wrong'));
});

test('选项乱序：答案改成文本，判分仍然对；只有字母答案也能救回来', () => {
  const q = { id: 'q1', type: 'choice', text: '题干', options: ['甲', '乙', '丙', '丁'], answer: 'B' };
  const view = paperShuffleView(q, seeded(2));
  assert.ok(view, '能对上答案文本，应该乱序');
  assert.equal(view.answer, '乙');
  assert.equal(view.options.length, 4);
  assert.deepEqual([...view.options].sort(), ['丁', '丙', '乙', '甲']);
  // 判分：按视图里的字母作答
  const idx = view.options.indexOf('乙');
  const letter = 'ABCD'[idx];
  assert.equal(examScoreQuestion(view, { picked: [letter] }).tier, 'full');
  assert.equal(q.answer, 'B', '原题不能被改动');
});

test('选项乱序：多选答案转成文本后仍能判分', () => {
  const q = { id: 'q2', type: 'choice', multi: true, text: '多选', options: ['甲', '乙', '丙'], answer: 'AC' };
  const view = paperShuffleView(q, seeded(9));
  assert.ok(view);
  assert.equal(view.multi, true);
  assert.equal(view.answer, '甲；丙');
  const picked = ['甲', '丙'].map(t => 'ABCD'[view.options.indexOf(t)]);
  assert.equal(examScoreQuestion(view, { picked }).tier, 'full');
});

test('选项乱序：题组和答案对不上的题不动', () => {
  const group = { id: 'g1', type: 'choice', options: ['甲', '乙'], answer: '甲', subs: [{ text: '小题' }] };
  assert.equal(paperShuffleView(group), null);
  const bad = { id: 'q3', type: 'choice', options: ['甲', '乙', '丙'], answer: '这不在选项里' };
  assert.equal(paperShuffleView(bad), null);
  const fill = { id: 'q4', type: 'fill_blank', answer: '答案' };
  assert.equal(paperShuffleView(fill), null);
});

test('没作答的题不能判对：空答案不是 A', () => {
  const single = { type: 'choice', options: ['甲', '乙', '丙'], answer: 'A' };
  assert.equal(examScoreQuestion(single, { picked: [] }).tier, 'wrong');
  assert.equal(examScoreQuestion(single, { picked: [] }).earned, 0);
  assert.equal(examScoreQuestion(single, {}).tier, 'wrong');
  assert.equal(examScoreQuestion(single, { picked: ['A'] }).tier, 'full');
  // 共用选项题和完型题组：一个都没选也是 0 分，不能因为答案下标 -1 就等于没选
  const shared = { type: 'choice', options: ['甲', '乙'], subs: [{ text: '小题', answer: '甲' }, { text: '小题2', answer: '乙' }] };
  assert.equal(examScoreQuestion(shared, { shared: [-1, -1] }).earned, 0);
  const cloze = { type: 'choice', subs: [{ text: '空1', options: ['甲', '乙'], answer: '甲' }] };
  assert.equal(examScoreQuestion(cloze, { shared: [-1] }).earned, 0);
});

console.log('\n[20] 练习也打乱选项');

test('练习：同一题在一轮里只乱一次，重做那一遍才换新顺序', () => {
  const q = { id: 'p1', type: 'choice', text: '题干', options: ['甲', '乙', '丙', '丁'], answer: '乙' };
  const cur = { type: 'choice', q };
  const v1 = drillViewOf(cur);
  const v2 = drillViewOf(cur);
  assert.equal(v1, v2, '同一轮里顺序要稳定，不能每渲染一次就变');
  assert.equal(v1.answer, '乙');
  assert.equal(drillViewOf({ type: 'choice', q }).answer, '乙', '重做是新列表项，会重新生成一份');
});

test('练习：乱序后点选正确选项仍判对，原题一个字没改', () => {
  const q = { id: 'p2', type: 'choice', text: '题干', options: ['甲', '乙', '丙', '丁'], answer: '乙' };
  const cur = { type: 'choice', q };
  const view = drillViewOf(cur);
  const letter = 'ABCDEF'[view.options.map(normOptionText).indexOf('乙')];
  const pickedIdx = 'ABCDEF'.indexOf(letter);
  const correctIdx = view.options.map(normOptionText).indexOf(normOptionText(view.answer));
  assert.equal(pickedIdx, correctIdx);
  assert.equal(q.answer, '乙');
  assert.deepEqual(q.options, ['甲', '乙', '丙', '丁']);
});

test('练习：题组和判断题不打乱，填空原样返回', () => {
  const group = { type: 'choice', options: ['甲', '乙'], answer: '甲', subs: [{ text: '小题' }] };
  assert.equal(drillViewOf({ q: group }), group);
  const judge = { type: 'choice', judge: true, options: ['正确', '错误'], answer: '正确' };
  assert.equal(drillViewOf({ q: judge }), judge);
  const fill = { type: 'fill_blank', answer: '答案' };
  assert.equal(drillViewOf({ q: fill }), fill);
});

console.log('\n[21] 随机卷打印版');

function printItems() {
  return [
    { type: 'choice', q: { id: 'x1', type: 'choice', text: '题干一', options: ['甲', '乙', '丙'], answer: 'A' }, view: null, kpId: 'k1' },
    { type: 'fill_blank', q: { id: 'x2', type: 'fill_blank', text: '填空题干', answer: '标准答案' }, view: null, kpId: 'k1' },
    { type: 'short_answer', q: { id: 'x3', type: 'short_answer', text: '简答题干', answer: '要点一；要点二' }, view: null, kpId: 'k1' }
  ];
}

test('打印空白卷：有题干、选项与作答线，没有答案页', () => {
  const html = paperPrintHtml(printItems(), { title: '测试卷', kps: [], answers: false });
  assert.ok(html.includes('题干一') && html.includes('填空题干') && html.includes('简答题干'));
  assert.ok(html.includes('>A．</span>甲'), '选项字母要印出来');
  assert.ok(html.includes('（简答题）'));
  assert.ok(html.includes('pq-lines'), '简答题要留作答横线');
  assert.ok(!html.includes('参考答案与解析'), '空白卷不能带答案页');
  assert.ok(!html.includes('标准答案') && !html.includes('要点一'), '空白卷不能漏出答案');
  assert.ok(html.includes('共 3 题 · 满分 8 分'), '总分按题型默认分相加（1+2+5）');
});

test('打印答案版：答案内嵌在每道题下，不再文末集中', () => {
  const html = paperPrintHtml(printItems(), { title: '测试卷', kps: [], answers: true });
  assert.ok(!html.includes('pq-answers'), '不再有文末集中答案页');
  assert.ok(!html.includes('参考答案与解析'), '不再另起答案页标题');
  assert.ok(html.includes('pq-inline-ans'), '每题下要有参考答案块');
  assert.ok(html.includes('pq-mark'), '正确选项题内标记 ✓');
  assert.ok(html.includes('pq-opt-correct'), '正确选项高亮');
  // 第一题的答案要跟在第一题后面、第二题前面
  const i1 = html.indexOf('题干一');
  const i2 = html.indexOf('填空题干');
  const i3 = html.indexOf('简答题干');
  const a1 = html.indexOf('参考答案：');
  assert.ok(i1 >= 0 && i2 > i1 && i3 > i2);
  assert.ok(a1 > i1 && a1 < i2, '答案要内嵌在对应题目下方');
  assert.ok(html.includes('<b>参考答案：</b>A．甲'), '单选答案落到题干下');
  assert.ok(html.includes('<span class="pq-fill-ans">标准答案</span>'), '填空题把答案填进空里');
  assert.ok(html.includes('<b>参考答案：</b><span class="pq-pre">标准答案</span>'), '填空题下仍附答案行');
  assert.ok(html.includes('要点一；要点二'));
  assert.ok(!html.includes('<div class="pq-lines">'), '答案版不再留作答横线');
});

test('打印答案版：题组类共用选项与多选也内嵌答案', () => {
  const multi = { id: 'm1', type: 'choice', multi: true, text: '多选题干', options: ['甲', '乙', '丙'], answer: 'AC' };
  const shared = { id: 'g1', type: 'choice', text: '共用选项题', options: ['甲', '乙'], answer: 'A', subs: [{ text: '小题1', answer: 'A' }, { text: '小题2', answer: 'B' }] };
  const html = paperPrintHtml([
    { type: 'choice', q: multi, view: null, kpId: 'k' },
    { type: 'choice', q: shared, view: null, kpId: 'k' }
  ], { answers: true });
  assert.ok(html.includes('pq-opt-correct'), '多选题正确选项要标记');
  assert.ok(html.includes('pq-mark'), '正确选项带勾');
  assert.ok(html.includes('<b>参考答案：</b>A．甲　C．丙'), '多选题答案完整');
  assert.ok(html.includes('(1)A．甲；(2)B．乙'), '共用选项题保留整组答案并带选项原文');
  assert.equal(html.split('<div class="pq-inline-ans">').length - 1, 2, '两道题各自内嵌答案');
});

test('打印按乱序后的卷面走：选项顺序与答案字母和屏幕上一致', () => {
  const q = { id: 's1', type: 'choice', text: '乱序题', options: ['甲', '乙', '丙', '丁'], answer: '乙' };
  const view = { id: 's1', type: 'choice', text: '乱序题', options: ['丙', '甲', '丁', '乙'], answer: '乙' };
  const html = paperPrintHtml([{ type: 'choice', q, view, kpId: 'k' }], { answers: true });
  const order = view.options.map(o => html.indexOf('</span>' + o + (o === '乙' ? '<span class="pq-mark">✓</span>' : '') + '</div>'));
  assert.ok(order.every(i => i > 0));
  assert.ok(order[0] < order[1] && order[1] < order[2] && order[2] < order[3], '选项要按卷面顺序排');
  assert.ok(html.includes('<b>参考答案：</b>D．乙'), '答案字母要落在乱序后的位置上');
});

test('打印时题干里的 HTML 被转义', () => {
  const html = paperPrintHtml([{ type: 'choice', q: { id: 'e1', type: 'choice', text: '<b>粗体</b>', options: ['甲', '乙'], answer: '甲' }, view: null, kpId: 'k' }], {});
  assert.ok(html.includes('&lt;b&gt;粗体&lt;/b&gt;'));
  assert.ok(!html.includes('<b>粗体</b>'));
});

console.log('\n[22] 给 AI Agent 的出题提示词');

test('提示词带上 SKILL.md/AGENTS.md 地址、先清单后出题与不编答案红线', () => {
  const t = agentPromptText();
  assert.ok(t.includes('https://raw.githubusercontent.com/liang2173/ai-quiz-app/master/SKILL.md'));
  assert.ok(t.includes('https://raw.githubusercontent.com/liang2173/ai-quiz-app/master/AGENTS.md'));
  assert.ok(t.includes('https://liang2173.github.io/ai-quiz-app/'));
  assert.ok(t.includes('考点清单'));
  assert.ok(t.includes('绝不编答案'));
  assert.ok(t.includes('导入题库 JSON'));
  assert.ok(t.includes('待核对'));
  assert.ok(t.trim().endsWith('我的资料如下：'));
});

console.log('\n[23] 导入文本的有效字数口径');

test('有效字数不计空白和 docx 加粗标记，标点与英文字母照算', () => {
  assert.equal(countEffectiveChars('字字 字\n\n**重点**，MODIS！'), '字字字重点，MODIS！'.length);
  assert.equal(countEffectiveChars('  \n\t\u3000  '), 0);
  assert.equal(countEffectiveChars(null), 0);
});

console.log('\n[24] 两阶段生成：先拆知识点清单，再逐条出题');

test('拆分结果：兼容对象/数组、去掉空条、保留顺序、title 和 tags', () => {
  const a = parseSplitResult({ knowledge_points: [
    { title: '第一条主题', content: '第一条原文', tags: ['概念'] },
    { content: '  ' },
    '第二条原文',
    { text: '第三条原文', tags: '不是数组' }
  ] });
  assert.equal(a.length, 3);
  assert.deepEqual(Array.from(a, x => x.content), ['第一条原文', '第二条原文', '第三条原文']);
  assert.equal(a[0].title, '第一条主题');
  assert.equal(a[1].title, '');
  assert.deepEqual(Array.from(a[0].tags), ['概念']);
  assert.deepEqual(Array.from(a[2].tags), []);
  assert.equal(parseSplitResult([{ content: '数组里的知识点' }])[0].content, '数组里的知识点');
  assert.equal(parseSplitResult({}).length, 0);
});

test('逐条出题提示词明确只处理一条，带上知识点主题与同门主题', () => {
  const p = buildKPQuestionsPrompt('狭义遥感的概念原文');
  assert.ok(p.includes('只放这一条'));
  assert.ok(p.includes('不要拆分也不要合并'));
  assert.ok(p.includes('狭义遥感的概念原文'));
  const p2 = buildKPQuestionsPrompt('原文', '知识点主题');
  assert.ok(p2.includes('知识点主题：知识点主题'));
  const p3 = buildKPQuestionsPrompt('原文', 'A 主题', ['A 主题', 'B 主题', 'C 主题']);
  assert.ok(p3.includes('本资料的其他知识点主题'));
  assert.ok(p3.includes('B 主题'));
  assert.ok(!p3.includes('A 主题；'), '自身主题不进干扰项清单');
});

test('出题提示词按要素数定题量、解析只给一句话，不再保留未使用的结构判断规则', () => {
  const sp = vm.runInContext('SYSTEM_PROMPT', ctx);
  assert.ok(sp.includes('按要素数，不按字数'));
  assert.ok(sp.includes('单条最多 6 题'));
  assert.ok(sp.includes('不凑数'));
  assert.ok(sp.includes('跨学科'));
  assert.ok(sp.includes('不逐项排除'));
  assert.ok(sp.includes('其他知识点主题'));
  assert.ok(sp.includes('长段落或表格中切出的一段'));
  assert.ok(!sp.includes('知识点边界识别'), '阶段一结构规则只服务整块出题，已不再使用');
  assert.ok(!sp.includes('多概念知识点处理'));
  assert.ok(sp.length < 2200, '提示词应比原版（3680 字）明显更短');
});

test('模型多拆了几条时合并回一条，content 以程序传入原文为准', () => {
  const a = { content: '模型改写一', tags: [], questions: { choice: [{ id: 1 }], fill_blank: [], short_answer: [] } };
  const b = { content: '模型改写二', tags: ['标签'], questions: { choice: [{ id: 2 }], fill_blank: [{ id: 3 }], short_answer: [] } };
  const m = mergeKPsToOne([a, b], '程序传入的原文', ['原文标签']);
  assert.equal(m.content, '程序传入的原文');
  assert.deepEqual(Array.from(m.tags), ['原文标签']);
  assert.equal(m.questions.choice.length, 2);
  assert.equal(m.questions.fill_blank.length, 1);
  assert.equal(mergeKPsToOne([], '原文', []), null);
});

test('拆分提示词要求先板块后归组，按主题自洽性而非编号拆分，且不写死任何具体学科例子', () => {
  const sp = vm.runInContext('SPLIT_SYSTEM_PROMPT', ctx);
  assert.ok(sp.includes('不是知识点'));
  assert.ok(sp.includes('页码'));
  assert.ok(sp.includes('图注'));
  assert.ok(sp.includes('记忆要点'));
  assert.ok(sp.includes('比较重要'));
  assert.ok(sp.includes('先板块，再知识点'));
  assert.ok(sp.includes('整体阅读、划分板块'));
  assert.ok(sp.includes('板块内判断归属'));
  assert.ok(sp.includes('归组的自洽检验'));
  assert.ok(sp.includes('编号、标点、句子数量都不是拆分依据'));
  assert.ok(sp.includes('知识点主题'));
  assert.ok(sp.includes('带上所属小标题'));
  assert.ok(sp.includes('不漏板块'));
  assert.ok(sp.includes('逐字找到'));
  assert.ok(!sp.includes('遥感探测的特点'));
});

console.log('\n[24b] 长段落按编号拆分与原文还原');

test('分句编号器：枚举词/冒号处切开，覆盖原文逐字一致，单段不超过 120 字', () => {
  const segText = '地区层面：第一，资源分布与经济发展差异造成稀缺。资源地理分布不平衡；经济发展阶段不同，发达国家依赖掠夺，发展中国家依赖初级产品出口。人均资源消耗差别很大。第二，地缘政治造成资源稀缺。大国争夺战略资源加剧紧张；全球化下供应链联系紧密但冲突冲击不断。第三，贫困造成资源稀缺。贫困地区支付能力不足，资源开发缺乏有效需求；资源产品附加值低，收益外流。第四，环境退化造成资源稀缺。自然要素退化使更新能力下降；污染和生态破坏削弱更新能力。';
  const segs = splitTextSegments(segText);
  assert.equal(segs.map(s => s.text).join(''), segText);
  assert.ok(segs.every(s => s.text.length > 0 && s.text.length <= 120));
  assert.equal(segs[0].text, '地区层面：');
  assert.equal(segs[1].text, '第一，资源分布与经济发展差异造成稀缺。');
  assert.ok(segs.some(s => s.text.startsWith('第二，')));
  assert.ok(segs.some(s => s.text.startsWith('第三，')));
  assert.ok(segs.some(s => s.text.startsWith('第四，')));
  assert.equal(formatSegmentsForPrompt(segs).split('\n')[0], '[S1] 地区层面：');
  const longSegs = splitTextSegments('甲'.repeat(330) + '。');
  assert.equal(longSegs.map(s => s.text).join(''), '甲'.repeat(330) + '。');
  assert.ok(longSegs.every(s => s.text.length <= 120));
  const tableSegs = splitTextSegments('自然资源 | 人类获取的天然生成物。也包括人类活动结果。');
  assert.equal(tableSegs.length, 1);
  assert.equal(tableSegs[0].text, '自然资源 | 人类获取的天然生成物。也包括人类活动结果。');
});

test('按编号分组：只按原文切片还原、主题与知识点字段、覆盖率校验通过', () => {
  const segText = '地区层面：第一，资源分布与经济发展差异造成稀缺。资源地理分布不平衡；经济发展阶段不同，发达国家依赖掠夺，发展中国家依赖初级产品出口。人均资源消耗差别很大。第二，地缘政治造成资源稀缺。大国争夺战略资源加剧紧张；全球化下供应链联系紧密但冲突冲击不断。第三，贫困造成资源稀缺。贫困地区支付能力不足，资源开发缺乏有效需求；资源产品附加值低，收益外流。第四，环境退化造成资源稀缺。自然要素退化使更新能力下降；污染和生态破坏削弱更新能力。';
  const segs = splitTextSegments(segText);
  const idx = prefix => segs.findIndex(s => s.text.startsWith(prefix));
  const groups = [
    [idx('第一，'), idx('第二，')],
    [idx('第二，'), idx('第三，')],
    [idx('第三，'), idx('第四，')],
    [idx('第四，'), segs.length]
  ];
  const raw = {
    topics: [{
      title: '地区层面资源稀缺的原因',
      lead_segments: [segs[0].id],
      knowledge_points: groups.map(([a, b], i) => ({
        title: ['资源分布与经济发展差异', '地缘政治', '贫困', '环境退化'][i],
        segments: segs.slice(a, b).map(s => s.id),
        standalone_question: '这是第 ' + (i + 1) + ' 条独立问题？',
        tags: i === 0 ? ['重点'] : []
      }))
    }],
    skip: []
  };
  const res = parseSegmentSplitResult(raw, segs, segText);
  assert.equal(res.ok, true, res.errors.join('；'));
  assert.equal(res.errors.length, 0);
  assert.equal(res.items.length, 4);
  assert.equal(res.topics.length, 1);
  assert.equal(res.topics[0].title, '地区层面资源稀缺的原因');
  assert.equal(res.items[0].topic, '地区层面资源稀缺的原因');
  assert.equal(res.items[0].topicLead, '地区层面：');
  assert.equal(res.items[0].title, '资源分布与经济发展差异');
  assert.equal(res.items[0].standaloneQuestion, '这是第 1 条独立问题？');
  assert.deepEqual(Array.from(res.items[0].tags), ['重点']);
  groups.forEach(([a, b], i) => {
    const first = segs[a], last = segs[b - 1];
    const expected = segText.slice(first.start, last.end).trim();
    assert.equal(res.items[i].content, expected);
    assert.deepEqual(Array.from(res.items[i].segmentIds), Array.from(segs.slice(a, b).map(s => s.id)));
  });
  assert.ok(res.items[0].content.startsWith('第一，'));
  assert.ok(res.items[0].content.includes('人均资源消耗差别很大。'));
  assert.ok(!res.items[0].content.includes('第二，'));
  assert.equal(res.topics[0].leadText + res.items.map(k => k.content).join(''), segText);
});

test('按编号分组的校验负例：漏句、跳号、重复引用、未知编号、乱序、过长都会被拦下', () => {
  const segText = '地区层面：第一，资源分布与经济发展差异造成稀缺。资源地理分布不平衡；经济发展阶段不同，发达国家依赖掠夺，发展中国家依赖初级产品出口。人均资源消耗差别很大。第二，地缘政治造成资源稀缺。大国争夺战略资源加剧紧张；全球化下供应链联系紧密但冲突冲击不断。第三，贫困造成资源稀缺。贫困地区支付能力不足，资源开发缺乏有效需求；资源产品附加值低，收益外流。第四，环境退化造成资源稀缺。自然要素退化使更新能力下降；污染和生态破坏削弱更新能力。';
  const segs = splitTextSegments(segText);
  const idx = prefix => segs.findIndex(s => s.text.startsWith(prefix));
  const makeRaw = () => ({
    topics: [{
      title: '主题',
      lead_segments: [segs[0].id],
      knowledge_points: [
        { title: 'A', segments: segs.slice(idx('第一，'), idx('第二，')).map(s => s.id) },
        { title: 'B', segments: segs.slice(idx('第二，'), idx('第三，')).map(s => s.id) },
        { title: 'C', segments: segs.slice(idx('第三，'), idx('第四，')).map(s => s.id) },
        { title: 'D', segments: segs.slice(idx('第四，')).map(s => s.id) }
      ]
    }]
  });
  let raw = makeRaw();
  const lastId = raw.topics[0].knowledge_points[3].segments.pop();
  let r = parseSegmentSplitResult(raw, segs, segText);
  assert.equal(r.ok, false);
  assert.ok(r.errors.join('；').includes('漏掉编号 ' + lastId));

  raw = makeRaw();
  const first = raw.topics[0].knowledge_points[0].segments;
  first.splice(1, 1);
  r = parseSegmentSplitResult(raw, segs, segText);
  assert.equal(r.ok, false);
  assert.ok(r.errors.join('；').includes('跳号'));

  raw = makeRaw();
  raw.topics[0].knowledge_points[0].segments.push(segs[0].id);
  r = parseSegmentSplitResult(raw, segs, segText);
  assert.equal(r.ok, false);
  assert.ok(r.errors.join('；').includes('重复引用'));

  raw = makeRaw();
  raw.topics[0].knowledge_points[0].segments[0] = 'S999';
  r = parseSegmentSplitResult(raw, segs, segText);
  assert.equal(r.ok, false);
  assert.ok(r.errors.join('；').includes('未知编号'));

  raw = makeRaw();
  raw.topics[0].knowledge_points[0].segments.reverse();
  r = parseSegmentSplitResult(raw, segs, segText);
  assert.equal(r.ok, false);
  assert.ok(r.errors.join('；').includes('未按原文顺序'));

  raw = makeRaw();
  const swapped = raw.topics[0].knowledge_points;
  [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
  r = parseSegmentSplitResult(raw, segs, segText);
  assert.equal(r.ok, false);
  assert.ok(r.errors.join('；').includes('位置早于上一条知识点'));

  const longSrc = '甲'.repeat(330) + '。';
  const longSegs = splitTextSegments(longSrc);
  r = parseSegmentSplitResult({
    topics: [{ title: '长段', knowledge_points: [{ title: '太长', segments: longSegs.map(s => s.id) }] }]
  }, longSegs, longSrc);
  assert.equal(r.ok, false);
  assert.ok(r.errors.join('；').includes('内容过长'));
});

test('结构标题未在模型输出中列出时由程序安全跳过；正文句子不会自动跳过', () => {
  const headSrc = '# 第一章 测试\n这段正文有足够多的字可供出题。';
  const headSegs = splitTextSegments(headSrc);
  const bodySeg = headSegs.find(s => s.text.includes('足够多'));
  const r = parseSegmentSplitResult({
    topics: [{ title: '测试', knowledge_points: [{ title: '正文', segments: [bodySeg.id] }] }]
  }, headSegs, headSrc);
  assert.equal(r.ok, true, r.errors.join('；'));
  assert.equal(r.stats.autoSkipped, 1);
  assert.equal(isAutoSkipSegmentText('# 标题'), true);
  assert.equal(isAutoSkipSegmentText('第一章 绪论'), true);
  assert.equal(isAutoSkipSegmentText('（一）概念'), true);
  assert.equal(isAutoSkipSegmentText('第一，资源分布不平衡。'), false);
  assert.equal(isAutoSkipSegmentText('（1）需要出题的定义内容。'), false);
});

test('分句编号提示词只让模型引用编号，并统一覆盖表格、长段落、并列清单三类排版', () => {
  const sp = vm.runInContext('SEGMENT_SPLIT_SYSTEM_PROMPT', ctx);
  for (const kw of ['只能引用', '不能编造编号', '连续', 'skip', 'standalone_question', 'topics', 'lead_segments', '所有编号都要被覆盖',
    '表格行', '表头', '无编号长段落', '并列项', '独立成问', '共享引导句', '320 字是上限不是目标']) {
    assert.ok(sp.includes(kw), '拆分提示词缺少：' + kw);
  }
  assert.ok(!sp.includes('遥感'));
  assert.ok(!sp.includes('自然资源学'), '提示词不应写死任何具体课程案例');
});

test('DOCX 表格行用 | 分隔单元格，保留表头与列归属，过滤空行', () => {
  assert.equal(formatDocxTableRow([' 概念 ', '定义\n说明', '']), '概念 | 定义 说明');
  assert.equal(formatDocxTableRow(['悲观派', '乐观派']), '悲观派 | 乐观派');
  assert.equal(formatDocxTableRow(['', '  ']), '');
  assert.equal(formatDocxTableRow(null), '');
});

test('30000 上限按有效字数：3万字正文夹带换行/空白/加粗标记仍通过', () => {
  const body = '国'.repeat(30000);
  const decorated = body.match(/.{1,100}/g).map(s => '**' + s + '**').join('\n\n  ') + '  \n';
  assert.ok(decorated.length > 30000, '原始长度应已超过 30000');
  assert.equal(countEffectiveChars(decorated), 30000);
  assert.equal(countEffectiveChars(decorated + '字'), 30001);
});

console.log('\n[25] 安全转义与等级兜底');

test('escapeHtml 连引号一起转义，jsStr 生成可安全塞进 onclick 的字符串参数', () => {
  assert.equal(escapeHtml('<b a="x" b=\'y\'>&</b>'), '&lt;b a=&quot;x&quot; b=&#39;y&#39;&gt;&amp;&lt;/b&gt;');
  assert.equal(jsStr("a'b\"c"), '&quot;a&#39;b\\&quot;c&quot;');
  assert.equal(jsStr('</button><img src=x onerror=alert(1)>'), '&quot;&lt;/button&gt;&lt;img src=x onerror=alert(1)&gt;&quot;');
});

test('图片 data URL 只接受常见位图 base64，伪造属性与 SVG 被拒绝', () => {
  assert.equal(safeImageDataUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  assert.equal(safeImageDataUrl('data:image/jpeg;base64,AAAA'), 'data:image/jpeg;base64,AAAA');
  assert.equal(safeImageDataUrl('data:image/svg+xml,<svg onload=alert(1)>'), '');
  assert.equal(safeImageDataUrl('data:image/png;base64,AAAA" onerror="x'), '');
});

test('当前等级没有题时回到实际存在的第一级，不直接判掌握', () => {
  const kp = {
    currentLevel: 'choice',
    questions: {
      choice: [],
      fill_blank: [{ text: '填空', answer: '甲', needsAnswer: false }],
      short_answer: []
    }
  };
  assert.equal(normalizeCurrentLevel(kp), true);
  assert.equal(kp.currentLevel, 'fill_blank');
  const mastered = { currentLevel: 'mastered', questions: { choice: [], fill_blank: [], short_answer: [] } };
  assert.equal(normalizeCurrentLevel(mastered), false);
  assert.equal(mastered.currentLevel, 'mastered');
});

test('简答答错只退到实际存在的上一级，没有选择题就不会退回 choice', () => {
  const q = { text: '题', answer: '答', needsAnswer: false };
  const all = { questions: { choice: [q], fill_blank: [q], short_answer: [q] } };
  assert.equal(previousLevelOf(all, 'short_answer'), 'fill_blank');
  const noChoice = { questions: { choice: [], fill_blank: [q], short_answer: [q] } };
  assert.equal(previousLevelOf(noChoice, 'short_answer'), 'fill_blank');
  const onlyShort = { questions: { choice: [], fill_blank: [], short_answer: [q] } };
  assert.equal(previousLevelOf(onlyShort, 'short_answer'), null);
});

test('到期复习失败处理不依赖当前题型，间隔减半并清掉复习标记', () => {
  const kp = { _reviewDue: true, _reviewMode: true, reviewInterval: 8, reviewEase: 1.8 };
  assert.equal(failReviewDue(kp, { reviewIntervalDays: 2 }), true);
  assert.equal(kp.reviewInterval, 4);
  assert.ok(Math.abs(kp.reviewEase - 1.6) < 1e-9);
  assert.equal(kp._reviewDue, false);
  assert.equal(kp._reviewMode, false);
  const normal = { _reviewDue: false, reviewInterval: 8, reviewEase: 1.8 };
  assert.equal(failReviewDue(normal, { reviewIntervalDays: 2 }), false);
  assert.equal(normal.reviewInterval, 8);
});

test('选项不是数组时被质检拦下，不会抛异常中断整份导入', () => {
  const r = normalizeQuestionItem({ type: '单选', body: ['题干'], options: '坏数据', answer: 'A' }, 0);
  assert.equal(r.ok, false);
  assert.match(r.reason, /没有选项/);
});

test('抽题去重按题目对象，重复 id 的两道不同题不会被吞掉', () => {
  const q1 = { id: 'dup', type: 'choice', options: ['甲', '乙'], answer: '甲' };
  const q2 = { id: 'dup', type: 'choice', options: ['丙', '丁'], answer: '丙' };
  const items = paperPick([
    { kpId: 'k', type: 'choice', q: q1 },
    { kpId: 'k', type: 'choice', q: q2 }
  ], { count: 2, weight: 'flat' }, () => 0.5);
  assert.equal(items.length, 2);
});

test('跨天后今日计数归零，累计正确率字段不动', () => {
  const p = { stats: { today: '旧日期', count: 5, correct: 3, attempts: 4 } };
  ensureToday(p);
  assert.equal(p.stats.today, todayKey());
  assert.equal(p.stats.count, 0);
  assert.equal(p.stats.correct, 3);
  assert.equal(p.stats.attempts, 4);
});

test('旧版完整备份覆盖恢复时不会清空本机图片库', () => {
  ctx.imageBank = { old: { dataUrl: 'data:image/png;base64,AAAA', name: '旧图' } };
  const legacy = { type: 'full_backup', projects: [], activeProjectId: 'p1' };
  assert.equal(hasBackupImageMap(legacy), false);
  assert.equal(hasBackupImageMap({ ...legacy, images: null }), false);
  assert.equal(hasBackupImageMap({ ...legacy, images: [] }), false);
  assert.equal(loadImagesFrom(legacy.images, true), 0);
  assert.deepEqual(Object.keys(ctx.imageBank), ['old']);
});
test('带 images 字段的新版完整备份覆盖恢复按备份替换图片库（含空对象）', () => {
  ctx.imageBank = { old: { dataUrl: 'data:image/png;base64,AAAA', name: '旧图' } };
  assert.equal(hasBackupImageMap({ images: {} }), true);
  assert.equal(loadImagesFrom({}, true), 0);
  assert.deepEqual(Object.keys(ctx.imageBank), []);
  ctx.imageBank = { old: { dataUrl: 'data:image/png;base64,AAAA', name: '旧图' } };
  assert.equal(loadImagesFrom({ fresh: { dataUrl: 'data:image/png;base64,BBBB', name: '新图' } }, true), 1);
  assert.deepEqual(Object.keys(ctx.imageBank), ['fresh']);
});

test('题干开头的题型标注只在展示时剥离，材料等前缀保留', () => {
  assert.equal(stripQuestionTypePrefix('【单选题】城市规模的研究包括哪些内容'), '城市规模的研究包括哪些内容');
  assert.equal(stripQuestionTypePrefix('【多选题】 下列属于……的是'), '下列属于……的是');
  assert.equal(stripQuestionTypePrefix('（单项选择题，2分）下列属于……的是'), '下列属于……的是');
  assert.equal(stripQuestionTypePrefix('[判断题] 城市规模只包括人口规模'), '城市规模只包括人口规模');
  assert.equal(stripQuestionTypePrefix('【材料】某城市人口增长情况如下'), '【材料】某城市人口增长情况如下');
  assert.equal(stripQuestionTypePrefix('普通的题干'), '普通的题干');
});
test('单选题和单选题型口径统一，不再显示成“选择题”', () => {
  assert.equal(questionTypeLabel('choice', { options: ['甲', '乙'], answer: '甲' }), '单选题');
  assert.equal(questionTypeLabel('choice', { judge: true, options: ['正确', '错误'], answer: '正确' }), '判断题');
});

console.log('\n[26] 顶栏进度区只在刷题页显示');
test('顶栏进度：非刷题页隐藏、分母为 0 隐藏、单批次不重复、多批次给总进度', () => {
  const mkKp = (id, level, batch, extra) => Object.assign({ id, currentLevel: level, batch: batch || 1, hidden: false, drill: false, questions: { choice: [{ id: id + 'q', text: '题', options: ['甲', '乙'], answer: '甲' }], fill_blank: [], short_answer: [] } }, extra || {});
  const p = { activeBatch: 1, lastActiveAt: undefined, kps: [mkKp('a', 'mastered'), mkKp('b', 'choice')] };
  // 刷题页 + 有知识点：显示，单批次只有进度条一个 x/y，不再重复「总进度」
  const m1 = topBarProgressModel(p, 'study');
  assert.equal(m1.show, true);
  assert.equal(m1.text, '1/2');
  assert.equal(m1.fillPct, 50);
  assert.equal(m1.subText, '');
  // 练习 / 题库 / 设置页：隐藏
  assert.equal(topBarProgressModel(p, 'drill').show, false);
  assert.equal(topBarProgressModel(p, 'bank').show, false);
  assert.equal(topBarProgressModel(p, 'settings').show, false);
  // 只有练习组的项目：分母为 0，刷题页也不显示 0/0
  const pDrill = { activeBatch: 1, kps: [mkKp('d1', 'choice', 1, { drill: true })] };
  assert.equal(topBarProgressModel(pDrill, 'study').show, false);
  // 只有待补答案挂起的知识点：同样隐藏
  const pPending = { activeBatch: 1, kps: [{ id: 'x', currentLevel: 'choice', hidden: false, drill: false, questions: { choice: [], fill_blank: [], short_answer: [] } }] };
  assert.equal(topBarProgressModel(pPending, 'study').show, false);
  // 练习组、隐藏的不进分子分母
  const pMix = { activeBatch: 1, kps: [mkKp('a', 'mastered'), mkKp('b', 'choice'), mkKp('d1', 'mastered', 1, { drill: true }), mkKp('h1', 'mastered', 1, { hidden: true })] };
  const m2 = topBarProgressModel(pMix, 'study');
  assert.equal(m2.text, '1/2');
  // 多批次：进度条是当前批次，下面补全项目总进度
  const pMulti = { activeBatch: 1, kps: [mkKp('a', 'mastered', 1), mkKp('b', 'mastered', 2), mkKp('c', 'choice', 2)] };
  const m3 = topBarProgressModel(pMulti, 'study');
  assert.equal(m3.show, true);
  assert.equal(m3.text, '第1/2批 1/1');
  assert.equal(m3.subText, '总进度 2/3');
  // 多批次带上次日期
  pMulti.lastActiveAt = new Date(2026, 11, 23, 10, 0, 0).getTime();
  assert.equal(topBarProgressModel(pMulti, 'study').subText, '总进度 2/3 · 上次 12月23日');
});

console.log('\n[27] 随机卷多草稿 + 退出暂停计时');
test('随机卷草稿：旧版单份 paperDraft 自动搬进列表，重复调用不重复搬', () => {
  const p = { paperDraft: { id: 'old1', items: [{ qid: 'q1' }], title: '旧草稿', updatedAt: 100 } };
  const list = paperDraftsOf(p);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'old1');
  assert.equal(p.paperDraft, undefined);
  assert.equal(paperDraftsOf(p).length, 1);
  assert.equal(paperDraftsOf(p)[0].id, 'old1');
  // 空 items 的旧草稿直接丢弃
  const p2 = { paperDraft: { id: 'empty', items: [] } };
  assert.equal(paperDraftsOf(p2).length, 0);
  assert.equal(p2.paperDraft, undefined);
});
test('卷面用时只累计在卷面上的时间：退出暂停，恢复续加，交卷只用累计值', () => {
  const st = { startedAt: 1000, elapsedMs: 5000, submitted: false };
  assert.equal(examElapsedMs(st, 4000), 8000);    // 累计 5s + 本段 3s
  st.submitted = true;
  assert.equal(examElapsedMs(st, 99999), 5000);   // 交卷后不再加
  assert.equal(examElapsedMs(null), 0);
  // 草稿保存累计用时；恢复时把起点更新到此刻，离开的那段时间不算
  const d = paperDraftFromState({
    paper: { id: 'p1', at: 100, title: '测试卷', cfg: { title: '测试卷' } },
    list: [{ q: { id: 'q1' }, kpId: 'k1', type: 'choice', view: { _optOrder: [1, 0] } }],
    idx: 0, answers: { q1: { picked: ['B'] } }, limitMs: 1800000, elapsedMs: 60000, startedAt: 1000, submitted: false
  }, 4000);
  assert.equal(d.elapsedMs, 63000);
  assert.equal(d.updatedAt, 4000);
  assert.equal(d.id, 'p1');
  assert.deepEqual(d.items[0].optOrder, [1, 0]);
  assert.equal(d.answers.q1.picked[0], 'B');
});
test('放弃草稿按 id 只删对应那一份，其余草稿保留', () => {
  const p = { paperDrafts: [{ id: 'a', items: [{ qid: 'q1' }] }, { id: 'b', items: [{ qid: 'q2' }] }] };
  assert.equal(paperRemoveDraft(p, 'a'), true);
  assert.equal(paperDraftsOf(p).length, 1);
  assert.equal(p.paperDrafts[0].id, 'b');
  assert.equal(paperRemoveDraft(p, 'nope'), false);
  assert.equal(p.paperDrafts.length, 1);
});
test('草稿用时文案：不限时给已用时，限时再给剩余', () => {
  assert.equal(paperDraftTimeText({ elapsedMs: 125000 }), '已用时 02:05');
  assert.equal(paperDraftTimeText({ elapsedMs: 125000, limitMs: 1800000 }), '已用时 02:05 · 剩余 27:55');
  assert.equal(paperDraftTimeText({ elapsedMs: 5000, limitMs: 3000 }), '已用时 00:05 · 剩余 00:00');
});

console.log('\n[28] 练习组收藏夹 + 收藏夹作为组卷范围');
test('收藏夹：默认名、重名自动加后缀、改名、删夹', () => {
  const p = {};
  const a = favCreateFolder(p, '');
  assert.equal(a.name, '我的收藏');
  const b = favCreateFolder(p, '人名');
  const c = favCreateFolder(p, '人名');
  assert.equal(c.name, '人名 (2)');
  assert.equal(favRenameFolder(p, b.id, '人名'), true);
  assert.equal(favFolders(p).find(x => x.id === b.id).name, '人名');
  assert.equal(favRenameFolder(p, c.id, '人名'), true);
  assert.equal(favFolders(p).find(x => x.id === c.id).name, '人名 (2)');
  assert.equal(favRemoveFolder(p, a.id), true);
  assert.equal(favFolders(p).length, 2);
});
test('收藏夹：一题多夹、同夹去重、移出、统计口径与练习组一致', () => {
  const kp = { id: 'g1', drill: true, content: '规划史', questions: {
    choice: [
      { id: 'q1', text: '题1', options: ['甲', '乙'], answer: '甲', tries: 2, lastWrong: false, lastPartial: false },
      { id: 'q2', text: '题2', options: ['甲', '乙'], answer: '甲', tries: 0 }
    ], fill_blank: [], short_answer: [] } };
  const p = { kps: [kp] };
  const f1 = favCreateFolder(p, '人名');
  const f2 = favCreateFolder(p, '重点');
  assert.equal(favSetItem(p, f1.id, 'g1', 'q1', true), true);
  assert.equal(favSetItem(p, f1.id, 'g1', 'q1', true), false);
  assert.equal(favSetItem(p, f1.id, 'g1', 'q2', true), true);
  assert.equal(favSetItem(p, f2.id, 'g1', 'q1', true), true);
  assert.equal(favIsQuestion(p, 'g1', 'q1'), true);
  assert.equal(favQuestionFolders(p, 'g1', 'q1').length, 2);
  assert.equal(favSetItem(p, f1.id, 'g1', 'q1', false), true);
  assert.equal(favHasItem(f1, 'g1', 'q1'), false);
  const s2 = favFolderStats(p, f2);
  assert.equal(s2.total, 1); assert.equal(s2.seen, 1); assert.equal(s2.mastered, 1);
  assert.equal(favFolderProgressText(p, f2), '已作答 1/1（完成首轮） · 已掌握 1/1（全对达标）');
});
test('收藏夹：找不到的题自动跳过、删组清引用', () => {
  const p = { kps: [{ id: 'g1', content: '组', questions: { choice: [{ id: 'q1', text: '题', options: ['甲', '乙'], answer: '甲' }], fill_blank: [], short_answer: [] } }],
    favoriteFolders: [{ id: 'f1', name: '人名', items: [{ kpId: 'g1', qId: 'q1' }, { kpId: 'gone', qId: 'qx' }, { kpId: 'g1', qId: 'q-gone' }, { kpId: 'g1', qId: 'q1' }] }] };
  const f = p.favoriteFolders[0];
  const items = favResolveItems(p, f);
  assert.equal(items.length, 1);
  assert.equal(items[0].q.id, 'q1');
  assert.equal(favFolderStats(p, f).total, 1);
  assert.equal(favRemoveKpRefs(p, 'g1'), 3);
  assert.equal(f.items.length, 1);
  assert.equal(f.items[0].kpId, 'gone');
});
test('合并导入：收藏夹按夹名并入，题引用经映射接到新 id，不重复加', () => {
  const target = { kps: [{ id: 'T1', content: '组', questions: { choice: [{ id: 'tq1', text: '题1', options: ['甲', '乙'], answer: '甲' }], fill_blank: [], short_answer: [] } }] };
  const src = { favoriteFolders: [{ id: 'sf', name: '人名', items: [{ kpId: 'S1', qId: 'sq1' }, { kpId: 'S1', qId: 'missing' }] }] };
  const refMap = { 'S1|sq1': { kpId: 'T1', qId: 'tq1' } };
  assert.equal(favMergeFromProject(target, src, refMap), 1);
  const f = favFolders(target).find(x => x.name === '人名');
  assert.ok(f);
  assert.equal(f.items.length, 1);
  assert.equal(f.items[0].kpId + '|' + f.items[0].qId, 'T1|tq1');
  assert.equal(favMergeFromProject(target, src, refMap), 0);
  assert.equal(f.items.length, 1);
});
test('组卷范围：收藏夹列为可选范围，和原练习组同时勾时按题去重', () => {
  const q1 = { id: 'q1', type: 'choice', options: ['甲', '乙'], answer: '甲', tries: 0 };
  const q2 = { id: 'q2', type: 'choice', options: ['甲', '乙'], answer: '甲', tries: 0 };
  const kp = { id: 'g1', drill: true, content: '组', questions: { choice: [q1, q2], fill_blank: [], short_answer: [] } };
  const p = { kps: [kp], favoriteFolders: [{ id: 'f1', name: '人名', items: [{ kpId: 'g1', qId: 'q1' }] }] };
  const scopes = paperScopesOf(p);
  assert.equal(scopes.length, 2);
  assert.equal(scopes[1].key, 'fav:f1');
  assert.equal(scopes[1].kind, 'fav');
  assert.equal(scopes[1].total, 1);
  const def = paperDefaultSel(scopes);
  assert.equal(def.has('g1'), true);
  assert.equal(def.has('fav:f1'), false);
  const favOnly = paperPoolOf(p, ['fav:f1']);
  assert.equal(favOnly.length, 1);
  assert.equal(favOnly[0].q.id, 'q1');
  assert.equal(favOnly[0].kpId, 'g1');
  const all = paperPoolOf(p, ['g1', 'fav:f1']);
  assert.equal(all.length, 2);
});
test('练习存档：收藏夹一轮跨组合并能恢复，旧练习组存档格式仍兼容', () => {
  const q1 = { id: 'q1', text: '题1', options: ['甲', '乙'], answer: '甲' };
  const q2 = { id: 'q2', text: '题2', options: ['甲', '乙'], answer: '甲' };
  const k1 = { id: 'g1', content: '组1', questions: { choice: [q1], fill_blank: [], short_answer: [] } };
  const k2 = { id: 'g2', content: '组2', questions: { choice: [q2], fill_blank: [], short_answer: [] } };
  const folder = { id: 'f1', name: '人名', items: [{ kpId: 'g1', qId: 'q1' }, { kpId: 'g2', qId: 'q2' }] };
  const list = [{ type: 'choice', q: q1, kpId: 'g1', orig: 0 }, { type: 'choice', q: q2, kpId: 'g2', orig: 1 }];
  const snap = drillSessionSnapshot({ folderId: 'f1', mode: 'seq', list, idx: 0, answered: true, covered: [0], wrongIds: [], partialIds: [], baseCount: 2, retries: 0 });
  assert.equal(snap.folderId, 'f1');
  assert.equal(snap.kpId, null);
  assert.equal(snap.ids[1].kpId, 'g2');
  assert.equal(drillFolderSnapMatches(snap, folder), true);
  assert.equal(drillFolderSnapMatches(snap, { id: 'f1', items: [{ kpId: 'g1', qId: 'q1' }] }), false);
  const pSame = { kps: [k1, k2], favoriteFolders: [folder] };
  assert.equal(drillFolderSnapMatches(snap, folder, pSame), true);
  // 夹里加了一道能练的新题：旧存档作废（反向也要比对）
  const q3 = { id: 'q3', text: '题3', options: ['甲', '乙'], answer: '甲' };
  const k1Plus = { id: 'g1', content: '组1', questions: { choice: [q1, q3], fill_blank: [], short_answer: [] } };
  const folderPlus = { id: 'f1', name: '人名', items: [{ kpId: 'g1', qId: 'q1' }, { kpId: 'g2', qId: 'q2' }, { kpId: 'g1', qId: 'q3' }] };
  assert.equal(drillFolderSnapMatches(snap, folderPlus, { kps: [k1Plus, k2], favoriteFolders: [folderPlus] }), false);
  // 夹里加的是一道待补答案的题：不参与练习，旧存档仍可用
  const k1Pend = { id: 'g1', content: '组1', questions: { choice: [q1, Object.assign({}, q3, { needsAnswer: true })], fill_blank: [], short_answer: [] } };
  assert.equal(drillFolderSnapMatches(snap, folderPlus, { kps: [k1Pend, k2], favoriteFolders: [folderPlus] }), true);
  // 旧存档里重做项的 kpId 可能是 null：按题 id 仍能对上夹内题并恢复出原组
  const legacy = Object.assign({}, snap, { ids: [snap.ids[0], snap.ids[1], { id: 'q1', kpId: null, type: 'choice', retry: true, orig: 0 }] });
  assert.equal(drillFolderSnapMatches(legacy, folder), true);
  const legacyBack = drillSessionRestore(legacy, null, [k1, k2]);
  assert.ok(legacyBack);
  assert.equal(legacyBack.list[2].kpId, 'g1');
  const back = drillSessionRestore(snap, null, [k1, k2]);
  assert.ok(back);
  assert.equal(back.folderId, 'f1');
  assert.equal(back.kpId, null);
  assert.equal(back.idx, 1);
  assert.equal(back.list[1].q.id, 'q2');
  assert.equal(back.list[1].kpId, 'g2');
  const gsnap = drillSessionSnapshot({ kpId: 'g1', mode: 'seq', list: [{ type: 'choice', q: q1, orig: 0 }], idx: 0, answered: false, wrongIds: [], partialIds: [], baseCount: 1, retries: 0 });
  assert.equal(gsnap.folderId, null);
  assert.equal(drillSessionRestore(gsnap, k1).kpId, 'g1');
});

console.log('\n[29] 统一答案展示、历史作答记录与练习组改名');

test('多选题答案：按当前卷面顺序排序，字母必须跟选项原文成对', () => {
  const q = { id: 'm1', type: 'choice', multi: true, text: '多选', options: ['电影院', '博物馆', '加油站', '职业技能学校', '残疾人康复中心'], answer: '博物馆；职业技能学校；残疾人康复中心' };
  const view = paperShuffleView(q, null, [4, 3, 2, 1, 0]);
  // 乱序后：A 残疾人康复中心 / B 职业技能学校 / C 加油站 / D 博物馆 / E 电影院
  assert.equal(choiceCorrectIndices(view).join(','), '0,1,3');
  assert.equal(examCorrectAnswerText(view), 'A．残疾人康复中心、B．职业技能学校、D．博物馆');
  // 用户选 A、C、D 时也按卷面顺序排列
  assert.equal(examAnswerText(view, { picked: ['D', 'A', 'C'] }), 'A．残疾人康复中心、C．加油站、D．博物馆');
  // 结果页选项列表必须完整出现，且标出正确答案和我的选择
  const html = reviewChoiceOptionsHtml(view, { picked: ['D', 'A', 'C'] });
  ['残疾人康复中心', '职业技能学校', '加油站', '博物馆', '电影院'].forEach(t => assert.ok(html.includes(t), '缺选项：' + t));
  assert.ok(html.includes('is-correct') && html.includes('is-picked'));
  assert.ok(html.includes('正确答案') && html.includes('我的选择'));
});

test('题目乱序后共用选项/完型答案也带选项原文', () => {
  const shared = { id: 'g1', type: 'choice', text: '共用选项', options: ['甲', '乙', '丙'], answer: 'A', subs: [{ text: '小题1', answer: 'A' }, { text: '小题2', answer: 'B' }] };
  assert.equal(examCorrectAnswerText(shared), '(1)A．甲；(2)B．乙');
  assert.equal(examAnswerText(shared, { shared: [1, -1] }), '(1)B．乙；(2) 没选');
  const cloze = { id: 'c1', type: 'choice', text: '完型', subs: [{ text: '第一空', options: ['子', '丑'], answer: 'A' }, { text: '第二空', options: ['寅', '卯'], answer: 'B' }] };
  assert.equal(examCorrectAnswerText(cloze), '(1)A．子；(2)B．卯');
});

test('历史作答：保存选项顺序、作答和得分，回看时能还原卷面', () => {
  const q = { id: 'q1', type: 'choice', text: '题干', options: ['甲', '乙', '丙'], answer: '甲', explanation: '解析' };
  const view = paperShuffleView(q, null, [2, 0, 1]); // 丙 / 甲 / 乙
  const row = attemptRowFromResultRow({
    q, view, kpId: 'k1', a: { picked: ['B'] },
    sc: { earned: 1, full: 1, tier: 'full', auto: true, note: '' }, selfTier: null
  });
  assert.deepEqual(row.optOrder, [2, 0, 1]);
  assert.deepEqual(row.a.picked, ['B']);
  const snaps = { q1: reviewQuestionSnapshot(q) };
  const attempt = {
    id: 'a1', at: 1000, seconds: 30, full: 1, score: 1, selfPending: 0,
    rows: [row, { qid: 'q2', kpId: 'k1', type: 'choice', optOrder: null, a: { picked: ['A'] }, sc: { earned: 0, full: 1, tier: 'wrong', auto: true, note: '' }, selfTier: 'wrong' }]
  };
  const rebuilt = attemptResFromStored(attempt, snaps, null);
  assert.equal(rebuilt.rows[0].view.options[1], '甲', '回看的选项顺序要和当时卷面一致');
  assert.equal(examAnswerText(rebuilt.rows[0].view, rebuilt.rows[0].a), 'B．甲');
  assert.equal(examCorrectAnswerText(rebuilt.rows[0].view), 'B．甲');
  assert.equal(attemptBadCount(attempt), 1);
  // 旧版记录（没有 rows）只补一条摘要，不能伪造逐题作答
  const legacy = paperAttemptsOf({ id: 'old', at: 123, seconds: 5, full: 10, score: 8, items: [{ qid: 'q1', tier: 'wrong' }] });
  assert.equal(legacy.length, 1);
  assert.equal(legacy[0].legacy, true);
  assert.equal(legacy[0].rows, null);
});

test('练习组显示名：自定义名优先，原 content 保持不动', () => {
  const kp = { id: 'g1', drill: true, content: '第一章（练习组）' };
  assert.equal(kpDisplayTitle(kp), '第一章（练习组）');
  kp.name = '人名';
  assert.equal(kpDisplayTitle(kp), '人名');
  assert.equal(kp.content, '第一章（练习组）');
});

console.log('\n[30] 删除类操作二次确认');

test('所有用户可触发的删除/清空/重置操作都带 confirm 守卫', () => {
  const guarded = [
    ['08-study.js', 'deleteProject'],
    ['09-bank.js', 'deleteKP'],
    ['09-bank.js', 'resetKP'],
    ['10-import-export.js', 'clearAll'],
    ['13-drill.js', 'resetDrill'],
    ['13-favorites.js', 'favDeleteFolder'],
    ['13-favorites.js', 'favRemoveFromFolder'],
    ['16-exam.js', 'jsonClearSelection'],
    ['18-paper.js', 'paperDiscardDraft'],
    ['18-paper.js', 'paperDelete']
  ];
  guarded.forEach(([file, name]) => {
    assert.ok(fn(file, name).includes('confirm('), `${name} 缺少二次确认`);
  });
});

console.log('\n[31] 计时暂停与全局合并纯函数');

test('计时暂停累计用时、暂停期不计时、恢复后接着走且不重复计时', () => {
  const st = { startedAt: 1000, elapsedMs: 500, submitted: false };
  examPauseTimer(st, 4000);
  assert.equal(st.elapsedMs, 3500);
  assert.equal(st.startedAt, 0);
  assert.equal(examElapsedMs(st, 99000), 3500);
  examResumeTimer(st, 12000);
  examResumeTimer(st, 20000); // 已在走时不重置 startedAt
  assert.equal(st.startedAt, 12000);
  assert.equal(examElapsedMs(st, 14500), 6000);
  const done = { startedAt: 1000, elapsedMs: 100, submitted: true };
  examPauseTimer(done, 5000);
  assert.equal(done.startedAt, 1000); // 已交卷不动
});

test('进度合并含练习组部分对状态并兼容旧三位统计', () => {
  const mk = stats => ({
    questions: { choice: [{ id: 'q1', tries: 1, correct: 0 }], fill_blank: [], short_answer: [] },
    drill: true,
    _s: stats
  });
  const a = mk();
  assert.equal(JSON.stringify(drillFullStats({ questions: { choice: [{ id: 'x', tries: 3, correct: 1, lastWrong: true, lastPartial: true, partial: 2 }] } })), JSON.stringify({ x: [3, 1, 1, 1, 2] }));
  mergeProgressItem(a, { level: 'choice', drill: { rounds: 2, stats: { q1: [3, 1, 1, 1, 2] } } });
  assert.equal(a.questions.choice[0].tries, 3);
  assert.equal(a.questions.choice[0].correct, 1);
  assert.equal(a.questions.choice[0].lastWrong, true);
  assert.equal(a.questions.choice[0].lastPartial, true);
  assert.equal(a.questions.choice[0].partial, 2);
  mergeProgressItem(a, { level: 'choice', drill: { rounds: 1, stats: { q1: [2, 1, 0] } } });
  assert.equal(a.questions.choice[0].tries, 3);
  assert.equal(a.questions.choice[0].partial, 2); // 旧三位格式不清空新字段
});

test('模考历史按 id 合并去重、保留自评完整方并按上限清理旧快照', () => {
  const kp = {
    examHistory: [{ id: 'h1', at: 100, selfPending: 2, rows: [{ qid: 'q1' }] }, { id: 'h3', at: 300, selfPending: 0, rows: [{ qid: 'q3' }] }],
    examSnaps: { q1: { id: 'q1' }, q3: { id: 'q3' }, oldQ: { id: 'oldQ' } }
  };
  const added = mergeExamHistoryRecords(kp, [
    { id: 'h1', at: 100, selfPending: 0, rows: [{ qid: 'q1' }] },
    { id: 'h2', at: 200, selfPending: 0, rows: [{ qid: 'q2' }] }
  ], { q2: { id: 'q2' }, orphan: { id: 'orphan' } }, 3);
  assert.equal(added, 1);
  assert.deepEqual(Array.from(kp.examHistory, h => h.id), ['h1', 'h2', 'h3']);
  assert.equal(kp.examHistory[0].selfPending, 0); // 来源自评已完成，替换本机待自评
  assert.ok(kp.examSnaps.q1 && kp.examSnaps.q2 && kp.examSnaps.q3);
  assert.equal(kp.examSnaps.oldQ, undefined);
  assert.equal(kp.examSnaps.orphan, undefined); // 没有对应历史记录的快照不并入
  mergeExamHistoryRecords(kp, [{ id: 'h4', at: 400, rows: [{ qid: 'q4' }] }], { q4: { id: 'q4' } }, 3);
  assert.deepEqual(Array.from(kp.examHistory, h => h.id), ['h2', 'h3', 'h4']);
  assert.equal(kp.examSnaps.q1, undefined); // 截掉的 h1 快照同步清理
});

test('单项目导出图片包含快照图；合并结果补充说明只报非零新增项', () => {
  const prevImg = ctx.imageBank.imgKeepSnap;
  ctx.imageBank.imgKeepSnap = { id: 'imgKeepSnap', dataUrl: 'data:image/png;base64,AAAA' };
  try {
    const p = {
      kps: [{ id: 'k1', questions: { choice: [] }, images: [] }],
      papers: [{ id: 'p1', snaps: { sq: { images: [{ id: 'imgKeepSnap' }] } } }]
    };
    const imgs = collectProjectImages(p);
    assert.ok(imgs.imgKeepSnap, '导出当前项目应带上历史/卷子快照引用的图片');
  } finally {
    if (prevImg) ctx.imageBank.imgKeepSnap = prevImg; else delete ctx.imageBank.imgKeepSnap;
  }
  assert.equal(mergeExtraSummaryText({ papersAdded: 2, draftsAdded: 1 }), '；另并入新卷子 2 份、新草稿 1 份');
  assert.equal(mergeExtraSummaryText({ papersAdded: 1, draftsAdded: 0 }), '；另并入新卷子 1 份');
  assert.equal(mergeExtraSummaryText({ papersAdded: 0, draftsAdded: 0 }), '');
});

test('跨设备不同题 id 合并：统计键、历史行 qid/kpId 与快照键同步映射到本机 id', () => {
  const remapped = remapStatsByQid({ srcQ1: [7, 4, 0, 1, 2], localQ2: [3, 3, 0, 0, 0] }, id => (id === 'srcQ1' ? 'q1_1' : id));
  assert.equal(JSON.stringify(Object.keys(remapped).sort()), JSON.stringify(['localQ2', 'q1_1']));
  assert.deepEqual(Array.from(remapped.q1_1), [7, 4, 0, 1, 2]);

  const kp = {
    examHistory: [{ id: 'hLocal', at: 100, selfPending: 0, rows: [{ qid: 'qLocal', kpId: 'localKp' }] }],
    examSnaps: { qLocal: { id: 'qLocal' } }
  };
  mergeExamHistoryRecords(kp, [
    { id: 'hSrc', at: 200, selfPending: 0, rows: [{ qid: 'srcQ1', kpId: 'srcKp' }] }
  ], { srcQ1: { id: 'srcQ1' } }, 20, id => (id === 'srcQ1' ? 'q1_1' : id), id => (id === 'srcKp' ? 'kp1' : id));
  // 本机原有行不被来源映射改动
  assert.equal(kp.examHistory[0].rows[0].qid, 'qLocal');
  assert.equal(kp.examHistory[0].rows[0].kpId, 'localKp');
  // 来源行的 qid/kpId 映射为目标 id，快照键同步映射
  assert.equal(kp.examHistory[1].rows[0].qid, 'q1_1');
  assert.equal(kp.examHistory[1].rows[0].kpId, 'kp1');
  assert.ok(kp.examSnaps.q1_1);
  assert.equal(kp.examSnaps.srcQ1, undefined);
  assert.ok(kp.examSnaps.qLocal);
});

test('已交卷随机卷记录合并：attempt 去重降序、映射新 kpId、不污染来源对象', () => {
  const dst = [{
    id: 'p1', title: '本机命名', at: 100, score: 5, full: 10, selfPending: 0, snaps: { q1: { id: 'q1' } },
    cfg: { title: '本机命名' }, items: [{ qid: 'q1', kpId: 'kpA' }],
    attempts: [{ id: 'at1', at: 100, score: 5, full: 10, selfPending: 0, items: [{ qid: 'q1', kpId: 'kpA' }], rows: [{ qid: 'q1', kpId: 'kpA' }] }]
  }];
  const src = [
    {
      id: 'p1', title: '来源命名', at: 300, score: 9, full: 10, selfPending: 0, snaps: { q1: { id: 'q1', v: 2 }, q2: { id: 'q2' } },
      items: [{ qid: 'q1', kpId: 'kpOld' }],
      attempts: [
        { id: 'at2', at: 300, score: 9, full: 10, selfPending: 0, items: [{ qid: 'q1', kpId: 'kpOld' }], rows: [{ qid: 'q1', kpId: 'kpOld' }] },
        { id: 'at1', at: 100, score: 8, full: 10, selfPending: 1, items: [], rows: [] }
      ]
    },
    { id: 'p2', title: '另一张卷', at: 200, attempts: [{ id: 'atx', at: 200, items: [{ qid: 'q9', kpId: 'kpOld' }], rows: [] }], items: [{ qid: 'q9', kpId: 'kpOld' }] }
  ];
  const out = mergePapersRecordsInto(dst, src, id => ({ kpOld: 'kpNew' })[id] || id);
  assert.deepEqual(Array.from(out, r => r.id), ['p1', 'p2']); // 按最新作答时间降序
  assert.equal(out[0].title, '本机命名'); // 不覆盖本机命名
  assert.equal(out[0].attempts.length, 2); // at1 去重
  assert.deepEqual(Array.from(out[0].attempts, a => a.id), ['at2', 'at1']);
  assert.equal(out[0].score, 9);
  assert.equal(out[0].at, 300);
  assert.equal(out[0].items[0].kpId, 'kpNew');
  assert.equal(out[0].attempts[0].rows[0].kpId, 'kpNew');
  assert.ok(out[0].snaps.q2);
  out[0].snaps.q2.id = 'changed';
  assert.equal(src[0].snaps.q2.id, 'q2'); // 深拷贝，不改来源
});

test('未交卷草稿与练习存档合并：冲突取新、映射组与收藏夹 id', () => {
  const drafts = mergePaperDraftsInto(
    [{ id: 'd1', updatedAt: 100, items: [{ qid: 'q1', kpId: 'k1' }] }],
    [
      { id: 'd1', updatedAt: 50, items: [] },
      { id: 'd2', updatedAt: 200, items: [{ qid: 'q2', kpId: 'kOld' }] }
    ],
    id => ({ kOld: 'kNew' })[id] || id
  );
  assert.deepEqual(Array.from(drafts, d => d.id), ['d2', 'd1']);
  assert.equal(drafts[0].items[0].kpId, 'kNew');
  assert.equal(drafts[1].items.length, 1);

  const sess = mergeDrillSessionsInto(
    { 'newK1|seq': { savedAt: 500, kpId: 'newK1' } },
    {
      'kOld1|seq': { savedAt: 100, kpId: 'kOld1', ids: [{ id: 'q1', kpId: 'kOld1' }] },
      'kOld1|random': { savedAt: 200, kpId: 'kOld1', ids: [{ id: 'q1', kpId: 'kOld1' }] },
      'fav:fOld|seq': { savedAt: 300, folderId: 'fOld', ids: [] },
      'fav:fGone|seq': { savedAt: 300, folderId: 'fGone', ids: [] }
    },
    { kOld1: 'newK1' },
    { fOld: 'fNew' }
  );
  assert.deepEqual(Object.keys(sess).sort(), ['fav:fNew|seq', 'newK1|random', 'newK1|seq']);
  assert.equal(sess['newK1|seq'].savedAt, 500); // 本机更新的存档不被旧的覆盖
  assert.equal(sess['newK1|random'].ids[0].kpId, 'newK1');
  assert.equal(sess['fav:fNew|seq'].folderId, 'fNew');
});

test('快照带组级图与图片保留统计：删组后历史快照引用的图仍算在用', () => {
  const snap = reviewQuestionSnapshot({ id: 'q1', text: '题', type: 'choice', options: ['a', 'b'], answer: 'a' },
    { id: 'k1', images: [{ id: 'imGroup', name: 'g.png' }] });
  assert.equal(snap.images[0].id, 'imGroup');
  const snapOwn = reviewQuestionSnapshot({ id: 'q2', text: '题', images: [{ id: 'imOwn' }] },
    { images: [{ id: 'imGroup' }] });
  assert.equal(snapOwn.images[0].id, 'imOwn'); // 题自带图不覆盖

  const projObj = {
    kps: [
      { id: 'k1', images: [{ id: 'imGroup' }], questions: { choice: [{ id: 'q1', images: [{ id: 'imQ' }] }] }, examSnaps: { q0: { images: [{ id: 'imHistKp' }] } } },
      { id: 'k2', images: [{ id: 'imKeep' }] }
    ],
    papers: [{ id: 'p1', snaps: { q1: { images: [{ id: 'imPaper' }] } } }],
    paperDrafts: [{ id: 'd1', snaps: { q2: { images: [{ id: 'imDraft' }] } } }]
  };
  const all = projectRetainedImageIds(projObj);
  ['imGroup', 'imQ', 'imHistKp', 'imKeep', 'imPaper', 'imDraft'].forEach(id => assert.ok(all.has(id), id + ' 应在全量引用中'));
  const excl = retainedImageIdsExcludingKp(projObj, 'k1');
  assert.equal(excl.has('imGroup'), false); // 被删组独占的组级图不保留
  assert.equal(excl.has('imQ'), false);
  assert.equal(excl.has('imHistKp'), false);
  assert.equal(excl.has('imKeep'), true);
  assert.equal(excl.has('imPaper'), true); // 已交卷快照引用的图仍保留
  assert.equal(excl.has('imDraft'), true); // 草稿快照引用的图仍保留
});

test('错题本打印答案带字母与原文，题干行含字母选项与小问', () => {
  const single = { id: 'q1', type: 'choice', text: '选', options: ['甲', '乙'], answer: '乙' };
  assert.equal(printWrongbookAnswerText(single), 'B．乙');
  const multi = { id: 'q2', type: 'choice', multi: true, text: '多', options: ['甲', '乙', '丙'], answer: '甲；丙' };
  assert.equal(printWrongbookAnswerText(multi), examCorrectAnswerText(multi));
  assert.ok(printWrongbookAnswerText(multi).includes('甲'));
  const fill = { id: 'q3', type: 'fill_blank', blanks: ['春天', '秋天'], answer: '春天' };
  assert.equal(printWrongbookAnswerText(fill), '(1) 春天；(2) 秋天');
  const short = { id: 'q4', type: 'short_answer', parts: [{ no: '(1)', text: '一' }, { no: '(2)', text: '二' }], partsAnswers: ['答一', '答二'] };
  assert.equal(printWrongbookAnswerText(short), '(1) 答一\n(2) 答二');
  const shared = {
    type: 'choice', lead: '共用材料', text: '', options: ['甲', '乙'],
    subs: [{ subNo: '(1)', text: '小题一', answer: '甲' }, { subNo: '(2)', text: '小题二', answer: '乙' }]
  };
  const sLines = printWrongbookQuestionLines(shared);
  assert.ok(sLines.includes('  A．甲') && sLines.includes('(1) 小题一') && sLines[0] === '共用材料');
  const ans = printWrongbookAnswerText(shared);
  assert.ok(ans.includes('A．甲') && ans.includes('B．乙'));
});

test('答卷行图片回退不借用其他组的图', () => {
  ctx.proj = () => ({ kps: [{ id: 'kKeep', images: [] }] });
  assert.equal(examRowKpOf({ kpId: 'kGone' }, { id: 'kKeep' }), null);
  assert.equal(examRowKpOf({ kpId: 'kKeep' }, null).id, 'kKeep');
  assert.equal(examRowKpOf({}, { id: 'kKeep' }).id, 'kKeep');
  delete ctx.proj;
});

test('带图题库满足其余三级条件可进刷题，内嵌图入题且题级配图优先于组级图', () => {
  const rows = [];
  ['第1章·甲', '第1章·乙'].forEach((k, i) => {
    rows.push({ no: i * 3 + 1, type: '单选', body: ['读图选择', { img: 'data:image/jpeg;base64,QUJD' }], options: ['甲', '乙'], answer: '甲', knowledge: k });
    rows.push({ no: i * 3 + 2, type: '填空', body: ['甲是____'], answer: '甲', knowledge: k });
    rows.push({ no: i * 3 + 3, type: '简答', body: ['简述甲'], answer: '甲的定义', knowledge: k });
  });
  const parsed = parseQuestionJSON(JSON.stringify(rows));
  assert.equal(parsed.ok, true);
  const chk = jsonStudyEligibility(parsed.items, parsed.unsupported.length);
  assert.equal(chk.ok, true);
  assert.equal(chk.hasImages, 2);

  // 模拟压缩阶段给内嵌图分配统一 imageId（同一份文件同一张图共用一个 imageBank id）
  parsed.items[0].inlineImages[0].imageId = 'json:fid1:inline1';
  parsed.items[3].inlineImages[0].imageId = 'json:fid1:inline1';
  const q1 = buildJSONQuestion(parsed.items[0], 0, '测试', null).q;
  const q4 = buildJSONQuestion(parsed.items[3], 3, '测试', null).q;
  assert.equal(q1.images.length, 1);
  assert.equal(q1.images[0].id, 'json:fid1:inline1');
  assert.equal(q4.images[0].id, 'json:fid1:inline1'); // 两题引用同一压缩图 id，不重复存

  ctx.imageBank.imQ = { dataUrl: 'data:image/jpeg;base64,QUJD', name: 'q.jpg' };
  ctx.imageBank.imK = { dataUrl: 'data:image/jpeg;base64,REVG', name: 'k.jpg' };
  const kpImgs = { images: [{ id: 'imK', marker: 1 }] };
  const qImgs = { images: [{ id: 'imQ', marker: 1 }] };
  assert.ok(questionImagesHtml(qImgs, kpImgs).includes('QUJD'));
  assert.ok(!questionImagesHtml(qImgs, kpImgs).includes('REVG'));
  assert.ok(questionImagesHtml({ images: [] }, kpImgs).includes('REVG')); // 无题级图时回退组级
  delete ctx.imageBank.imQ;
  delete ctx.imageBank.imK;
});

test('缺图检测：未配对占位、网址/路径占位、损坏内嵌图分别识别并带题号', () => {
  const parsed = parseQuestionJSON(JSON.stringify([
    { no: 3, type: '单选', body: ['旧占位图', { img: 2 }], options: ['甲', '乙'], answer: '甲' },
    { no: 7, type: '单选', body: ['网络图', { img: 'https://example.com/a.png' }], options: ['甲', '乙'], answer: '甲' },
    { no: 12, type: '单选', body: ['坏内嵌图'], options: ['甲', '乙'], answer: '甲' },
    { no: 15, type: '单选', body: ['纯文字题'], options: ['甲', '乙'], answer: '甲' }
  ]));
  parsed.items[2].badImages = 1; // 模拟内嵌图压缩/解码失败后记入的计数
  const missAll = jsonMissingImageRows(parsed, null);
  assert.equal(missAll.length, 3);
  assert.equal(missAll[0].label, '第 3 题');
  assert.ok(missAll[0].reasons.includes('未配上图片文件') && missAll[0].reasons.includes('img2'));
  assert.ok(missAll[1].reasons.includes('网址/本机路径'));
  assert.ok(missAll[2].reasons.includes('损坏'));
  // 外部图片配上 img2 后，第 3 题不再缺图
  const missAfter = jsonMissingImageRows(parsed, n => String(n) === '2');
  assert.equal(missAfter.length, 2);
});

test('考试深度解析缓存归属：原题未改共享原题缓存，原题已改或已删用本卷快照', () => {
  const orig = { type: 'choice', text: '什么是甲', options: ['甲', '乙'], answer: '甲' };
  const sameSnap = { type: 'choice', text: '什么是甲', options: ['甲', '乙'], answer: '甲' };
  const oldSnap = { type: 'choice', text: '什么是乙', options: ['甲', '乙'], answer: '乙' };
  const snapObj = Object.assign({}, oldSnap);
  assert.equal(resolveExamQaQuestion(orig, sameSnap, snapObj), orig); // 严格同一对象引用，共享 q.qa
  assert.equal(resolveExamQaQuestion(orig, oldSnap, snapObj), snapObj);
  assert.equal(resolveExamQaQuestion(null, oldSnap, snapObj), snapObj);
});

console.log('\n[32] 新功能路径接线的静态守卫');

test('重出题、切页暂停、清空、合并、打印标题不再走旧路径', () => {
  assert.ok(fn('08-study.js', 'regenerateKP').includes('callOneKPQuestions'), '单条重出题应走 callOneKPQuestions');
  assert.ok(!fn('08-study.js', 'regenerateKP').includes('请只为下面这一条知识点出题'), '单条重出题不应残留旧提示词');
  assert.ok(fn('12-helpers.js', 'switchTab').includes('leaveExamView()'), '切页应暂停计时并保存');
  assert.ok(!fn('12-helpers.js', 'switchTab').includes('计时会继续'), '切页文案不应再写计时会继续');
  const ca = fn('10-import-export.js', 'clearAll');
  ['p.papers', 'p.paperDrafts', 'p.drillSessions'].forEach(s => assert.ok(ca.includes(s), 'clearAll 应清理 ' + s));
  const mp = fn('10-import-export.js', 'mergeProjectInto');
  ['drillFullStats(srcKp)', 'mergeExamHistoryRecords', 'mergePapersRecordsInto', 'mergePaperDraftsInto', 'mergeDrillSessionsInto']
    .forEach(s => assert.ok(mp.includes(s), 'mergeProjectInto 应包含 ' + s));
  assert.ok(fn('18-paper.js', 'paperPrintWindow').includes('kpDisplayTitle(kpMain'), '单组模拟考打印标题应跟随练习组名称');
  assert.ok(fn('13-drill.js', 'closeExamForDrill').includes('confirm('), '开始练习打断考试前应确认');
  assert.ok(fn('09-bank.js', 'deleteKP').includes('examUsesKp(kpId)'), '删除组时应识别随机卷中的该组');
  assert.ok(fn('10-import-export.js', 'collectProjectImages').includes('projectRetainedImageIds(p)'), '单项目导出应包含快照引用的图片');
  const bodyHtml = readFileSync(join(ROOT, 'src/body.html'), 'utf8');
  assert.ok(!bodyHtml.includes('选图片（可选，可多选）'), '主按钮行不应再摆「选图片」按钮');
  assert.ok(bodyHtml.includes('id="jsonImgInput"'), '旧版配图输入框应收进折叠兼容区保留');
  const imp = fn('16-exam.js', 'importJsonToBank');
  assert.ok(imp.includes('jsonMissingImageRows('), '导入前应先做缺图检测');
  assert.ok(imp.includes('alert(lines.join'), '缺图拦截应弹出点名题号的说明');
  assert.ok(!fn('17-qa.js', 'qaConfirmOpen').includes('剧透'), '深度解析确认弹窗不应残留剧透旧话');
  assert.ok(fn('08-study.js', 'renderQuestionImages').includes('q.images'), '刷题配图应支持题级 q.images');
  assert.ok(fn('16-exam.js', 'examRowsHtml').includes('openExamQaOverlay('), '交卷结果与答卷回顾应提供深度解析入口');
  assert.ok(fn('09-bank.js', 'deleteKP').includes('清零记录'), '练习组删除弹窗不应再误导用斩杀');
  assert.ok(fn('08-study.js', 'toggleUnderstandOnly').includes('understandBtnState('), '仅了解切换应按题目类型区分作用范围');
});

test('仅了解按钮状态：简答题看自身，选择/填空看本知识点简答是否全跳过', () => {
  const sa1 = { type: 'short_answer', understandOnly: false };
  const sa2 = { type: 'short_answer', understandOnly: true };
  const kp = { questions: { short_answer: [sa1, sa2] } };
  const c = { type: 'choice' };
  assert.equal(understandBtnState(kp, sa1).active, false);
  assert.equal(understandBtnState(kp, sa1).scope, 'one');
  assert.equal(understandBtnState(kp, sa2).active, true);
  assert.equal(understandBtnState(kp, sa2).scope, 'one');
  assert.equal(understandBtnState(kp, c).active, false); // 还没全跳过
  assert.equal(understandBtnState(kp, c).scope, 'kp_short');
  sa1.understandOnly = true;
  assert.equal(understandBtnState(kp, c).active, true); // 全部跳过 → 高亮
  const emptyKp = { questions: { short_answer: [] } };
  assert.equal(understandBtnState(emptyKp, c).active, false);
  assert.ok(understandBtnState(emptyKp, c).tip.includes('没有简答题'));
});


console.log('\n[33] JSON 导入 kpText 原知识点正文与原进度保留');

test('kpText 解析与组挂载：卡片标题仍是 knowledge 短名，正文进 kp.kpText；不带 kpText 的老 JSON 完全兼容', () => {
  const body = '一 绪论·1.1 三大学派\n【考纲题型】选择、填空\n▪ 计量学派：1953 舍弗尔\n⚠ 避坑：别把年份记反';
  const parsed = parseQuestionJSON(JSON.stringify([
    { no: 1, type: '单选', body: '属于计量学派的是？', options: ['甲', '乙', '丙', '丁'], answer: '甲', knowledge: '一 绪论·1.1 三大学派', kpText: body },
    { no: 2, type: '填空', body: '代表是____', answer: '舍弗尔', knowledge: '一 绪论·1.1 三大学派' },
    { no: 3, type: '简答', body: '简述三大学派', answer: '计量、区域、人本', knowledge: '一 绪论·1.1 三大学派' },
    { no: 4, type: '单选', body: '乙题', options: ['A1', 'B1'], answer: 'A1', knowledge: '一 绪论·1.2 无正文组' }
  ]));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.items[0].kpText, body);
  assert.equal(parsed.items[1].kpText, '');
  const kps = buildJSONKPs(parsed.items, '测试库', null);
  assert.equal(kps.length, 2);
  assert.equal(kps[0].content, '一 绪论·1.1 三大学派');
  assert.equal(kps[0].kpText, body);
  assert.equal(kps[1].kpText, '');
  // snapshotForSave 持久化保留 kpText
  const snap = snapshotForSave({ projects: [{ id: 'p1', name: 't', kps }] });
  assert.equal(snap.projects[0].kps[0].kpText, body);
});

test('agentPromptText 与原知识点渲染接线包含 kpText', () => {
  assert.ok(agentPromptText().includes('kpText'), '软件内 AI 出题提示词应要求输出可选 kpText');
  assert.ok(agentPromptText().includes('填空题三条铁律'), 'AI 出题提示词应包含填空题防泄底与判分一致铁律');
  assert.ok(fn('16-exam.js', 'normalizeQuestionItem').includes('raw.kpText'), '解析入口应读 kpText');
  assert.ok(fn('16-exam.js', 'buildJSONKPs').includes('kpText,'), '建卡入口应挂 kpText');
  const fb = fn('08-study.js', 'showFeedback');
  assert.ok(fb.includes('kp.kpText || kp.content'), '查看原知识点应优先读 kp.kpText 并回退 kp.content');
  assert.ok(fb.includes('white-space:pre-wrap'), '查看原知识点展开区必须保留换行');
  assert.ok(fn('08-study.js', 'showKPOriginal').includes('kp.kpText || kp.content'), '原文弹窗也应优先读 kpText');
  assert.ok(fn('08-study.js', 'viewKPQuestions').includes('kp.kpText || kp.content'), '题库详情弹窗也应显示完整正文');
  assert.ok(readFileSync(join(ROOT, 'src/body.html'), 'utf8').includes('<code>kpText</code>'), '导入页格式帮助应说明 kpText');
});

test('真实 importJsonToBank：已导入旧版（无正文）后再次导入带 kpText 新版，原地补全正文且不重置刷题进度、不重复建卡', () => {
  const pieces = [
    fn('01-utility.js', 'uid'), fn('01-utility.js', 'escapeHtml'), fn('01-utility.js', 'jsStr'),
    fn('01-utility.js', 'stripQuestionTypePrefix'), fn('01-utility.js', 'safeImageDataUrl'),
    fn('01-utility.js', 'isMultiQuestion'), fn('01-utility.js', 'multiAnswerTexts'), fn('04-engine.js', 'answerableQs'),
    fn('01-utility.js', 'isClozeGroup'), fn('01-utility.js', 'isSharedGroup'), fn('01-utility.js', 'sharedSubAnswerIdx'), fn('01-utility.js', 'clozeSubAnswerIdx'),
    fn('01-utility.js', 'sharedAnswerString'), fn('01-utility.js', 'clozeAnswerString'),
    fn('01-utility.js', 'parseSharedAnswerString'), fn('01-utility.js', 'splitSubParts'), fn('01-utility.js', 'splitSubAnswers'),
    fn('05-ai-generator.js', 'normOptionText'), fn('08-study.js', 'normalizeFillText'),
    fn('16-exam.js', 'jsonTypeKind'), fn('16-exam.js', 'parseBlanksFromAnswer'),
    fn('16-exam.js', 'normalizeQuestionItem'), fn('16-exam.js', 'parseQuestionJSON'),
    fn('16-exam.js', 'jsonHasKnowledge'), fn('16-exam.js', 'jsonKnowledgeGroups'), fn('16-exam.js', 'jsonKnowledgeGroupCount'),
    fn('16-exam.js', 'jsonStudyEligibility'), fn('16-exam.js', 'buildJSONQuestion'),
    fn('16-exam.js', 'buildJSONKP'), fn('16-exam.js', 'buildJSONKPs'),
    fn('16-exam.js', 'jsonImageKey'), fn('16-exam.js', 'jsonMissingImageRows'),
    fn('16-exam.js', 'importJsonToBank'), fn('13-drill.js', 'drillAllQuestions'), fn('04-engine.js', 'getLevelOrder')
  ].join('\n');
  const setup = `
    const DEFAULT_REVIEW_DAYS = 2;
    var _jsonState = { files: [], images: {} };
    var imageBank = {};
    var toasts = [];
    function toast(msg, type) { toasts.push(msg); }
    function alert() {}
    var __store = { kps: [] };
    function proj() { return __store; }
    var data = {};
    var savedCount = 0;
    function saveData() { savedCount++; }
    function saveImageBank() {}
    function jsonReset() { _jsonState.files = []; }
    function renderBank() {} function renderDrillList() {} function renderStudy() {} function updateBatchSelect() {}
    function assignBatches(list) { list.forEach(k => { k.batch = 1; }); }
    function __setFiles(arrText, name) {
      _jsonState.files = [{ fid: 'f1', base: name, parsed: parseQuestionJSON(arrText) }];
    }
  `;
  const sb = vm.createContext({ console, JSON, String, Array, Object, Map, Set, Date, Math });
  vm.runInContext(pieces + '\n' + setup, sb);

  const mkBank = (withText) => JSON.stringify([
    { no: 1, type: '单选', body: 'A1', options: ['x', 'y'], answer: 'x', knowledge: 'KP甲', ...(withText ? { kpText: '甲的完整正文\n第二行要点' } : {}) },
    { no: 2, type: '填空', body: 'A2 ____', answer: 'x', knowledge: 'KP甲' },
    { no: 3, type: '简答', body: 'A3 简答', answer: '甲', knowledge: 'KP甲' },
    { no: 4, type: '单选', body: 'B1', options: ['m', 'n'], answer: 'm', knowledge: 'KP乙', ...(withText ? { kpText: '乙的完整正文' } : {}) }
  ]);

  sb.__setFiles(mkBank(false), '旧版');
  sb.importJsonToBank('study');
  assert.equal(sb.__store.kps.length, 2);
  assert.equal(sb.__store.kps[0].kpText || '', '');

  // 模拟用户已刷题产生进度与错题记录
  sb.__store.kps[0].streak = 3;
  sb.__store.kps[0].currentLevel = 'short_answer';
  const choiceQid = sb.__store.kps[0].questions.choice[0].id;
  sb.__store.kps[0].questions.choice[0].streak = 5;
  sb.__store.kps[0].inWrongBook = true;

  // 再次导入带 kpText 的新版（同名覆盖补正文）
  sb.__setFiles(mkBank(true), '新版');
  sb.importJsonToBank('study');
  assert.equal(sb.__store.kps.length, 2, '同名重复导入不得新建重复卡片');
  assert.equal(sb.__store.kps[0].kpText, '甲的完整正文\n第二行要点');
  assert.equal(sb.__store.kps[1].kpText, '乙的完整正文');
  assert.equal(sb.__store.kps[0].content, 'KP甲', '卡片标题仍是短名称');
  assert.equal(sb.__store.kps[0].streak, 3, '原知识点 streak 必须保留');
  assert.equal(sb.__store.kps[0].currentLevel, 'short_answer', '原晋级层级必须保留');
  assert.equal(sb.__store.kps[0].questions.choice[0].id, choiceQid, '原题目对象与ID不得重建');
  assert.equal(sb.__store.kps[0].questions.choice[0].streak, 5, '原题目答题进度必须保留');
  assert.equal(sb.__store.kps[0].inWrongBook, true, '原错题标记必须保留');
  assert.ok(sb.toasts.join(' ').includes('补全「原知识点」正文'), 'toast 应提示原地补全了正文');
});


console.log('\n[34] JSON 导入勾选同步更新已有题目内容（题库勘误原地生效）');

test('syncExistingKpContent 与勾选开关：默认不动旧题保护本地纠错；勾选后原地更新题干/答案/解析且完整保留刷题进度', () => {
  const pieces = [
    fn('01-utility.js', 'uid'), fn('01-utility.js', 'escapeHtml'), fn('01-utility.js', 'jsStr'),
    fn('01-utility.js', 'stripQuestionTypePrefix'), fn('01-utility.js', 'safeImageDataUrl'),
    fn('01-utility.js', 'isMultiQuestion'), fn('01-utility.js', 'multiAnswerTexts'), fn('04-engine.js', 'answerableQs'),
    fn('01-utility.js', 'isClozeGroup'), fn('01-utility.js', 'isSharedGroup'), fn('01-utility.js', 'sharedSubAnswerIdx'), fn('01-utility.js', 'clozeSubAnswerIdx'),
    fn('01-utility.js', 'sharedAnswerString'), fn('01-utility.js', 'clozeAnswerString'),
    fn('01-utility.js', 'parseSharedAnswerString'), fn('01-utility.js', 'splitSubParts'), fn('01-utility.js', 'splitSubAnswers'),
    fn('05-ai-generator.js', 'normOptionText'), fn('08-study.js', 'normalizeFillText'),
    fn('08-study.js', 'levenshtein'), fn('08-study.js', 'checkFillAnswer'),
    fn('16-exam.js', 'jsonTypeKind'), fn('16-exam.js', 'parseBlanksFromAnswer'),
    fn('16-exam.js', 'normalizeQuestionItem'), fn('16-exam.js', 'parseQuestionJSON'),
    fn('16-exam.js', 'jsonHasKnowledge'), fn('16-exam.js', 'jsonKnowledgeGroups'), fn('16-exam.js', 'jsonKnowledgeGroupCount'),
    fn('16-exam.js', 'jsonStudyEligibility'), fn('16-exam.js', 'buildJSONQuestion'),
    fn('16-exam.js', 'buildJSONKP'), fn('16-exam.js', 'buildJSONKPs'),
    fn('16-exam.js', 'jsonImageKey'), fn('16-exam.js', 'jsonMissingImageRows'),
    fn('16-exam.js', 'syncExistingKpContent'), fn('16-exam.js', 'importJsonToBank'),
    fn('13-drill.js', 'drillAllQuestions'), fn('04-engine.js', 'getLevelOrder')
  ].join('\n');
  const setup = `
    const DEFAULT_REVIEW_DAYS = 2;
    var _jsonState = { files: [], images: {} };
    var imageBank = {};
    var toasts = [];
    function toast(msg, type) { toasts.push(msg); }
    function alert() {}
    var __store = { kps: [] };
    function proj() { return __store; }
    var data = {};
    function saveData() {}
    function saveImageBank() {}
    function jsonReset() { _jsonState.files = []; }
    function renderBank() {} function renderDrillList() {} function renderStudy() {} function updateBatchSelect() {}
    function assignBatches(list) { list.forEach(k => { k.batch = 1; }); }
    var __updateFlag = false;
    var document = { getElementById: function(id) { return id === 'jsonUpdateExisting' ? { checked: __updateFlag } : null; } };
    function __setUpdate(v) { __updateFlag = v; }
    function __setFiles(arrText, name) {
      _jsonState.files = [{ fid: 'f1', base: name, parsed: parseQuestionJSON(arrText) }];
    }
  `;
  const sb = vm.createContext({ console, JSON, String, Array, Object, Map, Set, Date, Math });
  vm.runInContext(pieces + '\n' + setup, sb);

  const mkBank = (v2) => JSON.stringify([
    { no: 1, type: '单选', body: 'C1 不变', options: ['甲', '乙'], answer: '甲', knowledge: 'KP甲' },
    { no: 2, type: '填空', body: v2 ? '新题干：计算机密切相关的是____' : '旧题干____', answer: v2 ? '计算机应用技术，计算机应用' : '计算机应用', analysis: v2 ? '新解析' : '旧解析', knowledge: 'KP甲' },
    { no: 3, type: '简答', body: 'S1 不变', answer: '简答内容', knowledge: 'KP甲' }
  ]);

  sb.__setFiles(mkBank(false), '旧版');
  sb.importJsonToBank('study');
  const kp = sb.__store.kps[0];
  const fillQ = kp.questions.fill_blank[0];
  const fillQid = fillQ.id;
  fillQ.streak = 2;
  fillQ.tries = 5;
  kp.questions.choice[0].understandOnly = true;
  kp.streak = 3;
  kp.currentLevel = 'fill_blank';
  kp.inWrongBook = true;

  // 1) 不勾选：即使导入新版，题目 text/answer 也不被覆盖
  sb.__setFiles(mkBank(true), '新版');
  sb.importJsonToBank('study');
  assert.equal(kp.questions.fill_blank[0].answer, '计算机应用', '未勾选时不得改动已存在题目的答案');
  assert.ok(kp.questions.fill_blank[0].text.startsWith('旧题干'), '未勾选时不得改动题干');

  // 2) 勾选后导入：原地更新题干、答案、解析，进度与标记全部保留
  sb.__setUpdate(true);
  sb.__setFiles(mkBank(true), '新版');
  sb.importJsonToBank('study');
  assert.equal(sb.__store.kps.length, 1, '不新增重复卡片');
  assert.equal(kp.questions.fill_blank[0].text, '新题干：计算机密切相关的是____');
  assert.equal(kp.questions.fill_blank[0].answer, '计算机应用技术，计算机应用');
  assert.equal(kp.questions.fill_blank[0].explanation, '新解析');
  assert.equal(kp.questions.fill_blank[0].id, fillQid, '题目 id 不变');
  assert.equal(kp.questions.fill_blank[0].streak, 2, '题目连对次数保留');
  assert.equal(kp.questions.fill_blank[0].tries, 5, '题目作答次数保留');
  assert.equal(kp.questions.choice[0].understandOnly, true, '仅了解标记保留');
  assert.equal(kp.streak, 3, '知识点连对进度保留');
  assert.equal(kp.currentLevel, 'fill_blank', '晋级层级保留');
  assert.equal(kp.inWrongBook, true, '错题本标记保留');
  assert.ok(sb.toasts.join(' ').includes('已同步更新'), 'toast 提示已同步更新');
  assert.ok(sb.checkFillAnswer('计算机应用技术', kp.questions.fill_blank[0].answer), '填 7 字原话判对');
  assert.ok(sb.checkFillAnswer('计算机应用', kp.questions.fill_blank[0].answer), '填 5 字简称也判对');
  assert.ok(!sb.checkFillAnswer('协同学', kp.questions.fill_blank[0].answer), '错误答案仍判错');

  // 静态守卫：预览区提供勾选框
  assert.ok(fn('16-exam.js', 'renderJsonPreview').includes('jsonUpdateExisting'), '预览区需渲染 jsonUpdateExisting 勾选框');
});

console.log(`\n${passed} 项通过${process.exitCode ? '，存在失败' : '，全部通过'}\n`);
