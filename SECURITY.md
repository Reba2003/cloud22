# Cloud code 22 Security Architecture & Control Mapping

This document maps the security engineering controls implemented in the Cloud code 22 website directly against the **Application Security Assessment Framework (`appsec redteam skill v2.0`)** provided in the project specification.

## 1. Frameworks & Standards Alignment

- **OWASP Top 10:2025**: Explicit controls for Injection, Cryptographic & Transport Hygiene, Insecure Design, **Software Supply Chain Failures**, and **Mishandling of Exceptional Conditions**.
- **OWASP ASVS & Secure Coding Practices**: Context-safe output encoding, strict allowlist input validation, fail-closed error boundaries, and least-privilege DOM handling.
- **OWASP API Security Top 10**: Client-side contract design enforcing explicit field allowlisting (anti-mass assignment), rate limiting, and non-enumerating error messaging—paired with documented backend requirements for BOLA/BFLA, OAuth 2.0/OIDC, and SSRF protection.

## 2. Implemented Controls in the Cloud code 22 Codebase

| Control Domain | Implementation in Cloud code 22 | File Reference |
|---|---|---|
| **Content Security Policy & Hardening** | Strict CSP (`default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; frame-src https://docs.google.com; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'`), `referrer="no-referrer"`, sandboxed Google Form iframe (`allow-forms allow-scripts allow-same-origin allow-popups`), and zero inline scripts/styles/event handlers. | `index.html` |
| **Software Supply Chain (OWASP 2025)** | Zero third-party CDN scripts, zero unpinned npm packages, zero external font/tracker requests. 100% auditable first-party HTML, Vanilla CSS, and Vanilla JS. | `index.html`, `styles.css`, `app.js` |
| **Input Validation & Output Encoding** | Explicit `SOURCE -> TRANSFORMATION -> TRUST BOUNDARY -> SINK` pipeline (`SecurityPipeline`): strips ASCII control chars, enforces hard length bounds, linear-time non-backtracking regexes (ReDoS-safe), allowlisted enums, and strictly uses `textContent` / `createElement` (**zero `innerHTML`**). | `app.js` |
| **Resource Exhaustion & Abuse Guards** | Bounded demo cart counter (max 20), character caps, sandboxed Google Forms intake, and canvas pause on `visibilitychange`. | `app.js`, `index.html` |
| **Mass Assignment & Prototype Pollution** | Lookup dictionaries created with `Object.create(null)` and checked via `Object.prototype.hasOwnProperty.call`. | `app.js` |
| **Mishandling of Exceptional Conditions** | Centralized `safeExecute()` boundary catches unexpected runtime errors, fails closed, logs a sanitized event code, and never leaks stack traces to the UI. | `app.js` |
| **Logging & Sensitive Data Exposure** | Live session audit log (`recordAudit`) records event codes and non-PII metadata only—explicitly excluding personal user data. | `app.js` |

## 3. Recommended Production Server Headers (Deployment Checklist)

When deploying Cloud code 22 behind a reverse proxy or CDN (GitHub Pages, Cloudflare Pages, AWS CloudFront, Azure Front Door, GCP Cloud Armor, or Nginx), configure these HTTP response headers alongside the application controls:

```http
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; frame-src https://docs.google.com; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
```

For production e-commerce & backend endpoints:
- Re-validate all inputs server-side (never rely solely on client-side validation).
- Enforce server-side rate limiting, CSRF protection / SameSite cookies, parameterized SQL queries, and BOLA/BFLA authorization checks on every order/account endpoint.
- Store payment tokens exclusively via PCI-DSS compliant PSPs and keep all API secrets in cloud secret managers (AWS Secrets Manager / Azure Key Vault / GCP Secret Manager).
