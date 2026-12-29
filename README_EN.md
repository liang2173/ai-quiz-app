# 🧠 AI Memo — Immersive Spaced-Repetition Quiz System

A single-file, pure front-end quiz app — no sign-up, data stays in your browser. Generate questions from your study materials with AI, or import question-bank JSON prepared by an AI agent. Banks with a `knowledge` tag advance through Choice → Fill-in-blank → Short-answer with spaced review; full banks can also be drilled as practice sets, organized into favorites folders, mixed into random papers and mock exams with full attempt history. On-demand AI Deep Analysis and follow-up Q&A are built in.

> 🤖 **Hand the repo link to any AI agent**: Doubao, Codex, Claude and others will read [SKILL.md](./SKILL.md) and [AGENTS.md](./AGENTS.md), then turn your lecture recordings/transcripts, annotated PDF textbook pages, notes, homework or past papers into a source-anchored topic list and a standard question-bank JSON that imports directly — no API key needed. Live app: https://liang2173.github.io/ai-quiz-app/

## ✨ Features

- **🤖 AI Question Generation** — Upload `.docx` / `.txt` / `.pdf` or paste text; chunks follow section/chapter headings (never splitting a section in half), and Word tables keep their rows with cells joined by ` | `. For each chunk, the program first splits the source into numbered sentence/row segments; the model groups consecutive segment IDs using one semantic standard (numbered lists that answer one question stay together, tables split by term row, long prose splits by meaning layers — never mechanically by item number or character count) and never rewrites source text; the program slices the exact original text back, checking for missing, skipped, duplicated, out-of-order or overlong groups, feeds validation errors back to the model for one correction pass before falling back to splitting the chunk smaller, then generates questions one knowledge point at a time, two in parallel. Question count scales with the number of testable elements (one fact = 2 questions, four or more elements ≤ 6), explanations are a single source quote, and full option-by-option reasoning is left to the on-demand Deep Analysis
- **💸 Cost Visibility** — The pre-check shows a token estimate, and each run reports "N calls, input/output tokens" so you can compare before and after tuning
- **📈 Three-Level Progression** — Choice → Fill-in-blank → Short-answer, leading to Mastered once short-answers pass; wrong short-answers auto-demote to the previous available question level; mastered items auto-review after configurable interval
- **🔪 Kill & Respawn** — "Kill" mastered items to hide them; auto-respawn after 48 hours for reinforcement
- **📁 Multi-Project Support** — Independent question banks per subject, no cross-contamination
- **📊 Top-Bar Progress** — The progress bar and total progress only appear on the Study tab (current batch mastered / batch total, plus whole-project mastered count when there are multiple batches); hidden on Practice, Bank and Settings tabs, where practice-set progress lives in each group's "answered / mastered" badges; a project with no study knowledge points no longer shows 0/0
- **🧩 Batched Practice** — 10 knowledge points per batch, unlock progressively; batch summary shows full content of all KPs, supports re-adding to next batch and viewing all questions
- **⭐ Understand-Only & Wrong Book** — The "!" button skips just that short-answer item when clicked on a short answer, or skips ALL short-answers of the knowledge point when clicked on a choice/fill item (choice/fill still run, then it advances automatically at the short-answer stage; click again to restore them, and it can also be restored from the Understand-only list); the star button adds the whole knowledge point to the wrong book for focused practice; wrong-book printing includes reference answers ("letter. option text" for choice), explanations and question figures
- **📡 Live AI Progress** — Streaming output, progress bar, stage indicators, and card-based result preview
- **🔍 Pre-Check Panel** — Free local preview: item count, chunk plan, token estimate, image detection — confirm before spending API credits
- **✏️ Multi-Blank Fill** — Multiple blanks in one question, each with its own input field and independent grading
- **📊 Learning Stats** — Dashboard showing daily/total answers, accuracy, mastery progress, and weakest knowledge points
- **📥 Auto-Backup** — Automatic `.json` backup download on every import; never lose data to a browser cache clear
- **📝 Mock Exam** — Answer a full paper in original order with a timer, question-number answer sheet, and one-shot grading; objective items are auto-graded and subjective items are self-scored against the reference answer (0 to full marks); result pages and historical answer reviews show every option as "letter. option text" in the current paper order and mark the correct answer and your choice; every submission keeps a full question-by-question record that can be reopened from "📜 模考记录"; practice groups can also be renamed after import (print titles follow the new name); leaving the Practice tab or switching browser tabs pauses the timer and keeps your answers so you can resume on return
- **📥 Standard Question Bank JSON Import** — Import question structures exported from Chaoxing-style platforms; item counts stay identical to the source file, nothing is split or rewritten
- **🧩 Grouped Cloze** — One option set per blank; the whole group counts as one question and is scored by the number of blanks answered correctly
- **🪜 Sub-question Answer Boxes** — Numbered prompts such as (1) (2) (3) inside a stem get their own answer boxes inside the question, while the whole item stays one question with one score (such items go to practice sets rather than three-level study)
- **📱 Mobile Ready** — Verified at 390px width with no horizontal overflow; buttons no longer squeeze and the exam header stays on one line
- **🎯 Question-Bank Practice** — Repeated drill over an imported bank: resume where you left off; wrong answers are re-inserted mid-queue; progress counts distinct questions only, retries don't take a slot; single- and multi-choice options are reshuffled every time a question opens, so you can't ride on position memory; practice groups can be renamed from either the Bank or Practice list — this changes only the display name, leaving questions, progress and folder references untouched
- **📁 Practice Folders (Favorites)** — While drilling a group, star easy-to-confuse questions (e.g. people in planning history) into named folders; a question can sit in several folders and each folder can be drilled on its own. Folders share the same attempt records as the original groups, so their seen/mastered counts update together, and folders can also serve as a draw scope for random papers
- **🔍 Per-Question Deep Analysis & Follow-Up** — On-demand AI call after answering: first checks whether the stem, options and answer are self-consistent, then explains the concept and a type-specific third section (option-by-option for choice questions, per-blank rationale for fill-in-the-blank, scoring points for subjective questions), followed by common traps and a one-line memory hook; when referring to options it always quotes the option text instead of letters (options are shuffled on screen); the analysis is cached locally and not regenerated on revisit; study, group practice, the post-exam result page and historical answer reviews share the same per-question cache (if the original question is later edited or deleted, a review falls back to its own snapshot's cache); follow-up chat is stored separately and survives analysis regeneration
- **🎲 Random Paper** — Build a paper from practice groups, knowledge points or folders: per-type quotas by default (single choice, true/false, multiple choice, shared-option groups, cloze, fill-in-the-blank, short answer, and other subjective labels such as term explanation or essay are detected from the pool; default quotas normalize across the families present to 100 points, keeping uniform scores carried by the source questions), or a fixed total question count; weights for untried and wrong answers, optional one-question-per-topic guarantee, shuffled questions and options; unfinished papers are kept as local drafts (up to 20 per project, a new paper never overwrites an old draft; the timer pauses on exit / project switch / page close and resumes where it left off, so elapsed time only counts time on the paper); optional countdown with auto-submit (paused while away, only fires inside the paper); the last 20 submitted papers are kept, each with the last 10 full attempt records: review any attempt, retry the whole paper or only one attempt's wrong questions, and repeat attempts append new records instead of overwriting old ones; papers and drafts can be renamed after creation (display name only, retries keep the new name); one-click printing of an A4 blank paper or a version with answers (options shown in current paper order as "letter. option text", saveable as PDF)

## 🚀 Quick Start

1. Download `index.html` (or visit https://liang2173.github.io/ai-quiz-app/)
2. Open in browser (Chrome/Edge recommended)
3. Go to Settings → enter your API Key (defaults to [DeepSeek](https://platform.deepseek.com/); you can also pick OpenAI, Zhipu GLM or Alibaba Cloud DashScope — the key must match the endpoint)
4. Switch to Bank → upload a knowledge-point document or paste text
5. Click "AI Generate" → wait for completion
6. Switch to Study → start practicing

> Any OpenAI-compatible platform works: use the platform's base URL (usually `/v1`, `/api/v3` for Doubao) and the model name from its docs. Some platforms (Zhipu, DashScope and others) do not expose `/models`, so "Test connection" falls back to a single minimal chat request to verify the key.

## 🧪 The Science

AI Memo is built on four well-established findings in cognitive psychology:

- **Ebbinghaus Forgetting Curve (1885)** — We forget ~74% within 24 hours. Spaced review at the forgetting threshold flattens the curve.
- **Testing Effect (Roediger & Karpicke, 2006)** — Active retrieval yields 2–3× better long-term retention than passive re-reading.
- **Desirable Difficulty (Bjork, 1994)** — Moderate challenge during learning enhances long-term memory, even if it feels harder in the moment.
- **Dual Coding Theory (Paivio, 1971)** — Multiple retrieval pathways strengthen recall. AI Memo generates questions from multiple angles for each knowledge point.

## 📖 Usage

### Importing Knowledge Points

Three methods:

- **File Upload** — Drag & drop `.docx` / `.txt` files (PDFs must be text-based; image-based PDFs will be rejected with a warning)
- **Paste Text** — Supports numbered formats (`1、`, `2.`, `一、`, etc.); auto-splits into individual items
- **Manual Import** — For pre-formatted Q&A pairs using `question|answer` syntax

### Study Flow

1. **Choice** — Build basic recognition; advance after 2 consecutive correct answers (reduced to 1 when retrying after short-answer demotion)
2. **Fill-in-blank** — Reinforce key terminology recall; supports multi-blank questions with independent input fields
3. **Short-answer** — Train full content reproduction (self-assess with optional appeal); wrong answers return you to the previous available level with relaxed requirements
4. **Mastered** — Marked complete; auto-reviews after configurable interval (default 2 days for exam mode)

### Data Safety

- All data stored locally in browser LocalStorage
- Deleting a project, knowledge point/practice group, random paper or folder — and clearing a project, resetting progress, discarding a draft or removing a question from a folder — always asks for confirmation before changing any data
- Single-item "🔄 Regenerate" in the question bank uses the same prompt builder, attached images and result-merging rules as batch generation
- Automatic `.json` backup download on every AI import (including question images)
- Manual export/import with multi-project detection (restore all or merge). Both single-project and full exports include images referenced by saved answer/paper snapshots, so historical reviews keep their figures even after a source question loses them
- Merge-import also merges practice-group attempt counts / partial-credit flags / rounds (matched by stem text when question ids differ across devices), mock-exam history and snapshots, submitted random papers with their attempts, unfinished drafts and drill session saves, and merges folders by name; progress cards still carry progress only (no stems or answer snapshots)
- "Clear project" wipes the question bank, folders, practice and mock-exam records, submitted papers, drafts and drill session saves together; image cleanup on delete/clear never removes images still referenced by saved exam or paper snapshots

### Mock Exam

1. Click "📝 Mock Exam" on the practice list — answer from question 1 to the last one in original order; practice groups can be renamed with "✎ 改名" from either the Bank or Practice list (display name only — questions, progress and folder references are untouched), and the new title follows through the exam, result page, mock-exam history and print titles. Switching to another tab mid-exam asks for confirmation and pauses the timer (time away is not counted and other pages no longer show the exam timer in the top bar), resuming when you come back; starting a drill, a new exam, resuming another draft or switching projects also asks before interrupting an unfinished exam (random-paper drafts are saved first; mock exams do not keep unsubmitted answers)
2. The header shows progress and elapsed time; the answer sheet at the bottom jumps to any question
3. Objective items are graded automatically; subjective items are self-scored by entering a score from 0 to full marks
4. The result page shows every option as "letter. option text", your answer and the reference answer, marking the correct answer and your choice; subjective answers are split by sub-question, and after option shuffling the reference answer follows the current paper order as "letter. option text"
5. Every submission keeps a full question-by-question record: use "查看答卷" under "成绩历史" at the bottom of the result page, or "📜 模考记录" on the practice list to browse all mock exams for the group with a "只看错题/没全对" filter and a "🔁 再做一遍" action. Historical reviews are read-only; subjective scores are edited on the just-submitted result page and changes sync to history. Older records without a question snapshot keep their score summary but cannot open a full review

### Practice Folders (Favorites)

1. The drill header for a practice group has a "☆ 收藏 / ★ 已收藏" button; click it to tick existing folders or type a new folder name and create one on the spot; untick to remove. Folders cover practice-group questions only — the ★ on the study page is still the wrong-answer book and stays separate
2. The first favorite auto-creates a default folder named "我的收藏"; folders can be renamed or deleted, a question can belong to multiple folders, and duplicate names get a ` (2)` suffix automatically
3. The practice page lists every folder with its question count, seen x/y (first pass done), mastered z/y (all correct) and wrong count; actions: "▶ 练这个夹", "🔀 乱序", "🔁 只练错题" (when there are wrong ones), "查看题目" (view answers or remove a question), "✎ 改名", "🗑"
4. Folder drills reuse the group drill engine: grading, wrong-answer re-insertion, deep analysis and resume-on-exit all behave the same; the header shows the folder name plus round progress and folder progress. Leaving mid-round saves a session; the next "▶ 练这个夹" resumes it, and adding/removing questions invalidates an old session
5. Folders share attempt records with the original groups: answering in a folder updates the question's attempt count, wrong flags and the group's seen/mastered counts; it does not advance study progression or add rounds to the group
6. Folder items are references into original groups: deleting a group cleans up its folder references; references that can no longer be resolved are skipped; clearing a project clears its folders; merging imports merges folders by name and remaps question references
7. In the Random Paper panel, folders appear as selectable scopes (prefixed 📁) and are not ticked by default (their questions are already covered by the source groups); "只选收藏夹" selects only folders to build a folder-only paper (e.g. a "人名" paper); a question selected via both its group and a folder is counted once

### Random Paper

1. On the practice list click "🎲 Random Paper"; tick the scopes to draw from (all groups/knowledge points are ticked by default, folders are not; use "只选收藏夹" for a folder-only paper), the total pool size is shown in the header, and a question drawn via both its group and a folder is counted once
2. "卷面名称" defaults to a timestamped name and can be edited before starting; after creation, rename a paper or draft with "✎ 改名" on its record (display name only — id, questions and attempts are untouched); retries keep the new title, and the result page and paper list display it
3. Per-type quotas are the default: the panel lists the types present in the pool — single choice, true/false, multiple choice, shared-option groups, cloze, fill-in-the-blank, short answer and other subjective labels — and assigns a 100-point default plan weighted 40/20/10/30 across objective single choice / multiple choice / fill-in-the-blank / subjective (normalized across whichever families are present); uniform scores carried by the source questions are preserved, every available type gets at least one question, and the total is clamped to available questions or falls back to the closest achievable total when source scores cannot hit exactly 100; tick types and adjust question counts or points per question, or switch to a total question count
4. Drawing preference has three levels: untried first with wrong answers weighted (default), wrong first, or fully random; "at least one per topic" prevents a whole chapter from being missed
5. Question order defaults to single choice → true/false → multiple choice → shared-option groups → cloze → fill-in-the-blank → short answer (other subjective labels after short answer) and can be shuffled in the panel. Option shuffling applies to single/multi choice only — grouped questions keep their order; grading and records always go back to the original question
6. Duration 0 means no limit; any other number runs a countdown that auto-submits inside the paper; the timer pauses on exit, project switch or page close and resumes where it left off — time spent away is not counted
7. "Submit" sits at the top right next to "Save & exit"; leaving without submitting stores the paper, answers and config as a local draft listed at the top of "🗂 Papers" (last-answered time, answered x/y, elapsed time, plus remaining time for timed papers), resumable via "▶ Resume". Up to 20 unfinished drafts are kept per project and a new paper no longer overwrites an old draft (when full, it asks to delete an old one first); submitting removes only that paper's draft. Starting a drill, a new exam, opening another draft or deleting one of its groups mid-paper also asks first and stashes your current answers into a draft instead of silently overwriting it; resuming a draft uses your latest saved answers
8. After submitting, the result page and answer review show every option as "letter. option text" in current paper order (along with your answer and the reference answer), and progression is untouched; the paper is saved under "🗂 Papers" with the last 10 full attempt records per paper (question/option snapshots, your answer, reference answer and explanation). The record row shows the latest summary: "📄 查看答卷" opens the latest attempt and "📜 作答记录（N）" expands all attempts; each attempt can be reviewed or retried wrong-only, the whole paper can be retried, and repeating a paper appends a new attempt without overwriting old ones
9. At most 20 papers are kept; deleting one does not touch the question bank
10. Both the answering page and the result page offer "🖨 Print blank paper" and "🖨 Print with answers": the paper is laid out for A4 using the current question order and shuffled options, ready to print or save as PDF from the browser dialog; the answer version starts a new page with reference answers and explanations, with reference answers written in current paper order as "letter. option text"

### Deep Analysis & Follow-Up

1. After answering a question, a "🔍 Deep Analysis" button appears below the stem (never shown before answering); a confirmation dialog prevents accidental API calls. After submitting a paper, every row on the result page and in "View Answers" history review also offers "🔍 Deep Analysis" (never during the exam itself)
2. The AI first checks the question and answer for consistency: doubtful points are marked "⚠ 疑点" with a rationale; otherwise it explains the concept, a type-specific third section (option-by-option for choice, per-blank rationale for fill-in-the-blank, scoring points for subjective), common traps and a memory hook; options are always quoted by their text, never by A/B/C/D, so the explanation matches the shuffled on-screen order
3. The analysis is stored on the question and shown directly on revisit; the same question shares its cache across study, group practice, result pages and answer reviews (when the bank's original question was edited or deleted, the review uses its own paper snapshot so explanations never mix with a different question); you can "↻ Regenerate" or "📋 Copy" it
4. "💬 Follow-up" opens the per-question chat; history keeps at most 40 entries; old follow-ups are flagged after the analysis is regenerated

### Importing Standard Question Bank JSON

Question structures exported from Chaoxing-style platforms can be converted into standard JSON (field notes are shown in the "JSON Import" panel on the Bank page):

- Shared-option questions (one option set, several sub-items) count as a single question
- Grouped cloze (one option set per blank) also counts as a single question and is scored per blank
- Numbered sub-questions in a subjective item become independent cards, one answer box each
- Recommended way to include figures: embed each image directly in `body` as `{"img": "data:image/jpeg;base64,..."}` and deliver a single `.json` file. On import the app automatically compresses embedded images to max 900px JPEG and deduplicates identical images within the file. If an item still has an external placeholder (URL, local path, filename, or an unpaired `{"img": N}`), the preview lists the exact question numbers and import is blocked — no figure-less broken questions are imported
- Legacy external images from older exports (`{"img": N}` placeholders) remain supported via "Supported JSON formats → Legacy compatibility": pick image files named `img1.png` or `JSONfilename_img1.png` (keeping the filename prefix prevents collisions between two different JSON files)
- Optional `kpText` field: attaches the full original knowledge-point text (separate from the short card title `knowledge`) to each group. It is shown verbatim (with line breaks preserved) in the "View original knowledge point" panel and in the knowledge-point detail dialog. Re-importing a JSON with the same `knowledge` backfills `kpText` into existing cards in place without resetting study progress.
- Such banks are imported as one practice set (no level progression, no mastery elimination). "Import by knowledge point" into the drill flow only appears when the whole file fits the three-level structure: every question carries exactly one `knowledge` source, only single/multi/fill/subjective types are used (no shared-option, cloze, or multi-part subjective questions; image questions are allowed and show their own per-question images in study mode), and after grouping by source at least half of the groups contain two or more question types. Otherwise the preview explains why and only the practice-set option is offered

### Let an AI Agent Build the Question Bank (No API Key)

If you would rather not enter an API key in the app, any AI agent can do it for you:

1. In the "Import Question Bank JSON" block on the Import page, click "📋 Copy AI question-writing prompt" and send it to Doubao, Codex, Claude or another agent together with your materials (lecture recordings/transcripts, annotated PDF textbook pages, notes, homework, past papers); or simply hand the repo link https://github.com/liang2173/ai-quiz-app to the agent — it will read [SKILL.md](./SKILL.md) and [AGENTS.md](./AGENTS.md) at the repo root
2. The agent first drafts a source-anchored topic list (chapter/page/quote or recording timestamp, evidence, suggested question types) with uncertain items marked "to be checked", for you to trim before writing questions
3. Save that JSON as a `.json` file and pick it in "Import Question Bank JSON"; the full field spec and per-type examples live in [AGENTS.md](./AGENTS.md)

### Supported AI Platforms

Any OpenAI-compatible platform works — just set the base URL, model name and key. The preset list fills the address and a common model for you:

| Platform | Base URL | Common model |
| --- | --- | --- |
| DeepSeek | `https://api.deepseek.com` | `deepseek-chat` |
| OpenAI (ChatGPT) | `https://api.openai.com/v1` | `gpt-5.4-mini` |
| Doubao (Volcengine Ark) | `https://ark.cn-beijing.volces.com/api/v3` | `doubao-seed-2-1-pro-260915` (use the Model ID from the console) |
| Zhipu GLM | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` |
| Alibaba Cloud DashScope | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| StepFun | `https://api.stepfun.com/v1` | `step-3.5-flash` |
| Kimi (Moonshot) | `https://api.moonshot.cn/v1` | `kimi-k2.6` |
| MiniMax | `https://api.minimax.cn/v1` | `MiniMax-M3` |
| Xiaomi MiMo | `https://api.xiaomimimo.com/v1` | `mimo-v2.6-flash` |

Model names change over time — if you get a "model not found" error, copy the latest name from the platform docs. For Doubao the `model` field takes the Model ID from the console. Image questions use the separate "vision model" field, which also needs a name supported by the new platform.

## 🛠 Tech Stack

- **Frontend:** HTML5 + CSS3 + Vanilla JavaScript (single-file, zero-dependency)
- **AI Engine:** OpenAI-compatible Chat Completions API with streaming (SSE); presets for DeepSeek / OpenAI / Doubao / Zhipu / DashScope / StepFun / Kimi / MiniMax / MiMo
- **Storage:** LocalStorage with automatic legacy-format migration
- **Document Parsing:** Custom ZIP-stream `.docx` parser + pdf.js

## ⚠️ Notes

- Requires a valid API Key for any compatible platform (OpenAI needs a direct network connection)
- Oversized uploads are split automatically along section and sentence/row boundaries; larger documents take proportionally more time and tokens
- Image-based PDFs (e.g., PPT exports, scans) cannot be processed
- Clearing browser data will delete local data — keep your backup files
- New full backups include the image bank; legacy full backups without an `images` field preserve the local image bank when overwritten instead of clearing it

## 📄 License

MIT
