# Cloud22 — E-Commerce & Custom Website Engineering Studio

Cloud22 is a modern, atmospheric, security-first studio website built with zero third-party script dependencies, a live volumetric `<canvas>` cloudscape background, interactive e-commerce & website showcases, transparent ZAR pricing, an embedded Google Forms intake flow, and OWASP Top 10:2025 / ASVS security controls.

## Pricing & Services

- **E-Commerce Storefronts**: **R1,500 – R2,000**
- **Custom Business Websites**: **Negotiable upon conversation**
- **Web Applications & Portals**: **Negotiable upon conversation**
- **Cloud Launch, Migration & Care**: **Negotiable upon conversation**

## Project Inquiry Form

Clients can submit project briefs directly on the website or via the standalone Google Form:
- [Cloud22 Project Brief Form](https://docs.google.com/forms/d/e/1FAIpQLScnYktKF43mA5K2paIovrYMywywB4sgGbC9_NeNg1-ipTxyIg/viewform)

## Key Features

- **Volumetric Animated Cloud Presence**: Multi-layer HTML5 `<canvas>` cloud engine with pointer & scroll parallax, SVG cloud-bank dividers, automatic pause when hidden, and `prefers-reduced-motion` support.
- **Interactive Hero Studio Stage**: Live mini storefront demo (ZAR variants + bounded cart), custom web vitals snapshot, and security boundary preview.
- **Interactive Scope Planner**: Configure website type, scale, and engineering/security modules, see dynamic pricing (`R1,500 – R2,000` for e-commerce or `Negotiable`), and copy the formatted brief directly for the Google Form.
- **Security-First Architecture**: Interactive `SOURCE → TRANSFORMATION → TRUST BOUNDARY → SINK` visualizer, OWASP Top 10:2025 / ASVS / API Security Top 10 / MITRE ATT&CK / 8 Assessment Modes explorer, and live Security Posture inspector drawer.

## Repository Structure

```text
├── index.html              # Semantic HTML5 markup with strict CSP
├── styles.css              # Vanilla CSS design system & animations
├── app.js                  # Volumetric cloud engine & zero-innerHTML UI logic
├── SECURITY.md             # AppSec framework control mapping & header guide
├── create-google-form.gs   # Google Apps Script used to generate the intake form
└── README.md               # Project overview & deployment guide
```

## Running Locally or Deploying

Because Cloud22 uses pure HTML, Vanilla CSS, and Vanilla JavaScript with zero build steps or external CDN scripts, you can deploy it directly to **GitHub Pages**, **Cloudflare Pages**, **Netlify**, **Vercel**, **AWS S3/CloudFront**, or any static web server.

To preview locally:

```bash
python3 -m http.server 8080
```

See [SECURITY.md](SECURITY.md) for recommended production HTTP response headers.
