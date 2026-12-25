#!/usr/bin/env python3
"""Zero-dependency static site generator for DevPulse AI-Ready PR Gate Studio."""

from __future__ import annotations

import hashlib
import html
import json
import os
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

PROJECT_ROOT = Path(__file__).resolve().parents[1]

SYNC_ROOT_FILES = (
    ".nojekyll",
    "index.html",
    "404.html",
    "sitemap.xml",
    "robots.txt",
    "llms.txt",
    "_headers",
    "manifest.webmanifest",
    "build-manifest.json",
)
SYNC_ROOT_DIRS = (
    "assets",
    "tools",
    "privacy",
    "about",
    "contact",
)


def rel_prefix(depth: int) -> str:
    return "./" if depth == 0 else "../" * depth


def rel_target(from_parts: list[str], to_parts: list[str]) -> str:
    from_dir = "/".join(from_parts) if from_parts else "."
    to_dir = "/".join(to_parts) if to_parts else "."
    rel = os.path.relpath(to_dir, from_dir)
    if rel == ".":
        return "./"
    return rel.rstrip("/") + "/"


def canonical_for(base_url: str, parts: list[str]) -> str:
    clean = base_url.rstrip("/")
    if not parts:
        return f"{clean}/"
    return f"{clean}/{'/'.join(parts)}/"


def write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


def render_ctas_section(cfg: dict[str, Any]) -> str:
    cards: list[str] = []
    for item in cfg["monetization_ctas"]:
        cards.append(
            f"""      <article class="cta-card">
        <div>
          <span class="pill">{html.escape(item["badge"])}</span>
          <h3>{html.escape(item["title"])}</h3>
          <p>{html.escape(item["description"])}</p>
        </div>
        <a class="btn btn-primary" href="{html.escape(item["url"])}" target="_blank" rel="{html.escape(item["rel"])}">{html.escape(item["cta_label"])}</a>
      </article>"""
        )

    gumroad_links: list[str] = []
    for prod in cfg["live_gumroad_products"]:
        gumroad_links.append(
            f'<a href="{html.escape(prod["url"])}" target="_blank" rel="sponsored noopener noreferrer">#{prod["num"]} {html.escape(prod["name"])} ({html.escape(prod["price"])} · LIVE)</a>'
        )

    return (
        '  <section aria-label="Production Guardian Kits &amp; Live Apify Monitors">\n'
        '    <h2 class="section-heading">Upgrade from Pre-Merge PR Gate to 24/7 Guardian &amp; All-Access Kits</h2>\n'
        '    <div class="grid-4">\n'
        + "\n".join(cards)
        + "\n    </div>\n"
        + '    <div class="card">\n'
        + '      <h3 class="pane-title">All 13 Live Gumroad Production Kits &amp; Chrome Pro Tools</h3>\n'
        + '      <p class="muted-small">One-time ownership with $0 monthly SaaS fees: '
        + " · ".join(gumroad_links)
        + "</p>\n    </div>\n  </section>"
    )


def render_apify_table(actors: list[dict[str, Any]]) -> str:
    rows: list[str] = []
    for actor in actors:
        sid = actor["id"]
        apify_url = f"https://apify.com/devpulse_labs/{sid}"
        hosted_url = f"https://mcp.apify.com/?actors=devpulse_labs/{sid}"
        github_url = f"https://github.com/allengoldon/{sid}"
        uvx_cmd = f"uvx --from git+https://github.com/allengoldon/{sid} {sid} --mcp"
        tools_html = ", ".join(f"<code>{html.escape(t)}</code>" for t in actor["tools"])
        rows.append(
            f"""          <tr>
            <td><span class="badge badge-pass">{html.escape(actor["badge"])}</span><br><strong>{html.escape(actor["name"])}</strong><br><span class="muted-small">{html.escape(actor["summary"])}</span><br><code>{html.escape(uvx_cmd)}</code></td>
            <td>{tools_html}</td>
            <td><a href="{html.escape(apify_url)}" target="_blank" rel="sponsored noopener noreferrer">Apify Store</a> · <a href="{html.escape(hosted_url)}" target="_blank" rel="sponsored noopener noreferrer">Hosted MCP</a> · <a href="{html.escape(github_url)}" target="_blank" rel="noopener noreferrer">GitHub</a></td>
          </tr>"""
        )
    return f"""  <section class="card" aria-label="Live Post-Merge Apify Actors and Hosted MCP Servers">
    <h2 class="pane-title">Pair PR Gate with Live 24/7 Apify Actors &amp; Hosted MCPs</h2>
    <p class="muted-small">While <code>allengoldon/devpulse-ai-ready-pr-gate@v1</code> guards every pull request offline, these live <strong>Pay-Per-Event Apify Actors</strong> monitor deployed production domains, tech stacks, security headers, dependencies, and OpenAPI changelogs continuously.</p>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Live Apify Actor &amp; <code>uvx</code> Command</th>
            <th>Exposed MCP Tools</th>
            <th>Storefront &amp; Hosted MCP</th>
          </tr>
        </thead>
        <tbody>
{chr(10).join(rows)}
        </tbody>
      </table>
    </div>
  </section>"""


def render_action_inputs_table(inputs: list[dict[str, Any]]) -> str:
    rows: list[str] = []
    for inp in inputs:
        rows.append(
            f"""          <tr>
            <td><code>{html.escape(inp["name"])}</code></td>
            <td><code>{html.escape(inp["default"])}</code></td>
            <td>{html.escape(inp["description"])}</td>
          </tr>"""
        )
    return f"""  <section class="card" aria-label="GitHub Action Inputs Reference">
    <h2 class="pane-title"><code>allengoldon/devpulse-ai-ready-pr-gate@v1</code> Inputs Reference</h2>
    <div class="table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Input</th>
            <th>Default</th>
            <th>Description</th>
          </tr>
        </thead>
        <tbody>
{chr(10).join(rows)}
        </tbody>
      </table>
    </div>
  </section>"""


def render_sister_sites_section(sisters: list[dict[str, Any]]) -> str:
    cards: list[str] = []
    for site in sisters:
        cards.append(
            f"""      <article class="card">
        <span class="pill">Zero-Upload Suite</span>
        <h3>{html.escape(site["name"])}</h3>
        <p>{html.escape(site["summary"])}</p>
        <a class="btn btn-sm" href="{html.escape(site["url"])}" target="_blank" rel="noopener noreferrer">Open Suite →</a>
      </article>"""
        )
    return (
        '  <section aria-label="DevPulse Zero-Upload Web Suites">\n'
        '    <h2 class="section-heading">15 Sister Free Zero-Upload Browser Suites by DevPulse Labs (16 Live Sites Total)</h2>\n'
        '    <div class="grid-3">\n'
        + "\n".join(cards)
        + "\n    </div>\n  </section>"
    )


def render_shell(
    *,
    cfg: dict[str, Any],
    current_parts: list[str],
    body_attr: str,
    title: str,
    description: str,
    canonical_url: str,
    json_ld_blocks: list[dict[str, Any]],
    body_html: str,
    include_app_scripts: bool = True,
) -> str:
    site = cfg["site"]
    depth = len(current_parts)
    root_rel = rel_prefix(depth)

    home_href = rel_target(current_parts, [])
    auditor_href = rel_target(current_parts, ["tools", "ci-readiness-auditor"])
    workflow_href = rel_target(current_parts, ["tools", "workflow-yaml-generator"])
    bridge_href = rel_target(current_parts, ["tools", "action-inputs-mcp-bridge"])
    about_href = rel_target(current_parts, ["about"])
    privacy_href = rel_target(current_parts, ["privacy"])
    contact_href = rel_target(current_parts, ["contact"])

    def active_cls(target: list[str]) -> str:
        return ' class="active"' if current_parts == target else ""

    ld_tags = "\n".join(
        f'  <script type="application/ld+json">{json.dumps(block, ensure_ascii=False)}</script>'
        for block in json_ld_blocks
    )

    scripts_block = ""
    if include_app_scripts:
        scripts_block = (
            f'  <script src="{root_rel}assets/pr-gate-engine.js" defer></script>\n'
            f'  <script src="{root_rel}assets/app.js" defer></script>\n'
        )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="{html.escape(site['csp'])}">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(description)}">
  <meta name="robots" content="index, follow">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="{html.escape(site['name'])}">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(description)}">
  <meta property="og:url" content="{html.escape(canonical_url)}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="{html.escape(title)}">
  <meta name="twitter:description" content="{html.escape(description)}">
  <link rel="canonical" href="{html.escape(canonical_url)}">
  <link rel="icon" type="image/svg+xml" href="{root_rel}assets/icon.svg">
  <link rel="manifest" href="{root_rel}manifest.webmanifest">
  <link rel="stylesheet" href="{root_rel}assets/styles.css">
{ld_tags}
</head>
<body data-tool-page="{html.escape(body_attr)}">
  <header class="topbar">
    <div class="container topbar-inner">
      <a href="{html.escape(home_href)}" class="brand">
        <img src="{root_rel}assets/icon.svg" alt="" width="28" height="28">
        <span>{html.escape(site["name"])}</span>
        <span class="brand-badge">CSP ZERO-UPLOAD</span>
      </a>
      <nav class="nav-links" aria-label="Primary navigation">
        <a href="{html.escape(home_href)}"{active_cls([])}>Studio Home</a>
        <a href="{html.escape(auditor_href)}"{active_cls(["tools", "ci-readiness-auditor"])}>CI Auditor (A+–F)</a>
        <a href="{html.escape(workflow_href)}"{active_cls(["tools", "workflow-yaml-generator"])}>Workflow YAML</a>
        <a href="{html.escape(bridge_href)}"{active_cls(["tools", "action-inputs-mcp-bridge"])}>Apify MCP Bridge</a>
        <a href="{html.escape(about_href)}"{active_cls(["about"])}>Action Spec</a>
        <a href="{html.escape(privacy_href)}"{active_cls(["privacy"])}>Privacy</a>
        <a href="{html.escape(contact_href)}"{active_cls(["contact"])}>Kits &amp; 16 Sites</a>
        <button type="button" id="pr-gate-theme-toggle" class="btn btn-sm" aria-label="Toggle color theme">Dark Mode</button>
      </nav>
    </div>
  </header>

  <main class="container">
{body_html}
    <section class="dp-wl-banner" aria-label="White-Label Deliverable Preview and Upgrade">
      <span class="dp-wl-kicker">Official GitHub Marketplace &amp; White-Label Previews</span>
      <h2 class="dp-wl-title">Install the Live PR Gate Action &amp; Export Executive Compliance Dossiers</h2>
      <p class="dp-wl-desc">Add DevPulse AI-Ready PR Gate from GitHub Marketplace in 60 seconds, and preview real printable white-label HTML/PDF DevSecOps dossiers generated by our offline commercial kits.</p>
      <div class="dp-wl-actions">
        <a class="dp-wl-btn dp-wl-btn-primary" href="https://github.com/marketplace/actions/devpulse-ai-ready-pr-gate" target="_blank" rel="noopener noreferrer">Install on GitHub Marketplace</a>
        <a class="dp-wl-btn" href="https://allengoldon.github.io/demos/devsecops-dockerfile-kev-sandbox.html" target="_blank" rel="noopener noreferrer">Try Live Dockerfile &amp; KEV Sandbox</a>
        <a class="dp-wl-btn" href="https://allengoldon.github.io/guides/github-actions-sarif-openapi-dockerfile-pr-gate-guide.html" target="_blank" rel="noopener noreferrer">SARIF &amp; PR Gate Playbook</a>
        <a class="dp-wl-btn" href="https://allengoldon.github.io/previews/devsecops-compliance-dossier.html" target="_blank" rel="noopener noreferrer">Preview Live DevSecOps Dossier</a>
        <a class="dp-wl-btn" href="https://havsoul.gumroad.com/l/devsecops-evidence-pack" target="_blank" rel="noopener noreferrer">DevSecOps &amp; KYB Pack ($29 / $59)</a>
        <a class="dp-wl-btn" href="https://havsoul.gumroad.com/l/devpulse-all-access-bundle" target="_blank" rel="noopener noreferrer">All-Access Bundle ($99 / $149)</a>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <strong>{html.escape(site["name"])}</strong> — 100% browser-side execution enforced by <code>default-src 'none'; connect-src 'none'</code> CSP.
      </div>
      <div class="nav-links">
        <a href="{html.escape(home_href)}">Home</a>
        <a href="{html.escape(about_href)}">Action Spec</a>
        <a href="{html.escape(privacy_href)}">Privacy</a>
        <a href="{html.escape(contact_href)}">Kits &amp; 16 Sites</a>
        <a href="{root_rel}llms.txt">llms.txt</a>
        <a href="{root_rel}sitemap.xml">sitemap.xml</a>
      </div>
    </div>
  </footer>
{scripts_block}</body>
</html>
"""


def build_home_body(cfg: dict[str, Any]) -> str:
    ctas_html = render_ctas_section(cfg)
    apify_html = render_apify_table(cfg["featured_apify_actors"])
    sisters_html = render_sister_sites_section(cfg["sister_sites"])

    tool_cards: list[str] = []
    for t in cfg["tools"]:
        tool_cards.append(
            f"""      <article class="card">
        <span class="pill">{html.escape(t["badge"])}</span>
        <h3>{html.escape(t["title"])}</h3>
        <p>{html.escape(t["summary"])}</p>
        <a class="btn btn-sm btn-primary" href="tools/{html.escape(t['slug'])}/">Open Dedicated Tool →</a>
      </article>"""
        )

    return f"""  <section class="hero">
    <span class="badge badge-accent">Site 16 · Reusable GitHub Action: allengoldon/devpulse-ai-ready-pr-gate@v1</span>
    <h1>AI-Ready PR Gate Studio: Local CI Readiness Scorer (A+–F) &amp; 1-Click Workflow YAML</h1>
    <p>Paste your <code>openapi.json</code>, <code>llms.txt</code> / <code>robots.txt</code>, or HTTP security headers (<code>_headers</code> / <code>vercel.json</code>) locally in browser to get an instant <strong>A+–F CI readiness score</strong> and copy/download a ready-to-commit <code>.github/workflows/ai-ready-pr-gate.yml</code> powered by <a href="{html.escape(cfg['site']['action_repo_url'])}" target="_blank" rel="noopener noreferrer"><code>allengoldon/devpulse-ai-ready-pr-gate@v1</code></a>.</p>
    <div class="privacy-banner">
      <span><strong>Zero-Upload Architectural Guarantee:</strong> Strict <code>default-src 'none'; connect-src 'none'</code> CSP with zero external CDNs, zero telemetry, and zero <code>innerHTML</code>.</span>
      <div class="btn-group">
        <a href="https://havsoul.gumroad.com/l/devpulse-mcp-openapi-guardian-pro" target="_blank" rel="sponsored noopener noreferrer" class="btn btn-sm btn-primary">Guardian Pro #17 ($29/$59) →</a>
        <a href="https://havsoul.gumroad.com/l/devpulse-all-access-bundle" target="_blank" rel="sponsored noopener noreferrer" class="btn btn-sm">All-Access Bundle #9 ($99/$149)</a>
      </div>
    </div>
  </section>

  <section aria-label="Interactive AI-Ready PR Gate Workbench">
    <div class="suite-tabs" role="tablist">
      <button type="button" class="suite-tab active" role="tab" aria-selected="true" data-pr-gate-tab="auditor">1. CI Readiness Auditor (A+–F)</button>
      <button type="button" class="suite-tab" role="tab" aria-selected="false" data-pr-gate-tab="workflow">2. .github/workflows/ai-ready-pr-gate.yml Builder</button>
      <button type="button" class="suite-tab" role="tab" aria-selected="false" data-pr-gate-tab="bridge">3. Live Apify MCP Bridge</button>
    </div>
    <div id="pr-gate-hub-mount"></div>
  </section>

  <section aria-label="Dedicated PR Gate Studio Modules">
    <h2 class="section-heading">3 Specialized CI/CD &amp; AI-Readiness Modules</h2>
    <div class="grid-3">
{chr(10).join(tool_cards)}
    </div>
  </section>

{ctas_html}

{apify_html}

  <section class="card" aria-label="Frequently Asked Questions">
    <h2 class="pane-title">AI-Ready PR Gate &amp; CI Readiness Technical FAQ</h2>
    <h3>How does the A+–F CI readiness score match devpulse-ai-ready-pr-gate@v1?</h3>
    <p>This browser studio executes the exact same deterministic OpenAPI 3.x / Swagger 2.0 AST diff rules (<code>$ref</code> + <code>allOf</code> resolution), HTTP Security Headers A+–F rubric, 14-bot AI crawler &amp; <code>llms.txt</code> scoring, and offline secret/SSRF regex checks used by <a href="https://github.com/allengoldon/devpulse-ai-ready-pr-gate" target="_blank" rel="noopener noreferrer"><code>allengoldon/devpulse-ai-ready-pr-gate@v1</code></a>.</p>
    <h3>Why run a pre-commit check in a <code>connect-src 'none'</code> browser tab?</h3>
    <p>Draft OpenAPI schemas, security headers, and code diffs often reveal unreleased endpoints or accidental tokens before push. Enforcing <code>default-src 'none'; connect-src 'none'</code> guarantees zero bytes ever leave your browser.</p>
  </section>

{sisters_html}"""


def build_tool_page_body(cfg: dict[str, Any], tool: dict[str, Any]) -> str:
    ctas_html = render_ctas_section(cfg)
    sisters_html = render_sister_sites_section(cfg["sister_sites"])
    privacy_rel = rel_target(["tools", tool["slug"]], ["privacy"])
    other_links: list[str] = []
    for other in cfg["tools"]:
        if other["slug"] == tool["slug"]:
            continue
        href = rel_target(["tools", tool["slug"]], ["tools", other["slug"]])
        other_links.append(
            f'<a class="btn btn-sm" href="{html.escape(href)}">{html.escape(other["short_title"])} →</a>'
        )

    return f"""  <section class="hero">
    <span class="pill">{html.escape(tool["badge"])}</span>
    <h1>{html.escape(tool["title"])}</h1>
    <p>{html.escape(tool["description"])}</p>
    <div class="privacy-banner">
      <span><strong>100% Client-Side Execution:</strong> Enforced by <code>default-src 'none'; connect-src 'none'</code> CSP. Zero external CDN scripts.</span>
      <div class="btn-group">
        <a href="{html.escape(privacy_rel)}" class="btn btn-sm">CSP Guarantee</a>
        {" ".join(other_links)}
      </div>
    </div>
  </section>

  <section aria-label="Interactive PR Gate Studio Tool">
    <div id="pr-gate-tool-mount"></div>
  </section>

{ctas_html}

{sisters_html}"""


def build_info_pages(cfg: dict[str, Any]) -> dict[str, dict[str, Any]]:
    ctas_html = render_ctas_section(cfg)
    inputs_html = render_action_inputs_table(cfg["action_inputs"])
    apify_html = render_apify_table(cfg["featured_apify_actors"])
    sisters_html = render_sister_sites_section(cfg["sister_sites"])
    site = cfg["site"]

    privacy_body = f"""  <section class="hero">
    <h1>Zero-Upload Privacy &amp; CSP Architecture</h1>
    <p>Every OpenAPI diff, HTTP header grade, secret snippet scan, and GitHub workflow YAML export in {html.escape(site["name"])} runs strictly in local browser memory.</p>
  </section>
  <section class="card">
    <h2>Technical Guarantees</h2>
    <ul>
      <li><strong>Strict Content Security Policy:</strong> Every page enforces <code>{html.escape(site["csp"])}</code>, blocking outbound <code>fetch()</code>, <code>XMLHttpRequest</code>, beacons, and WebSockets at the browser engine level.</li>
      <li><strong>Zero DOM Injection Sinks:</strong> Application scripts avoid <code>innerHTML</code>, <code>outerHTML</code>, and <code>eval()</code> completely, constructing nodes via <code>document.createElement</code> and <code>textContent</code>.</li>
      <li><strong>Zero External CDNs:</strong> Zero third-party fonts, analytics tags, or external JavaScript bundles.</li>
    </ul>
  </section>
{ctas_html}"""

    about_body = f"""  <section class="hero">
    <h1><code>allengoldon/devpulse-ai-ready-pr-gate@v1</code> Action Specification</h1>
    <p>Complete reference for all GitHub Composite Action inputs, outputs, and post-merge Apify MCP monitoring companions.</p>
  </section>
{inputs_html}
{apify_html}
{ctas_html}"""

    contact_body = f"""  <section class="hero">
    <h1>DevPulse Production Kits, 13 Live Gumroad Products &amp; 16 Live Sites</h1>
    <p>Explore all 13 live Gumroad B2B kits &amp; Chrome Pro tools (including #17 DevPulse Guardian Pro &amp; #15 AI FinOps Control Pack), 23 live Apify Hosted MCPs, 24 GitHub MCP repos, and 16 zero-upload web suites.</p>
  </section>
{ctas_html}
{sisters_html}"""

    return {
        "privacy": {
            "title": f"Privacy & Zero-Upload CSP Guarantee — {site['name']}",
            "description": "How DevPulse AI-Ready PR Gate Studio enforces zero server uploads with strict default-src 'none' and connect-src 'none' CSP.",
            "body": privacy_body,
        },
        "about": {
            "title": f"Action Spec & Inputs Reference — {site['name']}",
            "description": "Complete inputs, grading rubrics, and Apify MCP companion reference for allengoldon/devpulse-ai-ready-pr-gate@v1.",
            "body": about_body,
        },
        "contact": {
            "title": f"13 Live Gumroad Kits & 16 Live Web Suites — {site['name']}",
            "description": "Official DevPulse Labs Gumroad storefront (#17 Guardian Pro, #9 All-Access Bundle, #15 AI FinOps Pack), Apify Actors, and 15 sister suites.",
            "body": contact_body,
        },
    }


def build_llms_txt(cfg: dict[str, Any]) -> str:
    site = cfg["site"]
    base_url = site["base_url"].rstrip("/")
    lines = [
        f"# {site['name']}",
        "",
        f"> {site['tagline']}",
        "",
        "## Core Interactive Tools (100% Client-Side, CSP connect-src 'none')",
        f"- [PR Gate Studio Home]({base_url}/): Local CI readiness scorer (A+-F), .github/workflows/ai-ready-pr-gate.yml generator, and Apify MCP bridge.",
    ]
    for t in cfg["tools"]:
        lines.append(f"- [{t['title']}]({base_url}/tools/{t['slug']}/): {t['summary']}")
    lines.extend([
        f"- [Action Spec & Inputs]({base_url}/about/): Complete reference for allengoldon/devpulse-ai-ready-pr-gate@v1 inputs and outputs.",
        f"- [Zero-Upload Privacy & CSP]({base_url}/privacy/): Strict default-src 'none'; connect-src 'none' guarantee.",
        f"- [13 Live Gumroad Kits & 16 Sites]({base_url}/contact/): All 13 live Gumroad products and 15 sister zero-upload suites.",
        "",
        "## Featured Live Apify Actors for Post-Merge Monitoring",
    ])
    for actor in cfg["featured_apify_actors"]:
        sid = actor["id"]
        lines.append(
            f"- [{actor['name']}](https://apify.com/devpulse_labs/{sid}): Hosted MCP `https://mcp.apify.com/?actors=devpulse_labs/{sid}` | `uvx --from git+https://github.com/allengoldon/{sid} {sid} --mcp`"
        )
    lines.extend(["", "## 13 Live Gumroad Products & Reusable GitHub Action"])
    lines.append(f"- [DevPulse AI-Ready PR Gate (GitHub Action)]({site['action_repo_url']})")
    for p in cfg["live_gumroad_products"]:
        lines.append(f"- #{p['num']} [{p['name']}]({p['url']}) ({p['price']} · {p['status']})")
    lines.extend(["", "## 15 Sister Zero-Upload Web Suites (16 Live Sites Total)"])
    for s in cfg["sister_sites"]:
        lines.append(f"- [{s['name']}]({s['url']}): {s['summary']}")
    return "\n".join(lines) + "\n"


def build_site(project_root: Path = PROJECT_ROOT) -> dict[str, Any]:
    cfg = json.loads((project_root / "config" / "site_config.json").read_text(encoding="utf-8"))
    site = cfg["site"]
    base_url = site["base_url"].rstrip("/")
    dist = project_root / "dist"
    if dist.exists():
        shutil.rmtree(dist)
    dist.mkdir(parents=True, exist_ok=True)

    write_text(dist / "assets" / "styles.css", (project_root / "src" / "css" / "styles.css").read_text(encoding="utf-8"))
    write_text(dist / "assets" / "pr-gate-engine.js", (project_root / "src" / "js" / "pr-gate-engine.js").read_text(encoding="utf-8"))
    write_text(dist / "assets" / "app.js", (project_root / "src" / "js" / "app.js").read_text(encoding="utf-8"))
    write_text(dist / "assets" / "icon.svg", (project_root / "src" / "assets" / "icon.svg").read_text(encoding="utf-8"))

    write_text(dist / ".nojekyll", "")
    headers_content = (
        "/*\n"
        "  X-Frame-Options: DENY\n"
        "  X-Content-Type-Options: nosniff\n"
        "  Referrer-Policy: strict-origin-when-cross-origin\n"
        "  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()\n"
        f"  Content-Security-Policy: {site['csp']}; frame-ancestors 'none'\n\n"
        "/assets/*\n"
        "  Cache-Control: public, max-age=31536000, immutable\n"
    )
    write_text(dist / "_headers", headers_content)

    manifest = {
        "name": site["name"],
        "short_name": site["short_name"],
        "description": site["tagline"],
        "start_url": "./index.html",
        "display": "standalone",
        "background_color": "#f8fafc",
        "theme_color": "#0f766e",
        "icons": [
            {
                "src": "./assets/icon.svg",
                "sizes": "any",
                "type": "image/svg+xml",
            }
        ],
    }
    write_text(dist / "manifest.webmanifest", json.dumps(manifest, indent=2) + "\n")

    sitemap_urls: list[str] = []

    home_canonical = canonical_for(base_url, [])
    home_ld = [
        {
            "@context": "https://schema.org",
            "@type": "WebSite",
            "name": site["name"],
            "url": home_canonical,
            "description": site["tagline"],
        },
        {
            "@context": "https://schema.org",
            "@type": "SoftwareApplication",
            "name": site["name"],
            "applicationCategory": "DeveloperApplication",
            "operatingSystem": "Web",
            "url": home_canonical,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
            "description": site["tagline"],
        },
        {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": "How does the A+-F CI readiness score match devpulse-ai-ready-pr-gate@v1?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "The studio runs the same deterministic OpenAPI 3.x/Swagger 2.0 breaking diff, CSP and HTTP security header A+-F grading, 14-bot AI readiness checks, and secret/SSRF rules offline in browser memory.",
                    },
                },
                {
                    "@type": "Question",
                    "name": "Why run a pre-commit check in a connect-src 'none' browser tab?",
                    "acceptedAnswer": {
                        "@type": "Answer",
                        "text": "Strict default-src 'none'; connect-src 'none' guarantees draft OpenAPI schemas, headers, and diff snippets never leave your browser.",
                    },
                },
            ],
        },
    ]
    write_text(
        dist / "index.html",
        render_shell(
            cfg=cfg,
            current_parts=[],
            body_attr="hub",
            title=f"{site['name']} — A+–F CI Readiness & PR Gate Workflow Generator",
            description="Zero-upload browser AI-Ready PR Gate Studio: paste OpenAPI specs, CSP headers, llms.txt or robots.txt for an A+-F CI score and 1-click ai-ready-pr-gate.yml.",
            canonical_url=home_canonical,
            json_ld_blocks=home_ld,
            body_html=build_home_body(cfg),
        ),
    )
    sitemap_urls.append(home_canonical)

    for tool in cfg["tools"]:
        parts = ["tools", tool["slug"]]
        canon = canonical_for(base_url, parts)
        tool_ld = [
            {
                "@context": "https://schema.org",
                "@type": "SoftwareApplication",
                "name": tool["title"],
                "applicationCategory": "DeveloperApplication",
                "operatingSystem": "Web",
                "url": canon,
                "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
                "description": tool["description"],
            },
            {
                "@context": "https://schema.org",
                "@type": "Organization",
                "name": site["author"],
                "url": site["repo_url"],
                "sameAs": [site["repo_url"], site["apify_profile_url"], site["action_repo_url"]],
            },
        ]
        write_text(
            dist / "tools" / tool["slug"] / "index.html",
            render_shell(
                cfg=cfg,
                current_parts=parts,
                body_attr=tool["tab_id"],
                title=f"{tool['seo_title']} — {site['name']}",
                description=tool["description"],
                canonical_url=canon,
                json_ld_blocks=tool_ld,
                body_html=build_tool_page_body(cfg, tool),
            ),
        )
        sitemap_urls.append(canon)

    info_pages = build_info_pages(cfg)
    for slug, pdata in info_pages.items():
        parts = [slug]
        canon = canonical_for(base_url, parts)
        info_ld = [
            {
                "@context": "https://schema.org",
                "@type": "WebPage",
                "name": pdata["title"],
                "url": canon,
                "description": pdata["description"],
            }
        ]
        write_text(
            dist / slug / "index.html",
            render_shell(
                cfg=cfg,
                current_parts=parts,
                body_attr="info",
                title=pdata["title"],
                description=pdata["description"],
                canonical_url=canon,
                json_ld_blocks=info_ld,
                body_html=pdata["body"],
            ),
        )
        sitemap_urls.append(canon)

    not_found_body = """  <section class="hero">
    <h1>404 — Page Not Found</h1>
    <p>The requested AI-Ready PR Gate Studio route does not exist. Return to the main studio or open one of our modules below.</p>
    <div class="btn-group">
      <a class="btn btn-primary" href="./">Return to Studio Home</a>
      <a class="btn" href="tools/ci-readiness-auditor/">CI Readiness Auditor</a>
      <a class="btn" href="tools/workflow-yaml-generator/">Workflow YAML Builder</a>
      <a class="btn" href="tools/action-inputs-mcp-bridge/">Live Apify MCP Bridge</a>
    </div>
  </section>"""
    write_text(
        dist / "404.html",
        render_shell(
            cfg=cfg,
            current_parts=[],
            body_attr="404",
            title=f"Page Not Found — {site['name']}",
            description="Page not found on DevPulse AI-Ready PR Gate Studio. Navigate back to our zero-upload CI readiness scorer.",
            canonical_url=home_canonical,
            json_ld_blocks=[],
            body_html=not_found_body,
        ),
    )

    sitemap_entries = "\n".join(f"  <url><loc>{html.escape(u)}</loc></url>" for u in sitemap_urls)
    write_text(
        dist / "sitemap.xml",
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{sitemap_entries}\n"
        "</urlset>\n",
    )

    robots_content = (
        f"# {site['name']} — AI Search & Crawler Policy\n"
        f"# LLMs index: {base_url}/llms.txt\n\n"
        "User-agent: *\n"
        "Allow: /\n\n"
        "User-agent: OAI-SearchBot\n"
        "Allow: /\n\n"
        "User-agent: ChatGPT-User\n"
        "Allow: /\n\n"
        "User-agent: PerplexityBot\n"
        "Allow: /\n\n"
        "User-agent: Claude-SearchBot\n"
        "Allow: /\n\n"
        "User-agent: Claude-Web\n"
        "Allow: /\n\n"
        "User-agent: Google-Extended\n"
        "Allow: /\n\n"
        "User-agent: GPTBot\n"
        "Allow: /\n\n"
        "User-agent: ClaudeBot\n"
        "Allow: /\n\n"
        f"Sitemap: {base_url}/sitemap.xml\n"
    )
    write_text(dist / "robots.txt", robots_content)
    write_text(dist / "llms.txt", build_llms_txt(cfg))

    files_manifest: dict[str, str] = {}
    html_count = 0
    for p in sorted(dist.rglob("*")):
        if p.is_file():
            rel = p.relative_to(dist).as_posix()
            if rel == "build-manifest.json":
                continue
            if p.suffix == ".html":
                html_count += 1
            files_manifest[rel] = hashlib.sha256(p.read_bytes()).hexdigest()

    manifest_obj = {
        "schema": "DEVPULSE_STATIC_BUILD_V1",
        "site_name": site["name"],
        "base_url": base_url,
        "built_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "page_count": html_count,
        "file_count": len(files_manifest),
        "files": files_manifest,
    }
    write_text(dist / "build-manifest.json", json.dumps(manifest_obj, indent=2) + "\n")
    return {"page_count": html_count, "file_count": len(files_manifest), "dist": str(dist)}


def sync_dist_to_root(project_root: Path = PROJECT_ROOT) -> list[str]:
    dist = project_root / "dist"
    synced: list[str] = []
    for fname in SYNC_ROOT_FILES:
        src = dist / fname
        if src.is_file():
            shutil.copy2(src, project_root / fname)
            synced.append(fname)
    for dname in SYNC_ROOT_DIRS:
        src_dir = dist / dname
        dst_dir = project_root / dname
        if dst_dir.exists():
            shutil.rmtree(dst_dir)
        if src_dir.is_dir():
            shutil.copytree(src_dir, dst_dir)
            synced.append(dname + "/")
    return synced


if __name__ == "__main__":
    info = build_site(PROJECT_ROOT)
    synced = sync_dist_to_root(PROJECT_ROOT)
    print(f"Built {info['page_count']} HTML pages ({info['file_count']} files) and synced: {', '.join(synced)}")
