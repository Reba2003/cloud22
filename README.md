# Cloud Code 22

Official website for **Cloud Code 22** — a South African website company crafting custom websites for **e-commerce stores**, **law firms**, and **service entities**, with an estimated **1-week delivery**.

## Offerings & Pricing

- **E-Commerce Storefronts**: `R1,500 – R2,000`
- **Law Firm Websites**: Negotiable upon conversation
- **Service Business & Entity Websites**: Negotiable upon conversation
- **Website Redesigns & Cloud Hosting**: Negotiable upon conversation
- **Estimated Delivery**: `1 Week`

## Project Structure

- `index.html` — Main Cloud Code 22 landing page featuring a sunlit cloudscape hero, animated volumetric cloud canvas, billowing SVG cloud horizons, services & pricing, interactive scope planner, live industry mock-website slideshow, 1-week process, and embedded Google Form.
- `styles.css` — Bespoke atmospheric cloud design system with cloud-sculpted surfaces, responsive layouts, and `prefers-reduced-motion` support.
- `app.js` — Volumetric cloud canvas engine, scroll reveal transitions, scope planner, interactive mock-website slideshow, and scope copy helper.
- `assets/` — Optimized bespoke imagery for the sunlit cloud hero and the three showcased industry websites (`cloud-sky.jpg`, `veloura-hero.jpg`, `ndebele-law-hero.jpg`, `meridian-advisory-hero.jpg`).
- `demos/` — Full standalone mock website demos:
  - `demos/veloura.html` — *Veloura Botanicals* (E-Commerce Storefront)
  - `demos/ndebele-law.html` — *Ndebele & Partners* (Law Firm Website)
  - `demos/meridian-advisory.html` — *Meridian Advisory* (Service Entity Website)
- `create-google-form.gs` — Optional Google Apps Script helper for generating an inquiry form.
- `SECURITY.md` — Internal engineering security notes (strict CSP, zero external page scripts, `textContent`-only DOM updates).

## Local Preview

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
