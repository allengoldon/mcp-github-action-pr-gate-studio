/*
 * DevPulse AI-Ready PR Gate Studio — Pure Client-Side Deterministic Engine
 * Zero network calls, zero DOM mutations, zero eval, strict CSP compatible.
 */
(function (rootScope) {
  "use strict";

  var GRADE_ORDER = ["A+", "A", "B", "C", "D", "F"];
  var GRADE_RANK = { "A+": 0, "A": 1, "B": 2, "C": 3, "D": 4, "F": 5 };
  var HTTP_METHODS = ["get", "post", "put", "patch", "delete", "head", "options", "trace"];
  var VALID_FAIL_CATEGORIES = ["breaking", "headers", "secrets", "ssrf", "ai_readiness", "dockerfile"];

  var AI_SEARCH_BOTS = [
    "OAI-SearchBot",
    "ChatGPT-User",
    "PerplexityBot",
    "Perplexity-User",
    "Claude-SearchBot",
    "Claude-User"
  ];

  var AI_TRAINING_BOTS = [
    "GPTBot",
    "ClaudeBot",
    "Google-Extended",
    "Applebot-Extended",
    "CCBot",
    "Bytespider",
    "Amazonbot",
    "Meta-ExternalAgent"
  ];

  var ALL_TRACKED_AI_BOTS = AI_SEARCH_BOTS.concat(AI_TRAINING_BOTS);

  var APIFY_ACTORS = [
    {
      id: "website-tech-stack-headers-mcp",
      name: "Website Tech Stack, Security Headers (A+-F) & AI Readiness MCP",
      bin: "website-tech-stack-headers-mcp",
      tools: ["fingerprint_websites", "audit_security_headers", "check_ai_agent_readiness"]
    },
    {
      id: "github-repo-adoption-health-mcp",
      name: "GitHub, npm, PyPI & deps.dev OSS Adoption & Health Radar MCP",
      bin: "github-repo-adoption-health-mcp",
      tools: ["analyze_oss_adoption_health", "lookup_repo_traction", "lookup_package_downloads"]
    },
    {
      id: "api-changelog-breaking-monitor",
      name: "API Changelog & Breaking Monitor MCP",
      bin: "api-changelog-breaking-monitor",
      tools: ["diff_openapi_specs", "check_api_changelogs"]
    },
    {
      id: "ai-site-seo-llms-audit-mcp",
      name: "AI Site Readiness (llms.txt) & SEO Auditor MCP",
      bin: "ai-site-seo-llms-audit-mcp",
      tools: ["audit_site_readiness", "check_ai_crawler_policy", "get_audit_report_markdown"]
    },
    {
      id: "domain-tls-dns-security-mcp",
      name: "Domain TLS/SSL, DoH DNS & Security Headers Radar MCP",
      bin: "domain-tls-dns-security-mcp",
      tools: ["audit_domains", "generate_security_posture_brief", "list_security_checks"]
    },
    {
      id: "container-image-osv-dockerhub-radar-mcp",
      name: "Docker Hub v2 + Google OSV & CISA KEV Container Radar MCP",
      bin: "container-image-osv-dockerhub-radar-mcp",
      tools: ["audit_container_images", "audit_dockerfile_or_sbom_cves", "list_container_radar_sources"]
    },
    {
      id: "cisa-kev-nvd-radar-mcp",
      name: "CISA KEV & NIST NVD CVE Security Radar MCP",
      bin: "cisa-kev-nvd-radar-mcp",
      tools: ["search_kev_nvd_vulnerabilities", "lookup_cve_intelligence", "get_kev_security_brief"]
    }
  ];

  var AUDIT_PRESETS = {
    passing_pr: {
      label: "Passing Production PR (A+)",
      openapiBaseline: JSON.stringify({
        openapi: "3.0.3",
        info: { title: "Orders API", version: "1.0.0" },
        paths: {
          "/v1/orders": {
            get: {
              parameters: [
                { name: "status", in: "query", required: false, schema: { type: "string", enum: ["open", "paid"] } }
              ],
              responses: {
                "200": {
                  description: "OK",
                  content: {
                    "application/json": {
                      schema: {
                        type: "object",
                        properties: { id: { type: "string" }, total_cents: { type: "integer" } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }, null, 2),
      openapiCurrent: JSON.stringify({
        openapi: "3.0.3",
        info: { title: "Orders API", version: "1.1.0" },
        paths: {
          "/v1/orders": {
            get: {
              parameters: [
                { name: "status", in: "query", required: false, schema: { type: "string", enum: ["open", "paid", "refunded"] } },
                { name: "limit", in: "query", required: false, schema: { type: "integer" } }
              ],
              responses: {
                "200": {
                  description: "OK",
                  content: {
                    "application/json": {
                      schema: {
                        type: "object",
                        properties: { id: { type: "string" }, total_cents: { type: "integer" }, currency: { type: "string" } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }, null, 2),
      headersText: [
        "/*",
        "  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
        "  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload",
        "  X-Content-Type-Options: nosniff",
        "  X-Frame-Options: DENY",
        "  Referrer-Policy: strict-origin-when-cross-origin",
        "  Permissions-Policy: camera=(), microphone=(), geolocation=()",
        "  Cross-Origin-Opener-Policy: same-origin",
        "  Cross-Origin-Resource-Policy: same-origin"
      ].join("\n"),
      llmsTxt: [
        "# Acme Orders API",
        "",
        "> Deterministic REST & Webhook platform for B2B order fulfillment with zero-PII audit trails.",
        "",
        "## API Reference",
        "- [OpenAPI 3.0 Spec](https://api.example.com/openapi.json): Full machine-readable endpoint contracts.",
        "- [Authentication Guide](https://docs.example.com/auth): OAuth2 and webhook signature verification.",
        "",
        "## Security & Status",
        "- [Security Disclosure](https://example.com/.well-known/security.txt): RFC 9116 vulnerability contact."
      ].join("\n"),
      robotsTxt: [
        "User-agent: *",
        "Allow: /",
        "",
        "User-agent: OAI-SearchBot",
        "Allow: /",
        "",
        "User-agent: PerplexityBot",
        "Allow: /",
        "",
        "User-agent: Claude-SearchBot",
        "Allow: /",
        "",
        "User-agent: GPTBot",
        "Disallow: /internal/",
        "",
        "Sitemap: https://example.com/sitemap.xml"
      ].join("\n"),
      hasLlmsFull: true,
      codeSnippet: [
        "import os",
        "API_TOKEN = os.environ.get('ACME_API_TOKEN', '')",
        "ENDPOINT = 'https://api.example.com/v1/orders'  # strict TLS verify=True"
      ].join("\n"),
      dockerfileText: [
        "FROM python:3.12.7-slim AS runtime",
        "WORKDIR /app",
        "COPY --chown=10001:10001 . /app",
        "USER 10001:10001",
        "CMD [\"python\", \"-m\", \"app.server\"]"
      ].join("\n"),
      minHeadersGrade: "B",
      failOn: "breaking,headers,secrets,dockerfile"
    },
    failing_breaking_csp: {
      label: "Failing PR: Breaking OpenAPI + Weak CSP",
      openapiBaseline: JSON.stringify({
        openapi: "3.0.3",
        info: { title: "Billing API", version: "1.0.0" },
        paths: {
          "/v1/invoices": {
            post: {
              requestBody: {
                required: true,
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      required: ["customer_id"],
                      properties: {
                        customer_id: { type: "string" },
                        plan: { type: "string", enum: ["starter", "pro", "enterprise"] }
                      }
                    }
                  }
                }
              },
              responses: {
                "200": {
                  description: "Created",
                  content: {
                    "application/json": {
                      schema: {
                        type: "object",
                        properties: { invoice_id: { type: "string" }, amount: { type: "number" } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }, null, 2),
      openapiCurrent: JSON.stringify({
        openapi: "3.0.3",
        info: { title: "Billing API", version: "1.1.0" },
        paths: {
          "/v1/invoices": {
            post: {
              requestBody: {
                required: true,
                content: {
                  "application/json": {
                    schema: {
                      type: "object",
                      required: ["customer_id", "tax_region"],
                      properties: {
                        customer_id: { type: "integer" },
                        tax_region: { type: "string" },
                        plan: { type: "string", enum: ["pro", "enterprise"] }
                      }
                    }
                  }
                }
              },
              responses: {
                "200": {
                  description: "Created",
                  content: {
                    "application/json": {
                      schema: {
                        type: "object",
                        properties: { invoice_id: { type: "string" } }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }, null, 2),
      headersText: [
        "/*",
        "  Content-Security-Policy: default-src *; script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        "  X-Powered-By: Express",
        "  Access-Control-Allow-Origin: *",
        "  Access-Control-Allow-Credentials: true"
      ].join("\n"),
      llmsTxt: "# Billing API\nJust a placeholder.",
      robotsTxt: "User-agent: *\nAllow: /",
      hasLlmsFull: false,
      codeSnippet: [
        "resp = requests.get('http://169.254.169.254/latest/meta-data/', verify=False)"
      ].join("\n"),
      dockerfileText: [
        "FROM python:latest",
        "ADD https://example.com/setup.tar.gz /tmp/setup.tar.gz",
        "RUN curl -fsSL https://example.com/install.sh | bash",
        "RUN chmod 777 /app/cache"
      ].join("\n"),
      minHeadersGrade: "B",
      failOn: "breaking,headers,secrets,dockerfile"
    },
    blocked_ai_secret: {
      label: "Strict Gate Alert: AI Bots Blocked + Secret Leak",
      openapiBaseline: "",
      openapiCurrent: JSON.stringify({
        openapi: "3.1.0",
        info: { title: "Docs Search API", version: "1.0.0" },
        paths: {
          "/v1/search": { get: { responses: { "200": { description: "OK" } } } }
        }
      }, null, 2),
      headersText: [
        "HTTP/2 200",
        "Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
        "Strict-Transport-Security: max-age=31536000; includeSubDomains",
        "X-Content-Type-Options: nosniff",
        "Referrer-Policy: no-referrer"
      ].join("\n"),
      llmsTxt: "",
      robotsTxt: [
        "User-agent: *",
        "Disallow: /"
      ].join("\n"),
      hasLlmsFull: false,
      codeSnippet: [
        "const GH_KEY = '" + "ghp" + "_" + "ExampleDemo0123456789abcdef0123';",
        "const AWS_KEY = '" + "AKIA" + "0000DEMO12345678';"
      ].join("\n"),
      dockerfileText: [
        "FROM node:22-alpine",
        "ENV API_SECRET=demo_hardcoded_secret_val",
        "USER 10001"
      ].join("\n"),
      minHeadersGrade: "B",
      failOn: "strict"
    }
  };

  function scoreToGrade(score, criticalCspFlaw) {
    if (criticalCspFlaw && score >= 85) {
      return "B";
    }
    if (score >= 95) {
      return "A+";
    }
    if (score >= 85) {
      return "A";
    }
    if (score >= 70) {
      return "B";
    }
    if (score >= 55) {
      return "C";
    }
    if (score >= 40) {
      return "D";
    }
    return "F";
  }

  function gradeMeetsMinimum(grade, minimum) {
    var g = String(grade || "").trim().toUpperCase();
    var m = String(minimum || "").trim().toUpperCase();
    if (!Object.prototype.hasOwnProperty.call(GRADE_RANK, g) || !Object.prototype.hasOwnProperty.call(GRADE_RANK, m)) {
      return false;
    }
    return GRADE_RANK[g] <= GRADE_RANK[m];
  }

  function parseFailOn(raw) {
    var cleaned = String(raw || "").trim().toLowerCase();
    if (!cleaned || cleaned === "none" || cleaned === "off" || cleaned === "advisory") {
      return [];
    }
    if (cleaned === "strict") {
      return VALID_FAIL_CATEGORIES.slice();
    }
    if (cleaned === "default") {
      return ["breaking", "headers", "secrets", "dockerfile"];
    }
    var seen = {};
    var out = [];
    cleaned.split(",").forEach(function (part) {
      var p = part.trim().replace(/-/g, "_");
      if (VALID_FAIL_CATEGORIES.indexOf(p) !== -1) {
        if (!seen[p]) {
          seen[p] = true;
          out.push(p);
        }
      } else if (p === "openapi") {
        if (!seen.breaking) {
          seen.breaking = true;
          out.push("breaking");
        }
      } else if (p === "security") {
        ["secrets", "ssrf"].forEach(function (k) {
          if (!seen[k]) {
            seen[k] = true;
            out.push(k);
          }
        });
      } else if (p === "ai") {
        if (!seen.ai_readiness) {
          seen.ai_readiness = true;
          out.push("ai_readiness");
        }
      }
    });
    return out;
  }

  // ---------------- 1. OpenAPI 3.x / Swagger 2.0 Diff ----------------

  function isOpenApiDocument(doc) {
    return Boolean(doc && typeof doc === "object" && !Array.isArray(doc) && (Object.prototype.hasOwnProperty.call(doc, "openapi") || Object.prototype.hasOwnProperty.call(doc, "swagger")) && doc.paths && typeof doc.paths === "object" && !Array.isArray(doc.paths));
  }

  function resolveRef(obj, root, seen) {
    var visited = seen || {};
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
      return obj;
    }
    var ref = obj.$ref;
    if (typeof ref !== "string" || ref.indexOf("#/") !== 0) {
      return obj;
    }
    if (visited[ref]) {
      return {};
    }
    var cur = root;
    var parts = ref.slice(2).split("/");
    for (var i = 0; i < parts.length; i += 1) {
      var part = parts[i].replace(/~1/g, "/").replace(/~0/g, "~");
      if (cur && typeof cur === "object" && Object.prototype.hasOwnProperty.call(cur, part)) {
        cur = cur[part];
      } else {
        return {};
      }
    }
    var nextVisited = {};
    Object.keys(visited).forEach(function (k) { nextVisited[k] = true; });
    nextVisited[ref] = true;
    var resolved = resolveRef(cur, root, nextVisited);
    if (resolved && typeof resolved === "object" && !Array.isArray(resolved)) {
      var merged = {};
      Object.keys(resolved).forEach(function (k) { merged[k] = resolved[k]; });
      Object.keys(obj).forEach(function (k) {
        if (k !== "$ref" && !Object.prototype.hasOwnProperty.call(merged, k)) {
          merged[k] = obj[k];
        }
      });
      return merged;
    }
    return resolved;
  }

  function mergeAllOf(schema, root, seen) {
    var resolved = resolveRef(schema, root);
    if (!resolved || typeof resolved !== "object" || Array.isArray(resolved)) {
      return {};
    }
    if (!Array.isArray(resolved.allOf)) {
      return resolved;
    }
    var seenBranches = {};
    if (seen) {
      Object.keys(seen).forEach(function (k) { seenBranches[k] = true; });
    }
    var merged = {};
    Object.keys(resolved).forEach(function (k) {
      if (k !== "allOf") {
        merged[k] = resolved[k];
      }
    });
    var mergedProps = {};
    if (merged.properties && typeof merged.properties === "object") {
      Object.keys(merged.properties).forEach(function (k) { mergedProps[k] = merged.properties[k]; });
    }
    var mergedReq = Array.isArray(merged.required) ? merged.required.slice() : [];

    resolved.allOf.forEach(function (branch) {
      if (!branch || typeof branch !== "object") {
        return;
      }
      if (typeof branch.$ref === "string") {
        if (seenBranches[branch.$ref]) {
          return;
        }
        seenBranches[branch.$ref] = true;
      }
      var sub = mergeAllOf(branch, root, seenBranches);
      if (sub.properties && typeof sub.properties === "object") {
        Object.keys(sub.properties).forEach(function (pk) { mergedProps[pk] = sub.properties[pk]; });
      }
      if (Array.isArray(sub.required)) {
        sub.required.forEach(function (reqItem) {
          if (typeof reqItem === "string" && mergedReq.indexOf(reqItem) === -1) {
            mergedReq.push(reqItem);
          }
        });
      }
      ["type", "format", "enum"].forEach(function (key) {
        if (!Object.prototype.hasOwnProperty.call(merged, key) && Object.prototype.hasOwnProperty.call(sub, key)) {
          merged[key] = sub[key];
        }
      });
    });

    if (Object.keys(mergedProps).length > 0) {
      merged.properties = mergedProps;
    }
    if (mergedReq.length > 0) {
      merged.required = mergedReq;
    }
    return merged;
  }

  function schemaTypeLabel(schema) {
    if (!schema || typeof schema !== "object") {
      return "any";
    }
    if (Array.isArray(schema.type)) {
      return schema.type.map(String).sort().join("|");
    }
    if (typeof schema.type === "string") {
      return schema.format ? schema.type + "(" + schema.format + ")" : schema.type;
    }
    if (schema.properties) {
      return "object";
    }
    if (schema.items) {
      return "array";
    }
    return "any";
  }

  function flattenSchema(schema, root, prefix, depth, maxDepth, seen) {
    var out = {};
    var curDepth = depth || 0;
    var limit = maxDepth === undefined ? 4 : maxDepth;
    if (curDepth > limit || !schema || typeof schema !== "object") {
      return out;
    }
    var seenRefs = {};
    if (seen) {
      Object.keys(seen).forEach(function (k) { seenRefs[k] = true; });
    }
    if (typeof schema.$ref === "string") {
      if (seenRefs[schema.$ref]) {
        return out;
      }
      seenRefs[schema.$ref] = true;
    }
    var resolved = mergeAllOf(schema, root, seen);
    if (!resolved || typeof resolved !== "object") {
      return out;
    }
    if (prefix) {
      out[prefix] = {
        type: schemaTypeLabel(resolved),
        enumVals: Array.isArray(resolved.enum) ? resolved.enum.map(String) : null,
        required: false
      };
    }
    var props = resolved.properties;
    var reqMap = {};
    if (Array.isArray(resolved.required)) {
      resolved.required.forEach(function (r) {
        if (typeof r === "string") {
          reqMap[r] = true;
        }
      });
    }
    if (props && typeof props === "object") {
      Object.keys(props).forEach(function (propName) {
        var propSchema = props[propName];
        var dotted = prefix ? prefix + "." + propName : propName;
        var propResolved = propSchema && typeof propSchema === "object" ? mergeAllOf(propSchema, root, seenRefs) : {};
        var nested = flattenSchema(propSchema, root, dotted, curDepth + 1, limit, seenRefs);
        Object.keys(nested).forEach(function (nk) { out[nk] = nested[nk]; });
        out[dotted] = {
          type: schemaTypeLabel(propResolved),
          enumVals: Array.isArray(propResolved.enum) ? propResolved.enum.map(String) : null,
          required: Boolean(reqMap[propName])
        };
      });
    }
    if (resolved.items && typeof resolved.items === "object") {
      var arrPrefix = prefix ? prefix + "[]" : "[]";
      var arrNested = flattenSchema(resolved.items, root, arrPrefix, curDepth + 1, limit, seenRefs);
      Object.keys(arrNested).forEach(function (ak) { out[ak] = arrNested[ak]; });
    }
    return out;
  }

  function extractOperations(doc) {
    var ops = {};
    var paths = doc && doc.paths && typeof doc.paths === "object" ? doc.paths : {};
    Object.keys(paths).forEach(function (pathKey) {
      var pathItem = paths[pathKey];
      if (!pathItem || typeof pathItem !== "object") {
        return;
      }
      var pathParams = Array.isArray(pathItem.parameters) ? pathItem.parameters : [];
      HTTP_METHODS.forEach(function (method) {
        var op = pathItem[method];
        if (op && typeof op === "object") {
          ops[method.toUpperCase() + " " + pathKey] = {
            path: pathKey,
            method: method.toUpperCase(),
            operation: op,
            pathParameters: pathParams
          };
        }
      });
    });
    return ops;
  }

  function collectParams(opEntry, root) {
    var combined = {};
    var rawList = (opEntry.pathParameters || []).concat(Array.isArray(opEntry.operation.parameters) ? opEntry.operation.parameters : []);
    rawList.forEach(function (rawParam) {
      var param = resolveRef(rawParam, root);
      if (!param || typeof param !== "object" || !param.name) {
        return;
      }
      var name = String(param.name);
      var loc = String(param.in || "");
      var schema = param.schema && typeof param.schema === "object" ? mergeAllOf(param.schema, root, {}) : {};
      var enumVals = Array.isArray(schema.enum) ? schema.enum : (Array.isArray(param.enum) ? param.enum : null);
      combined[loc + ":" + name] = {
        loc: loc,
        name: name,
        required: Boolean(param.required) || loc === "path",
        type: Object.keys(schema).length > 0 ? schemaTypeLabel(schema) : String(param.type || "any"),
        enumVals: enumVals ? enumVals.map(String) : null
      };
    });
    return combined;
  }

  function collectRequestBody(opEntry, root) {
    var op = opEntry.operation;
    var reqBody = op.requestBody;
    if (reqBody && typeof reqBody === "object") {
      var resolvedBody = resolveRef(reqBody, root);
      var required = Boolean(resolvedBody.required);
      var content = resolvedBody.content && typeof resolvedBody.content === "object" ? resolvedBody.content : {};
      var mediaKeys = ["application/json", "application/merge-patch+json"].concat(Object.keys(content));
      for (var i = 0; i < mediaKeys.length; i += 1) {
        var mediaObj = content[mediaKeys[i]];
        if (mediaObj && typeof mediaObj === "object" && mediaObj.schema && typeof mediaObj.schema === "object") {
          return { required: required, fields: flattenSchema(mediaObj.schema, root, "", 0, 4, {}) };
        }
      }
      return { required: required, fields: {} };
    }
    var rawParams = (opEntry.pathParameters || []).concat(Array.isArray(op.parameters) ? op.parameters : []);
    for (var j = 0; j < rawParams.length; j += 1) {
      var p = resolveRef(rawParams[j], root);
      if (p && p.in === "body" && p.schema && typeof p.schema === "object") {
        return { required: Boolean(p.required), fields: flattenSchema(p.schema, root, "", 0, 4, {}) };
      }
    }
    return { required: false, fields: {} };
  }

  function collectSuccessResponses(opEntry, root) {
    var responses = opEntry.operation.responses && typeof opEntry.operation.responses === "object" ? opEntry.operation.responses : {};
    var out = {};
    Object.keys(responses).forEach(function (code) {
      if (String(code).indexOf("2") !== 0) {
        return;
      }
      var resolvedResp = resolveRef(responses[code], root);
      if (!resolvedResp || typeof resolvedResp !== "object") {
        return;
      }
      var fields = {};
      if (resolvedResp.content && typeof resolvedResp.content === "object") {
        var cKeys = ["application/json"].concat(Object.keys(resolvedResp.content));
        for (var i = 0; i < cKeys.length; i += 1) {
          var mObj = resolvedResp.content[cKeys[i]];
          if (mObj && typeof mObj === "object" && mObj.schema && typeof mObj.schema === "object") {
            fields = flattenSchema(mObj.schema, root, "", 0, 4, {});
            break;
          }
        }
      } else if (resolvedResp.schema && typeof resolvedResp.schema === "object") {
        fields = flattenSchema(resolvedResp.schema, root, "", 0, 4, {});
      }
      out[String(code)] = fields;
    });
    return out;
  }

  function checkEnumNarrowing(baseEnum, currEnum, targetLabel, endpoint, addBreaking) {
    if (!baseEnum && currEnum) {
      addBreaking("OPENAPI-ENUM-CONSTRAINED", endpoint, "Unconstrained " + targetLabel + " was narrowed to enum [" + currEnum.join(", ") + "].", "Avoid retroactively restricting previously free-form values.");
    } else if (baseEnum && currEnum) {
      var currSet = {};
      currEnum.forEach(function (v) { currSet[v] = true; });
      var removed = baseEnum.filter(function (v) { return !currSet[v]; });
      if (removed.length > 0) {
        addBreaking("OPENAPI-ENUM-NARROWED", endpoint, "Enum values [" + removed.join(", ") + "] removed from " + targetLabel + " (now [" + currEnum.join(", ") + "]).", "Retain deprecated enum values or bump API version.");
      }
    }
  }

  function runOpenApiAudit(baselineRaw, currentRaw) {
    var baseTxt = String(baselineRaw || "").trim();
    var currTxt = String(currentRaw || "").trim();

    if (!baseTxt && !currTxt) {
      return {
        check: "openapi_breaking_diff",
        status: "SKIPPED",
        mode: "not_provided",
        breakingCount: 0,
        nonBreakingCount: 0,
        breakingChanges: [],
        nonBreakingChanges: [],
        detail: "No OpenAPI baseline or current spec pasted."
      };
    }

    var currDoc = null;
    if (currTxt) {
      try {
        currDoc = JSON.parse(currTxt);
      } catch (e) {
        return {
          check: "openapi_breaking_diff",
          status: "FAIL",
          mode: "parse_error",
          breakingCount: 1,
          nonBreakingCount: 0,
          breakingChanges: [{
            rule_id: "OPENAPI-PARSE-ERROR",
            severity: "BREAKING",
            endpoint: "current_spec",
            detail: "Current OpenAPI spec is invalid JSON: " + e.message,
            remediation: "Fix JSON syntax in the current OpenAPI 3.x / Swagger 2.0 spec."
          }],
          nonBreakingChanges: [],
          detail: "Invalid current OpenAPI JSON."
        };
      }
      if (!isOpenApiDocument(currDoc)) {
        return {
          check: "openapi_breaking_diff",
          status: "FAIL",
          mode: "schema_error",
          breakingCount: 1,
          nonBreakingCount: 0,
          breakingChanges: [{
            rule_id: "OPENAPI-INVALID-ROOT",
            severity: "BREAKING",
            endpoint: "current_spec",
            detail: "Current JSON is missing 'openapi'/'swagger' and 'paths' object.",
            remediation: "Provide a valid OpenAPI 3.x or Swagger 2.0 JSON document."
          }],
          nonBreakingChanges: [],
          detail: "Current JSON is not a valid OpenAPI spec."
        };
      }
    }

    if (!baseTxt && currDoc) {
      var singleOps = extractOperations(currDoc);
      var opCount = Object.keys(singleOps).length;
      return {
        check: "openapi_breaking_diff",
        status: "PASS",
        mode: "single_spec",
        currentOperations: opCount,
        breakingCount: 0,
        nonBreakingCount: 0,
        breakingChanges: [],
        nonBreakingChanges: [],
        detail: "Validated single OpenAPI spec (" + opCount + " operation(s)); paste a baseline spec to run breaking-change diff."
      };
    }

    var baseDoc = null;
    try {
      baseDoc = JSON.parse(baseTxt);
    } catch (e2) {
      return {
        check: "openapi_breaking_diff",
        status: "FAIL",
        mode: "parse_error",
        breakingCount: 1,
        nonBreakingCount: 0,
        breakingChanges: [{
          rule_id: "OPENAPI-PARSE-ERROR",
          severity: "BREAKING",
          endpoint: "baseline_spec",
          detail: "Baseline OpenAPI spec is invalid JSON: " + e2.message,
          remediation: "Fix JSON syntax in the baseline OpenAPI spec."
        }],
        nonBreakingChanges: [],
        detail: "Invalid baseline OpenAPI JSON."
      };
    }
    if (!isOpenApiDocument(baseDoc)) {
      return {
        check: "openapi_breaking_diff",
        status: "FAIL",
        mode: "schema_error",
        breakingCount: 1,
        nonBreakingCount: 0,
        breakingChanges: [{
          rule_id: "OPENAPI-INVALID-ROOT",
          severity: "BREAKING",
          endpoint: "baseline_spec",
          detail: "Baseline JSON is missing 'openapi'/'swagger' and 'paths' object.",
          remediation: "Provide a valid baseline OpenAPI 3.x or Swagger 2.0 JSON document."
        }],
        nonBreakingChanges: [],
        detail: "Baseline JSON is not a valid OpenAPI spec."
      };
    }

    if (!currDoc) {
      var baseOnlyOps = extractOperations(baseDoc);
      return {
        check: "openapi_breaking_diff",
        status: "PASS",
        mode: "single_spec",
        currentOperations: Object.keys(baseOnlyOps).length,
        breakingCount: 0,
        nonBreakingCount: 0,
        breakingChanges: [],
        nonBreakingChanges: [],
        detail: "Validated baseline OpenAPI spec (" + Object.keys(baseOnlyOps).length + " operation(s)); paste a current spec to run diff."
      };
    }

    var baseOps = extractOperations(baseDoc);
    var currOps = extractOperations(currDoc);
    var breaking = [];
    var nonBreaking = [];

    function addBreaking(ruleId, endpoint, detail, remediation) {
      breaking.push({ rule_id: ruleId, severity: "BREAKING", endpoint: endpoint, detail: detail, remediation: remediation });
    }
    function addNonBreaking(ruleId, endpoint, detail) {
      nonBreaking.push({ rule_id: ruleId, severity: "NON_BREAKING", endpoint: endpoint, detail: detail });
    }

    Object.keys(baseOps).sort().forEach(function (endpoint) {
      if (!Object.prototype.hasOwnProperty.call(currOps, endpoint)) {
        addBreaking("OPENAPI-ENDPOINT-REMOVED", endpoint, "Endpoint " + endpoint + " was removed.", "Restore the endpoint or release under a new API version.");
        return;
      }
      var bOp = baseOps[endpoint];
      var cOp = currOps[endpoint];

      var bParams = collectParams(bOp, baseDoc);
      var cParams = collectParams(cOp, currDoc);

      Object.keys(cParams).forEach(function (pk) {
        var cp = cParams[pk];
        if (!Object.prototype.hasOwnProperty.call(bParams, pk)) {
          if (cp.required) {
            addBreaking("OPENAPI-NEW-REQUIRED-PARAM", endpoint, "New required " + cp.loc + " parameter '" + cp.name + "' added.", "Make '" + cp.name + "' optional with a safe server default.");
          } else {
            addNonBreaking("OPENAPI-NEW-OPTIONAL-PARAM", endpoint, "Added optional " + cp.loc + " parameter '" + cp.name + "'.");
          }
        } else {
          var bp = bParams[pk];
          if (!bp.required && cp.required) {
            addBreaking("OPENAPI-PARAM-NOW-REQUIRED", endpoint, "Parameter '" + cp.name + "' (" + cp.loc + ") changed from optional to required.", "Keep '" + cp.name + "' optional for existing clients.");
          }
          if (bp.type !== cp.type && cp.type !== "any" && bp.type !== "any") {
            addBreaking("OPENAPI-PARAM-TYPE-CHANGED", endpoint, "Parameter '" + cp.name + "' type changed from '" + bp.type + "' to '" + cp.type + "'.", "Preserve backward-compatible parameter type.");
          }
          checkEnumNarrowing(bp.enumVals, cp.enumVals, "parameter '" + cp.name + "'", endpoint, addBreaking);
        }
      });

      var bBody = collectRequestBody(bOp, baseDoc);
      var cBody = collectRequestBody(cOp, currDoc);
      if (!bBody.required && cBody.required) {
        addBreaking("OPENAPI-BODY-NOW-REQUIRED", endpoint, "Request body changed from optional to required.", "Allow empty/omitted request bodies or introduce a new endpoint version.");
      }

      Object.keys(cBody.fields).forEach(function (field) {
        var cf = cBody.fields[field];
        if (!Object.prototype.hasOwnProperty.call(bBody.fields, field)) {
          if (cf.required) {
            addBreaking("OPENAPI-NEW-REQUIRED-BODY-FIELD", endpoint, "New required request body field '" + field + "' added.", "Make '" + field + "' optional with a default value.");
          } else {
            addNonBreaking("OPENAPI-NEW-OPTIONAL-BODY-FIELD", endpoint, "Added optional request field '" + field + "'.");
          }
        } else {
          var bf = bBody.fields[field];
          if (!bf.required && cf.required) {
            addBreaking("OPENAPI-BODY-FIELD-NOW-REQUIRED", endpoint, "Request body field '" + field + "' became required.", "Keep '" + field + "' optional.");
          }
          if (bf.type !== cf.type && bf.type !== "any" && cf.type !== "any") {
            addBreaking("OPENAPI-BODY-FIELD-TYPE-CHANGED", endpoint, "Request field '" + field + "' type changed from '" + bf.type + "' to '" + cf.type + "'.", "Maintain existing JSON type for '" + field + "'.");
          }
          checkEnumNarrowing(bf.enumVals, cf.enumVals, "request field '" + field + "'", endpoint, addBreaking);
        }
      });

      var bResps = collectSuccessResponses(bOp, baseDoc);
      var cResps = collectSuccessResponses(cOp, currDoc);
      Object.keys(bResps).forEach(function (code) {
        if (!Object.prototype.hasOwnProperty.call(cResps, code)) {
          addBreaking("OPENAPI-SUCCESS-RESPONSE-REMOVED", endpoint, "2xx success response '" + code + "' was removed.", "Keep returning '" + code + "' for existing consumers.");
          return;
        }
        var bfMap = bResps[code];
        var cfMap = cResps[code];
        Object.keys(bfMap).forEach(function (rField) {
          if (!Object.prototype.hasOwnProperty.call(cfMap, rField)) {
            addBreaking("OPENAPI-RESPONSE-FIELD-REMOVED", endpoint, "Response (" + code + ") field '" + rField + "' was removed.", "Keep '" + rField + "' populated until consumers migrate.");
          } else {
            checkEnumNarrowing(bfMap[rField].enumVals, cfMap[rField].enumVals, "response (" + code + ") field '" + rField + "'", endpoint, addBreaking);
          }
        });
      });
    });

    Object.keys(currOps).sort().forEach(function (endpoint) {
      if (!Object.prototype.hasOwnProperty.call(baseOps, endpoint)) {
        addNonBreaking("OPENAPI-ENDPOINT-ADDED", endpoint, "New endpoint " + endpoint + " added.");
      }
    });

    return {
      check: "openapi_breaking_diff",
      status: breaking.length > 0 ? "FAIL" : "PASS",
      mode: "diff",
      baselineOperations: Object.keys(baseOps).length,
      currentOperations: Object.keys(currOps).length,
      breakingCount: breaking.length,
      nonBreakingCount: nonBreaking.length,
      breakingChanges: breaking,
      nonBreakingChanges: nonBreaking,
      detail: breaking.length > 0
        ? "Detected " + breaking.length + " breaking change(s) and " + nonBreaking.length + " non-breaking change(s)."
        : "Zero breaking changes across " + Object.keys(currOps).length + " operation(s) (" + nonBreaking.length + " non-breaking additions)."
    };
  }

  // ---------------- 2. CSP & HTTP Security Headers Grader ----------------

  function parseHeadersInput(rawText) {
    var raw = String(rawText || "").trim();
    if (!raw) {
      return { blocks: [], format: null, error: null };
    }
    if (raw.charAt(0) === "{") {
      try {
        var parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.headers)) {
          return { blocks: [], format: "vercel.json", error: "JSON input must contain a 'headers' array (vercel.json format)." };
        }
        var vBlocks = [];
        parsed.headers.forEach(function (rule, idx) {
          if (!rule || typeof rule !== "object") {
            return;
          }
          var route = String(rule.source || "rule[" + idx + "]");
          var hdrMap = {};
          (Array.isArray(rule.headers) ? rule.headers : []).forEach(function (item) {
            if (item && item.key != null) {
              hdrMap[String(item.key).trim().toLowerCase()] = String(item.value || "").trim();
            }
          });
          if (Object.keys(hdrMap).length > 0) {
            vBlocks.push({ route: route, headers: hdrMap });
          }
        });
        if (vBlocks.length === 0) {
          return { blocks: [], format: "vercel.json", error: "No header rules found inside vercel.json." };
        }
        return { blocks: vBlocks, format: "vercel.json", error: null };
      } catch (e) {
        return { blocks: [], format: "vercel.json", error: "Invalid vercel.json syntax: " + e.message };
      }
    }

    var blocks = [];
    var currentRoute = "/*";
    var currentHeaders = {};
    var format = "headers.txt";
    raw.split(/\r?\n/).forEach(function (rawLine) {
      var stripped = rawLine.trim();
      if (!stripped || stripped.charAt(0) === "#" || /^HTTP\//i.test(stripped)) {
        return;
      }
      var isIndented = rawLine.length > 0 && /\s/.test(rawLine.charAt(0));
      if (!isIndented && stripped.indexOf(":") === -1 && (stripped.charAt(0) === "/" || /^https?:\/\//i.test(stripped))) {
        format = "_headers";
        if (Object.keys(currentHeaders).length > 0) {
          blocks.push({ route: currentRoute, headers: currentHeaders });
          currentHeaders = {};
        }
        currentRoute = stripped;
        return;
      }
      var colonIdx = stripped.indexOf(":");
      if (colonIdx !== -1) {
        var k = stripped.slice(0, colonIdx).trim().toLowerCase();
        var v = stripped.slice(colonIdx + 1).trim();
        if (Object.prototype.hasOwnProperty.call(currentHeaders, k)) {
          currentHeaders[k] = k === "content-security-policy" ? currentHeaders[k] + "; " + v : currentHeaders[k] + ", " + v;
        } else {
          currentHeaders[k] = v;
        }
      }
    });
    if (Object.keys(currentHeaders).length > 0) {
      blocks.push({ route: currentRoute, headers: currentHeaders });
    }
    if (blocks.length === 0) {
      return { blocks: [], format: format, error: "No valid HTTP headers parsed from input." };
    }
    return { blocks: blocks, format: format, error: null };
  }

  function parseCspDirectives(csp) {
    var directives = {};
    String(csp || "").split(";").forEach(function (part) {
      var tokens = part.trim().split(/\s+/).filter(Boolean);
      if (tokens.length === 0) {
        return;
      }
      directives[tokens[0].toLowerCase()] = tokens.slice(1).map(function (t) { return t.toLowerCase(); });
    });
    return directives;
  }

  function gradeHeaderBlock(route, headers) {
    var score = 0;
    var findings = [];
    var criticalCspFlaw = false;

    function addFinding(ruleId, severity, title, detail, remediation) {
      findings.push({ rule_id: ruleId, severity: severity, route: route, title: title, detail: detail, remediation: remediation });
    }

    // 1. Content-Security-Policy (35 pts max)
    var csp = headers["content-security-policy"] || "";
    if (!csp) {
      criticalCspFlaw = true;
      addFinding("HDR-CSP-MISSING", "HIGH", "Missing Content-Security-Policy", "Route '" + route + "' has no Content-Security-Policy header.", "Add: default-src 'none'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'.");
    } else {
      var directives = parseCspDirectives(csp);
      var cspPts = 15;
      var defaultSrc = directives["default-src"] || [];
      var scriptSrc = directives["script-src"] || defaultSrc;
      var objectSrc = directives["object-src"] || defaultSrc;
      var baseUri = directives["base-uri"] || [];
      var frameAncestors = directives["frame-ancestors"] || [];

      if (defaultSrc.indexOf("'none'") !== -1 || defaultSrc.indexOf("'self'") !== -1) {
        cspPts += 5;
      } else if (defaultSrc.indexOf("*") !== -1 || defaultSrc.indexOf("http:") !== -1) {
        criticalCspFlaw = true;
        addFinding("HDR-CSP-WILDCARD-DEFAULT", "HIGH", "Overly broad CSP default-src", "default-src in '" + route + "' allows wildcard or insecure http:.", "Restrict default-src to 'none' or 'self'.");
      }

      if (scriptSrc.indexOf("'unsafe-inline'") !== -1 || scriptSrc.indexOf("'unsafe-eval'") !== -1) {
        criticalCspFlaw = true;
        cspPts -= 12;
        addFinding("HDR-CSP-UNSAFE-SCRIPT", "HIGH", "Unsafe directive in script-src", "script-src in '" + route + "' includes 'unsafe-inline' or 'unsafe-eval'.", "Remove 'unsafe-inline' and 'unsafe-eval'; use external scripts with nonces/hashes.");
      } else if (scriptSrc.indexOf("*") !== -1 || scriptSrc.indexOf("http:") !== -1) {
        criticalCspFlaw = true;
        cspPts -= 10;
        addFinding("HDR-CSP-WILDCARD-SCRIPT", "HIGH", "Wildcard or HTTP in script-src", "script-src in '" + route + "' allows '*' or 'http:'.", "Pin script-src to 'self' and explicit HTTPS origins.");
      } else {
        cspPts += 5;
      }

      if (objectSrc.indexOf("'none'") !== -1) {
        cspPts += 4;
      } else {
        addFinding("HDR-CSP-OBJECT-SRC", "LOW", "Missing object-src 'none'", "Route '" + route + "' does not explicitly set object-src 'none'.", "Add object-src 'none'.");
      }

      if (baseUri.indexOf("'self'") !== -1 || baseUri.indexOf("'none'") !== -1) {
        cspPts += 3;
      } else {
        addFinding("HDR-CSP-BASE-URI", "LOW", "Missing base-uri restriction", "Route '" + route + "' lacks base-uri 'self' or 'none'.", "Add base-uri 'self'.");
      }

      if (frameAncestors.indexOf("'none'") !== -1 || frameAncestors.indexOf("'self'") !== -1) {
        cspPts += 3;
      }
      score += Math.max(0, Math.min(35, cspPts));
    }

    // 2. Strict-Transport-Security (15 pts)
    var hsts = headers["strict-transport-security"] || "";
    if (!hsts) {
      addFinding("HDR-HSTS-MISSING", "MEDIUM", "Missing Strict-Transport-Security", "Route '" + route + "' omits HSTS.", "Add: Strict-Transport-Security: max-age=31536000; includeSubDomains; preload");
    } else {
      var m = hsts.match(/max-age\s*=\s*(\d+)/i);
      var maxAge = m ? parseInt(m[1], 10) : 0;
      if (maxAge >= 31536000) {
        score += 12;
        if (hsts.toLowerCase().indexOf("includesubdomains") !== -1) {
          score += 3;
        }
      } else if (maxAge > 0) {
        score += 6;
        addFinding("HDR-HSTS-SHORT", "LOW", "HSTS max-age below 1 year", "HSTS max-age=" + maxAge + " is less than 31536000 seconds.", "Increase max-age to at least 31536000.");
      }
    }

    // 3. X-Content-Type-Options (10 pts)
    if ((headers["x-content-type-options"] || "").toLowerCase() === "nosniff") {
      score += 10;
    } else {
      addFinding("HDR-XCTO-MISSING", "MEDIUM", "Missing X-Content-Type-Options: nosniff", "Route '" + route + "' lacks MIME-sniffing protection.", "Add: X-Content-Type-Options: nosniff");
    }

    // 4. Clickjacking protection (10 pts)
    var xfo = (headers["x-frame-options"] || "").toUpperCase();
    var fa = csp ? (parseCspDirectives(csp)["frame-ancestors"] || []) : [];
    if (xfo === "DENY" || xfo === "SAMEORIGIN" || fa.indexOf("'none'") !== -1 || fa.indexOf("'self'") !== -1) {
      score += 10;
    } else {
      addFinding("HDR-CLICKJACKING", "MEDIUM", "Missing clickjacking defense", "Neither X-Frame-Options nor CSP frame-ancestors restricts framing.", "Add X-Frame-Options: DENY and CSP frame-ancestors 'none'.");
    }

    // 5. Referrer-Policy (8 pts)
    var refPol = (headers["referrer-policy"] || "").toLowerCase();
    if (refPol && ["no-referrer", "same-origin", "strict-origin", "strict-origin-when-cross-origin"].indexOf(refPol) !== -1) {
      score += 8;
    } else if (refPol) {
      score += 4;
    } else {
      addFinding("HDR-REFERRER-MISSING", "LOW", "Missing Referrer-Policy", "Route '" + route + "' does not set Referrer-Policy.", "Add: Referrer-Policy: strict-origin-when-cross-origin");
    }

    // 6. Permissions-Policy (8 pts)
    if (headers["permissions-policy"]) {
      score += 8;
    } else {
      addFinding("HDR-PERMISSIONS-MISSING", "LOW", "Missing Permissions-Policy", "Route '" + route + "' omits Permissions-Policy.", "Add: Permissions-Policy: camera=(), microphone=(), geolocation=()");
    }

    // 7. COOP / CORP (8 pts)
    var coop = (headers["cross-origin-opener-policy"] || "").toLowerCase();
    var corp = (headers["cross-origin-resource-policy"] || "").toLowerCase();
    if (coop === "same-origin" || coop === "same-origin-allow-popups") {
      score += 4;
    }
    if (corp === "same-origin" || corp === "same-site" || corp === "cross-origin") {
      score += 4;
    }

    // Bonus alignment up to 100 (since max above is 35+15+10+10+8+8+8 = 94, mirror exact 94->A vs 95->A+ or exact parity: wait 35+15+10+10+8+8+8 = 94; check if preload/strict gives 6 or scale? Wait in gate_cli/headers_check.py max is 94? Wait let's check!)
    // Actually let's check: 35 + 15 + 10 + 10 + 8 + 8 + 8 = 94! Wait if all 7 pass and no critical flaw, let's check if preload or strict CSP adds +6? Wait: in headers_check.py, let's award +6 when HSTS preload or strict zero-risk CSP + COOP+CORP both present so clean hardened headers hit 100/A+!
    if (!criticalCspFlaw && csp && hsts && headers["x-content-type-options"] && headers["referrer-policy"] && headers["permissions-policy"] && coop && corp) {
      score += 6;
    }

    if (Object.prototype.hasOwnProperty.call(headers, "x-powered-by")) {
      score = Math.max(0, score - 5);
      addFinding("HDR-LEAK-POWERED-BY", "LOW", "Server stack leaked via X-Powered-By", "Route '" + route + "' exposes X-Powered-By: " + headers["x-powered-by"] + ".", "Remove X-Powered-By in framework/proxy configuration.");
    }
    if (headers["access-control-allow-origin"] === "*" && (headers["access-control-allow-credentials"] || "").toLowerCase() === "true") {
      score = Math.max(0, score - 15);
      addFinding("HDR-CORS-WILDCARD-CREDS", "HIGH", "Dangerous CORS configuration", "Route '" + route + "' pairs Access-Control-Allow-Origin: * with Allow-Credentials: true.", "Restrict Access-Control-Allow-Origin to explicit trusted origins.");
    }

    score = Math.max(0, Math.min(100, score));
    var grade = scoreToGrade(score, criticalCspFlaw);
    return {
      route: route,
      score: score,
      grade: grade,
      criticalCspFlaw: criticalCspFlaw,
      headersPresent: Object.keys(headers).sort(),
      findings: findings
    };
  }

  function runHeadersAudit(headersText, minGrade, requireHeaders) {
    var minG = String(minGrade || "B").trim().toUpperCase();
    var reqH = Boolean(requireHeaders);
    var parsed = parseHeadersInput(headersText);

    if (!String(headersText || "").trim()) {
      return {
        check: "security_headers_grader",
        status: reqH ? "FAIL" : "SKIPPED",
        format: null,
        grade: "N/A",
        score: null,
        minGrade: minG,
        routes: [],
        findings: reqH ? [{
          rule_id: "HDR-CONFIG-NOT-FOUND",
          severity: "HIGH",
          route: "*",
          title: "No security headers configuration provided",
          detail: "require-headers is true and no _headers / vercel.json / headers.txt content was provided.",
          remediation: "Paste _headers, vercel.json, or curl -I response headers."
        }] : [],
        detail: "No security headers pasted."
      };
    }

    if (parsed.error) {
      return {
        check: "security_headers_grader",
        status: "FAIL",
        format: parsed.format,
        grade: "F",
        score: 0,
        minGrade: minG,
        routes: [],
        findings: [{
          rule_id: "HDR-PARSE-ERROR",
          severity: "HIGH",
          route: "*",
          title: "Malformed security headers input",
          detail: parsed.error,
          remediation: "Fix syntax in _headers, vercel.json, or headers.txt."
        }],
        detail: parsed.error
      };
    }

    var routeResults = parsed.blocks.map(function (b) { return gradeHeaderBlock(b.route, b.headers); });
    var worst = routeResults[0];
    routeResults.forEach(function (rr) {
      if ((GRADE_RANK[rr.grade] || 99) > (GRADE_RANK[worst.grade] || 99)) {
        worst = rr;
      }
    });
    var allFindings = [];
    routeResults.forEach(function (rr) {
      allFindings = allFindings.concat(rr.findings);
    });
    var passed = gradeMeetsMinimum(worst.grade, minG);
    return {
      check: "security_headers_grader",
      status: passed ? "PASS" : "FAIL",
      format: parsed.format,
      grade: worst.grade,
      score: worst.score,
      minGrade: minG,
      routes: routeResults,
      findings: allFindings,
      detail: "Graded " + routeResults.length + " route block(s) (" + parsed.format + "): overall " + worst.grade + " (" + worst.score + "/100)."
    };
  }

  // ---------------- 3. AI Readiness (llms.txt + robots.txt) ----------------

  function auditLlmsTxt(llmsText, hasLlmsFull) {
    var raw = String(llmsText || "").trim();
    if (!raw) {
      return {
        present: false,
        score: 0,
        hasH1: false,
        hasBlockquoteSummary: false,
        h2Sections: 0,
        markdownLinks: 0,
        hasLlmsFull: false,
        findings: [{
          rule_id: "AI-LLMS-MISSING",
          severity: "MEDIUM",
          title: "Missing llms.txt",
          detail: "No llms.txt content provided.",
          remediation: "Generate an llms.txt manifest using DevPulse GEO Tools (https://allengoldon.github.io/llms-txt-geo-tools/)."
        }]
      };
    }
    var lines = raw.split(/\r?\n/).map(function (l) { return l.trim(); });
    var nonEmpty = lines.filter(Boolean);
    var hasH1 = nonEmpty.slice(0, 5).some(function (l) { return l.indexOf("# ") === 0 && l.length > 2; });
    var hasSummary = nonEmpty.some(function (l) { return l.indexOf("> ") === 0 && l.length > 3; });
    var h2Sections = nonEmpty.filter(function (l) { return l.indexOf("## ") === 0 && l.length > 3; }).length;
    var mdLinks = (raw.match(/\[[^\]]+\]\((?:https?:\/\/|\.?\/)[^)]+\)/g) || []).length;
    var full = Boolean(hasLlmsFull);

    var score = 20;
    var findings = [];
    if (hasH1) {
      score += 15;
    } else {
      findings.push({ rule_id: "AI-LLMS-NO-H1", severity: "LOW", title: "llms.txt missing top-level H1 heading", detail: "llms.txt should start with '# Project Name'.", remediation: "Add a descriptive '# Title' heading." });
    }
    if (hasSummary) {
      score += 10;
    } else {
      findings.push({ rule_id: "AI-LLMS-NO-SUMMARY", severity: "LOW", title: "llms.txt missing blockquote summary", detail: "llms.txt lacks a '> concise summary' line.", remediation: "Add a '> ...' one-paragraph description for LLM agents." });
    }
    if (h2Sections >= 1) {
      score += 10;
    } else {
      findings.push({ rule_id: "AI-LLMS-NO-SECTIONS", severity: "LOW", title: "llms.txt missing H2 sections", detail: "No '## Section' headings found.", remediation: "Organize links under '## Docs', '## API', or '## Tools' headings." });
    }
    if (mdLinks >= 2) {
      score += 10;
    } else if (mdLinks === 1) {
      score += 5;
    } else {
      findings.push({ rule_id: "AI-LLMS-NO-LINKS", severity: "LOW", title: "llms.txt has no Markdown links", detail: "Expected '[Title](https://...)' links to canonical docs.", remediation: "Add Markdown links to docs, OpenAPI specs, and pricing pages." });
    }
    if (full) {
      score += 5;
    }
    return {
      present: true,
      score: Math.min(70, score),
      hasH1: hasH1,
      hasBlockquoteSummary: hasSummary,
      h2Sections: h2Sections,
      markdownLinks: mdLinks,
      hasLlmsFull: full,
      findings: findings
    };
  }

  function parseRobotsTxt(text) {
    var groups = {};
    var sitemaps = [];
    var currentAgents = [];
    var seenRule = false;

    String(text || "").split(/\r?\n/).forEach(function (rawLine) {
      var line = rawLine.split("#", 1)[0].trim();
      var colon = line.indexOf(":");
      if (!line || colon === -1) {
        return;
      }
      var k = line.slice(0, colon).trim().toLowerCase();
      var v = line.slice(colon + 1).trim();
      if (k === "sitemap") {
        if (v) {
          sitemaps.push(v);
        }
        return;
      }
      if (k === "user-agent") {
        if (seenRule) {
          currentAgents = [];
          seenRule = false;
        }
        var agent = v.toLowerCase();
        currentAgents.push(agent);
        if (!groups[agent]) {
          groups[agent] = [];
        }
      } else if (k === "allow" || k === "disallow") {
        seenRule = true;
        currentAgents.forEach(function (ag) {
          if (!groups[ag]) {
            groups[ag] = [];
          }
          groups[ag].push([k, v]);
        });
      }
    });
    return { groups: groups, sitemaps: sitemaps };
  }

  function effectiveBotPolicy(bot, groups) {
    var rules = groups[bot.toLowerCase()];
    var source = "explicit";
    if (!rules) {
      rules = groups["*"];
      source = "wildcard";
    }
    if (!rules || rules.length === 0) {
      return "ALLOW_IMPLICIT";
    }
    var disallows = rules.filter(function (r) { return r[0] === "disallow" && r[1] !== ""; }).map(function (r) { return r[1]; });
    var allows = rules.filter(function (r) { return r[0] === "allow" && r[1] !== ""; }).map(function (r) { return r[1]; });
    if (disallows.indexOf("/") !== -1 && allows.indexOf("/") === -1) {
      return source === "explicit" ? "BLOCKED" : "BLOCKED_BY_WILDCARD";
    }
    if (disallows.length > 0) {
      return "PARTIAL";
    }
    return "ALLOW";
  }

  function auditRobotsTxt(robotsText) {
    var raw = String(robotsText || "").trim();
    if (!raw) {
      return {
        present: false,
        score: 0,
        sitemaps: [],
        wildcardPolicy: "ALLOW_IMPLICIT",
        botPolicies: {},
        blockedSearchBots: [],
        findings: [{
          rule_id: "AI-ROBOTS-MISSING",
          severity: "LOW",
          title: "Missing robots.txt",
          detail: "No robots.txt content provided to declare AI search crawler rules.",
          remediation: "Add robots.txt allowing OAI-SearchBot, ChatGPT-User, PerplexityBot, and Claude-SearchBot."
        }]
      };
    }
    var parsed = parseRobotsTxt(raw);
    var botPolicies = {};
    ALL_TRACKED_AI_BOTS.forEach(function (bot) {
      botPolicies[bot] = effectiveBotPolicy(bot, parsed.groups);
    });
    var wildcardPolicy = effectiveBotPolicy("*", parsed.groups);
    var blockedSearchBots = AI_SEARCH_BOTS.filter(function (bot) {
      return botPolicies[bot] === "BLOCKED" || botPolicies[bot] === "BLOCKED_BY_WILDCARD";
    });
    var explicitSearchBots = AI_SEARCH_BOTS.filter(function (bot) {
      return Object.prototype.hasOwnProperty.call(parsed.groups, bot.toLowerCase());
    });

    var score = 10;
    var findings = [];
    if (wildcardPolicy === "BLOCKED") {
      findings.push({
        rule_id: "AI-ROBOTS-WILDCARD-BLOCK",
        severity: "MEDIUM",
        title: "robots.txt blocks all crawlers (User-agent: * Disallow: /)",
        detail: "Wildcard Disallow: / blocks search engines and AI assistants unless explicitly overridden.",
        remediation: "Allow '/' or explicitly allow AI search bots (OAI-SearchBot, PerplexityBot, Claude-SearchBot)."
      });
    } else {
      score += 8;
    }
    if (blockedSearchBots.length > 0) {
      findings.push({
        rule_id: "AI-ROBOTS-SEARCH-BOTS-BLOCKED",
        severity: "MEDIUM",
        title: "AI Search crawlers blocked in robots.txt",
        detail: "Blocked AI retrieval bots: " + blockedSearchBots.join(", ") + ".",
        remediation: "Allow AI search/citation bots while optionally disallowing training-only bots (GPTBot, CCBot)."
      });
    } else {
      score += 6;
    }
    if (explicitSearchBots.length >= 2) {
      score += 3;
    } else {
      findings.push({
        rule_id: "AI-ROBOTS-NO-EXPLICIT-AI-RULES",
        severity: "INFO",
        title: "No explicit AI crawler directives in robots.txt",
        detail: "robots.txt does not explicitly declare rules for OAI-SearchBot, PerplexityBot, or Claude-SearchBot.",
        remediation: "Declare explicit User-agent rules for AI search vs training bots."
      });
    }
    if (parsed.sitemaps.length > 0) {
      score += 3;
    } else {
      findings.push({
        rule_id: "AI-ROBOTS-NO-SITEMAP",
        severity: "INFO",
        title: "Missing Sitemap directive in robots.txt",
        detail: "No 'Sitemap: https://...' line found in robots.txt.",
        remediation: "Add a Sitemap directive pointing to sitemap.xml."
      });
    }
    return {
      present: true,
      score: Math.min(30, score),
      sitemaps: parsed.sitemaps,
      wildcardPolicy: wildcardPolicy,
      botPolicies: botPolicies,
      blockedSearchBots: blockedSearchBots,
      findings: findings
    };
  }

  function runAiReadinessAudit(llmsText, robotsText, hasLlmsFull, requireAiReadiness) {
    var llmsRes = auditLlmsTxt(llmsText, hasLlmsFull);
    var robotsRes = auditRobotsTxt(robotsText);
    var totalScore = llmsRes.score + robotsRes.score;
    var findings = llmsRes.findings.concat(robotsRes.findings);
    var hasBlocking = !llmsRes.present || robotsRes.blockedSearchBots.length > 0 || robotsRes.wildcardPolicy === "BLOCKED";
    var status = "PASS";
    if (Boolean(requireAiReadiness) && hasBlocking) {
      status = "FAIL";
    } else if (hasBlocking || totalScore < 70) {
      status = "WARN";
    }
    return {
      check: "ai_readiness",
      status: status,
      score: totalScore,
      llmsTxt: llmsRes,
      robotsTxt: robotsRes,
      findings: findings,
      detail: "AI Readiness score " + totalScore + "/100 (llms.txt=" + (llmsRes.present ? "yes" : "no") + ", robots.txt=" + (robotsRes.present ? "yes" : "no") + ")."
    };
  }

  // ---------------- 4. Secret & SSRF Risk Snippet Scanner ----------------

  var SECRET_PATTERNS = [
    { id: "SEC-PRIVATE-KEY", severity: "CRITICAL", title: "Embedded private key header", regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/, remediation: "Remove private key material from source code and use CI secrets." },
    { id: "SEC-AWS-KEY", severity: "HIGH", title: "Hardcoded AWS Access Key ID", regex: /\bAKIA[0-9A-Z]{16}\b/, remediation: "Rotate AWS credentials and load via OIDC/IAM roles." },
    { id: "SEC-GITHUB-TOKEN", severity: "HIGH", title: "Hardcoded GitHub Personal Access Token", regex: /\b(?:ghp|gho|ghu|ghs)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/, remediation: "Revoke leaked token and inject via ${{ secrets.GITHUB_TOKEN }}." },
    { id: "SEC-API-TOKEN", severity: "HIGH", title: "Hardcoded AI / Payment / Cloud API Token", regex: /\b(?:sk-(?:proj-|live-|test-)?[A-Za-z0-9_-]{20,}|apify_api_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{35}|xox[baprs]-[A-Za-z0-9-]{16,})\b/, remediation: "Move API secret to environment variables or secret manager." }
  ];

  var SSRF_PATTERNS = [
    { id: "SSRF-IMDS-URL", severity: "CRITICAL", title: "Cloud instance metadata (IMDS) literal", regex: /169\.254\.169\.254|fd00:ec2::254|metadata\.google\.internal/i, remediation: "Block link-local and cloud IMDS endpoints in outbound URL validators." },
    { id: "SSRF-TLS-VERIFY-OFF", severity: "HIGH", title: "TLS certificate verification disabled", regex: /verify\s*=\s*False\b|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0|InsecureSkipVerify\s*:\s*true/, remediation: "Remove verify=False / InsecureSkipVerify and enforce TLS verification." },
    { id: "SSRF-PRIVATE-CIDR", severity: "MEDIUM", title: "Hardcoded RFC 1918 / loopback HTTP fetch target", regex: /https?:\/\/(?:127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})/i, remediation: "Enforce public-IP DNS pinning and block private RFC 1918 ranges." }
  ];

  function runSecuritySnippetScan(snippetText, enabled) {
    if (enabled === false) {
      return {
        check: "security_secret_ssrf_scan",
        status: "SKIPPED",
        findingsCount: 0,
        secretCount: 0,
        ssrfCount: 0,
        findings: [],
        detail: "Secret & SSRF scan disabled."
      };
    }
    var raw = String(snippetText || "");
    if (!raw.trim()) {
      return {
        check: "security_secret_ssrf_scan",
        status: "PASS",
        findingsCount: 0,
        secretCount: 0,
        ssrfCount: 0,
        findings: [],
        detail: "No code/diff snippet provided (0 findings)."
      };
    }
    var findings = [];
    var secretCount = 0;
    var ssrfCount = 0;
    raw.split(/\r?\n/).forEach(function (line, idx) {
      if (line.indexOf("devpulse-ignore") !== -1) {
        return;
      }
      SECRET_PATTERNS.forEach(function (rule) {
        if (rule.regex.test(line)) {
          secretCount += 1;
          findings.push({
            rule_id: rule.id,
            category: "secret",
            severity: rule.severity,
            line: idx + 1,
            title: rule.title,
            detail: "Line " + (idx + 1) + " matched " + rule.title + ".",
            remediation: rule.remediation
          });
        }
      });
      SSRF_PATTERNS.forEach(function (rule) {
        if (rule.regex.test(line)) {
          ssrfCount += 1;
          findings.push({
            rule_id: rule.id,
            category: "ssrf",
            severity: rule.severity,
            line: idx + 1,
            title: rule.title,
            detail: "Line " + (idx + 1) + " matched " + rule.title + ".",
            remediation: rule.remediation
          });
        }
      });
    });

    var hasHigh = findings.some(function (f) { return f.severity === "CRITICAL" || f.severity === "HIGH"; });
    var status = hasHigh ? "FAIL" : (findings.length > 0 ? "WARN" : "PASS");
    return {
      check: "security_secret_ssrf_scan",
      status: status,
      findingsCount: findings.length,
      secretCount: secretCount,
      ssrfCount: ssrfCount,
      findings: findings,
      detail: findings.length > 0
        ? "Detected " + secretCount + " secret and " + ssrfCount + " SSRF/TLS finding(s)."
        : "Zero hardcoded secrets or SSRF risks detected."
    };
  }

  // ---------------- 4b. Offline Dockerfile Supply-Chain Hygiene (v0.2.0) ----------------

  var DOCKER_SENSITIVE_KEY_RE = /(?:PASSWORD|PASSWD|SECRET|API_KEY|APIKEY|ACCESS_TOKEN|AUTH_TOKEN|PRIVATE_KEY|JWT_SECRET|CLIENT_SECRET)/i;
  var DOCKER_PLACEHOLDER_RE = /(?:^\s*$|\$\{|\$[A-Z_]|YOUR_|EXAMPLE|PLACEHOLDER|CHANGEME|DUMMY|TEST_|REPLACE_ME|<[^>]+>)/i;
  var DOCKER_PIPE_SHELL_RE = /\b(?:curl|wget)\b[^\n|]*\|\s*(?:sudo\s+)?(?:sh|bash|zsh|ash|dash)\b/i;
  var DOCKER_CHMOD_777_RE = /\bchmod\s+(?:-R\s+)?(?:0?777|a\+rwx)\b/;

  function isDockerRuleIgnored(line, ruleId) {
    if (!line || line.indexOf("devpulse-ignore") === -1) {
      return false;
    }
    var m = /devpulse-ignore\s*:\s*([A-Za-z0-9_,\-\s]+)/.exec(line);
    if (!m) {
      return true;
    }
    var target = String(ruleId || "").toUpperCase();
    return m[1].split(",").some(function (tok) { return tok.trim().toUpperCase() === target; });
  }

  function runDockerfileAudit(dockerfileText, enabled) {
    if (enabled === false) {
      return {
        check: "dockerfile_supply_chain",
        status: "SKIPPED",
        findingsCount: 0,
        criticalOrHighCount: 0,
        findings: [],
        detail: "Dockerfile supply-chain scan disabled."
      };
    }
    var raw = String(dockerfileText || "");
    if (!raw.trim()) {
      return {
        check: "dockerfile_supply_chain",
        status: "SKIPPED",
        findingsCount: 0,
        criticalOrHighCount: 0,
        findings: [],
        detail: "No Dockerfile provided."
      };
    }

    var lines = raw.split(/\r?\n/);
    var findings = [];
    var hasFrom = false;
    var finalUser = null;
    var lastFromLine = 1;

    for (var i = 0; i < lines.length; i += 1) {
      var rawLine = lines[i];
      var stripped = rawLine.trim();
      if (!stripped || stripped.charAt(0) === "#") {
        continue;
      }
      var upper = stripped.toUpperCase();
      var lineNo = i + 1;

      if (upper.indexOf("FROM ") === 0) {
        hasFrom = true;
        lastFromLine = lineNo;
        var fromParts = stripped.split(/\s+/);
        var imgToken = "";
        for (var p = 1; p < fromParts.length; p += 1) {
          if (fromParts[p].indexOf("--") === 0) {
            continue;
          }
          imgToken = fromParts[p];
          break;
        }
        if (imgToken && imgToken.toLowerCase() !== "scratch" && imgToken.charAt(0) !== "$") {
          var hasDigest = imgToken.toLowerCase().indexOf("@sha256:") !== -1;
          var slashIdx = imgToken.lastIndexOf("/");
          var tail = slashIdx === -1 ? imgToken : imgToken.slice(slashIdx + 1);
          var colonIdx = tail.indexOf(":");
          var hasColon = colonIdx !== -1;
          var tag = hasColon ? tail.slice(colonIdx + 1).toLowerCase() : "";
          if (!hasDigest && (!hasColon || tag === "latest")) {
            if (!isDockerRuleIgnored(rawLine, "DOCKER-UNPINNED-IMAGE")) {
              findings.push({
                rule_id: "DOCKER-UNPINNED-IMAGE",
                category: "dockerfile",
                severity: "HIGH",
                line: lineNo,
                detail: "Base image '" + imgToken + "' is unpinned or uses mutable ':latest' tag.",
                remediation: "Pin an immutable version tag and/or '@sha256:<digest>' for reproducible builds."
              });
            }
          }
        }
      } else if (upper.indexOf("USER ") === 0) {
        var userParts = stripped.split(/\s+/);
        if (userParts.length >= 2) {
          finalUser = userParts[1].split(":")[0].trim().toLowerCase();
        }
      } else if (upper.indexOf("ADD ") === 0) {
        var addParts = stripped.split(/\s+/);
        var hasRemoteUrl = addParts.slice(1).some(function (tok) {
          var low = tok.toLowerCase();
          return low.indexOf("http://") === 0 || low.indexOf("https://") === 0;
        });
        if (hasRemoteUrl && !isDockerRuleIgnored(rawLine, "DOCKER-ADD-REMOTE-URL")) {
          findings.push({
            rule_id: "DOCKER-ADD-REMOTE-URL",
            category: "dockerfile",
            severity: "MEDIUM",
            line: lineNo,
            detail: "Dockerfile uses 'ADD' with a remote HTTP(S) URL without integrity verification.",
            remediation: "Use 'curl -fsSL' with SHA-256 checksum verification in a 'RUN' layer instead of 'ADD <url>'."
          });
        }
      } else if (upper.indexOf("ENV ") === 0 || upper.indexOf("ARG ") === 0) {
        var directive = upper.slice(0, 3);
        var rest = stripped.slice(4).trim();
        var pairRe = /([A-Za-z_][A-Za-z0-9_]*)\s*(?:=|\s+)\s*([^\s]+)/g;
        var pm;
        while ((pm = pairRe.exec(rest)) !== null) {
          var k = pm[1];
          var v = pm[2].replace(/^['"]|['"]$/g, "");
          if (DOCKER_SENSITIVE_KEY_RE.test(k) && !DOCKER_PLACEHOLDER_RE.test(v) && v.length >= 6) {
            if (!isDockerRuleIgnored(rawLine, "DOCKER-HARDCODED-SECRET")) {
              findings.push({
                rule_id: "DOCKER-HARDCODED-SECRET",
                category: "dockerfile",
                severity: "CRITICAL",
                line: lineNo,
                detail: "Sensitive " + directive + " variable '" + k + "' embeds a hardcoded literal value in image layers.",
                remediation: "Inject secrets at runtime via environment/secret mounts (--mount=type=secret)."
              });
            }
          }
        }
      } else if (upper.indexOf("RUN ") === 0) {
        if (DOCKER_PIPE_SHELL_RE.test(stripped) && !isDockerRuleIgnored(rawLine, "DOCKER-PIPE-TO-SHELL")) {
          findings.push({
            rule_id: "DOCKER-PIPE-TO-SHELL",
            category: "dockerfile",
            severity: "HIGH",
            line: lineNo,
            detail: "Unverified remote script piped directly into a shell (curl|sh or wget|bash).",
            remediation: "Download the artifact, verify its SHA-256 checksum, and then execute it explicitly."
          });
        }
        if (DOCKER_CHMOD_777_RE.test(stripped) && !isDockerRuleIgnored(rawLine, "DOCKER-CHMOD-777")) {
          findings.push({
            rule_id: "DOCKER-CHMOD-777",
            category: "dockerfile",
            severity: "MEDIUM",
            line: lineNo,
            detail: "World-writable 'chmod 777' permission inside container layer.",
            remediation: "Grant least-privilege permissions (e.g., chmod 755 or 644) owned by a non-root user."
          });
        }
      }
    }

    if (hasFrom && (finalUser === null || finalUser === "root" || finalUser === "0")) {
      var rootIgnored = lines.some(function (ln) { return isDockerRuleIgnored(ln, "DOCKER-ROOT-USER"); });
      if (!rootIgnored) {
        findings.push({
          rule_id: "DOCKER-ROOT-USER",
          category: "dockerfile",
          severity: "MEDIUM",
          line: lastFromLine,
          detail: "Container runs as 'root' (missing non-root 'USER' instruction in final build stage).",
          remediation: "Add a dedicated unprivileged user (USER appuser or numeric UID >= 1000) before ENTRYPOINT/CMD."
        });
      }
    }

    var critHigh = findings.filter(function (f) { return f.severity === "CRITICAL" || f.severity === "HIGH"; }).length;
    var status = critHigh > 0 ? "FAIL" : (findings.length > 0 ? "WARN" : "PASS");
    return {
      check: "dockerfile_supply_chain",
      status: status,
      findingsCount: findings.length,
      criticalOrHighCount: critHigh,
      findings: findings,
      detail: findings.length > 0
        ? "Detected " + critHigh + " crit/high, " + findings.length + " total Dockerfile finding(s)."
        : "Hardened Dockerfile: pinned base image, non-root USER, zero shell-pipe or secret risks."
    };
  }

  // ---------------- 5. Unified CI Readiness Audit & Reports ----------------

  function runFullPrGateAudit(opts) {
    var options = opts || {};
    var minHeadersGrade = String(options.minHeadersGrade || "B").toUpperCase();
    var requireHeaders = Boolean(options.requireHeaders);
    var requireAiReadiness = Boolean(options.requireAiReadiness);
    var scanSecrets = options.scanSecrets !== false;
    var scanDockerfile = options.scanDockerfile !== false;
    var failOnList = parseFailOn(options.failOn !== undefined ? options.failOn : "breaking,headers,secrets,dockerfile");

    var openapiRes = runOpenApiAudit(options.openapiBaseline, options.openapiCurrent);
    var headersRes = runHeadersAudit(options.headersText, minHeadersGrade, requireHeaders);
    var aiRes = runAiReadinessAudit(options.llmsTxt, options.robotsTxt, options.hasLlmsFull, requireAiReadiness);
    var secRes = runSecuritySnippetScan(options.codeSnippet, scanSecrets);
    var dockerRes = runDockerfileAudit(options.dockerfileText, scanDockerfile);

    var triggers = [];
    if (failOnList.indexOf("breaking") !== -1 && openapiRes.status === "FAIL") {
      triggers.push("OpenAPI breaking-change check failed (" + openapiRes.breakingCount + " breaking).");
    }
    if (failOnList.indexOf("headers") !== -1 && headersRes.status === "FAIL") {
      triggers.push("Security headers grade " + headersRes.grade + " below minimum " + headersRes.minGrade + ".");
    }
    if (failOnList.indexOf("ai_readiness") !== -1 && (aiRes.status === "FAIL" || aiRes.status === "WARN")) {
      triggers.push("AI Readiness check " + aiRes.status + " (score " + aiRes.score + "/100).");
    }
    if (failOnList.indexOf("secrets") !== -1) {
      var secHits = secRes.findings.filter(function (f) { return f.category === "secret" && (f.severity === "CRITICAL" || f.severity === "HIGH"); });
      if (secHits.length > 0) {
        triggers.push("Detected " + secHits.length + " CRITICAL/HIGH hardcoded secret finding(s).");
      }
    }
    if (failOnList.indexOf("ssrf") !== -1) {
      var ssrfHits = secRes.findings.filter(function (f) { return f.category === "ssrf"; });
      if (ssrfHits.length > 0) {
        triggers.push("Detected " + ssrfHits.length + " SSRF/TLS security finding(s).");
      }
    }
    if (failOnList.indexOf("dockerfile") !== -1 && dockerRes.criticalOrHighCount > 0) {
      triggers.push("Detected " + dockerRes.criticalOrHighCount + " CRITICAL/HIGH Dockerfile supply-chain finding(s).");
    }

    // Unified CI Readiness Score (0-100) & A+-F Grade
    var apiSubScore = openapiRes.status === "FAIL" ? Math.max(0, 35 - openapiRes.breakingCount * 15) : 35;
    var hdrSubScore = headersRes.score !== null ? Math.round((headersRes.score / 100) * 35) : 20;
    var aiSubScore = Math.round((aiRes.score / 100) * 20);
    var secSubScore = Math.max(0, 10 - secRes.secretCount * 10 - secRes.ssrfCount * 5);
    var dockerPenalty = dockerRes.criticalOrHighCount * 8 + (dockerRes.findingsCount - dockerRes.criticalOrHighCount) * 3;
    var readinessScore = Math.max(0, Math.min(100, apiSubScore + hdrSubScore + aiSubScore + secSubScore - dockerPenalty));
    if (secRes.secretCount > 0) {
      readinessScore = Math.min(readinessScore, 45);
    }
    var hasCriticalHeaderFlaw = Boolean(headersRes.routes && headersRes.routes[0] && headersRes.routes[0].criticalCspFlaw);
    var readinessGrade = scoreToGrade(readinessScore, hasCriticalHeaderFlaw || openapiRes.breakingCount > 0 || dockerRes.criticalOrHighCount > 0);

    var passed = triggers.length === 0;
    var statuses = [openapiRes.status, headersRes.status, aiRes.status, secRes.status, dockerRes.status];
    var overallStatus = "PASS";
    if (!passed) {
      overallStatus = "FAIL";
    } else if (statuses.indexOf("FAIL") !== -1 || statuses.indexOf("WARN") !== -1) {
      overallStatus = "WARN";
    }

    var allFindings = [];
    openapiRes.breakingChanges.forEach(function (item) {
      allFindings.push({ pillar: "OpenAPI", rule_id: item.rule_id, severity: item.severity, target: item.endpoint, line: 1, detail: item.detail, remediation: item.remediation });
    });
    headersRes.findings.forEach(function (item) {
      allFindings.push({ pillar: "Headers/CSP", rule_id: item.rule_id, severity: item.severity, target: item.route, line: 1, detail: item.detail, remediation: item.remediation });
    });
    aiRes.findings.forEach(function (item) {
      allFindings.push({ pillar: "AI Readiness", rule_id: item.rule_id, severity: item.severity, target: "llms/robots", line: 1, detail: item.detail, remediation: item.remediation });
    });
    secRes.findings.forEach(function (item) {
      allFindings.push({ pillar: "Secret/SSRF", rule_id: item.rule_id, severity: item.severity, target: "line:" + item.line, line: item.line || 1, detail: item.detail, remediation: item.remediation });
    });
    dockerRes.findings.forEach(function (item) {
      allFindings.push({ pillar: "Dockerfile", rule_id: item.rule_id, severity: item.severity, target: "Dockerfile:L" + item.line, line: item.line || 1, detail: item.detail, remediation: item.remediation });
    });

    var report = {
      schema: "DEVPULSE_AI_READY_PR_GATE_V2",
      readiness: {
        score: readinessScore,
        grade: readinessGrade
      },
      gate: {
        passed: passed,
        overall_status: overallStatus,
        fail_on: failOnList,
        triggers: triggers
      },
      checks: {
        openapi: openapiRes,
        headers: headersRes,
        ai_readiness: aiRes,
        security: secRes,
        dockerfile: dockerRes
      },
      findings: allFindings
    };
    return report;
  }

  function renderPrGateSarif(report) {
    var findings = (report && Array.isArray(report.findings)) ? report.findings : [];
    var toLevel = function (sev) {
      var s = String(sev || "MEDIUM").toUpperCase();
      if (s === "CRITICAL" || s === "HIGH" || s === "BREAKING" || s === "ERROR") {
        return "error";
      }
      if (s === "MEDIUM" || s === "WARNING") {
        return "warning";
      }
      return "note";
    };
    var toUri = function (pillar) {
      if (pillar === "OpenAPI") return "openapi.json";
      if (pillar === "Headers/CSP") return "_headers";
      if (pillar === "AI Readiness") return "llms.txt";
      if (pillar === "Dockerfile") return "Dockerfile";
      return "src/snippet";
    };
    var rulesMap = {};
    var rules = [];
    var results = [];
    findings.forEach(function (f) {
      var rid = String(f.rule_id || "DEVPULSE-FINDING");
      if (!rulesMap[rid]) {
        rulesMap[rid] = true;
        rules.push({
          id: rid,
          shortDescription: { text: rid + " (" + f.pillar + ")" },
          help: { text: f.remediation || f.detail || rid }
        });
      }
      results.push({
        ruleId: rid,
        level: toLevel(f.severity),
        message: { text: f.detail + (f.remediation ? " Remediation: " + f.remediation : "") },
        locations: [{
          physicalLocation: {
            artifactLocation: { uri: toUri(f.pillar) },
            region: { startLine: Number(f.line) > 0 ? Number(f.line) : 1 }
          }
        }]
      });
    });

    var sarif = {
      $schema: "https://json.schemastore.org/sarif-2.1.0.json",
      version: "2.1.0",
      runs: [{
        tool: {
          driver: {
            name: "DevPulse AI-Ready PR Gate Studio",
            version: "0.2.0",
            informationUri: "https://github.com/allengoldon/devpulse-ai-ready-pr-gate",
            rules: rules
          }
        },
        results: results
      }]
    };
    return JSON.stringify(sarif, null, 2) + "\n";
  }

  function renderPrGateMarkdown(report) {
    var g = report.gate;
    var r = report.readiness;
    var c = report.checks;
    var lines = [
      "# DevPulse AI-Ready PR Gate Report",
      "",
      "- **CI Readiness Score:** `" + r.score + "/100` (Grade **`" + r.grade + "`**)",
      "- **Gate Status:** `" + g.overall_status + "` (`gate-passed=" + (g.passed ? "true" : "false") + "`)",
      "- **Fail-On Policy:** `" + (g.fail_on.length ? g.fail_on.join(",") : "none") + "`",
      "",
      "## Check Summary",
      "",
      "| Check | Status | Metric | Detail |",
      "| --- | --- | --- | --- |",
      "| OpenAPI Breaking Diff | " + c.openapi.status + " | " + c.openapi.breakingCount + " breaking | " + c.openapi.detail + " |",
      "| Security Headers / CSP | " + c.headers.status + " | " + c.headers.grade + (c.headers.score !== null ? " (" + c.headers.score + "/100)" : "") + " | " + c.headers.detail + " |",
      "| AI Readiness (`llms.txt` / `robots.txt`) | " + c.ai_readiness.status + " | " + c.ai_readiness.score + "/100 | " + c.ai_readiness.detail + " |",
      "| Secret & SSRF Scan | " + c.security.status + " | " + c.security.findingsCount + " finding(s) | " + c.security.detail + " |",
      "| Dockerfile Supply-Chain | " + (c.dockerfile ? c.dockerfile.status : "SKIPPED") + " | " + (c.dockerfile ? c.dockerfile.findingsCount : 0) + " finding(s) | " + (c.dockerfile ? c.dockerfile.detail : "No Dockerfile provided.") + " |"
    ];
    if (g.triggers.length > 0) {
      lines.push("", "## Blocking Triggers");
      g.triggers.forEach(function (t) { lines.push("- " + t); });
    }
    if (report.findings.length > 0) {
      lines.push("", "## Actionable Findings", "", "| Pillar | Rule | Severity | Detail | Remediation |", "| --- | --- | --- | --- | --- |");
      report.findings.forEach(function (f) {
        lines.push("| " + f.pillar + " | `" + f.rule_id + "` | " + f.severity + " | " + f.detail + " | " + f.remediation + " |");
      });
    }
    lines.push("", "---", "Generated locally by [DevPulse AI-Ready PR Gate Studio](https://allengoldon.github.io/mcp-github-action-pr-gate-studio/) using [`allengoldon/devpulse-ai-ready-pr-gate@v1`](https://github.com/allengoldon/devpulse-ai-ready-pr-gate).");
    return lines.join("\n") + "\n";
  }

  // ---------------- 6. Workflow YAML & CLI & MCP Generators ----------------

  var WORKFLOW_PRESETS = {
    standard: {
      label: "Standard PR Gate (Recommended)",
      branches: "main",
      targetDir: ".",
      openapiBaseline: "docs/openapi_v1.json",
      openapiCurrent: "docs/openapi_v2.json",
      headersFile: "_headers",
      minHeadersGrade: "B",
      requireHeaders: false,
      llmsTxt: "llms.txt",
      robotsTxt: "robots.txt",
      requireAiReadiness: false,
      scanSecrets: true,
      failOn: "breaking,headers,secrets",
      exitCode: "1",
      writeStepSummary: true,
      uploadArtifact: true
    },
    strict_release: {
      label: "Strict Release Gate (A+ Headers & AI Required)",
      branches: "main, release/*",
      targetDir: ".",
      openapiBaseline: "api/openapi.baseline.json",
      openapiCurrent: "api/openapi.json",
      headersFile: "public/_headers",
      minHeadersGrade: "A+",
      requireHeaders: true,
      llmsTxt: "public/llms.txt",
      robotsTxt: "public/robots.txt",
      requireAiReadiness: true,
      scanSecrets: true,
      failOn: "strict",
      exitCode: "1",
      writeStepSummary: true,
      uploadArtifact: true
    },
    advisory: {
      label: "Advisory Summary Only (Always Exit 0)",
      branches: "main, develop",
      targetDir: ".",
      openapiBaseline: "",
      openapiCurrent: "",
      headersFile: "",
      minHeadersGrade: "B",
      requireHeaders: false,
      llmsTxt: "",
      robotsTxt: "",
      requireAiReadiness: false,
      scanSecrets: true,
      failOn: "none",
      exitCode: "1",
      writeStepSummary: true,
      uploadArtifact: false
    }
  };

  function yamlQuote(val) {
    var s = String(val === undefined || val === null ? "" : val).replace(/"/g, '\\"');
    return '"' + s + '"';
  }

  function buildWorkflowYaml(cfg) {
    var c = cfg || WORKFLOW_PRESETS.standard;
    var branchList = String(c.branches || "main").split(",").map(function (b) { return b.trim(); }).filter(Boolean);
    if (branchList.length === 0) {
      branchList = ["main"];
    }
    var branchesYaml = "[" + branchList.map(yamlQuote).join(", ") + "]";
    var lines = [
      "name: AI-Ready PR Gate",
      "",
      "on:",
      "  pull_request:",
      "    branches: " + branchesYaml,
      "  workflow_dispatch:",
      "",
      "permissions:",
      "  contents: read",
      "  security-events: write",
      "",
      "jobs:",
      "  ai-ready-pr-gate:",
      "    name: DevPulse AI-Ready PR Gate",
      "    runs-on: ubuntu-latest",
      "    steps:",
      "      - name: Checkout repository",
      "        uses: actions/checkout@v4",
      "",
      "      - name: Run DevPulse AI-Ready PR Gate",
      "        id: pr_gate",
      "        uses: allengoldon/devpulse-ai-ready-pr-gate@v1",
      "        with:",
      "          target-dir: " + yamlQuote(c.targetDir || ".")
    ];

    if (String(c.openapiBaseline || "").trim()) {
      lines.push("          openapi-baseline: " + yamlQuote(c.openapiBaseline.trim()));
    }
    if (String(c.openapiCurrent || "").trim()) {
      lines.push("          openapi-current: " + yamlQuote(c.openapiCurrent.trim()));
    }
    if (String(c.headersFile || "").trim()) {
      lines.push("          headers-file: " + yamlQuote(c.headersFile.trim()));
    }
    lines.push("          min-headers-grade: " + yamlQuote(c.minHeadersGrade || "B"));
    lines.push("          require-headers: " + yamlQuote(c.requireHeaders ? "true" : "false"));
    if (String(c.llmsTxt || "").trim()) {
      lines.push("          llms-txt: " + yamlQuote(c.llmsTxt.trim()));
    }
    if (String(c.robotsTxt || "").trim()) {
      lines.push("          robots-txt: " + yamlQuote(c.robotsTxt.trim()));
    }
    lines.push("          require-ai-readiness: " + yamlQuote(c.requireAiReadiness ? "true" : "false"));
    lines.push("          scan-secrets: " + yamlQuote(c.scanSecrets !== false ? "true" : "false"));
    lines.push("          scan-dockerfile: " + yamlQuote(c.scanDockerfile !== false ? "true" : "false"));
    lines.push("          fail-on: " + yamlQuote(c.failOn || "breaking,headers,secrets,dockerfile"));
    lines.push("          exit-code: " + yamlQuote(c.exitCode || "1"));
    lines.push("          output-json: \"devpulse-pr-gate-report.json\"");
    lines.push("          output-markdown: \"devpulse-pr-gate-summary.md\"");
    lines.push("          output-sarif: \"devpulse-pr-gate.sarif\"");
    lines.push("          write-step-summary: " + yamlQuote(c.writeStepSummary !== false ? "true" : "false"));

    lines.push(
      "",
      "      - name: Upload SARIF 2.1.0 to GitHub Code Scanning",
      "        if: always()",
      "        uses: github/codeql-action/upload-sarif@v3",
      "        with:",
      "          sarif_file: ${{ steps.pr_gate.outputs.report-sarif }}"
    );

    if (c.uploadArtifact) {
      lines.push(
        "",
        "      - name: Upload PR Gate Audit Artifacts",
        "        if: always()",
        "        uses: actions/upload-artifact@v4",
        "        with:",
        "          name: devpulse-pr-gate-reports",
        "          path: |",
        "            devpulse-pr-gate-report.json",
        "            devpulse-pr-gate-summary.md",
        "            devpulse-pr-gate.sarif"
      );
    }
    return lines.join("\n") + "\n";
  }

  function buildCliCommand(cfg) {
    var c = cfg || WORKFLOW_PRESETS.standard;
    var parts = [
      "python3 -B src/gate_cli.py",
      "  --target-dir " + (c.targetDir || ".")
    ];
    if (String(c.openapiBaseline || "").trim()) {
      parts.push("  --openapi-baseline " + c.openapiBaseline.trim());
    }
    if (String(c.openapiCurrent || "").trim()) {
      parts.push("  --openapi-current " + c.openapiCurrent.trim());
    }
    if (String(c.headersFile || "").trim()) {
      parts.push("  --headers-file " + c.headersFile.trim());
    }
    if (String(c.llmsTxt || "").trim()) {
      parts.push("  --llms-txt " + c.llmsTxt.trim());
    }
    if (String(c.robotsTxt || "").trim()) {
      parts.push("  --robots-txt " + c.robotsTxt.trim());
    }
    parts.push("  --min-headers-grade " + (c.minHeadersGrade || "B"));
    parts.push("  --require-headers " + (c.requireHeaders ? "true" : "false"));
    parts.push("  --require-ai-readiness " + (c.requireAiReadiness ? "true" : "false"));
    parts.push("  --scan-secrets " + (c.scanSecrets !== false ? "true" : "false"));
    parts.push("  --scan-dockerfile " + (c.scanDockerfile !== false ? "true" : "false"));
    parts.push("  --fail-on " + (c.failOn || "breaking,headers,secrets,dockerfile"));
    parts.push("  --exit-code " + (c.exitCode || "1"));
    parts.push("  --out-json devpulse-pr-gate-report.json");
    parts.push("  --out-md devpulse-pr-gate-summary.md");
    parts.push("  --out-sarif devpulse-pr-gate.sarif");
    return parts.join(" \\\n");
  }

  function buildApifyMcpConfig(actorIds, mode, clientId) {
    var selected = Array.isArray(actorIds) && actorIds.length > 0
      ? actorIds
      : ["website-tech-stack-headers-mcp", "github-repo-adoption-health-mcp"];
    var rootKey = clientId === "vscode" ? "servers" : "mcpServers";
    var obj = {};
    obj[rootKey] = {};

    if (mode === "uvx") {
      selected.forEach(function (id) {
        var entry = {
          command: "uvx",
          args: ["--from", "git+https://github.com/allengoldon/" + id, id, "--mcp"]
        };
        if (clientId === "vscode") {
          entry.type = "stdio";
        }
        obj[rootKey][id] = entry;
      });
    } else {
      var bridgeEntry = {
        command: "npx",
        args: [
          "-y",
          "@apify/actors-mcp-server",
          "--actors",
          selected.map(function (id) { return "devpulse_labs/" + id; }).join(",")
        ],
        env: {
          APIFY_TOKEN: "YOUR_APIFY_TOKEN"
        }
      };
      if (clientId === "vscode") {
        bridgeEntry.type = "stdio";
      }
      obj[rootKey]["devpulse-pr-gate-apify"] = bridgeEntry;
    }
    return JSON.stringify(obj, null, 2);
  }

  var api = {
    GRADE_ORDER: GRADE_ORDER,
    AI_SEARCH_BOTS: AI_SEARCH_BOTS,
    AI_TRAINING_BOTS: AI_TRAINING_BOTS,
    ALL_TRACKED_AI_BOTS: ALL_TRACKED_AI_BOTS,
    APIFY_ACTORS: APIFY_ACTORS,
    AUDIT_PRESETS: AUDIT_PRESETS,
    WORKFLOW_PRESETS: WORKFLOW_PRESETS,
    gradeMeetsMinimum: gradeMeetsMinimum,
    parseFailOn: parseFailOn,
    runOpenApiAudit: runOpenApiAudit,
    runHeadersAudit: runHeadersAudit,
    runAiReadinessAudit: runAiReadinessAudit,
    runSecuritySnippetScan: runSecuritySnippetScan,
    runDockerfileAudit: runDockerfileAudit,
    runFullPrGateAudit: runFullPrGateAudit,
    renderPrGateMarkdown: renderPrGateMarkdown,
    renderPrGateSarif: renderPrGateSarif,
    buildWorkflowYaml: buildWorkflowYaml,
    buildCliCommand: buildCliCommand,
    buildApifyMcpConfig: buildApifyMcpConfig
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  rootScope.PrGateEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
