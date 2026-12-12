(() => {
  'use strict';

  /* ========================================================================
     1. Safe DOM Helpers & Quiet Input Discipline
        All DOM updates use textContent / createElement (zero innerHTML).
     ======================================================================== */
  function safeExecute(fn, onError) {
    try {
      return fn();
    } catch (_err) {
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

  /* ========================================================================
     2. Volumetric Billowing Cloudscape Engine (<canvas id="cloud-canvas">)
        Multi-layer sunlit cumulus & soft cirrus wisps drifting smoothly across
        the sky with subtle pointer parallax.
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
        { count: 6, depth: 0.22, speed: 0.11, minScale: 1.15, maxScale: 1.65, alpha: 0.42 },
        { count: 8, depth: 0.52, speed: 0.2, minScale: 0.82, maxScale: 1.32, alpha: 0.56 },
        { count: 6, depth: 0.88, speed: 0.31, minScale: 0.65, maxScale: 1.1, alpha: 0.44 }
      ];

      let seed = 22026;
      function pseudoRand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      }

      for (const layer of layerConfigs) {
        for (let i = 0; i < layer.count; i += 1) {
          const scale = layer.minScale + pseudoRand() * (layer.maxScale - layer.minScale);
          const puffCount = 6 + Math.floor(pseudoRand() * 4);
          const puffs = [];
          for (let p = 0; p < puffCount; p += 1) {
            const norm = p / (puffCount - 1) - 0.5;
            const spread = norm * 210 * scale;
            const arch = Math.cos(norm * Math.PI) * 42 * scale;
            puffs.push({
              ox: spread + (pseudoRand() - 0.5) * 26 * scale,
              oy: -arch + (pseudoRand() - 0.5) * 16 * scale,
              r: (56 + pseudoRand() * 50) * scale
            });
          }

          clouds.push({
            x: pseudoRand() * (width + 460) - 230,
            y: (0.04 + pseudoRand() * 0.82) * height,
            speed: layer.speed * (0.78 + pseudoRand() * 0.45),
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
        const grad = ctx.createRadialGradient(
          px - puff.r * 0.18,
          py - puff.r * 0.28,
          puff.r * 0.08,
          px,
          py,
          puff.r
        );
        grad.addColorStop(0, `rgba(255, 255, 255, ${cloud.alpha})`);
        grad.addColorStop(0.55, `rgba(241, 249, 255, ${cloud.alpha * 0.6})`);
        grad.addColorStop(1, 'rgba(214, 236, 253, 0)');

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
      const parallaxX = (smoothX - 0.5) * -38;
      const scrollRatio = Math.min(window.scrollY / Math.max(height, 1), 3);
      const parallaxY = (smoothY - 0.5) * -18 - scrollRatio * 20;

      for (let i = 0; i < clouds.length; i += 1) {
        const cloud = clouds[i];
        if (advance) {
          cloud.x += cloud.speed;
          if (cloud.x - 300 > width) {
            cloud.x = -300;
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

    window.addEventListener('resize', () => safeExecute(resize), { passive: true });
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
  }

  /* ========================================================================
     3. Navigation, Mobile Drawer, Scroll Progress & Reveal Motion
     ======================================================================== */
  function initNavigationAndMotion() {
    const header = document.getElementById('site-header');
    const progressEl = document.getElementById('scroll-progress');
    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const mobileDrawer = document.getElementById('mobile-drawer');
    const navLinks = Array.from(document.querySelectorAll('.nav-links a[data-nav]'));
    const sections = ['services', 'estimator', 'work', 'process']
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    function setMobileOpen(isOpen) {
      if (!toggleBtn || !mobileDrawer) return;
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      mobileDrawer.classList.toggle('is-open', isOpen);
    }

    if (toggleBtn && mobileDrawer) {
      toggleBtn.addEventListener('click', () => {
        const currentlyOpen = mobileDrawer.classList.contains('is-open');
        setMobileOpen(!currentlyOpen);
      });

      mobileDrawer.querySelectorAll('.mobile-nav-link').forEach((link) => {
        link.addEventListener('click', () => setMobileOpen(false));
      });
    }

    function onScroll() {
      const y = window.scrollY || 0;
      if (header) {
        header.classList.toggle('is-scrolled', y > 24);
      }
      if (progressEl) {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const ratio = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;
        progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      let activeId = '';
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= 160 && rect.bottom >= 140) {
          activeId = sec.id;
          break;
        }
      }
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('data-nav') === activeId);
      });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Immediately reveal target section if arriving via a hash link (e.g., ../index.html#work)
    if (window.location.hash) {
      const targetId = window.location.hash.slice(1);
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        if (targetEl.classList.contains('reveal')) {
          targetEl.classList.add('is-visible');
        }
        targetEl.querySelectorAll('.reveal').forEach((node) => node.classList.add('is-visible'));
      }
    }

    const revealNodes = Array.from(document.querySelectorAll('.reveal'));
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -48px 0px', threshold: 0.08 });

      revealNodes.forEach((node) => {
        if (!node.classList.contains('is-visible')) {
          observer.observe(node);
        }
      });
    } else {
      revealNodes.forEach((node) => node.classList.add('is-visible'));
    }

    const yearEl = document.getElementById('footer-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  /* ========================================================================
     4. Interactive Build Scope Planner (Synced with Contact Copy Helper)
     ======================================================================== */
  const SCOPE_STATE = {
    type: 'ecommerce',
    size: 'essential',
    features: new Set()
  };

  const TYPE_CONFIG = Object.freeze({
    ecommerce: {
      label: 'E-Commerce Website',
      tag: 'E-Commerce Build',
      price: 'R1,500 – R2,000',
      delivery: '1 Week',
      note: 'Tailored e-commerce storefront with responsive product catalog, smooth cart experience, and launch support within 1 week.',
      included: [
        'Custom responsive desktop & mobile storefront',
        'Product catalog, categories & shopping bag',
        'Checkout & order notification setup'
      ]
    },
    lawfirm: {
      label: 'Law Firm Website',
      tag: 'Legal Practice Build',
      price: 'Negotiable',
      delivery: '1 Week',
      note: 'Dignified law firm website priced upon conversation—built around your practice areas, director profiles, and confidential client intake.',
      included: [
        'Dedicated practice area pages & attorney profiles',
        'Confidential consultation callback form',
        'Refined editorial typography & mobile responsiveness'
      ]
    },
    service: {
      label: 'Service Entity Website',
      tag: 'Service Business Build',
      price: 'Negotiable',
      delivery: '1 Week',
      note: 'Custom website for consultancies, accounting firms, clinics, and service companies—priced upon conversation and delivered in 1 week.',
      included: [
        'Service showcase tailored to your industry',
        'Quote request, booking & WhatsApp links',
        'Clear client trust highlights & fast mobile pages'
      ]
    },
    redesign: {
      label: 'Website Redesign',
      tag: 'Website Refresh',
      price: 'Negotiable',
      delivery: '1 Week',
      note: 'Transform an existing website into a modern, cloud-inspired experience—priced upon conversation with 1-week turnaround.',
      included: [
        'Fresh visual layout & smooth interactions',
        'Mobile optimization & speed improvements',
        'Clean launch on your existing domain'
      ]
    }
  });

  const SIZE_LABELS = Object.freeze({
    essential: 'Essential (1–5 Pages)',
    growth: 'Growth (6–12 Pages)',
    flagship: 'Flagship (Custom Scope)'
  });

  function buildScopeSummaryString() {
    const cfg = TYPE_CONFIG[SCOPE_STATE.type] || TYPE_CONFIG.ecommerce;
    const sizeLabel = SIZE_LABELS[SCOPE_STATE.size] || SIZE_LABELS.essential;
    const featuresArr = Array.from(SCOPE_STATE.features);
    const extras = featuresArr.length > 0 ? ` | Add-ons: ${featuresArr.join(', ')}` : '';
    return `Website Type: ${cfg.label} | Size: ${sizeLabel} | Estimate: ${cfg.price} | Delivery: ${cfg.delivery}${extras}`;
  }

  function updateScopeUI() {
    const cfg = TYPE_CONFIG[SCOPE_STATE.type] || TYPE_CONFIG.ecommerce;
    const tagEl = document.getElementById('est-summary-tag');
    const priceEl = document.getElementById('est-price-output');
    const deliveryEl = document.getElementById('est-delivery-output');
    const noteEl = document.getElementById('est-scope-note');
    const listEl = document.getElementById('est-included-list');
    const copyTextEl = document.getElementById('scope-copy-text');

    if (tagEl) tagEl.textContent = cfg.tag;
    if (priceEl) priceEl.textContent = cfg.price;
    if (deliveryEl) deliveryEl.textContent = cfg.delivery;
    if (noteEl) noteEl.textContent = cfg.note;

    if (listEl) {
      clearChildren(listEl);
      const items = [...cfg.included, ...Array.from(SCOPE_STATE.features)];
      items.forEach((text) => {
        const li = document.createElement('li');
        li.textContent = text;
        listEl.appendChild(li);
      });
    }

    if (copyTextEl) {
      copyTextEl.textContent = buildScopeSummaryString();
    }
  }

  function initScopeEstimator() {
    const typeGroup = document.getElementById('estimator-type-group');
    const sizeGroup = document.getElementById('estimator-size-group');
    const featGroup = document.getElementById('estimator-features-group');

    if (typeGroup) {
      typeGroup.querySelectorAll('button[data-est-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-est-type');
          if (!val || !TYPE_CONFIG[val]) return;
          SCOPE_STATE.type = val;
          typeGroup.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b === btn));
          updateScopeUI();
        });
      });
    }

    if (sizeGroup) {
      sizeGroup.querySelectorAll('button[data-est-size]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-est-size');
          if (!val || !SIZE_LABELS[val]) return;
          SCOPE_STATE.size = val;
          sizeGroup.querySelectorAll('button').forEach((b) => b.classList.toggle('is-active', b === btn));
          updateScopeUI();
        });
      });
    }

    if (featGroup) {
      featGroup.querySelectorAll('button[data-est-feature]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const val = btn.getAttribute('data-est-feature');
          if (!val) return;
          if (SCOPE_STATE.features.has(val)) {
            SCOPE_STATE.features.delete(val);
            btn.classList.remove('is-active');
          } else {
            SCOPE_STATE.features.add(val);
            btn.classList.add('is-active');
          }
          updateScopeUI();
        });
      });
    }

    updateScopeUI();
  }

  /* ========================================================================
     5. Interactive Mock Website Slideshow (No Fake Non-Working URLs)
     ======================================================================== */
  function initWorkSlideshow() {
    const slides = Array.from(document.querySelectorAll('.work-slide'));
    const tabs = Array.from(document.querySelectorAll('.work-tab-card[data-slide-target]'));
    if (slides.length === 0) return;

    const conceptLabel = document.getElementById('chrome-concept-label');
    const counterEl = document.getElementById('slide-counter');
    const chromeDemoLink = document.getElementById('chrome-open-demo-link');
    const fullDemoBtn = document.getElementById('work-full-demo-btn');
    const captionTitle = document.getElementById('work-caption-title');
    const captionDesc = document.getElementById('work-caption-desc');
    const requestSimilarBtn = document.getElementById('work-request-similar-btn');
    const prevBtn = document.getElementById('slide-prev-btn');
    const nextBtn = document.getElementById('slide-next-btn');

    const SLIDE_META = [
      {
        concept: 'Concept Preview · E-Commerce Storefront',
        demoHref: 'demos/veloura.html',
        title: 'Veloura Botanicals — E-Commerce Website (R1,500 – R2,000)',
        desc: 'Editorial skincare storefront featuring bespoke photography, category filters, and an interactive ZAR bag drawer.',
        estType: 'ecommerce'
      },
      {
        concept: 'Concept Preview · Law Firm Website',
        demoHref: 'demos/ndebele-law.html',
        title: 'Ndebele & Partners — Law Firm Website (Negotiable)',
        desc: 'Chambers-inspired attorneys website with Sandton boardroom imagery, Roman-numeral practice areas, and consultation intake.',
        estType: 'lawfirm'
      },
      {
        concept: 'Concept Preview · Advisory & Service Entity',
        demoHref: 'demos/meridian-advisory.html',
        title: 'Meridian Advisory — Service Entity Website (Negotiable)',
        desc: 'Swiss-editorial accounting and advisory website featuring architectural photography, KPI bands, and interactive division tabs.',
        estType: 'service'
      }
    ];

    let currentIndex = 0;

    function showSlide(nextIdx) {
      currentIndex = (nextIdx + slides.length) % slides.length;
      const meta = SLIDE_META[currentIndex] || SLIDE_META[0];

      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === currentIndex);
      });

      tabs.forEach((tab, i) => {
        const active = i === currentIndex;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      });

      if (conceptLabel) conceptLabel.textContent = meta.concept;
      if (counterEl) counterEl.textContent = `0${currentIndex + 1} / 0${slides.length}`;
      if (chromeDemoLink) chromeDemoLink.setAttribute('href', meta.demoHref);
      if (fullDemoBtn) fullDemoBtn.setAttribute('href', meta.demoHref);
      if (captionTitle) captionTitle.textContent = meta.title;
      if (captionDesc) captionDesc.textContent = meta.desc;
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => showSlide(currentIndex - 1));
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => showSlide(currentIndex + 1));
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const idx = Number(tab.getAttribute('data-slide-target'));
        if (!Number.isNaN(idx)) {
          showSlide(idx);
        }
      });
    });

    if (requestSimilarBtn) {
      requestSimilarBtn.addEventListener('click', () => {
        const meta = SLIDE_META[currentIndex];
        if (meta && TYPE_CONFIG[meta.estType]) {
          SCOPE_STATE.type = meta.estType;
          const typeGroup = document.getElementById('estimator-type-group');
          if (typeGroup) {
            typeGroup.querySelectorAll('button[data-est-type]').forEach((b) => {
              b.classList.toggle('is-active', b.getAttribute('data-est-type') === meta.estType);
            });
          }
          updateScopeUI();
        }
      });
    }

    // Live interactive "+ Add" buttons inside Slide 1 (Veloura Botanicals)
    let bagCount = 0;
    const bagCounter = document.getElementById('mv-bag-counter');
    document.querySelectorAll('.mv-add-btn[data-mv-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        bagCount += 1;
        if (bagCounter) {
          bagCounter.textContent = `Bag (${bagCount})`;
        }
        btn.classList.add('is-added');
        btn.textContent = 'Added ✓';
        window.setTimeout(() => {
          btn.classList.remove('is-added');
          btn.textContent = '+ Add';
        }, 1200);
      });
    });

    showSlide(0);
  }

  /* ========================================================================
     6. Embedded Live Website Cards (Click-to-Browse Scroll Protection)
     ======================================================================== */
  function initLiveWebsiteFrames() {
    const cards = Array.from(document.querySelectorAll('.live-work-card'));
    if (cards.length === 0) return;

    function setCardInteractive(targetCard, isInteractive) {
      targetCard.classList.toggle('is-interactive', isInteractive);
      const toggleBtn = targetCard.querySelector('.lw-browse-btn');
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', String(isInteractive));
        toggleBtn.textContent = isInteractive ? 'Done Browsing' : 'Browse Site';
      }
    }

    cards.forEach((card) => {
      const toggleBtn = card.querySelector('.lw-browse-btn');
      const shieldBtn = card.querySelector('.lw-interact-shield');

      if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
          const next = !card.classList.contains('is-interactive');
          cards.forEach((c) => {
            if (c !== card) setCardInteractive(c, false);
          });
          setCardInteractive(card, next);
        });
      }

      if (shieldBtn) {
        shieldBtn.addEventListener('click', () => {
          cards.forEach((c) => {
            if (c !== card) setCardInteractive(c, false);
          });
          setCardInteractive(card, true);
        });
      }
    });
  }

  /* ========================================================================
     7. Contact Copy-Scope Helper
     ======================================================================== */
  function initContactHelpers() {
    const copyBtn = document.getElementById('copy-scope-btn');
    const feedbackEl = document.getElementById('copy-feedback');
    if (!copyBtn) return;

    copyBtn.addEventListener('click', () => {
      const summary = buildScopeSummaryString();
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(summary).then(() => {
          if (feedbackEl) feedbackEl.textContent = 'Copied! Paste into the Google Form.';
          window.setTimeout(() => {
            if (feedbackEl) feedbackEl.textContent = '';
          }, 3200);
        }).catch(() => {
          if (feedbackEl) feedbackEl.textContent = 'Select and copy the scope text above.';
        });
      } else if (feedbackEl) {
        feedbackEl.textContent = 'Select and copy the scope text above.';
      }
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    safeExecute(initCloudCanvas);
    safeExecute(initNavigationAndMotion);
    safeExecute(initScopeEstimator);
    safeExecute(initWorkSlideshow);
    safeExecute(initLiveWebsiteFrames);
    safeExecute(initContactHelpers);
  });
})();
