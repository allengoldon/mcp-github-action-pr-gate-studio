/*
 * DevPulse AI-Ready PR Gate Studio — Zero-Upload Browser Controller
 * Strict CSP compatible: DOM createElement/textContent only, zero eval, connect-src 'none'.
 */
(function () {
  "use strict";

  var Engine = window.PrGateEngine;
  if (!Engine) {
    return;
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function clearNode(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function showToast(msg) {
    var old = document.getElementById("pr-gate-toast");
    if (old && old.parentNode) {
      old.parentNode.removeChild(old);
    }
    var toast = el("div", "toast", msg);
    toast.id = "pr-gate-toast";
    document.body.appendChild(toast);
    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 2300);
  }

  function fallbackCopy(str, label) {
    var area = el("textarea", "sr-only-copy");
    area.value = str;
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
      showToast("Copied " + (label || "output") + " to clipboard.");
    } catch (_e) {
      showToast("Copy failed — select and copy manually.");
    }
    if (area.parentNode) {
      area.parentNode.removeChild(area);
    }
  }

  function copyText(text, label) {
    var str = String(text || "");
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(str).then(function () {
        showToast("Copied " + (label || "output") + " to clipboard.");
      }, function () {
        fallbackCopy(str, label);
      });
    } else {
      fallbackCopy(str, label);
    }
  }

  function downloadFile(filename, content, mimeType) {
    var blob = new Blob([String(content || "")], { type: mimeType || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = el("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    if (a.parentNode) {
      a.parentNode.removeChild(a);
    }
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    showToast("Downloaded " + filename);
  }

  function initTheme() {
    var btn = document.getElementById("pr-gate-theme-toggle");
    var saved = "";
    try {
      saved = localStorage.getItem("devpulse_pr_gate_theme") || "";
    } catch (_e) {
      saved = "";
    }
    if (saved === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    }
    if (btn) {
      btn.textContent = document.documentElement.getAttribute("data-theme") === "dark" ? "Light Mode" : "Dark Mode";
      btn.addEventListener("click", function () {
        var isDark = document.documentElement.getAttribute("data-theme") === "dark";
        var next = isDark ? "light" : "dark";
        if (next === "dark") {
          document.documentElement.setAttribute("data-theme", "dark");
        } else {
          document.documentElement.removeAttribute("data-theme");
        }
        btn.textContent = next === "dark" ? "Light Mode" : "Dark Mode";
        try {
          localStorage.setItem("devpulse_pr_gate_theme", next);
        } catch (_err) {
          // ignore storage denial
        }
      });
    }
  }

  var initialAudit = Engine.AUDIT_PRESETS.passing_pr;
  var initialWf = Engine.WORKFLOW_PRESETS.standard;

  var state = {
    activeTab: "auditor",
    audit: {
      openapiBaseline: initialAudit.openapiBaseline,
      openapiCurrent: initialAudit.openapiCurrent,
      headersText: initialAudit.headersText,
      llmsTxt: initialAudit.llmsTxt,
      robotsTxt: initialAudit.robotsTxt,
      hasLlmsFull: initialAudit.hasLlmsFull,
      codeSnippet: initialAudit.codeSnippet,
      dockerfileText: initialAudit.dockerfileText || "",
      minHeadersGrade: initialAudit.minHeadersGrade,
      requireHeaders: false,
      requireAiReadiness: false,
      scanSecrets: true,
      scanDockerfile: true,
      failOn: initialAudit.failOn
    },
    workflow: {
      branches: initialWf.branches,
      targetDir: initialWf.targetDir,
      openapiBaseline: initialWf.openapiBaseline,
      openapiCurrent: initialWf.openapiCurrent,
      headersFile: initialWf.headersFile,
      minHeadersGrade: initialWf.minHeadersGrade,
      requireHeaders: initialWf.requireHeaders,
      llmsTxt: initialWf.llmsTxt,
      robotsTxt: initialWf.robotsTxt,
      requireAiReadiness: initialWf.requireAiReadiness,
      scanSecrets: initialWf.scanSecrets,
      scanDockerfile: true,
      failOn: initialWf.failOn,
      exitCode: initialWf.exitCode,
      writeStepSummary: initialWf.writeStepSummary,
      uploadArtifact: initialWf.uploadArtifact
    },
    bridge: {
      selectedActors: ["website-tech-stack-headers-mcp", "github-repo-adoption-health-mcp", "api-changelog-breaking-monitor"],
      mode: "apify-bridge",
      clientId: "cursor"
    }
  };

  function makeField(labelText, controlEl) {
    var wrap = el("div", "field-group");
    var lbl = el("label", "", labelText);
    if (controlEl.id) {
      lbl.setAttribute("for", controlEl.id);
    }
    wrap.appendChild(lbl);
    wrap.appendChild(controlEl);
    return wrap;
  }

  function makeSelect(id, options, currentVal) {
    var sel = el("select", "select-input");
    sel.id = id;
    options.forEach(function (opt) {
      var o = el("option", "", opt.label);
      o.value = opt.value;
      if (opt.value === currentVal) {
        o.selected = true;
      }
      sel.appendChild(o);
    });
    return sel;
  }

  function makeKpiBox(label, value, sub, colorCls) {
    var box = el("div", "kpi-box");
    box.appendChild(el("div", "kpi-label", label));
    box.appendChild(el("div", "kpi-value " + (colorCls || ""), value));
    if (sub) {
      box.appendChild(el("div", "kpi-sub", sub));
    }
    return box;
  }

  function renderAuditorPanel(container) {
    clearNode(container);

    var card = el("div", "card");
    var topBar = el("div", "toolbar-row");
    var titleWrap = el("div");
    titleWrap.appendChild(el("h2", "pane-title", "1. Local CI Readiness Auditor (OpenAPI + CSP Headers + Dockerfile + llms.txt + SARIF 2.1.0)"));
    titleWrap.appendChild(el("div", "muted-small", "Evaluates your specs, headers, Dockerfile supply chain, AI crawler policy, and code locally — zero network calls."));
    topBar.appendChild(titleWrap);

    var presetGroup = el("div", "btn-group");
    Object.keys(Engine.AUDIT_PRESETS).forEach(function (key) {
      var preset = Engine.AUDIT_PRESETS[key];
      var btn = el("button", "btn btn-sm", preset.label);
      btn.type = "button";
      btn.addEventListener("click", function () {
        state.audit.openapiBaseline = preset.openapiBaseline;
        state.audit.openapiCurrent = preset.openapiCurrent;
        state.audit.headersText = preset.headersText;
        state.audit.llmsTxt = preset.llmsTxt;
        state.audit.robotsTxt = preset.robotsTxt;
        state.audit.hasLlmsFull = preset.hasLlmsFull;
        state.audit.codeSnippet = preset.codeSnippet;
        state.audit.dockerfileText = preset.dockerfileText || "";
        state.audit.minHeadersGrade = preset.minHeadersGrade;
        state.audit.failOn = preset.failOn;
        renderAuditorPanel(container);
      });
      presetGroup.appendChild(btn);
    });
    var clearBtn = el("button", "btn btn-sm", "Clear All");
    clearBtn.type = "button";
    clearBtn.addEventListener("click", function () {
      state.audit.openapiBaseline = "";
      state.audit.openapiCurrent = "";
      state.audit.headersText = "";
      state.audit.llmsTxt = "";
      state.audit.robotsTxt = "";
      state.audit.codeSnippet = "";
      state.audit.dockerfileText = "";
      renderAuditorPanel(container);
    });
    presetGroup.appendChild(clearBtn);
    topBar.appendChild(presetGroup);
    card.appendChild(topBar);

    var policyGrid = el("div", "form-grid");
    var minGradeSel = makeSelect("auditMinGrade", [
      { value: "A+", label: "A+ (95-100)" },
      { value: "A", label: "A (85-94)" },
      { value: "B", label: "B (70-84 · Default)" },
      { value: "C", label: "C (55-69)" },
      { value: "D", label: "D (40-54)" },
      { value: "F", label: "F (Any)" }
    ], state.audit.minHeadersGrade);
    var failOnSel = makeSelect("auditFailOn", [
      { value: "breaking,headers,secrets,dockerfile", label: "Default v0.2.0 (breaking,headers,secrets,dockerfile)" },
      { value: "breaking,headers,secrets", label: "Classic (breaking,headers,secrets)" },
      { value: "strict", label: "Strict (All 6 Pillars)" },
      { value: "none", label: "Advisory Only (none)" }
    ], state.audit.failOn);
    policyGrid.appendChild(makeField("min-headers-grade", minGradeSel));
    policyGrid.appendChild(makeField("fail-on policy", failOnSel));
    card.appendChild(policyGrid);

    var optsBar = el("div", "options-bar");
    function addToggle(id, labelTxt, checked, onChange) {
      var lbl = el("label");
      var cb = el("input");
      cb.type = "checkbox";
      cb.id = id;
      cb.checked = checked;
      cb.addEventListener("change", function () {
        onChange(cb.checked);
        refreshResults();
      });
      lbl.appendChild(cb);
      lbl.appendChild(document.createTextNode(labelTxt));
      optsBar.appendChild(lbl);
    }
    addToggle("chkLlmsFull", "llms-full.txt present (+5 pts)", state.audit.hasLlmsFull, function (v) { state.audit.hasLlmsFull = v; });
    addToggle("chkReqHeaders", "require-headers", state.audit.requireHeaders, function (v) { state.audit.requireHeaders = v; });
    addToggle("chkReqAi", "require-ai-readiness", state.audit.requireAiReadiness, function (v) { state.audit.requireAiReadiness = v; });
    addToggle("chkScanSecrets", "scan-secrets", state.audit.scanSecrets, function (v) { state.audit.scanSecrets = v; });
    addToggle("chkScanDockerfile", "scan-dockerfile (6 rules)", state.audit.scanDockerfile, function (v) { state.audit.scanDockerfile = v; });
    card.appendChild(optsBar);

    var inputsGrid = el("div", "workbench-grid");

    function addTextareaPane(id, titleText, valueText, extraCls, onInput) {
      var pane = el("div", "editor-pane");
      var hdr = el("div", "editor-header");
      var lbl = el("label", "editor-label", titleText);
      lbl.setAttribute("for", id);
      hdr.appendChild(lbl);
      pane.appendChild(hdr);
      var ta = el("textarea", "code-textarea " + (extraCls || ""));
      ta.id = id;
      ta.value = valueText;
      ta.addEventListener("input", function () {
        onInput(ta.value);
        refreshResults();
      });
      pane.appendChild(ta);
      inputsGrid.appendChild(pane);
    }

    addTextareaPane("auditOpenApiBase", "OpenAPI 3.x / Swagger 2.0 Baseline JSON", state.audit.openapiBaseline, "compact", function (v) { state.audit.openapiBaseline = v; });
    addTextareaPane("auditOpenApiCurr", "OpenAPI 3.x / Swagger 2.0 Current PR JSON", state.audit.openapiCurrent, "compact", function (v) { state.audit.openapiCurrent = v; });
    addTextareaPane("auditHeaders", "HTTP Security Headers (_headers / vercel.json / curl -I)", state.audit.headersText, "compact", function (v) { state.audit.headersText = v; });
    addTextareaPane("auditCodeSnippet", "Code / Config Diff Snippet (Secret & SSRF Scan)", state.audit.codeSnippet, "compact", function (v) { state.audit.codeSnippet = v; });
    addTextareaPane("auditLlmsTxt", "llms.txt Manifest", state.audit.llmsTxt, "compact", function (v) { state.audit.llmsTxt = v; });
    addTextareaPane("auditRobotsTxt", "robots.txt (14 AI Crawlers & Sitemap)", state.audit.robotsTxt, "compact", function (v) { state.audit.robotsTxt = v; });
    addTextareaPane("auditDockerfile", "Dockerfile Supply-Chain Hygiene (6 Rules · :latest, root USER, curl|sh, ENV secrets)", state.audit.dockerfileText, "compact", function (v) { state.audit.dockerfileText = v; });

    card.appendChild(inputsGrid);
    container.appendChild(card);

    var resultsMount = el("div");
    resultsMount.id = "auditResultsMount";
    container.appendChild(resultsMount);

    minGradeSel.addEventListener("change", function () {
      state.audit.minHeadersGrade = minGradeSel.value;
      refreshResults();
    });
    failOnSel.addEventListener("change", function () {
      state.audit.failOn = failOnSel.value;
      refreshResults();
    });

    function refreshResults() {
      clearNode(resultsMount);
      var report = Engine.runFullPrGateAudit(state.audit);
      var mdReport = Engine.renderPrGateMarkdown(report);
      var sarifReport = Engine.renderPrGateSarif(report);
      var jsonReport = JSON.stringify(report, null, 2);

      var resCard = el("div", "card");
      var resHeader = el("div", "toolbar-row");
      resHeader.appendChild(el("h3", "pane-title", "PR Gate Readiness Verdict & Diagnostic Report"));
      var exportBtns = el("div", "btn-group");
      var copyMdBtn = el("button", "btn btn-sm btn-primary", "Copy Summary Markdown");
      copyMdBtn.type = "button";
      copyMdBtn.addEventListener("click", function () { copyText(mdReport, "PR Gate Markdown Summary"); });
      var copySarifBtn = el("button", "btn btn-sm", "Copy SARIF 2.1.0");
      copySarifBtn.type = "button";
      copySarifBtn.addEventListener("click", function () { copyText(sarifReport, "OASIS SARIF 2.1.0 Report"); });
      var dlSarifBtn = el("button", "btn btn-sm", "Download .sarif");
      dlSarifBtn.type = "button";
      dlSarifBtn.addEventListener("click", function () { downloadFile("devpulse-pr-gate.sarif", sarifReport, "application/sarif+json;charset=utf-8"); });
      var dlMdBtn = el("button", "btn btn-sm", "Download .md");
      dlMdBtn.type = "button";
      dlMdBtn.addEventListener("click", function () { downloadFile("devpulse-pr-gate-summary.md", mdReport, "text/markdown;charset=utf-8"); });
      var dlJsonBtn = el("button", "btn btn-sm", "Download .json");
      dlJsonBtn.type = "button";
      dlJsonBtn.addEventListener("click", function () { downloadFile("devpulse-pr-gate-report.json", jsonReport, "application/json;charset=utf-8"); });
      var toWfBtn = el("button", "btn btn-sm", "Sync Policy to Workflow YAML →");
      toWfBtn.type = "button";
      toWfBtn.addEventListener("click", function () {
        state.workflow.minHeadersGrade = state.audit.minHeadersGrade;
        state.workflow.requireHeaders = state.audit.requireHeaders;
        state.workflow.requireAiReadiness = state.audit.requireAiReadiness;
        state.workflow.scanSecrets = state.audit.scanSecrets;
        state.workflow.scanDockerfile = state.audit.scanDockerfile;
        state.workflow.failOn = state.audit.failOn;
        activateTab("workflow");
      });
      exportBtns.appendChild(copyMdBtn);
      exportBtns.appendChild(copySarifBtn);
      exportBtns.appendChild(dlSarifBtn);
      exportBtns.appendChild(dlMdBtn);
      exportBtns.appendChild(dlJsonBtn);
      exportBtns.appendChild(toWfBtn);
      resHeader.appendChild(exportBtns);
      resCard.appendChild(resHeader);

      var alertCls = report.gate.overall_status === "PASS" ? "is-ok" : (report.gate.overall_status === "WARN" ? "is-warn" : "is-err");
      var alertTxt = report.gate.passed
        ? "GATE PASSED (" + report.gate.overall_status + ") — Readiness Grade " + report.readiness.grade + " (" + report.readiness.score + "/100). Ready to merge."
        : "GATE BLOCKED (" + report.gate.overall_status + ") — " + report.gate.triggers.join(" ");
      resCard.appendChild(el("div", "status-alert " + alertCls, alertTxt));

      var kpiRow = el("div", "kpi-grid");
      var gradeColor = (report.readiness.grade === "A+" || report.readiness.grade === "A") ? "kpi-success" : (report.readiness.grade === "B" ? "kpi-info" : "kpi-danger");
      kpiRow.appendChild(makeKpiBox("CI Readiness Grade", report.readiness.grade + " (" + report.readiness.score + "/100)", "Unified PR score", gradeColor));
      kpiRow.appendChild(makeKpiBox("OpenAPI Breaking", String(report.checks.openapi.breakingCount), report.checks.openapi.status, report.checks.openapi.breakingCount > 0 ? "kpi-danger" : "kpi-success"));
      kpiRow.appendChild(makeKpiBox("Headers / CSP Grade", report.checks.headers.grade, report.checks.headers.score !== null ? report.checks.headers.score + "/100" : report.checks.headers.status, report.checks.headers.status === "FAIL" ? "kpi-danger" : "kpi-accent"));
      kpiRow.appendChild(makeKpiBox("AI Readiness", report.checks.ai_readiness.score + "/100", report.checks.ai_readiness.status, report.checks.ai_readiness.score >= 70 ? "kpi-success" : "kpi-warn"));
      kpiRow.appendChild(makeKpiBox("Secret & SSRF", String(report.checks.security.findingsCount), report.checks.security.status, report.checks.security.findingsCount > 0 ? "kpi-danger" : "kpi-success"));
      kpiRow.appendChild(makeKpiBox("Dockerfile", String(report.checks.dockerfile.findingsCount), report.checks.dockerfile.status, report.checks.dockerfile.findingsCount > 0 ? "kpi-danger" : "kpi-success"));
      resCard.appendChild(kpiRow);

      if (report.findings.length > 0) {
        var wrap = el("div", "table-wrap mt-sm");
        var tbl = el("table", "data-table");
        var thead = el("thead");
        var hr = el("tr");
        ["Pillar", "Rule ID", "Severity", "Target", "Detail & Remediation"].forEach(function (h) {
          hr.appendChild(el("th", "", h));
        });
        thead.appendChild(hr);
        tbl.appendChild(thead);

        var tbody = el("tbody");
        report.findings.forEach(function (f) {
          var tr = el("tr");
          tr.appendChild(el("td", "", f.pillar));
          var ruleTd = el("td");
          ruleTd.appendChild(el("code", "", f.rule_id));
          tr.appendChild(ruleTd);
          var sevTd = el("td");
          var sevBadge = (f.severity === "BREAKING" || f.severity === "CRITICAL" || f.severity === "HIGH") ? "badge-fail" : (f.severity === "MEDIUM" ? "badge-warn" : "badge-info");
          sevTd.appendChild(el("span", "badge " + sevBadge, f.severity));
          tr.appendChild(sevTd);
          tr.appendChild(el("td", "", f.target));
          var detTd = el("td");
          detTd.appendChild(el("div", "", f.detail));
          detTd.appendChild(el("div", "muted-small", "Fix: " + f.remediation));
          tr.appendChild(detTd);
          tbody.appendChild(tr);
        });
        tbl.appendChild(tbody);
        wrap.appendChild(tbl);
        resCard.appendChild(wrap);
      } else {
        resCard.appendChild(el("div", "status-alert is-ok mt-sm", "Zero findings across OpenAPI, Security Headers, AI Readiness, and Secret/SSRF checks."));
      }

      resultsMount.appendChild(resCard);
    }

    refreshResults();
  }

  function renderWorkflowPanel(container) {
    clearNode(container);
    var card = el("div", "card");

    var topBar = el("div", "toolbar-row");
    var titleWrap = el("div");
    titleWrap.appendChild(el("h2", "pane-title", "2. 1-Click .github/workflows/ai-ready-pr-gate.yml Generator"));
    titleWrap.appendChild(el("div", "muted-small", "Configures allengoldon/devpulse-ai-ready-pr-gate@v1 for GitHub Actions and local CLI parity."));
    topBar.appendChild(titleWrap);

    var presetBtns = el("div", "btn-group");
    Object.keys(Engine.WORKFLOW_PRESETS).forEach(function (k) {
      var p = Engine.WORKFLOW_PRESETS[k];
      var b = el("button", "btn btn-sm", p.label);
      b.type = "button";
      b.addEventListener("click", function () {
        Object.keys(p).forEach(function (prop) {
          if (prop !== "label") {
            state.workflow[prop] = p[prop];
          }
        });
        renderWorkflowPanel(container);
      });
      presetBtns.appendChild(b);
    });
    topBar.appendChild(presetBtns);
    card.appendChild(topBar);

    var grid = el("div", "form-grid");
    function addTextInput(id, label, val, onChange) {
      var inp = el("input", "text-input mono");
      inp.type = "text";
      inp.id = id;
      inp.value = val;
      inp.addEventListener("input", function () {
        onChange(inp.value);
        refreshYaml();
      });
      grid.appendChild(makeField(label, inp));
    }

    addTextInput("wfBranches", "Trigger branches (comma-separated)", state.workflow.branches, function (v) { state.workflow.branches = v; });
    addTextInput("wfTargetDir", "target-dir", state.workflow.targetDir, function (v) { state.workflow.targetDir = v; });
    addTextInput("wfOpenapiBase", "openapi-baseline (optional)", state.workflow.openapiBaseline, function (v) { state.workflow.openapiBaseline = v; });
    addTextInput("wfOpenapiCurr", "openapi-current (optional)", state.workflow.openapiCurrent, function (v) { state.workflow.openapiCurrent = v; });
    addTextInput("wfHeadersFile", "headers-file (_headers / vercel.json)", state.workflow.headersFile, function (v) { state.workflow.headersFile = v; });
    addTextInput("wfLlmsTxt", "llms-txt path (optional)", state.workflow.llmsTxt, function (v) { state.workflow.llmsTxt = v; });
    addTextInput("wfRobotsTxt", "robots-txt path (optional)", state.workflow.robotsTxt, function (v) { state.workflow.robotsTxt = v; });
    addTextInput("wfFailOn", "fail-on (none, strict, or comma list)", state.workflow.failOn, function (v) { state.workflow.failOn = v; });
    addTextInput("wfExitCode", "exit-code", state.workflow.exitCode, function (v) { state.workflow.exitCode = v; });

    var wfGradeSel = makeSelect("wfMinGrade", [
      { value: "A+", label: "A+" },
      { value: "A", label: "A" },
      { value: "B", label: "B (Default)" },
      { value: "C", label: "C" },
      { value: "D", label: "D" },
      { value: "F", label: "F" }
    ], state.workflow.minHeadersGrade);
    wfGradeSel.addEventListener("change", function () {
      state.workflow.minHeadersGrade = wfGradeSel.value;
      refreshYaml();
    });
    grid.appendChild(makeField("min-headers-grade", wfGradeSel));
    card.appendChild(grid);

    var opts = el("div", "options-bar");
    function addWfCheck(id, text, checked, onChange) {
      var lbl = el("label");
      var cb = el("input");
      cb.type = "checkbox";
      cb.id = id;
      cb.checked = checked;
      cb.addEventListener("change", function () {
        onChange(cb.checked);
        refreshYaml();
      });
      lbl.appendChild(cb);
      lbl.appendChild(document.createTextNode(text));
      opts.appendChild(lbl);
    }
    addWfCheck("wfReqHeaders", "require-headers", state.workflow.requireHeaders, function (v) { state.workflow.requireHeaders = v; });
    addWfCheck("wfReqAi", "require-ai-readiness", state.workflow.requireAiReadiness, function (v) { state.workflow.requireAiReadiness = v; });
    addWfCheck("wfScanSec", "scan-secrets", state.workflow.scanSecrets, function (v) { state.workflow.scanSecrets = v; });
    addWfCheck("wfStepSum", "write-step-summary", state.workflow.writeStepSummary, function (v) { state.workflow.writeStepSummary = v; });
    addWfCheck("wfArtifact", "upload-artifact@v4 step", state.workflow.uploadArtifact, function (v) { state.workflow.uploadArtifact = v; });
    card.appendChild(opts);

    var outGrid = el("div", "workbench-grid");
    var yamlPane = el("div", "editor-pane");
    var yamlHdr = el("div", "editor-header");
    yamlHdr.appendChild(el("span", "pane-title", ".github/workflows/ai-ready-pr-gate.yml"));
    var yamlBtns = el("div", "btn-group");
    var copyYamlBtn = el("button", "btn btn-sm btn-primary", "Copy Workflow YAML");
    copyYamlBtn.type = "button";
    var dlYamlBtn = el("button", "btn btn-sm", "Download ai-ready-pr-gate.yml");
    dlYamlBtn.type = "button";
    yamlBtns.appendChild(copyYamlBtn);
    yamlBtns.appendChild(dlYamlBtn);
    yamlHdr.appendChild(yamlBtns);
    yamlPane.appendChild(yamlHdr);
    var yamlArea = el("textarea", "code-textarea tall output-area");
    yamlArea.id = "wfYamlOutput";
    yamlArea.readOnly = true;
    yamlPane.appendChild(yamlArea);
    outGrid.appendChild(yamlPane);

    var cliPane = el("div", "editor-pane");
    var cliHdr = el("div", "editor-header");
    cliHdr.appendChild(el("span", "pane-title", "Equivalent Local Python CLI Command"));
    var copyCliBtn = el("button", "btn btn-sm", "Copy CLI Command");
    copyCliBtn.type = "button";
    cliHdr.appendChild(copyCliBtn);
    cliPane.appendChild(cliHdr);
    var cliArea = el("textarea", "code-textarea tall output-area");
    cliArea.id = "wfCliOutput";
    cliArea.readOnly = true;
    cliPane.appendChild(cliArea);
    outGrid.appendChild(cliPane);

    card.appendChild(outGrid);
    container.appendChild(card);

    function refreshYaml() {
      yamlArea.value = Engine.buildWorkflowYaml(state.workflow);
      cliArea.value = Engine.buildCliCommand(state.workflow);
    }

    copyYamlBtn.addEventListener("click", function () { copyText(yamlArea.value, ".github/workflows/ai-ready-pr-gate.yml"); });
    dlYamlBtn.addEventListener("click", function () { downloadFile("ai-ready-pr-gate.yml", yamlArea.value, "text/yaml;charset=utf-8"); });
    copyCliBtn.addEventListener("click", function () { copyText(cliArea.value, "CLI Command"); });

    refreshYaml();
  }

  function renderBridgePanel(container) {
    clearNode(container);
    var card = el("div", "card");
    card.appendChild(el("h2", "pane-title", "3. 24/7 Post-Merge Apify Actors & MCP Bridge Config Generator"));
    card.appendChild(el("p", "muted-small", "Pair pre-merge PR gating with continuous live production checks using website-tech-stack-headers-mcp, github-repo-adoption-health-mcp, and DevPulse Apify MCPs."));

    var controls = el("div", "form-grid");
    var modeSel = makeSelect("bridgeModeSel", [
      { value: "apify-bridge", label: "Hosted Apify Cloud MCP (@apify/actors-mcp-server)" },
      { value: "uvx", label: "Local Zero-Clone uvx Stdio MCP" }
    ], state.bridge.mode);
    var clientSel = makeSelect("bridgeClientSel", [
      { value: "cursor", label: "Cursor / Claude Desktop (.cursor/mcp.json)" },
      { value: "vscode", label: "VS Code (.vscode/mcp.json)" }
    ], state.bridge.clientId);
    controls.appendChild(makeField("Transport Mode", modeSel));
    controls.appendChild(makeField("Target AI IDE", clientSel));
    card.appendChild(controls);

    var checklist = el("div", "checklist-grid mt-xs");
    Engine.APIFY_ACTORS.forEach(function (actor) {
      var lbl = el("label", "check-item");
      var cb = el("input");
      cb.type = "checkbox";
      cb.checked = state.bridge.selectedActors.indexOf(actor.id) !== -1;
      cb.addEventListener("change", function () {
        if (cb.checked) {
          if (state.bridge.selectedActors.indexOf(actor.id) === -1) {
            state.bridge.selectedActors.push(actor.id);
          }
        } else {
          state.bridge.selectedActors = state.bridge.selectedActors.filter(function (x) { return x !== actor.id; });
        }
        refreshBridge();
      });
      var info = el("div");
      info.appendChild(el("strong", "", actor.id));
      info.appendChild(el("div", "muted-small", actor.tools.join(", ")));
      lbl.appendChild(cb);
      lbl.appendChild(info);
      checklist.appendChild(lbl);
    });
    card.appendChild(checklist);

    var outHdr = el("div", "editor-header mt-md");
    outHdr.appendChild(el("span", "pane-title", "Generated MCP Client JSON Config"));
    var copyBridgeBtn = el("button", "btn btn-sm btn-primary", "Copy MCP JSON");
    copyBridgeBtn.type = "button";
    outHdr.appendChild(copyBridgeBtn);
    card.appendChild(outHdr);

    var outArea = el("textarea", "code-textarea output-area mt-xs");
    outArea.id = "bridgeConfigOutput";
    outArea.readOnly = true;
    card.appendChild(outArea);
    container.appendChild(card);

    function refreshBridge() {
      outArea.value = Engine.buildApifyMcpConfig(state.bridge.selectedActors, state.bridge.mode, state.bridge.clientId);
    }

    modeSel.addEventListener("change", function () { state.bridge.mode = modeSel.value; refreshBridge(); });
    clientSel.addEventListener("change", function () { state.bridge.clientId = clientSel.value; refreshBridge(); });
    copyBridgeBtn.addEventListener("click", function () { copyText(outArea.value, "MCP Bridge Config JSON"); });
    refreshBridge();
  }

  function renderActiveTab(tabId) {
    var hubMount = document.getElementById("pr-gate-hub-mount");
    if (!hubMount) {
      return;
    }
    state.activeTab = tabId;
    if (tabId === "workflow") {
      renderWorkflowPanel(hubMount);
    } else if (tabId === "bridge") {
      renderBridgePanel(hubMount);
    } else {
      renderAuditorPanel(hubMount);
    }
  }

  function activateTab(tabId) {
    var buttons = document.querySelectorAll("[data-pr-gate-tab]");
    for (var i = 0; i < buttons.length; i += 1) {
      var b = buttons[i];
      var isMatch = b.getAttribute("data-pr-gate-tab") === tabId;
      if (isMatch) {
        b.classList.add("active");
        b.setAttribute("aria-selected", "true");
      } else {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      }
    }
    renderActiveTab(tabId);
  }

  function init() {
    initTheme();
    var pageType = document.body.getAttribute("data-tool-page") || "";
    var hubMount = document.getElementById("pr-gate-hub-mount");
    var toolMount = document.getElementById("pr-gate-tool-mount");

    if (hubMount) {
      var tabButtons = document.querySelectorAll("[data-pr-gate-tab]");
      for (var i = 0; i < tabButtons.length; i += 1) {
        (function (btn) {
          btn.addEventListener("click", function () {
            activateTab(btn.getAttribute("data-pr-gate-tab"));
          });
        })(tabButtons[i]);
      }
      renderActiveTab("auditor");
    } else if (toolMount) {
      if (pageType === "workflow") {
        renderWorkflowPanel(toolMount);
      } else if (pageType === "bridge") {
        renderBridgePanel(toolMount);
      } else {
        renderAuditorPanel(toolMount);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
