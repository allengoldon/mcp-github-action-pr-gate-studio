"""Automated unit, jsc engine, CSP, OpenGraph, JSON-LD, subpath, and static build tests for DevPulse AI-Ready PR Gate Studio."""

from __future__ import annotations

import json
import re
import subprocess
import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = PROJECT_ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import build_site  # noqa: E402

JSC_CANDIDATES = (
    Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc"),
    Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc"),
)

CJK_RE = re.compile(r"[\u4e00-\u9fff]")


def _find_jsc() -> Path | None:
    for p in JSC_CANDIDATES:
        if p.is_file():
            return p
    return None


def _run_js(script_files: list[str], eval_code: str | None = None) -> subprocess.CompletedProcess[str]:
    jsc_bin = _find_jsc()
    if jsc_bin is not None:
        cmd = [str(jsc_bin), *script_files]
        if eval_code is not None:
            cmd.extend(["-e", eval_code])
        return subprocess.run(cmd, cwd=str(PROJECT_ROOT), capture_output=True, text=True, timeout=15, check=False)

    node_bin = subprocess.run(["which", "node"], capture_output=True, text=True, check=False).stdout.strip()
    if not node_bin:
        raise RuntimeError("Neither macOS jsc nor node is available to run JS tests")

    loader = "globalThis.print = console.log;\n"
    for sf in script_files:
        loader += f"require({json.dumps(str((PROJECT_ROOT / sf).resolve()))});\n"
    if eval_code is not None:
        loader += eval_code + "\n"
    return subprocess.run([node_bin, "-e", loader], cwd=str(PROJECT_ROOT), capture_output=True, text=True, timeout=15, check=False)


class TestAiReadyPrGateStudio(unittest.TestCase):
    def test_js_engine_in_jsc(self) -> None:
        proc = _run_js(["src/js/pr-gate-engine.js", "tests/test_pr_gate_engine.js"])
        self.assertEqual(proc.returncode, 0, msg=f"JS tests failed:\nSTDOUT:\n{proc.stdout}\nSTDERR:\n{proc.stderr}")
        self.assertIn("ALL_PR_GATE_JS_TESTS_PASSED=5", proc.stdout)

    def test_app_js_syntax_and_zero_network_or_unsafe_dom(self) -> None:
        app_src = (PROJECT_ROOT / "src" / "js" / "app.js").read_text(encoding="utf-8")
        core_src = (PROJECT_ROOT / "src" / "js" / "pr-gate-engine.js").read_text(encoding="utf-8")
        for src in (core_src, app_src):
            self.assertNotIn("fetch(", src)
            self.assertNotIn("XMLHttpRequest", src)
            self.assertNotIn("sendBeacon", src)
            self.assertNotIn("eval(", src)
            self.assertNotIn("innerHTML", src)
            self.assertNotIn("outerHTML", src)

        jsc_bin = _find_jsc()
        if jsc_bin is not None:
            stub = (
                "var window = {};"
                "var document = { readyState: 'complete', addEventListener: function(){}, body: { getAttribute: function(){ return ''; } }, getElementById: function(){ return null; }, querySelectorAll: function(){ return []; } };"
                "var localStorage = { getItem: function(){ return null; }, setItem: function(){} };"
            )
            proc = subprocess.run(
                [str(jsc_bin), "-e", stub, "src/js/pr-gate-engine.js", "src/js/app.js"],
                cwd=str(PROJECT_ROOT),
                capture_output=True,
                text=True,
                timeout=15,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=f"app.js load error in jsc: {proc.stderr}")

    def test_build_csp_seo_opengraph_monetization_and_sync(self) -> None:
        info = build_site.build_site(PROJECT_ROOT)
        synced = build_site.sync_dist_to_root(PROJECT_ROOT)
        self.assertIn(".nojekyll", synced)
        self.assertIn("index.html", synced)
        self.assertEqual(info["page_count"], 8)

        dist = PROJECT_ROOT / "dist"
        required_files = (
            ".nojekyll",
            "index.html",
            "404.html",
            "sitemap.xml",
            "robots.txt",
            "llms.txt",
            "_headers",
            "manifest.webmanifest",
            "build-manifest.json",
            "assets/styles.css",
            "assets/pr-gate-engine.js",
            "assets/app.js",
            "assets/icon.svg",
            "tools/ci-readiness-auditor/index.html",
            "tools/workflow-yaml-generator/index.html",
            "tools/action-inputs-mcp-bridge/index.html",
            "privacy/index.html",
            "about/index.html",
            "contact/index.html",
        )
        for req in required_files:
            self.assertTrue((dist / req).is_file(), msg=f"Missing built file: {req}")
            self.assertTrue((PROJECT_ROOT / req).is_file(), msg=f"Missing root-synced file: {req}")

        headers_txt = (dist / "_headers").read_text(encoding="utf-8")
        self.assertIn("default-src 'none'", headers_txt)
        self.assertIn("connect-src 'none'", headers_txt)

        # Verify sitemap.xml and robots.txt
        robots_txt = (dist / "robots.txt").read_text(encoding="utf-8")
        self.assertIn("Sitemap: https://allengoldon.github.io/mcp-github-action-pr-gate-studio/sitemap.xml", robots_txt)
        self.assertIn("OAI-SearchBot", robots_txt)

        tree = ET.parse(dist / "sitemap.xml")
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [el.text.strip() for el in tree.getroot().findall("sm:url/sm:loc", ns) if el.text]
        self.assertEqual(len(locs), 7, "Sitemap should index home, 3 tool pages, and 3 info pages")

        # Verify required CTAs, Live Apify Actors, all 11 live Gumroad URLs, and 15 sister sites
        expected_urls = (
            "https://github.com/allengoldon/devpulse-ai-ready-pr-gate",
            "allengoldon/devpulse-ai-ready-pr-gate@v1",
            # Explicit contextual CTAs
            "https://havsoul.gumroad.com/l/devpulse-mcp-openapi-guardian-pro",
            "https://havsoul.gumroad.com/l/devpulse-all-access-bundle",
            "https://havsoul.gumroad.com/l/ai-finops-provider-sla-control-pack",
            # All 11 Live Gumroad URLs
            "https://havsoul.gumroad.com/l/n8n-b2b-compliance-automation-pack",
            "https://havsoul.gumroad.com/l/opsguard-automation-pack",
            "https://havsoul.gumroad.com/l/local-csv-invoice-auditor-pro",
            "https://havsoul.gumroad.com/l/mcp-production-starter-kit",
            "https://havsoul.gumroad.com/l/web-table-docs-clipper-pro",
            "https://havsoul.gumroad.com/l/ai-geo-audit-agency-kit",
            "https://havsoul.gumroad.com/l/devsecops-evidence-pack",
            "https://havsoul.gumroad.com/l/ai-geo-schema-inspector-pro",
            # Featured Live Apify Actors
            "https://apify.com/devpulse_labs/website-tech-stack-headers-mcp",
            "https://mcp.apify.com/?actors=devpulse_labs/website-tech-stack-headers-mcp",
            "https://apify.com/devpulse_labs/github-repo-adoption-health-mcp",
            "https://mcp.apify.com/?actors=devpulse_labs/github-repo-adoption-health-mcp",
            "https://apify.com/devpulse_labs/api-changelog-breaking-monitor",
            "https://apify.com/devpulse_labs/ai-site-seo-llms-audit-mcp",
            "https://apify.com/devpulse_labs/domain-tls-dns-security-mcp",
            # All 15 sister sites
            "https://allengoldon.github.io/devpulse-tools/",
            "https://allengoldon.github.io/zeroupload-micro-tools/",
            "https://allengoldon.github.io/marginledger-tools/",
            "https://allengoldon.github.io/jp-de-freelance-tools/",
            "https://allengoldon.github.io/devpulse-privacy-pages/",
            "https://allengoldon.github.io/llms-txt-geo-tools/",
            "https://allengoldon.github.io/mcp-config-studio/",
            "https://allengoldon.github.io/openapi-diff-studio/",
            "https://allengoldon.github.io/json-schema-zod-studio/",
            "https://allengoldon.github.io/csp-security-headers-studio/",
            "https://allengoldon.github.io/n8n-workflow-json-auditor-studio/",
            "https://allengoldon.github.io/saas-sla-statuspage-studio/",
            "https://allengoldon.github.io/llm-pricing-finops-calculator/",
            "https://allengoldon.github.io/eu-de-jp-einvoice-validator-studio/",
            "https://allengoldon.github.io/mcp-client-sandbox-tester/",
        )
        root_index = (PROJECT_ROOT / "index.html").read_text(encoding="utf-8")
        dist_index = (dist / "index.html").read_text(encoding="utf-8")
        for url in expected_urls:
            self.assertIn(url, dist_index, msg=f"Missing {url} in dist/index.html")
            self.assertIn(url, root_index, msg=f"Missing {url} in root index.html")

        html_files = sorted(dist.rglob("*.html"))
        self.assertEqual(len(html_files), 8)
        seen_titles: set[str] = set()
        seen_descs: set[str] = set()

        for html_path in html_files:
            content = html_path.read_text(encoding="utf-8")
            self.assertIn("default-src 'none'", content)
            self.assertIn("connect-src 'none'", content)
            self.assertIn('property="og:title"', content)
            self.assertIn('property="og:description"', content)
            self.assertIn('property="og:url"', content)
            self.assertIn('name="twitter:card"', content)

            self.assertEqual(re.findall(r'<script[^>]+src="https?://[^"]+"', content), [])
            self.assertEqual(re.findall(r'<link[^>]+rel="stylesheet"[^>]+href="https?://[^"]+"', content), [])
            self.assertEqual(re.findall(r"<style\b", content, flags=re.I), [])
            for script_tag in re.findall(r"<script\b([^>]*)>", content, flags=re.I):
                is_ld = 'type="application/ld+json"' in script_tag
                has_src = "src=" in script_tag
                self.assertTrue(is_ld or has_src, msg=f"Disallowed inline <script> in {html_path}")

            title_m = re.search(r"<title>(.*?)</title>", content)
            self.assertIsNotNone(title_m)
            self.assertNotIn(title_m.group(1), seen_titles)
            seen_titles.add(title_m.group(1))

            desc_m = re.search(r'<meta name="description" content="([^"]{25,})">', content)
            self.assertIsNotNone(desc_m)
            self.assertNotIn(desc_m.group(1), seen_descs)
            seen_descs.add(desc_m.group(1))

            for ld_raw in re.findall(r'<script type="application/ld\+json">(.*?)</script>', content, flags=re.S):
                parsed = json.loads(ld_raw)
                self.assertEqual(parsed.get("@context"), "https://schema.org")

            for ref in re.findall(r'(?:href|src)="([^"#?]+)"', content):
                if ref.startswith("http://") or ref.startswith("https://"):
                    continue
                self.assertFalse(ref.startswith("/"), msg=f"Non-relative link {ref} in {html_path}")
                target = (html_path.parent / ref).resolve()
                self.assertTrue(target.exists(), msg=f"Broken relative link {ref} in {html_path}")

        # Zero Chinese characters or local paths in public repo
        for p in PROJECT_ROOT.rglob("*"):
            if p.is_file() and ".git" not in p.parts and p.suffix in {".html", ".css", ".js", ".xml", ".txt", ".md", ".json", ".py"}:
                txt = p.read_text(encoding="utf-8")
                self.assertIsNone(CJK_RE.search(txt), msg=f"Unexpected CJK in {p}")

        # Verify built assets/pr-gate-engine.js passes all jsc unit tests identically
        proc = _run_js(["assets/pr-gate-engine.js", "tests/test_pr_gate_engine.js"])
        self.assertEqual(proc.returncode, 0, msg=f"Built JS tests failed: {proc.stderr}")
        self.assertIn("ALL_PR_GATE_JS_TESTS_PASSED=5", proc.stdout)


if __name__ == "__main__":
    unittest.main()
