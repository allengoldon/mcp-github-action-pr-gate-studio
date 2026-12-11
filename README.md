# DevPulse AI-Ready PR Gate Studio

**100% Client-Side Zero-Upload CI Readiness Scorer (`A+`–`F`), OpenAPI & CSP/Headers Pre-Commit Auditor, and `.github/workflows/ai-ready-pr-gate.yml` Generator**

Live GitHub Pages: `https://allengoldon.github.io/mcp-github-action-pr-gate-studio/`  
Reusable GitHub Composite Action: [`allengoldon/devpulse-ai-ready-pr-gate@v1`](https://github.com/allengoldon/devpulse-ai-ready-pr-gate)

## Capabilities

- **CI Readiness Auditor (`A+`–`F` Score)**: Paste or inspect OpenAPI 3.x / Swagger 2.0 JSON specs (baseline vs. current breaking-change diff with `$ref` and `allOf` resolution), HTTP security headers / CSP (`_headers`, `vercel.json`, `headers.txt`), `llms.txt` & 14-bot `robots.txt` AI readiness, and code/config snippets for hardcoded secrets or SSRF risks — 100% locally in browser memory.
- **1-Click `.github/workflows/ai-ready-pr-gate.yml` Builder**: Configure `allengoldon/devpulse-ai-ready-pr-gate@v1` inputs (`target-dir`, `openapi-baseline`, `openapi-current`, `headers-file`, `min-headers-grade`, `require-headers`, `llms-txt`, `robots-txt`, `require-ai-readiness`, `scan-secrets`, `fail-on`, `exit-code`), preview the local CLI command, and copy or download the ready-to-commit workflow YAML.
- **24/7 Post-Merge Apify & MCP Bridge**: Pair pre-merge PR gating with continuous live production checks using `website-tech-stack-headers-mcp`, `github-repo-adoption-health-mcp`, `api-changelog-breaking-monitor`, `ai-site-seo-llms-audit-mcp`, and `domain-tls-dns-security-mcp`.
- **Strict Zero-Upload CSP**: Enforces `default-src 'none'; connect-src 'none'` with zero external CDNs, zero telemetry, and zero `innerHTML`.

## Local Build & Verification

```bash
python3 -B scripts/build_site.py
python3 -B -m unittest discover -s tests -v
```
