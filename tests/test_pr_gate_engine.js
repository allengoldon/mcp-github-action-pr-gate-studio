(function () {
  "use strict";

  function assert(cond, msg) {
    if (!cond) {
      throw new Error("ASSERTION FAILED: " + msg);
    }
  }

  function assertEqual(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error("ASSERTION FAILED (" + msg + "): expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual));
    }
  }

  var Engine = PrGateEngine;
  assert(Boolean(Engine), "PrGateEngine global must exist");

  // 1. Passing PR preset yields PASS and A+
  var passAudit = Engine.runFullPrGateAudit(Engine.AUDIT_PRESETS.passing_pr);
  assertEqual(passAudit.gate.passed, true, "passing preset passes");
  assertEqual(passAudit.gate.overall_status, "PASS", "passing preset PASS");
  assertEqual(passAudit.checks.openapi.breakingCount, 0, "passing preset 0 breaking");
  assertEqual(passAudit.checks.headers.grade, "A+", "passing preset headers A+");
  assertEqual(passAudit.readiness.grade, "A+", "passing preset unified grade A+");
  assert(passAudit.checks.ai_readiness.score >= 90, "passing preset high AI score");

  // 2. Failing OpenAPI + Weak CSP + SSRF preset catches breaking changes & headers & SSRF
  var failAudit = Engine.runFullPrGateAudit(Engine.AUDIT_PRESETS.failing_breaking_csp);
  assertEqual(failAudit.gate.passed, false, "failing preset blocks PR");
  assertEqual(failAudit.gate.overall_status, "FAIL", "failing preset FAIL");
  assert(failAudit.checks.openapi.breakingCount >= 4, "detects new required field, type change, enum narrowing, removed response field");
  assertEqual(failAudit.checks.headers.grade, "F", "weak CSP + CORS wildcard credentials gets F");
  assert(failAudit.checks.security.ssrfCount >= 2, "detects IMDS + verify=False");

  // 3. Strict Gate + Secret detection + vercel.json support
  var strictAudit = Engine.runFullPrGateAudit(Engine.AUDIT_PRESETS.blocked_ai_secret);
  assertEqual(strictAudit.gate.passed, false, "strict preset blocks PR");
  assert(strictAudit.checks.security.secretCount >= 2, "detects constructed dummy GH + AWS tokens");
  assert(strictAudit.checks.ai_readiness.robotsTxt.blockedSearchBots.length >= 4, "wildcard Disallow blocks AI search bots");

  var vercelRes = Engine.runHeadersAudit(JSON.stringify({
    headers: [{
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: "default-src 'none'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        { key: "Cross-Origin-Resource-Policy", value: "same-origin" }
      ]
    }]
  }), "A", true);
  assertEqual(vercelRes.status, "PASS", "vercel.json passes grade A");
  assertEqual(vercelRes.format, "vercel.json", "detects vercel.json format");

  // 4. OpenAPI $ref + allOf resolution + # devpulse-ignore suppression
  var baseRef = JSON.stringify({
    openapi: "3.0.3",
    paths: {
      "/items": {
        post: {
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/ItemIn" } } } },
          responses: { "200": { description: "OK" } }
        }
      }
    },
    components: {
      schemas: {
        Base: { type: "object", properties: { id: { type: "string" } } },
        ItemIn: { allOf: [{ $ref: "#/components/schemas/Base" }, { type: "object", properties: { qty: { type: "integer" } } }] }
      }
    }
  });
  var currRef = JSON.stringify({
    openapi: "3.0.3",
    paths: {
      "/items": {
        post: {
          requestBody: { required: true, content: { "application/json": { schema: { $ref: "#/components/schemas/ItemIn" } } } },
          responses: { "200": { description: "OK" } }
        }
      }
    },
    components: {
      schemas: {
        Base: { type: "object", properties: { id: { type: "integer" } } },
        ItemIn: { allOf: [{ $ref: "#/components/schemas/Base" }, { type: "object", properties: { qty: { type: "integer" } } }] }
      }
    }
  });
  var refDiff = Engine.runOpenApiAudit(baseRef, currRef);
  assertEqual(refDiff.status, "FAIL", "allOf+$ref type change caught");
  assertEqual(refDiff.breakingChanges[0].rule_id, "OPENAPI-BODY-FIELD-TYPE-CHANGED", "caught id string->integer via allOf");

  var ignoredSec = Engine.runSecuritySnippetScan("const demo = 'http://169.254.169.254/'; // devpulse-ignore", true);
  assertEqual(ignoredSec.findingsCount, 0, "devpulse-ignore suppresses line");

  // 5. Workflow YAML, Markdown report, CLI command & Apify MCP Bridge generators
  var wfYaml = Engine.buildWorkflowYaml(Engine.WORKFLOW_PRESETS.strict_release);
  assert(wfYaml.indexOf("uses: allengoldon/devpulse-ai-ready-pr-gate@v1") !== -1, "uses action v1");
  assert(wfYaml.indexOf('min-headers-grade: "A+"') !== -1, "strict min-headers-grade A+");
  assert(wfYaml.indexOf('fail-on: "strict"') !== -1, "strict fail-on");
  assert(wfYaml.indexOf('scan-dockerfile: "true"') !== -1, "v0.2.0 scan-dockerfile enabled");
  assert(wfYaml.indexOf('output-sarif: "devpulse-pr-gate.sarif"') !== -1, "v0.2.0 output-sarif configured");
  assert(wfYaml.indexOf("uses: github/codeql-action/upload-sarif@v3") !== -1, "uploads SARIF 2.1.0 to GitHub Code Scanning");

  var cliCmd = Engine.buildCliCommand(Engine.WORKFLOW_PRESETS.standard);
  assert(cliCmd.indexOf("python3 -B src/gate_cli.py") !== -1, "cli invocation");
  assert(cliCmd.indexOf("--out-sarif devpulse-pr-gate.sarif") !== -1, "cli sarif flag");

  var mdSummary = Engine.renderPrGateMarkdown(failAudit);
  assert(mdSummary.indexOf("# DevPulse AI-Ready PR Gate Report") !== -1, "markdown header");
  assert(mdSummary.indexOf("OPENAPI-") !== -1, "markdown includes findings");

  var mcpBridge = JSON.parse(Engine.buildApifyMcpConfig(["website-tech-stack-headers-mcp", "github-repo-adoption-health-mcp"], "apify-bridge", "vscode"));
  assert(Boolean(mcpBridge.servers && mcpBridge.servers["devpulse-pr-gate-apify"]), "vscode servers bridge key");
  assert(mcpBridge.servers["devpulse-pr-gate-apify"].args[3].indexOf("devpulse_labs/website-tech-stack-headers-mcp") !== -1, "includes website-tech-stack-headers-mcp");

  // 6. Dockerfile Supply-Chain 6-rule audit + # devpulse-ignore + OASIS SARIF 2.1.0 export
  assertEqual(passAudit.checks.dockerfile.status, "PASS", "hardened Dockerfile passes");
  assertEqual(passAudit.checks.dockerfile.findingsCount, 0, "hardened Dockerfile has 0 findings");

  assertEqual(failAudit.checks.dockerfile.status, "FAIL", "risky Dockerfile fails");
  var dockerRules = failAudit.checks.dockerfile.findings.map(function (f) { return f.rule_id; });
  assert(dockerRules.indexOf("DOCKER-UNPINNED-IMAGE") !== -1, "detects DOCKER-UNPINNED-IMAGE");
  assert(dockerRules.indexOf("DOCKER-ADD-REMOTE-URL") !== -1, "detects DOCKER-ADD-REMOTE-URL");
  assert(dockerRules.indexOf("DOCKER-PIPE-TO-SHELL") !== -1, "detects DOCKER-PIPE-TO-SHELL");
  assert(dockerRules.indexOf("DOCKER-CHMOD-777") !== -1, "detects DOCKER-CHMOD-777");
  assert(dockerRules.indexOf("DOCKER-ROOT-USER") !== -1, "detects DOCKER-ROOT-USER");

  var strictDockerRules = strictAudit.checks.dockerfile.findings.map(function (f) { return f.rule_id; });
  assert(strictDockerRules.indexOf("DOCKER-HARDCODED-SECRET") !== -1, "detects DOCKER-HARDCODED-SECRET");

  var ignDocker = Engine.runDockerfileAudit("FROM python:latest # devpulse-ignore: DOCKER-UNPINNED-IMAGE\nUSER 10001\n", true);
  assertEqual(ignDocker.findingsCount, 0, "devpulse-ignore suppresses Dockerfile rule");

  var sarif = JSON.parse(Engine.renderPrGateSarif(failAudit));
  assertEqual(sarif.version, "2.1.0", "SARIF version 2.1.0");
  assertEqual(sarif.runs[0].tool.driver.version, "0.2.0", "SARIF tool version 0.2.0");
  var sarifRuleIds = sarif.runs[0].results.map(function (r) { return r.ruleId; });
  assert(sarifRuleIds.indexOf("DOCKER-UNPINNED-IMAGE") !== -1, "SARIF includes DOCKER-UNPINNED-IMAGE");
  assert(sarifRuleIds.indexOf("DOCKER-PIPE-TO-SHELL") !== -1, "SARIF includes DOCKER-PIPE-TO-SHELL");
  assert(Engine.APIFY_ACTORS.length >= 7, "includes Container OSV and CISA KEV featured MCP actors");

  print("ALL_PR_GATE_JS_TESTS_PASSED=6");
})();
