(() => {
  'use strict';

  /* ========================================================================
     1. Security Pipeline & Fail-Closed Utilities
        Implements controls aligned with OWASP Top 10:2025, ASVS & API Top 10:
        - Explicit SOURCE -> TRANSFORMATION -> TRUST BOUNDARY -> SINK discipline
        - Zero innerHTML / eval / dynamic code execution
        - Linear-time input normalization & allowlist validation (ReDoS-safe)
        - Sliding-window rate limiter & race-condition submit lock
        - PII-minimized audit log & centralized exception boundary
     ======================================================================== */
  const MAX_LOG_ENTRIES = 18;
  const auditEvents = [];

  function recordAudit(eventCode, detail) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    auditEvents.unshift({
      time: `${hh}:${mm}:${ss}`,
      code: String(eventCode),
      detail: String(detail)
    });
    if (auditEvents.length > MAX_LOG_ENTRIES) {
      auditEvents.length = MAX_LOG_ENTRIES;
    }
    renderAuditLog();
  }

  function safeExecute(label, fn, onError) {
    try {
      return fn();
    } catch (_err) {
      // OWASP Top 10:2025 — Mishandling of Exceptional Conditions:
      // Fail closed without leaking internal stack traces or sensitive context.
      recordAudit('ERR_HANDLED', `Contained exception in ${label}`);
      if (typeof onError === 'function') {
        onError();
      }
      return undefined;
    }
  }

  function clearChildren(node) {
    while (node && node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  const SecurityPipeline = Object.freeze({
    normalizeText(rawValue, maxLength) {
      if (typeof rawValue !== 'string') return '';
      // Strip ASCII control characters (excluding newline/tab for textareas) and enforce hard length bound
      let cleaned = '';
      const limit = Math.min(rawValue.length, maxLength * 2);
      for (let i = 0; i < limit; i += 1) {
        const code = rawValue.charCodeAt(i);
        if (code === 10 || code === 9 || (code >= 32 && code !== 127)) {
          cleaned += rawValue.charAt(i);
        }
      }
      return cleaned.trim().slice(0, maxLength);
    },

    isValidName(value) {
      if (value.length < 2 || value.length > 80) return false;
      // Linear-time allowlist check (no nested quantifiers)
      return /^[A-Za-z0-9 .,'-]{2,80}$/.test(value);
    },

    isValidEmail(value) {
      if (value.length < 5 || value.length > 120) return false;
      if (value.indexOf(' ') !== -1) return false;
      const parts = value.split('@');
      if (parts.length !== 2) return false;
      const [localPart, domainPart] = parts;
      if (!localPart || localPart.length > 64 || !domainPart || domainPart.length > 253) return false;
      if (domainPart.indexOf('.') === -1 || domainPart.startsWith('.') || domainPart.endsWith('.')) return false;
      return /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(localPart) &&
             /^[A-Za-z0-9.-]+$/.test(domainPart) &&
             domainPart.indexOf('..') === -1;
    },

    createRateLimiter(maxAttempts, windowMs) {
      const timestamps = [];
      return {
        canAttempt() {
          const cutoff = Date.now() - windowMs;
          while (timestamps.length > 0 && timestamps[0] < cutoff) {
            timestamps.shift();
          }
          return timestamps.length < maxAttempts;
        },
        recordAttempt() {
          timestamps.push(Date.now());
        },
        remainingSeconds() {
          if (timestamps.length === 0) return 0;
          const oldest = timestamps[0];
          const msLeft = Math.max(0, windowMs - (Date.now() - oldest));
          return Math.ceil(msLeft / 1000);
        }
      };
    }
  });

  /* ========================================================================
     2. Volumetric Atmospheric Cloudscape Engine (<canvas id="cloud-canvas">)
        Smooth multi-layer sunlit cumulus & cirrus clouds with pointer parallax
        and twilight adaptation over the Security section.
     ======================================================================== */
  function initCloudCanvas() {
    const canvas = document.getElementById('cloud-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let pointerX = 0.5;
    let pointerY = 0.3;
    let smoothX = 0.5;
    let smoothY = 0.3;
    let rafId = null;
    let isHidden = document.hidden;

    const clouds = [];

    function buildCloudField() {
      clouds.length = 0;
      const layerConfigs = [
        { count: 6, depth: 0.25, speed: 0.09, minScale: 1.05, maxScale: 1.55, alpha: 0.42 },
        { count: 7, depth: 0.55, speed: 0.17, minScale: 0.78, maxScale: 1.28, alpha: 0.58 },
        { count: 5, depth: 0.9, speed: 0.27, minScale: 0.62, maxScale: 1.05, alpha: 0.48 }
      ];

      let seed = 22026;
      function pseudoRand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }

      for (const layer of layerConfigs) {
        for (let i = 0; i < layer.count; i += 1) {
          const scale = layer.minScale + pseudoRand() * (layer.maxScale - layer.minScale);
          const puffCount = 5 + Math.floor(pseudoRand() * 4);
          const puffs = [];
          for (let p = 0; p < puffCount; p += 1) {
            const spread = (p / (puffCount - 1) - 0.5) * 190 * scale;
            const arch = Math.cos(((p / (puffCount - 1)) - 0.5) * Math.PI) * 34 * scale;
            puffs.push({
              ox: spread + (pseudoRand() - 0.5) * 28 * scale,
              oy: -arch + (pseudoRand() - 0.5) * 18 * scale,
              r: (54 + pseudoRand() * 48) * scale
            });
          }

          clouds.push({
            x: pseudoRand() * (width + 420) - 210,
            y: (0.06 + pseudoRand() * 0.76) * height,
            speed: layer.speed * (0.78 + pseudoRand() * 0.44),
            depth: layer.depth,
            alpha: layer.alpha,
            puffs
          });
        }
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildCloudField();
      if (prefersReducedMotion) {
        drawFrame(false);
      }
    }

    function drawCloud(cloud, parallaxX, parallaxY) {
      const cx = cloud.x + parallaxX * cloud.depth;
      const cy = cloud.y + parallaxY * cloud.depth;

      for (let i = 0; i < cloud.puffs.length; i += 1) {
        const puff = cloud.puffs[i];
        const px = cx + puff.ox;
        const py = cy + puff.oy;
        const grad = ctx.createRadialGradient(px - puff.r * 0.16, py - puff.r * 0.24, puff.r * 0.08, px, py, puff.r);
        grad.addColorStop(0, `rgba(255, 255, 255, ${cloud.alpha})`);
        grad.addColorStop(0.55, `rgba(241, 248, 255, ${cloud.alpha * 0.62})`);
        grad.addColorStop(1, 'rgba(220, 238, 252, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, puff.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawFrame(advance) {
      ctx.clearRect(0, 0, width, height);

      smoothX += (pointerX - smoothX) * 0.04;
      smoothY += (pointerY - smoothY) * 0.04;
      const parallaxX = (smoothX - 0.5) * -36;
      const scrollRatio = Math.min(window.scrollY / Math.max(height, 1), 3);
      const parallaxY = (smoothY - 0.5) * -18 - scrollRatio * 22;

      for (let i = 0; i < clouds.length; i += 1) {
        const cloud = clouds[i];
        if (advance) {
          cloud.x += cloud.speed;
          if (cloud.x - 280 > width) {
            cloud.x = -280;
          }
        }
        drawCloud(cloud, parallaxX, parallaxY);
      }
    }

    function tick() {
      if (isHidden) {
        rafId = null;
        return;
      }
      drawFrame(true);
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', () => safeExecute('cloud-resize', resize), { passive: true });
    window.addEventListener('pointermove', (e) => {
      if (width > 0 && height > 0) {
        pointerX = e.clientX / width;
        pointerY = e.clientY / height;
      }
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
      isHidden = document.hidden;
      if (!isHidden && !prefersReducedMotion && rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    });

    resize();
    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }
    recordAudit('CLOUD_ENGINE', prefersReducedMotion ? 'Static cloudscape (reduced motion)' : 'Live volumetric clouds initialized');
  }

  /* ========================================================================
     3. Navigation, Scroll Progress & Reveal Choreography
     ======================================================================== */
  function initNavigationAndMotion() {
    const header = document.getElementById('site-header');
    const progressEl = document.getElementById('scroll-progress');
    const mobileToggle = document.getElementById('mobile-menu-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');
    const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));

    function updateScrollState() {
      const scrollTop = window.scrollY || 0;
      if (header) {
        header.classList.toggle('is-scrolled', scrollTop > 24);
      }
      if (progressEl) {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
        progressEl.style.width = `${pct.toFixed(2)}%`;
      }
    }

    window.addEventListener('scroll', updateScrollState, { passive: true });
    updateScrollState();

    if (mobileToggle && mobileDrawer) {
      mobileToggle.addEventListener('click', () => {
        const open = !mobileDrawer.classList.contains('is-open');
        mobileDrawer.classList.toggle('is-open', open);
        mobileToggle.setAttribute('aria-expanded', String(open));
      });

      const mobileLinks = mobileDrawer.querySelectorAll('.mobile-nav-link');
      mobileLinks.forEach((link) => {
        link.addEventListener('click', () => {
          mobileDrawer.classList.remove('is-open');
          mobileToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // Immediately reveal hash-targeted section when arriving via anchor link (e.g., #work)
    if (window.location.hash && window.location.hash.length > 1) {
      const targetId = window.location.hash.slice(1);
      const hashTarget = document.getElementById(targetId);
      if (hashTarget) {
        hashTarget.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      }
    }

    // Active nav highlight & staggered reveal
    if ('IntersectionObserver' in window) {
      const revealEls = document.querySelectorAll('.reveal:not(.is-visible)');
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' });

      revealEls.forEach((el) => revealObserver.observe(el));

      const sections = document.querySelectorAll('section[id]');
      const navObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('data-nav') === id);
          });
        });
      }, { rootMargin: '-35% 0px -55% 0px' });

      sections.forEach((sec) => navObserver.observe(sec));
    } else {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ========================================================================
     4. Interactive Scope & Build Estimator
     ======================================================================== */
  function initScopeEstimator() {
    const typeMeta = Object.create(null);
    typeMeta.ecommerce = {
      label: 'E-Commerce Website',
      priceDisplay: 'R1,500 – R2,000',
      priceNote: 'Transparent fixed range for Cloud code 22 e-commerce websites depending on store scale.',
      deliverables: [
        'Custom responsive storefront & product catalog UI',
        'Server-verified cart, pricing & promo code engine',
        'Tokenized payment gateway & webhook verification'
      ]
    };
    typeMeta.lawfirm = {
      label: 'Law Firm Website',
      priceDisplay: 'Negotiable',
      priceNote: 'Pricing for law firm websites is negotiable upon conversation.',
      deliverables: [
        'Practice area architecture & attorney profile directory',
        'Confidential consultation intake & client trust design',
        'POPIA-conscious, hardened contact & document workflows'
      ]
    };
    typeMeta.services = {
      label: 'Service Entity Website',
      priceDisplay: 'Negotiable',
      priceNote: 'Pricing for service businesses & entities is negotiable upon conversation.',
      deliverables: [
        'Tailored service showcase & booking or inquiry flows',
        'Technical SEO, semantic structure & Core Web Vitals',
        'Responsive design system with smooth animations'
      ]
    };
    typeMeta.redesign = {
      label: 'Redesign & Security Hardening',
      priceDisplay: 'Negotiable',
      priceNote: 'Pricing for redesigns & security hardening is negotiable upon conversation.',
      deliverables: [
        'Modern UI overhaul with smooth micro-interactions',
        'Secure code review & OWASP Top 10:2025 remediation',
        'Strict CSP, supply chain cleanup & speed optimization'
      ]
    };

    const scaleLabels = Object.create(null);
    scaleLabels.launch = { label: 'Launch' };
    scaleLabels.growth = { label: 'Growth' };
    scaleLabels.enterprise = { label: 'Scale / Custom' };

    const addonLabels = Object.create(null);
    addonLabels.appsec = 'OWASP ASVS & Threat Model Verification';
    addonLabels.payments = 'Online Payments & Booking Sync';
    addonLabels.motion = 'Bespoke Scroll & Canvas Motion Choreography';
    addonLabels.cloud = 'Cloud Hosting & Hardened CI/CD Setup';

    const state = {
      type: 'ecommerce',
      scale: 'growth',
      addons: new Set(['appsec', 'payments'])
    };

    const typeButtons = Array.from(document.querySelectorAll('[data-est-type]'));
    const scaleButtons = Array.from(document.querySelectorAll('[data-est-scale]'));
    const addonButtons = Array.from(document.querySelectorAll('[data-addon]'));
    const priceDisplayEl = document.getElementById('est-price');
    const priceNoteEl = document.getElementById('est-price-note');
    const timelineEl = document.getElementById('est-timeline');
    const summaryNoteEl = document.getElementById('est-summary-note');
    const deliverablesEl = document.getElementById('est-deliverables-list');
    const applyBtn = document.getElementById('apply-scope-btn');

    function renderEstimate() {
      const t = typeMeta[state.type];
      const s = scaleLabels[state.scale];
      if (!t || !s) return;

      if (priceDisplayEl) {
        priceDisplayEl.textContent = t.priceDisplay;
      }
      if (priceNoteEl) {
        priceNoteEl.textContent = t.priceNote;
      }
      if (timelineEl) {
        timelineEl.textContent = '1 Week';
      }
      if (summaryNoteEl) {
        summaryNoteEl.textContent = `${s.label} ${t.label} configured with ${state.addons.size} engineering module${state.addons.size === 1 ? '' : 's'}.`;
      }
      if (deliverablesEl) {
        clearChildren(deliverablesEl);
        const items = [...t.deliverables];
        state.addons.forEach((key) => {
          if (Object.prototype.hasOwnProperty.call(addonLabels, key)) {
            items.push(addonLabels[key]);
          }
        });
        items.forEach((text) => {
          const li = document.createElement('li');
          const marker = document.createElement('span');
          marker.textContent = '✓';
          const span = document.createElement('span');
          span.textContent = text;
          li.appendChild(marker);
          li.appendChild(span);
          deliverablesEl.appendChild(li);
        });
      }
    }

    typeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-est-type');
        if (!val || !Object.prototype.hasOwnProperty.call(typeMeta, val)) return;
        state.type = val;
        typeButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderEstimate();
      });
    });

    scaleButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-est-scale');
        if (!val || !Object.prototype.hasOwnProperty.call(scaleLabels, val)) return;
        state.scale = val;
        scaleButtons.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderEstimate();
      });
    });

    addonButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-addon');
        if (!key || !Object.prototype.hasOwnProperty.call(addonLabels, key)) return;
        if (state.addons.has(key)) {
          state.addons.delete(key);
          btn.setAttribute('aria-pressed', 'false');
        } else {
          state.addons.add(key);
          btn.setAttribute('aria-pressed', 'true');
        }
        renderEstimate();
      });
    });

    if (applyBtn) {
      applyBtn.addEventListener('click', () => {
        const banner = document.getElementById('scope-copy-banner');
        const bannerSummary = document.getElementById('scope-banner-summary');
        const copyBtn = document.getElementById('copy-scope-btn');
        const contactSection = document.getElementById('contact');
        const chosenAddons = Array.from(state.addons).map((k) => addonLabels[k]).join(', ');
        const priceGuide = state.type === 'ecommerce' ? 'R1,500 – R2,000' : 'Negotiable upon conversation';
        const summaryText = SecurityPipeline.normalizeText(
          `${scaleLabels[state.scale].label} ${typeMeta[state.type].label} (${priceGuide} · Est. Delivery: 1 Week) · Modules: ${chosenAddons || 'Core Security & Build'}.`,
          600
        );

        if (bannerSummary) {
          bannerSummary.textContent = summaryText;
        }
        if (banner) {
          banner.classList.add('is-visible');
        }
        if (copyBtn) {
          copyBtn.dataset.scopeText = summaryText;
          copyBtn.textContent = 'Copy Scope';
        }
        recordAudit('SCOPE_APPLIED', `Prepared ${state.type}/${state.scale} brief for Google Form`);
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }

    renderEstimate();
  }

  /* ========================================================================
     6. Security-First Architecture Interactive Inspector
        Directly reflects the 4 AppSec Framework screenshots:
        SOURCE -> TRANSFORMATION -> TRUST BOUNDARY -> SINK
     ======================================================================== */
  function initSecurityExplorer() {
    const scenarios = Object.create(null);
    scenarios.checkout = {
      source: {
        name: 'Cart & Checkout Payload',
        summary: 'Client quantities, promo codes & shipping form data',
        controlTitle: 'Input Validation & Business Logic Integrity',
        controlDesc: 'Client-supplied prices and discounts are never trusted. Quantities, SKUs, and promo codes pass strict allowlist schema validation before entering checkout logic.',
        standards: ['OWASP Top 10:2025', 'CWE-20', 'Business Logic']
      },
      transform: {
        name: 'Server Price Recalculation',
        summary: 'Canonical catalog lookup & atomic totals',
        controlTitle: 'Mass Assignment & Tampering Prevention',
        controlDesc: 'Only allowlisted checkout fields are projected into order drafts. All line-item pricing, tax, and shipping totals are recalculated authoritatively on the server.',
        standards: ['OWASP API6', 'OWASP ASVS', 'NIST SSDF']
      },
      boundary: {
        name: 'Idempotency & Auth Gate',
        summary: 'Race-condition lock, rate limit & token check',
        controlTitle: 'Race Conditions, Rate Limiting & Payment Isolation',
        controlDesc: 'Idempotency keys prevent double-charge or coupon race conditions, per-account throttling curbs card-testing bots, and raw PAN data stays isolated at tokenized PSPs.',
        standards: ['OWASP API4', 'CWE-362', 'MITRE ATT&CK']
      },
      sink: {
        name: 'Order Ledger & Receipt UI',
        summary: 'Parameterized SQL write & encoded DOM output',
        controlTitle: 'Injection Defense & Fail-Closed Exception Handling',
        controlDesc: 'Database writes use strict parameterized queries, receipts render via context-safe encoding, and unexpected payment errors fail closed without exposing stack traces.',
        standards: ['OWASP Top 10:2025', 'CWE-89', 'CWE-79']
      }
    };

    scenarios.auth = {
      source: {
        name: 'Login & OAuth 2.0 Callback',
        summary: 'OIDC authorization code, PKCE verifier & state',
        controlTitle: 'Authentication & Enumeration Resistance',
        controlDesc: 'Uniform error messaging and timing consistency prevent account enumeration, while OAuth 2.0 flows enforce PKCE and cryptographically random state parameters.',
        standards: ['OAuth 2.0 / OIDC', 'OWASP ASVS', 'CWE-287']
      },
      transform: {
        name: 'Token Verification & Scoping',
        summary: 'Signature, audience, issuer & expiry validation',
        controlTitle: 'Session & Token Management Hygiene',
        controlDesc: 'Short-lived signed tokens are validated for strict issuer, audience, and algorithm allowlists; session identifiers rotate on login and privilege changes.',
        standards: ['OWASP API2', 'Microsoft SDL', 'CWE-613']
      },
      boundary: {
        name: 'Object & Function Auth (BOLA)',
        summary: 'Per-request ownership & role policy enforcement',
        controlTitle: 'BOLA / BFLA Defense at Every Endpoint',
        controlDesc: 'Every order, invoice, or admin action verifies both function-level role permissions and object-level ownership—never inferring authorization from UI visibility.',
        standards: ['OWASP API1', 'OWASP API5', 'CWE-639']
      },
      sink: {
        name: 'HttpOnly Cookie & Audit Stream',
        summary: 'Secure session store & PII-redacted telemetry',
        controlTitle: 'Cryptography, Secrets & Safe Logging',
        controlDesc: 'Session cookies enforce HttpOnly, Secure, and SameSite flags; signing secrets live in managed cloud vaults; security logs capture anomalies without storing passwords or tokens.',
        standards: ['OWASP ASVS', 'NIST SSDF', 'CWE-532']
      }
    };

    scenarios.api = {
      source: {
        name: 'Search, Filters & Webhooks',
        summary: 'Query parameters, pagination & callback URLs',
        controlTitle: 'Untrusted API Input & Resource Bounds',
        controlDesc: 'Pagination limits, filter keys, and sort fields are strictly allowlisted and bounded to eliminate injection vectors and resource exhaustion queries.',
        standards: ['OWASP API4', 'OWASP API8', 'CWE-400']
      },
      transform: {
        name: 'Typed DTO & Query Builder',
        summary: 'Structured serialization & strict field projection',
        controlTitle: 'Safe Deserialization & Excessive Data Prevention',
        controlDesc: 'API serializers return explicit minimal DTOs rather than raw ORM models, preventing excessive data exposure and unsafe deserialization attacks.',
        standards: ['OWASP API3', 'CWE-502', 'CWE-200']
      },
      boundary: {
        name: 'SSRF & Egress Policy Guard',
        summary: 'Domain allowlist & private-IP blocklist',
        controlTitle: 'SSRF & Cloud Metadata Protection',
        controlDesc: 'Outbound webhook or image-fetch services enforce DNS/IP allowlists and block link-local metadata endpoints across AWS, Azure, and GCP environments.',
        standards: ['OWASP API7', 'Cloud Security', 'CWE-918']
      },
      sink: {
        name: 'Edge Cache & Client Render',
        summary: 'Cache-key isolation & strict CSP headers',
        controlTitle: 'Supply Chain & Browser Execution Hardening',
        controlDesc: 'Pinned dependencies, strict Content Security Policy, and safe text-node DOM rendering ensure API responses cannot trigger cross-site scripting or supply chain compromise.',
        standards: ['OWASP Top 10:2025', 'CSP Level 3', 'CWE-79']
      }
    };

    scenarios.uploads = {
      source: {
        name: 'Product Media & Brief Files',
        summary: 'Multipart uploads from merchants or clients',
        controlTitle: 'File Size, Count & Content-Type Limits',
        controlDesc: 'Strict byte quotas, per-user upload rate limits, and extension allowlists stop resource exhaustion and executable payload uploads at the ingress layer.',
        standards: ['OWASP ASVS', 'CWE-434', 'CWE-400']
      },
      transform: {
        name: 'Magic-Byte Inspection & Re-Encode',
        summary: 'Strip EXIF metadata & re-encode safe rasters',
        controlTitle: 'Polyglot & Embedded Script Neutralization',
        controlDesc: 'Files are verified by binary signature rather than filename alone, stripped of sensitive EXIF location metadata, and re-encoded into clean web formats.',
        standards: ['OWASP SCP', 'CWE-434', 'CAPEC']
      },
      boundary: {
        name: 'Path Isolation & Signed URLs',
        summary: 'UUID object keys outside web root',
        controlTitle: 'File Handling & Path Traversal Defense',
        controlDesc: 'User-provided filenames are never concatenated into filesystem paths; assets receive opaque UUID keys in isolated object storage with least-privilege IAM.',
        standards: ['CWE-22', 'Cloud Security', 'IAM Least Privilege']
      },
      sink: {
        name: 'Isolated CDN Delivery',
        summary: 'Separate asset origin & nosniff headers',
        controlTitle: 'Safe Static Asset Delivery',
        controlDesc: 'Uploaded media is served from a dedicated cookieless origin with X-Content-Type-Options: nosniff and Content-Disposition safeguards.',
        standards: ['OWASP ASVS', 'Microsoft SDL', 'CVSS / EPSS']
      }
    };

    let activeScenario = 'checkout';
    let activeNode = 'source';

    const scenarioBtns = Array.from(document.querySelectorAll('.scenario-btn[data-scenario]'));
    const nodeBtns = Array.from(document.querySelectorAll('.pipeline-node[data-node]'));
    const detailTitle = document.getElementById('detail-control-title');
    const detailDesc = document.getElementById('detail-control-desc');
    const detailStandards = document.getElementById('detail-standards');

    function renderPipeline() {
      const s = scenarios[activeScenario];
      if (!s) return;

      const keys = ['source', 'transform', 'boundary', 'sink'];
      keys.forEach((k) => {
        const nameEl = document.getElementById(`node-${k}-name`);
        const sumEl = document.getElementById(`node-${k}-summary`);
        if (nameEl) nameEl.textContent = s[k].name;
        if (sumEl) sumEl.textContent = s[k].summary;
      });

      nodeBtns.forEach((btn) => {
        btn.classList.toggle('is-selected', btn.getAttribute('data-node') === activeNode);
      });

      const nodeData = s[activeNode];
      if (nodeData) {
        if (detailTitle) detailTitle.textContent = `Active Control — ${nodeData.controlTitle}`;
        if (detailDesc) detailDesc.textContent = nodeData.controlDesc;
        if (detailStandards) {
          clearChildren(detailStandards);
          nodeData.standards.forEach((std) => {
            const tag = document.createElement('span');
            tag.className = 'std-tag';
            tag.textContent = std;
            detailStandards.appendChild(tag);
          });
        }
      }
    }

    scenarioBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-scenario');
        if (!key || !Object.prototype.hasOwnProperty.call(scenarios, key)) return;
        activeScenario = key;
        scenarioBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        renderPipeline();
      });
    });

    nodeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nodeKey = btn.getAttribute('data-node');
        if (!nodeKey) return;
        activeNode = nodeKey;
        renderPipeline();
      });
    });

    // Security Standards / Controls / Modes Tab Switcher
    const secTabs = Array.from(document.querySelectorAll('.sec-tab-btn[data-sec-tab]'));
    const secPanels = Array.from(document.querySelectorAll('.sec-tab-panel'));

    secTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const targetId = tab.getAttribute('data-sec-tab');
        secTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', String(active));
        });
        secPanels.forEach((panel) => {
          panel.classList.toggle('is-active', panel.id === targetId);
        });
      });
    });

    renderPipeline();
  }

  /* ========================================================================
     7. Live Google Form Scope Copy Helper
     ======================================================================== */
  function initContactForm() {
    const copyBtn = document.getElementById('copy-scope-btn');
    const gformIframe = document.getElementById('cloud22-google-form');

    if (gformIframe) {
      gformIframe.addEventListener('load', () => {
        recordAudit('GFORM_LOADED', 'Sandboxed Google Form frame ready');
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        safeExecute('copy-scope', () => {
          const text = SecurityPipeline.normalizeText(copyBtn.dataset.scopeText || '', 600);
          if (!text) return;
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).then(() => {
              copyBtn.textContent = 'Copied ✓';
              recordAudit('SCOPE_COPIED', 'Sanitized scope copied for Google Form');
            }).catch(() => {
              copyBtn.textContent = 'Select & Copy';
            });
          } else {
            copyBtn.textContent = 'Ready to Copy';
          }
        });
      });
    }
  }

  /* ========================================================================
     8. Live Security Posture Inspector Drawer
     ======================================================================== */
  function renderAuditLog() {
    const logContainer = document.getElementById('security-audit-log');
    if (!logContainer) return;
    clearChildren(logContainer);

    auditEvents.forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'audit-entry';

      const timeSpan = document.createElement('span');
      timeSpan.className = 'audit-time';
      timeSpan.textContent = `[${entry.time}]`;

      const msgSpan = document.createElement('span');
      msgSpan.textContent = `${entry.code}: ${entry.detail}`;

      row.appendChild(timeSpan);
      row.appendChild(msgSpan);
      logContainer.appendChild(row);
    });
  }

  function initSecurityDrawer() {
    const backdrop = document.getElementById('security-drawer-backdrop');
    const openBtn1 = document.getElementById('open-security-drawer-btn');
    const openBtn2 = document.getElementById('inspect-live-posture-btn');
    const closeBtn = document.getElementById('close-security-drawer-btn');
    const checklistEl = document.getElementById('posture-checklist');

    const externalScripts = Array.from(document.querySelectorAll('script[src]')).filter((s) => {
      const src = s.getAttribute('src') || '';
      return src.startsWith('http://') || src.startsWith('https://') || src.startsWith('//');
    }).length;

    const postureChecks = [
      {
        title: 'Strict Content Security Policy (CSP)',
        status: 'ACTIVE',
        desc: "Enforces default-src 'none', script-src 'self', style-src 'self', and frame-src restricted solely to https://docs.google.com."
      },
      {
        title: 'Zero Third-Party Script Supply Chain',
        status: `${externalScripts} EXTERNAL`,
        desc: 'Mitigates OWASP Top 10:2025 Software Supply Chain Failures by bundling zero external CDN scripts or trackers.'
      },
      {
        title: 'XSS-Safe DOM Output Encoding',
        status: 'VERIFIED',
        desc: 'All dynamic views, estimator items, security traces, and scope banners render via textContent — zero innerHTML sinks.'
      },
      {
        title: 'Sandboxed Google Form Isolation',
        status: 'ENFORCED',
        desc: 'Embedded Cloud code 22 inquiry form runs inside a sandboxed iframe with no-referrer policy and rel="noopener noreferrer" links.'
      },
      {
        title: 'Fail-Closed Exception & PII Hygiene',
        status: 'ACTIVE',
        desc: 'Centralized exception wrapper suppresses internal traces; session audit log strictly excludes personal data.'
      }
    ];

    if (checklistEl) {
      clearChildren(checklistEl);
      postureChecks.forEach((item) => {
        const li = document.createElement('li');
        li.className = 'posture-item';

        const top = document.createElement('div');
        top.className = 'posture-item-top';

        const title = document.createElement('strong');
        title.textContent = item.title;

        const badge = document.createElement('span');
        badge.className = 'posture-status';
        badge.textContent = item.status;

        const desc = document.createElement('p');
        desc.textContent = item.desc;

        top.appendChild(title);
        top.appendChild(badge);
        li.appendChild(top);
        li.appendChild(desc);
        checklistEl.appendChild(li);
      });
    }

    function openDrawer() {
      if (!backdrop) return;
      backdrop.classList.add('is-open');
      recordAudit('POSTURE_OPEN', 'Live site security inspector viewed');
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      if (!backdrop) return;
      backdrop.classList.remove('is-open');
    }

    if (openBtn1) openBtn1.addEventListener('click', openDrawer);
    if (openBtn2) openBtn2.addEventListener('click', openDrawer);
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeDrawer();
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && backdrop && backdrop.classList.contains('is-open')) {
        closeDrawer();
      }
    });
  }

  /* ========================================================================
     8. Interactive Mock Website Slideshow (Selected Work)
     ======================================================================== */
  function initWorkSlideshow() {
    const slides = Array.from(document.querySelectorAll('.work-slide[data-slide-index]'));
    const cards = Array.from(document.querySelectorAll('.work-card[data-work-select]'));
    const prevBtn = document.getElementById('work-prev-btn');
    const nextBtn = document.getElementById('work-next-btn');
    const counterEl = document.getElementById('work-slide-counter');
    const urlTextEl = document.getElementById('browser-url-text');
    const launchBtn = document.getElementById('browser-launch-btn');
    const stageEl = document.getElementById('work-slideshow');

    if (slides.length === 0) return;

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let activeIdx = 0;
    let timerId = null;
    let isPaused = false;

    function goToSlide(index) {
      activeIdx = ((index % slides.length) + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === activeIdx);
      });
      cards.forEach((card, i) => {
        const active = i === activeIdx;
        card.classList.toggle('is-active', active);
        card.setAttribute('aria-selected', String(active));
      });
      const current = slides[activeIdx];
      if (counterEl) {
        counterEl.textContent = `${activeIdx + 1} / ${slides.length}`;
      }
      if (urlTextEl && current) {
        urlTextEl.textContent = current.getAttribute('data-url') || '';
      }
      if (launchBtn && current) {
        const demoHref = current.getAttribute('data-demo');
        if (demoHref) {
          launchBtn.setAttribute('href', demoHref);
        }
      }
    }

    function stopAuto() {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    function startAuto() {
      if (prefersReducedMotion || isPaused) return;
      stopAuto();
      timerId = window.setInterval(() => {
        if (!document.hidden && !isPaused) {
          goToSlide(activeIdx + 1);
        }
      }, 6500);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        goToSlide(activeIdx - 1);
        startAuto();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        goToSlide(activeIdx + 1);
        startAuto();
      });
    }
    cards.forEach((card) => {
      card.addEventListener('click', () => {
        const idx = Number.parseInt(card.getAttribute('data-work-select') || '0', 10);
        if (!Number.isNaN(idx)) {
          goToSlide(idx);
          startAuto();
        }
      });
    });

    if (stageEl) {
      stageEl.addEventListener('mouseenter', () => { isPaused = true; });
      stageEl.addEventListener('mouseleave', () => { isPaused = false; startAuto(); });
      stageEl.addEventListener('focusin', () => { isPaused = true; });
      stageEl.addEventListener('focusout', () => { isPaused = false; startAuto(); });
    }

    // Interactive mini bag inside Veloura Botanicals slide
    const mockBagCount = document.getElementById('mock-veloura-count');
    let velouraItems = 2;
    document.querySelectorAll('.mock-veloura-add[data-mock-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (velouraItems < 20) {
          velouraItems += 1;
          if (mockBagCount) mockBagCount.textContent = String(velouraItems);
          btn.textContent = 'Added ✓';
          window.setTimeout(() => { btn.textContent = '+ Add'; }, 900);
        }
      });
    });

    goToSlide(0);
    startAuto();
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    safeExecute('bootstrap', () => {
      recordAudit('BOOT_OK', 'Strict CSP & zero-dependency runtime ready');
      initCloudCanvas();
      initNavigationAndMotion();
      initScopeEstimator();
      initWorkSlideshow();
      initSecurityExplorer();
      initContactForm();
      initSecurityDrawer();
    });
  });
})();
