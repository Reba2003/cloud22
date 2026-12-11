# Cloud code 22 — Websites for E-Commerce, Law Firms & Service Entities

**Cloud code 22** is a website company building tailored, atmospheric, security-first websites for e-commerce stores, law firms, and other service entities—delivered in **1 week**.

## Pricing & Services

- **E-Commerce Websites**: **R1,500 – R2,000**
- **Law Firm Websites**: **Negotiable upon conversation**
- **Service Business & Entity Websites** (consultancies, clinics, accounting practices, agencies, etc.): **Negotiable upon conversation**
- **Web Portals, Redesigns & Cloud Care**: **Negotiable upon conversation**
- **Estimated Delivery**: **1 Week**

## Project Inquiry Form

Clients can submit project briefs directly on the website or via the standalone Google Form:
- [Cloud code 22 Project Brief Form](https://docs.google.com/forms/d/e/1FAIpQLScnYktKF43mA5K2paIovrYMywywB4sgGbC9_NeNg1-ipTxyIg/viewform)

## Key Features

- **Volumetric Animated Cloud Presence**: Multi-layer HTML5 `<canvas>` cloud engine with pointer & scroll parallax, SVG cloud-bank dividers, automatic pause when hidden, and `prefers-reduced-motion` support.
- **Interactive Mock Website Slideshow**: Real browser-framed mock websites under **Work**—**Veloura Botanicals** (E-Commerce), **Ndebele & Partners Attorneys** (Law Firm), and **Meridian Advisory** (Service Entity)—each with a full standalone interactive demo page under `demos/`.
- **Interactive Scope Planner**: Configure website type (E-Commerce, Law Firm, Service Entity, Redesign & Hardening), scale, and modules with transparent pricing and **1 Week** estimated delivery.
- **Security-First Architecture**: Interactive `SOURCE → TRANSFORMATION → TRUST BOUNDARY → SINK` visualizer, OWASP Top 10:2025 / ASVS / API Security Top 10 / MITRE ATT&CK / 8 Assessment Modes explorer, and live Security Posture inspector drawer.

## Repository Structure

```text
├── index.html              # Semantic HTML5 markup with strict CSP
├── styles.css              # Vanilla CSS design system & animations
├── app.js                  # Volumetric cloud engine, slideshow & zero-innerHTML UI logic
├── demos/
│   ├── veloura.html        # Full mock E-Commerce website (Veloura Botanicals)
│   ├── ndebele-law.html    # Full mock Law Firm website (Ndebele & Partners)
│   └── meridian-advisory.html # Full mock Service Entity website (Meridian Advisory)
├── SECURITY.md             # AppSec framework control mapping & header guide
├── create-google-form.gs   # Google Apps Script used to generate the intake form
└── README.md               # Project overview & deployment guide
```

## Running Locally or Deploying

Because Cloud code 22 uses pure HTML, Vanilla CSS, and Vanilla JavaScript with zero build steps or external CDN scripts, you can deploy it directly to **GitHub Pages**, **Cloudflare Pages**, **Netlify**, **Vercel**, **AWS S3/CloudFront**, or any static web server.

To preview locally:

```bash
python3 -m http.server 8080
```

See [SECURITY.md](SECURITY.md) for recommended production HTTP response headers.
