import {
  AI_COMPONENT_SUBMISSION_TEMPLATE,
  buildAiComponentSubmissionPrompt,
} from '../../lib/data/studioData';

// Fallback studio HTML shell (1219 Task 5 split from studioServer.ts). Pure string builder, no server state.

export function getStudioHtml(): string {
  const sampleSpecJson = JSON.stringify(AI_COMPONENT_SUBMISSION_TEMPLATE, null, 2)
    .replace(/<\/script/gi, '<\\/script');
  const aiPromptText = JSON.stringify(buildAiComponentSubmissionPrompt('새 UI 컴포넌트'));

  return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AtomSystem Local SSOT Studio</title>
  <link rel="stylesheet" href="https://spoqa.github.io/spoqa-han-sans/css/SpoqaHanSansNeo.css">
  <style>
    :root {
      --bg: #ffffff;
      --card-bg: #f8fafc;
      --surface: #ffffff;
      --border: #e2e8f0;
      --text: #0f172a;
      --muted: #64748b;
      --accent: #3182f6;
      --success: #10b981;
      --danger: #ef4444;
      --radius: 10px;
      --font-sans: 'Spoqa Han Sans Neo', -apple-system, BlinkMacSystemFont, system-ui, Roboto, sans-serif;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #0a0a0a;
        --card-bg: #141414;
        --surface: #1b1b1e;
        --border: #27272a;
        --text: #ededed;
        --muted: #a1a1aa;
      }
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg);
      color: var(--text);
      font-family: var(--font-sans);
      line-height: 1.5;
    }
    .shell { max-width: 1280px; margin: 0 auto; padding: 24px 20px; }
    header {
      display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px;
      padding-bottom: 18px; border-bottom: 1px solid var(--border); margin-bottom: 20px;
    }
    .brand { display: flex; align-items: center; gap: 10px; }
    .badge {
      font-size: 11px; font-family: monospace; padding: 3px 8px;
      background: color-mix(in srgb, var(--accent) 12%, transparent);
      border: 1px solid color-mix(in srgb, var(--accent) 30%, transparent);
      border-radius: 6px; color: var(--accent); font-weight: 700;
    }
    h1 { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; }
    p.desc { font-size: 12px; color: var(--muted); }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .btn {
      padding: 8px 14px; border-radius: 8px; font-size: 12px; font-weight: 600;
      cursor: pointer; border: 1px solid var(--border); background: var(--surface); color: var(--text);
      font-family: inherit; transition: opacity 0.15s, border-color 0.15s;
    }
    .btn:hover { border-color: var(--accent); }
    .btn-primary { background: var(--accent); color: #ffffff; border-color: var(--accent); }
    .tabs {
      display: inline-flex; gap: 6px; padding: 4px; border-radius: 10px;
      background: var(--card-bg); border: 1px solid var(--border); margin-bottom: 20px;
    }
    .tab-btn {
      padding: 7px 14px; border-radius: 7px; border: none; background: transparent;
      color: var(--muted); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit;
    }
    .tab-btn.active { background: var(--accent); color: #ffffff; }
    .studio-grid { display: grid; grid-template-columns: 280px 1fr; gap: 20px; align-items: start; }
    @media (max-width: 860px) { .studio-grid { grid-template-columns: 1fr; } }
    .panel {
      background: var(--card-bg); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px;
    }
    .comp-list { display: flex; flex-direction: column; gap: 4px; max-height: 580px; overflow-y: auto; }
    .comp-item {
      width: 100%; text-align: left; padding: 9px 12px; border-radius: 7px;
      border: 1px solid transparent; background: transparent; color: var(--text);
      font-size: 12px; font-weight: 500; cursor: pointer; display: flex; justify-content: space-between;
      font-family: inherit;
    }
    .comp-item:hover { background: var(--surface); border-color: var(--border); }
    .comp-item.active { background: var(--accent); color: #ffffff; font-weight: 700; }
    .meta-mono { font-family: monospace; font-size: 11px; color: var(--muted); }
    .comp-item.active .meta-mono { color: rgba(255,255,255,0.85); }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px; margin-top: 12px; }
    .spec-card {
      background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 12px;
    }
    .spec-title { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
    .spec-sub { font-size: 11px; color: var(--muted); }
    .field { margin-bottom: 14px; }
    label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 6px; }
    input[type="text"], textarea, select {
      width: 100%; background: var(--surface); border: 1px solid var(--border); color: var(--text);
      padding: 9px 12px; font-size: 12px; border-radius: 8px; font-family: inherit;
    }
    textarea { font-family: monospace; min-height: 300px; line-height: 1.5; }
    .toast {
      position: fixed; bottom: 20px; right: 20px; background: var(--success); color: #ffffff;
      padding: 10px 16px; border-radius: 8px; font-size: 12px; font-weight: 700; display: none;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2); z-index: 99;
    }
    .hidden { display: none; }
    .token-usage-wrap { overflow-x: auto; margin-top: 12px; }
    .token-usage-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .token-usage-table th, .token-usage-table td {
      text-align: left; vertical-align: top; padding: 7px 9px;
      border-bottom: 1px solid var(--border); background: var(--surface);
    }
    .token-usage-table th { color: var(--muted); font-weight: 700; white-space: nowrap; }
    .token-usage-table td { font-family: monospace; word-break: break-all; }
    .token-swatch {
      display: inline-block; width: 11px; height: 11px; border-radius: 3px;
      border: 1px solid var(--border); margin-right: 6px; vertical-align: -1px;
    }
  </style>
</head>
<body>
  <div class="shell">
    <header>
      <div>
        <div class="brand">
          <span class="badge">SSOT · Spoqa Han Sans Neo</span>
          <h1>AtomSystem Local Component &amp; Token Studio</h1>
        </div>
        <p class="desc">프로젝트 전체 컴포넌트 레지스트리(tokens/tokens.json), AI 컴포넌트 제출·자동 생성, CSS 컴파일을 통합 관리합니다.</p>
      </div>
      <div class="actions">
        <button class="btn" onclick="syncRegistry()">🔄 components/ui 자동 스캔 동기화</button>
        <button class="btn btn-primary" onclick="saveRegistry()">💾 프로젝트에 즉시 반영 (SSOT 저장)</button>
      </div>
    </header>

    <div class="tabs">
      <button class="tab-btn active" id="tab-btn-components" onclick="switchTab('components')">🧩 컴포넌트 레지스트리 (<span id="comp-count">0</span>)</button>
      <button class="tab-btn" id="tab-btn-submit" onclick="switchTab('submit')">🤖 AI 컴포넌트 양식 제출</button>
      <button class="tab-btn" id="tab-btn-tokens" onclick="switchTab('tokens')">🎛️ 빠른 토큰 &amp; CSS</button>
      <button class="tab-btn" id="tab-btn-templates" onclick="switchTab('templates')">🧱 템플릿 &amp; Composition Plan</button>
    </div>

    <!-- TAB 1: Component Registry Inspector -->
    <section id="tab-components" class="studio-grid">
      <div class="panel">
        <div class="field" style="margin-bottom: 10px;">
          <input type="text" id="comp-search" placeholder="컴포넌트 검색..." oninput="renderComponentList()" />
        </div>
        <div class="comp-list" id="comp-list"></div>
      </div>

      <div class="panel" id="comp-detail">
        <p class="desc">좌측 목록에서 컴포넌트를 선택하세요.</p>
      </div>
    </section>

    <!-- TAB 2: AI Component Submission -->
    <section id="tab-submit" class="panel hidden">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <h2 style="font-size:15px; font-weight:800;">AI 컴포넌트 명세 제출 (Type · Variable · Status 자동 스캐폴딩)</h2>
          <p class="desc">제출하면 components/ui/&lt;Name&gt;.tsx, index.ts, tokens.json, css/atom-ui.css가 즉시 생성·반영됩니다.</p>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn" onclick="copyAiPrompt()">📋 AI 프롬프트 복사</button>
          <button class="btn" onclick="resetSampleJson()">✨ 샘플 JSON 채우기</button>
        </div>
      </div>

      <div class="field">
        <textarea id="ai-spec-json"></textarea>
      </div>

      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <span class="meta-mono" id="submit-status"></span>
        <button class="btn btn-primary" onclick="submitAiComponent()">🚀 등록 &amp; 프로젝트 전체 반영</button>
      </div>
    </section>

    <!-- TAB 3: Quick Global Tokens -->
    <section id="tab-tokens" class="panel hidden">
      <h2 style="font-size:15px; font-weight:800; margin-bottom:12px;">글로벌 시맨틱 토큰 빠른 편집 (tokens/tokens.json)</h2>
      <div class="studio-grid" style="grid-template-columns: 1fr 1fr;">
        <div>
          <div class="field">
            <label>Primary Brand Color (--atom-color-primary)</label>
            <input type="text" id="quick-primary" value="#3182f6" />
          </div>
          <div class="field">
            <label>기본 Radius (--atom-radius-md)</label>
            <input type="text" id="quick-radius" value="8px" />
          </div>
          <button class="btn btn-primary" onclick="saveQuickTokens()">토큰 저장 및 CSS 재컴파일</button>
          <div class="field" style="margin-top:18px;">
            <label>토큰 검색 (id·경로·값·설명, tier/type/family/used 필터는 API 쿼리)</label>
            <input type="text" id="token-search-q" placeholder="예: primary, space, blue" />
          </div>
          <button class="btn" onclick="searchTokens()">🔍 토큰 검색</button>
          <span class="meta-mono" id="token-search-status"></span>
          <div id="token-search-results" class="cards" style="margin-top:10px;"></div>
        </div>
        <div>
          <div class="spec-card">
            <div class="spec-title">SSOT 파일 경로</div>
            <div class="meta-mono" style="margin-top:6px;">
              • tokens/tokens.json<br>
              • tokens/tokens.json<br>
              • css/atom-ui.css<br>
              • components/ui/*.tsx
            </div>
          </div>
        </div>
      </div>
    </section>
    <!-- TAB 4: Templates & Composition Plan -->
    <section id="tab-templates" class="panel hidden">
      <h2 style="font-size:15px; font-weight:800; margin-bottom:6px;">템플릿 (manifest 등록)</h2>
      <p class="desc">atom.manifest.json에 등록된 templates/*.template.json 목록이에요.</p>
      <div id="template-list" class="cards"></div>
      <h2 style="font-size:15px; font-weight:800; margin:20px 0 6px;">컴포넌트 미리보기 (manifest 등록)</h2>
      <p class="desc" id="preview-counts">등록 컴포넌트와 로컬 미리보기 가능 여부예요.</p>
      <div id="preview-list" class="cards"></div>
      <h2 style="font-size:15px; font-weight:800; margin:20px 0 6px;">AI 지시문 상태</h2>
      <p class="desc">토큰을 저장하면 manifest 기준으로 자동 재생성돼요.</p>
      <div id="instructions-status" class="meta-mono"></div>
      <h2 style="font-size:15px; font-weight:800; margin:20px 0 6px;">Composition Plan 검증</h2>
      <p class="desc">AI가 만든 plan JSON을 붙여넣으면 manifest 기준으로 검증해요. 등록 안 된 컴포넌트·raw 값은 거부돼요.</p>
      <div class="field"><textarea id="plan-json"></textarea></div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <span class="meta-mono" id="plan-status"></span>
        <span style="display:flex; gap:8px;">
          <button class="btn" onclick="loadExamplePlan()">✨ 예제 plan 채우기</button>
          <button class="btn btn-primary" onclick="validatePlan()">검증하기</button>
        </span>
      </div>
      <pre id="plan-report" class="meta-mono" style="white-space:pre-wrap; margin-top:12px;"></pre>
      <h2 style="font-size:15px; font-weight:800; margin:20px 0 6px;">판정 피드백 (승인/반려)</h2>
      <p class="desc">검증한 plan을 승인하거나 사유 태그와 함께 반려하면 .atomsystem/judgments.json에 쌓여 규칙 개선 제안으로 집계돼요. 마지막 검증의 오류 코드와 plan 컴포넌트가 함께 기록돼요.</p>
      <div class="field"><label>판정 대상</label><input type="text" id="judgment-subject" placeholder="예: mobile-list v1" /></div>
      <div class="field"><label>사유 태그 (쉼표 구분)</label><input type="text" id="judgment-reasons" placeholder="예: spacing-too-tight, wrong-variant" /></div>
      <div class="field"><label>메모 (선택)</label><input type="text" id="judgment-note" /></div>
      <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
        <span class="meta-mono" id="judgment-status"></span>
        <span style="display:flex; gap:8px;">
          <button class="btn" onclick="recordJudgment('reject')">반려</button>
          <button class="btn btn-primary" onclick="recordJudgment('approve')">승인</button>
        </span>
      </div>
      <pre id="judgment-summary" class="meta-mono" style="white-space:pre-wrap; margin-top:12px;"></pre>
    </section>
  </div>

  <div id="toast" class="toast">✓ 완료되었습니다!</div>

  <script>
    const SAMPLE_SPEC = ${sampleSpecJson};
    const AI_PROMPT = ${aiPromptText};
    let registryState = null;
    let selectedCompId = 'button';
    let tokenUsageState = null;
    let tokenUsageLoading = false;

    async function loadTokenUsage() {
      if (tokenUsageState || tokenUsageLoading) return;
      tokenUsageLoading = true;
      try {
        const res = await fetch('/api/studio/component-tokens');
        const data = await res.json();
        if (data.success) {
          tokenUsageState = {};
          (data.components || []).forEach((c) => { tokenUsageState[c.id] = c; });
          renderComponentDetail();
        }
      } catch (e) { /* detail keeps the loading note; bindings above still show */ }
      tokenUsageLoading = false;
    }

    function tokenUsageHtml(compId) {
      const usage = tokenUsageState && tokenUsageState[compId];
      if (!usage) return '<p class="desc" style="margin-top:8px;">manifest 바인딩 불러오는 중…</p>';
      if (!usage.tokens.length) return '<p class="desc" style="margin-top:8px;">등록된 토큰 바인딩이 없어요.</p>';
      const rows = usage.tokens.map((t) => {
        const isColor = t.value && (/^#[0-9a-f]{3,8}$/i.test(t.value) || /^(rgb|hsl|oklch)\\([0-9a-z.,%\\s/-]+\\)$/i.test(t.value));
        const swatch = isColor ? '<span class="token-swatch" style="background:' + esc(t.value) + '"></span>' : '';
        const where = t.usages.length
          ? t.usages.map((u) => esc(u.variant) + ' · ' + esc(u.property)).join('<br>')
          : '— (tokenRefs만 있음)';
        return '<tr><td>' + esc(t.token) + '</td><td>' + swatch + esc(t.value == null ? '—' : t.value) + '</td><td>' + where + '</td></tr>';
      }).join('');
      return '<p class="desc" style="margin-top:6px;">토큰 ' + usage.tokenCount + '개 · 바인딩 ' + usage.bindingCount + '곳 (manifest tokenBindings 기준)</p>' +
        '<div class="token-usage-wrap"><table class="token-usage-table"><thead><tr><th>토큰</th><th>값</th><th>사용 위치 (variant · property)</th></tr></thead><tbody>' +
        rows + '</tbody></table></div>';
    }

    function showToast(msg) {
      const el = document.getElementById('toast');
      el.textContent = msg;
      el.style.display = 'block';
      setTimeout(() => { el.style.display = 'none'; }, 3000);
    }

    function switchTab(name) {
      ['components', 'submit', 'tokens', 'templates'].forEach((t) => {
        document.getElementById('tab-' + t).classList.toggle('hidden', t !== name);
        document.getElementById('tab-btn-' + t).classList.toggle('active', t === name);
      });
      if (name === 'templates') loadTemplates();
    }

    let examplePlanState = null;
    let templatePlansState = {};
    let lastPlanErrorCodes = [];
    async function loadTemplates() {
      const res = await fetch('/api/studio/templates');
      const data = await res.json();
      examplePlanState = data.examplePlan;
      templatePlansState = {};
      (data.templates || []).forEach((t) => { templatePlansState[t.id] = t.plan; });
      const el = document.getElementById('template-list');
      el.innerHTML = (data.templates || []).map((t) =>
        '<div class="spec-card"><div class="spec-title">' + esc(t.name) + '</div>' +
        '<div class="meta-mono" style="margin-top:6px;">' + esc(t.path) + '<br>컴포넌트: ' +
        esc((t.componentRefs || []).join(', ')) + '<br>토큰: ' + esc((t.tokenRefs || []).join(', ')) +
        '</div><div style="margin-top:10px; display:flex; gap:8px;">' +
        // The template id is hand-edited JSON with no format limit, so it
        // must never be interpolated into inline handler code: esc()
        // turns a quote into an entity, but the browser decodes entities
        // in the attribute before compiling the handler, letting a crafted
        // id break out of the JS string in the studio origin. Carry it as
        // a data attribute value instead.
        '<button class="btn" data-load-template="' + esc(t.id) + '">📋 plan으로 불러오기</button>' +
        '<button class="btn btn-primary" data-load-template="' + esc(t.id) + '" data-validate="true">불러와서 검증</button>' +
        '</div></div>').join('') || '<p class="desc">등록된 템플릿이 없어요.</p>';
      el.querySelectorAll('[data-load-template]').forEach((btn) => {
        btn.addEventListener('click', () =>
          loadTemplatePlan(btn.getAttribute('data-load-template'), btn.hasAttribute('data-validate')));
      });
      const prev = await (await fetch('/api/studio/component-previews')).json();
      document.getElementById('preview-counts').textContent =
        '등록 ' + prev.counts.total + '개 · 설치됨 ' + prev.counts.installed + '개 · 미리보기 가능 ' + prev.counts.previewAvailable + '개';
      document.getElementById('preview-list').innerHTML = (prev.previews || []).map((p) =>
        '<div class="spec-card"><div class="spec-title">' + esc(p.name) + '</div>' +
        '<div class="meta-mono" style="margin-top:6px;">' + esc(p.id) + ' · ' + esc(p.figmaComponentSetName) +
        '<br>' + (p.previewAvailable ? '🖼 ' + esc(p.previewRelPath) : '⬜ 미리보기 없음 (add ' + esc(p.id) + ')') +
        (p.variants.length ? '<br>variant: ' + esc(p.variants.join(', ')) : '') +
        '</div></div>').join('');
      const ins = await (await fetch('/api/studio/instructions')).json();
      document.getElementById('instructions-status').textContent =
        (ins.instructions || []).map((i) => (i.inSync ? '✅ ' : i.present ? '🔄 ' : '⬜ ') + i.file).join('  ·  ');
      if (data.templateErrors && data.templateErrors.length) {
        document.getElementById('plan-status').textContent = '템플릿 오류: ' + data.templateErrors.join(' / ');
      }
      loadJudgmentSummary();
    }

    function loadExamplePlan() {
      if (examplePlanState) {
        document.getElementById('plan-json').value = JSON.stringify(examplePlanState, null, 2);
        document.getElementById('judgment-subject').value = 'example-plan';
        lastPlanErrorCodes = [];
      }
    }

    function loadTemplatePlan(id, validate) {
      const plan = templatePlansState[id];
      if (!plan) { document.getElementById('plan-status').textContent = '❌ 템플릿을 찾을 수 없어요: ' + id; return; }
      const box = document.getElementById('plan-json');
      box.value = JSON.stringify(plan, null, 2);
      document.getElementById('judgment-subject').value = id;
      lastPlanErrorCodes = [];
      document.getElementById('plan-report').textContent = '';
      document.getElementById('plan-status').textContent = '📋 ' + id + ' 템플릿을 plan으로 불러왔어요. 수정 후 검증하세요.';
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box.focus();
      if (validate) validatePlan();
    }

    async function validatePlan() {
      try {
      const text = document.getElementById('plan-json').value;
      const res = await fetch('/api/studio/plan/validate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestText: text }),
      });
      const data = await res.json();
      const reportEl = document.getElementById('plan-report');
      if (!data.success) {
        document.getElementById('plan-status').textContent = '❌ ' + data.error;
        reportEl.textContent = '';
        return;
      }
      const r = data.report;
      lastPlanErrorCodes = (r.errors || []).map((e) => e.code).filter(Boolean);
      document.getElementById('plan-status').textContent = r.ok
        ? '✅ 검증 통과 · 노드 ' + r.nodeCount + '개'
        : '❌ 검증 실패 · 오류 ' + r.errors.length + '건';
      reportEl.textContent = JSON.stringify(r, null, 2);
      } catch (e) {
        document.getElementById('plan-status').textContent = '❌ 검증 요청 실패: ' + e.message;
      }
    }

    function collectPlanComponents(node, found) {
      if (!node || typeof node !== 'object') return found;
      if (typeof node.component === 'string') found.add(node.component);
      Object.values(node).forEach((value) => {
        if (Array.isArray(value)) value.forEach((item) => collectPlanComponents(item, found));
        else if (value && typeof value === 'object') collectPlanComponents(value, found);
      });
      return found;
    }

    function renderJudgmentSummary(report) {
      if (!report) return;
      const reasons = (report.rejectionReasons || [])
        .slice(0, 5)
        .map((entry) => entry.reason + '×' + entry.count)
        .join(', ');
      const proposals = (report.proposals || []).map((p) => '· ' + p.action).join('\\n');
      document.getElementById('judgment-summary').textContent =
        '누적 ' + report.total + '건 · 승인 ' + report.approved + ' · 반려 ' + report.rejected +
        ' · 승인율 ' + Math.round(report.approvalRate * 100) + '%' +
        (reasons ? '\\n반려 사유: ' + reasons : '') +
        (proposals ? '\\n규칙 개선 제안:\\n' + proposals : '');
    }

    async function loadJudgmentSummary() {
      try {
        const data = await (await fetch('/api/studio/feedback')).json();
        if (data.success) renderJudgmentSummary(data.report);
      } catch (e) { /* summary stays empty until the API answers */ }
    }

    async function recordJudgment(decision) {
      const subject = document.getElementById('judgment-subject').value.trim();
      const statusEl = document.getElementById('judgment-status');
      if (!subject) { statusEl.textContent = '❌ 판정 대상을 먼저 입력하세요.'; return; }
      const reasons = document.getElementById('judgment-reasons').value
        .split(',').map((reason) => reason.trim()).filter(Boolean);
      const note = document.getElementById('judgment-note').value.trim();
      let components = [];
      try {
        components = [...collectPlanComponents(JSON.parse(document.getElementById('plan-json').value), new Set())];
      } catch (e) { /* judging without a parseable plan still records the decision */ }
      try {
      const res = await fetch('/api/studio/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject, decision, reasons, components,
          errorCodes: lastPlanErrorCodes,
          note: note || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) { statusEl.textContent = '❌ ' + data.error; return; }
      statusEl.textContent = '✅ 판정이 기록됐어요. (누적 ' + data.total + '건)';
      document.getElementById('judgment-reasons').value = '';
      document.getElementById('judgment-note').value = '';
      renderJudgmentSummary(data.report);
      } catch (e) {
        statusEl.textContent = '❌ 판정 기록 실패: ' + e.message;
      }
    }

    async function searchTokens() {
      const q = document.getElementById('token-search-q').value.trim();
      const res = await fetch('/api/studio/tokens?limit=30' + (q ? '&q=' + encodeURIComponent(q) : ''));
      const data = await res.json();
      document.getElementById('token-search-status').textContent = data.success
        ? '총 ' + data.total + '개 중 ' + data.tokens.length + '개 표시'
        : '❌ ' + data.error;
      document.getElementById('token-search-results').innerHTML = (data.tokens || []).map((t) =>
        '<div class="spec-card"><div class="spec-title">' + esc(t.id || t.path) + '</div>' +
        '<div class="meta-mono" style="margin-top:6px;">' + esc(t.path) + ' · ' + esc(t.tier) +
        (t.type ? ' · ' + esc(t.type) : '') + '<br>' + esc(t.value) +
        (t.used ? '<br>사용 중: ' + esc(t.usedByComponents.join(', ')) : '<br>미사용') +
        '</div></div>').join('');
    }

    async function loadRegistry() {
      const res = await fetch('/api/studio/registry');
      const data = await res.json();
      registryState = data.registry;
      document.getElementById('comp-count').textContent = registryState.components.length;
      if (!registryState.components.some((c) => c.id === selectedCompId) && registryState.components[0]) {
        selectedCompId = registryState.components[0].id;
      }
      renderComponentList();
      renderComponentDetail();
    }

    function esc(v) {
      return String(v == null ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function renderComponentList() {
      if (!registryState) return;
      const q = (document.getElementById('comp-search').value || '').toLowerCase();
      const listEl = document.getElementById('comp-list');
      listEl.innerHTML = '';
      const items = registryState.components.filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
      items.forEach((c) => {
        const btn = document.createElement('button');
        btn.className = 'comp-item ' + (c.id === selectedCompId ? 'active' : '');
        btn.onclick = () => selectComponent(c.id);
        const nameSpan = document.createElement('span');
        nameSpan.textContent = c.name;
        const metaSpan = document.createElement('span');
        metaSpan.className = 'meta-mono';
        metaSpan.textContent = (c.origin === 'local' ? 'Local · ' : '') + (c.types ? c.types.length + 'T / ' : '') + c.variables.length + 'V';
        btn.appendChild(nameSpan);
        btn.appendChild(metaSpan);
        listEl.appendChild(btn);
      });
    }

    function selectComponent(id) {
      selectedCompId = id;
      renderComponentList();
      renderComponentDetail();
    }

    function renderComponentDetail() {
      if (!registryState) return;
      const comp = registryState.components.find((c) => c.id === selectedCompId);
      const container = document.getElementById('comp-detail');
      if (!comp) return;
      const typesHtml = (comp.types || []).map((t) =>
        '<div class="spec-card"><div class="spec-title">' + esc(t.name) + '</div><div class="meta-mono">type="' + esc(t.id) + '"</div><p class="spec-sub" style="margin-top:6px;">' + esc(t.whenToUse || t.description || '') + '</p></div>'
      ).join('') || '<div class="meta-mono">기본 Standard Type 사용</div>';

      const varsHtml = (comp.variables || []).map((v) =>
        '<div class="spec-card"><div class="spec-title">' + esc(v.name) + '</div><div class="meta-mono">variable="' + esc(v.id) + '"</div><div class="meta-mono" style="margin-top:6px;">' +
          Object.entries(v.tokenBindings || {}).map(([k, val]) => esc(k) + ': ' + esc(val)).join('<br>') +
        '</div></div>'
      ).join('');

      container.innerHTML =
        '<div style="display:flex; justify-content:space-between; align-items:start; gap:12px; border-bottom:1px solid var(--border); padding-bottom:12px;">' +
          '<div><h2 style="font-size:18px; font-weight:800;">' + esc(comp.name) + '</h2><p class="desc">' + esc(comp.description) + '</p>' +
          (comp.sourceFile ? '<div class="meta-mono" style="margin-top:4px;">📄 ' + esc(comp.sourceFile) + '</div>' : '') +
          (comp.origin === 'local' ? '<div class="meta-mono" style="margin-top:4px;">내부 감지 컴포넌트 (Local)' + (comp.composedOf && comp.composedOf.length ? ' · composedOf: ' + esc(comp.composedOf.join(', ')) : '') + '</div>' : '') + '</div>' +
          '<span class="badge">' + esc(comp.category) + '</span>' +
        '</div>' +
        '<h3 style="font-size:13px; margin-top:16px;">1. Types (' + ((comp.types || []).length) + ')</h3>' +
        '<div class="cards">' + typesHtml + '</div>' +
        '<h3 style="font-size:13px; margin-top:18px;">2. Variables &amp; Token Bindings (' + ((comp.variables || []).length) + ')</h3>' +
        '<div class="cards">' + varsHtml + '</div>' +
        '<h3 style="font-size:13px; margin-top:18px;">3. 토큰 사용 (이름 · 값 · 사용 위치)</h3>' +
        tokenUsageHtml(comp.id);
      loadTokenUsage();
    }

    async function syncRegistry() {
      try {
        const res = await fetch('/api/studio/sync', { method: 'POST' });
        const data = await res.json();
        if (data.success) {
          registryState = data.registry;
          tokenUsageState = null;
          document.getElementById('comp-count').textContent = registryState.components.length;
          renderComponentList();
          renderComponentDetail();
          var syncWarnings = [];
          (data.specErrors || []).forEach(function (e) { syncWarnings.push('무효한 컴포넌트 스펙 ' + e.file + ': ' + (e.errors || []).join('; ')); });
          (data.templateErrors || []).forEach(function (e) { syncWarnings.push('템플릿 오류: ' + e); });
          if (syncWarnings.length) {
            showToast('⚠ ' + data.componentCount + '개 컴포넌트 스캔 완료 — ' + syncWarnings.join(' / ') + ' — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요');
          } else {
            var localCount = (data.localComponents || []).filter(function (c) { return c.registered; }).length;
            showToast('✓ ' + data.componentCount + '개 컴포넌트 스캔 및 CSS 재컴파일 완료' + (localCount ? ' (내부 감지 ' + localCount + '개)' : ''));
          }
        } else {
          showToast('❌ ' + (data.error || '컴포넌트 동기화 실패'));
        }
      } catch (e) {
        showToast('❌ 컴포넌트 동기화 실패: ' + e.message);
      }
    }

    async function saveRegistry() {
      if (!registryState) return;
      try {
        const res = await fetch('/api/studio/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ registry: registryState }),
        });
        const data = await res.json();
        if (data.success) {
          tokenUsageState = null; renderComponentDetail();
          var saveWarnings = [];
          (data.specErrors || []).forEach(function (e) { saveWarnings.push('무효한 컴포넌트 스펙 ' + e.file + ': ' + (e.errors || []).join('; ')); });
          (data.templateErrors || []).forEach(function (e) { saveWarnings.push('템플릿 오류: ' + e); });
          if (saveWarnings.length) {
            showToast('⚠ SSOT 저장 완료 — ' + saveWarnings.join(' / ') + ' — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요');
          } else {
            showToast('✓ SSOT 레지스트리 및 CSS 저장 완료');
          }
        }
        else { showToast('❌ ' + (data.error || 'SSOT 저장 실패')); }
      } catch (e) {
        showToast('❌ SSOT 저장 실패: ' + e.message);
      }
    }

    function copyAiPrompt() {
      navigator.clipboard.writeText(AI_PROMPT);
      showToast('✓ AI 컴포넌트 요청 프롬프트 복사됨');
    }

    function resetSampleJson() {
      document.getElementById('ai-spec-json').value = JSON.stringify(SAMPLE_SPEC, null, 2);
    }

    async function submitAiComponent() {
      const statusEl = document.getElementById('submit-status');
      try {
        const spec = JSON.parse(document.getElementById('ai-spec-json').value);
        const res = await fetch('/api/studio/components', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ spec }),
        });
        const data = await res.json();
        if (!data.success) {
          statusEl.textContent = '❌ ' + (data.errors || []).join(' | ');
          statusEl.style.color = 'var(--danger)';
          return;
        }
        registryState = data.registry;
        tokenUsageState = null;
        selectedCompId = data.component.id;
        document.getElementById('comp-count').textContent = registryState.components.length;
        renderComponentList();
        renderComponentDetail();
        switchTab('components');
        var submitWarnings = [];
        (data.specErrors || []).forEach(function (e) { submitWarnings.push('무효한 컴포넌트 스펙 ' + e.file + ': ' + (e.errors || []).join('; ')); });
        (data.templateErrors || []).forEach(function (e) { submitWarnings.push('템플릿 오류: ' + e); });
        if (submitWarnings.length) {
          showToast('⚠ ' + data.component.id + ' 반영 완료 — ' + submitWarnings.join(' / ') + ' — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요');
        } else {
          showToast('✓ ' + data.component.id + ' 스캐폴딩 & 전체 반영 완료!');
        }
      } catch (e) {
        statusEl.textContent = '❌ JSON 오류: ' + e.message;
        statusEl.style.color = 'var(--danger)';
      }
    }

    async function saveQuickTokens() {
      try {
      const resGet = await fetch('/api/tokens');
      const cur = await resGet.json();
      // Unified SSOT paths: primary is the semantic token
      // (theme.semantic.primary -> --atom-color-primary) and the
      // default radius is palette.radius.md (--atom-radius-md).
      // Writing anywhere else (the old top-level color.brand section)
      // saved successfully without changing either variable.
      const primary = document.getElementById('quick-primary').value.trim();
      const radius = document.getElementById('quick-radius').value.trim();
      if (primary && cur.theme && cur.theme.semantic && cur.theme.semantic.primary) {
        cur.theme.semantic.primary.$value = primary;
        // The active preset block is emitted after the semantic block
        // and wins, so a semantic-only edit never reaches the screen
        // (and the save gate now refuses it). Carry the quick edit
        // into the active preset binding it customizes.
        const preset = cur.theme.presets && cur.theme.presets[cur.theme.activeThemeId];
        if (preset) {
          if (preset.tokens && preset.tokens.primary) preset.tokens.primary.$value = primary;
          if (typeof preset.brandColor === 'string') preset.brandColor = primary;
        }
      }
      if (radius && cur.palette && cur.palette.radius && cur.palette.radius.md) {
        cur.palette.radius.md.$value = radius;
      }
      const res = await fetch('/api/tokens', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cur) });
      const d = await res.json();
      if (d.success) {
        tokenUsageState = null; renderComponentDetail();
        var tokenWarnings = [];
        (d.specErrors || []).forEach(function (e) { tokenWarnings.push('무효한 컴포넌트 스펙 ' + e.file + ': ' + (e.errors || []).join('; ')); });
        (d.templateErrors || []).forEach(function (e) { tokenWarnings.push('템플릿 오류: ' + e); });
        if (tokenWarnings.length) { showToast('⚠ tokens.json & atom-ui.css 재컴파일 완료 — ' + tokenWarnings.join(' / ') + ' — 재생성된 manifest·AI 지침이 빌드할 수 없는 컴포넌트를 사용 가능으로 적고 있어요'); }
        else { showToast('✓ tokens.json & atom-ui.css 재컴파일 완료'); }
      }
      else { showToast('❌ ' + (d.error || '토큰 저장 실패')); }
      } catch (e) {
        showToast('❌ 토큰 저장 실패: ' + e.message);
      }
    }

    resetSampleJson();
    loadRegistry();
  </script>
</body>
</html>`;
}
