/* ==========================================================================
   Barbershop 67 — Interactive Behavior
   Sticky header polarity, category filter, booking modal, safe scroll reveal
   ========================================================================== */

(function () {
  'use strict';

  const header = document.getElementById('siteHeader');
  const mobileMenuBtn = document.getElementById('mobileMenuBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  /* ------------------------------------------------------------------------
     1. Sticky Header Polarity (transparent over dark hero -> white on scroll)
     ------------------------------------------------------------------------ */
  function updateHeaderState() {
    if (!header) return;
    const scrolled = window.scrollY > 40;
    header.classList.toggle('is-scrolled', scrolled);
  }

  window.addEventListener('scroll', updateHeaderState, { passive: true });
  updateHeaderState();

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function setMobileMenu(open) {
    if (!header || !mobileMenuBtn || !mobileDrawer) return;
    header.classList.toggle('is-menu-open', open);
    mobileMenuBtn.setAttribute('aria-expanded', String(open));
    mobileDrawer.setAttribute('aria-hidden', String(!open));
  }

  if (mobileMenuBtn) {
    mobileMenuBtn.addEventListener('click', function () {
      const isOpen = header.classList.contains('is-menu-open');
      setMobileMenu(!isOpen);
    });
  }

  document.querySelectorAll('.mobile-nav-link').forEach(function (link) {
    link.addEventListener('click', function () {
      setMobileMenu(false);
    });
  });

  /* ------------------------------------------------------------------------
     3. Price Category Filtering
     ------------------------------------------------------------------------ */
  const filterTabs = document.querySelectorAll('.filter-tab');
  const priceRows = document.querySelectorAll('.price-row');

  function applyCategoryFilter(category) {
    filterTabs.forEach(function (tab) {
      const active = tab.dataset.filter === category;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    let visibleIdx = 0;
    priceRows.forEach(function (row) {
      const match = category === 'all' || row.dataset.category === category;
      row.classList.toggle('is-hidden', !match);
      row.classList.remove('is-tab-entering');
      if (match) {
        row.style.setProperty('--tab-delay', Math.min(visibleIdx * 35, 280) + 'ms');
        // Force reflow to replay crisp entrance on tab change
        void row.offsetWidth;
        row.classList.add('is-tab-entering');
        visibleIdx++;
      }
    });
  }

  filterTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      applyCategoryFilter(tab.dataset.filter || 'all');
    });
  });

  document.querySelectorAll('[data-jump-filter]').forEach(function (link) {
    link.addEventListener('click', function () {
      const targetCategory = link.dataset.jumpFilter;
      if (targetCategory) {
        applyCategoryFilter(targetCategory);
      }
    });
  });

  /* ------------------------------------------------------------------------
     4. Interactive Booking Modal
     ------------------------------------------------------------------------ */
  const modal = document.getElementById('bookingModal');
  const modalClose = document.getElementById('bookingModalClose');
  const serviceSelect = document.getElementById('bookingServiceSelect');
  const masterPills = document.querySelectorAll('.master-pill');
  const summaryService = document.getElementById('summaryService');
  const summaryMeta = document.getElementById('summaryMeta');

  let selectedMaster = 'Любой мастер';
  let lastFocusedElement = null;

  function updateBookingSummary() {
    if (!serviceSelect || !summaryService || !summaryMeta) return;
    const opt = serviceSelect.options[serviceSelect.selectedIndex];
    const name = opt ? opt.value : 'Мужская стрижка';
    const price = opt ? opt.dataset.price : '1 600 ₽';
    const duration = opt ? opt.dataset.duration : '1 ч';

    summaryService.textContent = name;
    summaryMeta.textContent = selectedMaster + ' · ' + duration + ' · ' + price;
  }

  function selectMaster(masterName) {
    selectedMaster = masterName || 'Любой мастер';
    masterPills.forEach(function (pill) {
      const active = pill.dataset.masterOption === selectedMaster;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-checked', String(active));
    });
    updateBookingSummary();
  }

  function selectService(serviceName) {
    if (!serviceSelect || !serviceName) return;
    for (let i = 0; i < serviceSelect.options.length; i++) {
      if (serviceSelect.options[i].value === serviceName) {
        serviceSelect.selectedIndex = i;
        break;
      }
    }
    updateBookingSummary();
  }

  function openBookingModal(options) {
    if (!modal) return;
    lastFocusedElement = document.activeElement;
    setMobileMenu(false);

    if (options && options.service) {
      selectService(options.service);
    }
    if (options && options.master) {
      selectMaster(options.master);
    } else if (!options || !options.preserveMaster) {
      selectMaster('Любой мастер');
    }

    updateBookingSummary();
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');

    if (modalClose) {
      modalClose.focus();
    }
  }

  function closeBookingModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');

    if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
    }
  }

  document.querySelectorAll('[data-open-booking]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      openBookingModal({
        master: btn.dataset.master || null,
        service: btn.dataset.service || null
      });
    });
  });

  priceRows.forEach(function (row) {
    function triggerRowBooking() {
      openBookingModal({
        service: row.dataset.service || null
      });
    }

    row.addEventListener('click', triggerRowBooking);
    row.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerRowBooking();
      }
    });
  });

  if (serviceSelect) {
    serviceSelect.addEventListener('change', updateBookingSummary);
  }

  masterPills.forEach(function (pill) {
    pill.addEventListener('click', function () {
      selectMaster(pill.dataset.masterOption);
    });
  });

  if (modalClose) {
    modalClose.addEventListener('click', closeBookingModal);
  }

  if (modal) {
    modal.addEventListener('click', function (event) {
      if (event.target === modal) {
        closeBookingModal();
      }
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      closeBookingModal();
      setMobileMenu(false);
    }
  });

  /* ------------------------------------------------------------------------
     5. Luxury Editorial Typography & Scroll Motion
     ------------------------------------------------------------------------ */
  function splitHeadingIntoWords(el, baseDelayMs, stepMs) {
    if (!el || el.dataset.splitDone === 'true') return;
    const rawText = (el.textContent || '').trim();
    if (!rawText) return;

    el.setAttribute('aria-label', rawText);
    const words = rawText.split(/\s+/);
    const frag = document.createDocumentFragment();

    words.forEach(function (word, idx) {
      const mask = document.createElement('span');
      mask.className = 'word-mask';
      mask.setAttribute('aria-hidden', 'true');

      const inner = document.createElement('span');
      inner.className = 'word-inner';
      inner.textContent = word;
      inner.style.setProperty('--word-delay', baseDelayMs + idx * stepMs + 'ms');

      mask.appendChild(inner);
      frag.appendChild(mask);

      if (idx < words.length - 1) {
        frag.appendChild(document.createTextNode(' '));
      }
    });

    el.textContent = '';
    el.appendChild(frag);
    el.dataset.splitDone = 'true';
  }

  function applyStaggerDelays() {
    document.querySelectorAll('.trust-item').forEach(function (item, idx) {
      item.style.setProperty('--stagger-delay', 560 + idx * 80 + 'ms');
    });

    document.querySelectorAll('.features-grid .feature-item').forEach(function (item, idx) {
      item.style.setProperty('--stagger-delay', idx * 120 + 'ms');
    });

    document.querySelectorAll('.showcase-grid .media-figure').forEach(function (item, idx) {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      item.style.setProperty('--stagger-delay', col * 90 + row * 70 + 'ms');
    });

    document.querySelectorAll('.masters-block .master-item').forEach(function (item, idx) {
      item.style.setProperty('--stagger-delay', 160 + idx * 120 + 'ms');
    });

    document.querySelectorAll('.price-list .price-row').forEach(function (item, idx) {
      item.style.setProperty('--stagger-delay', Math.min(idx * 35, 350) + 'ms');
    });
  }

  const revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));

  const heroTitle = document.querySelector('.hero-title');
  if (heroTitle) {
    splitHeadingIntoWords(heroTitle, 80, 60);
  }

  document.querySelectorAll('.section-title').forEach(function (title) {
    splitHeadingIntoWords(title, 90, 50);
  });

  applyStaggerDelays();
  document.documentElement.classList.add('js-motion-ready');

  // Trigger choreographed hero entrance on next frame
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.documentElement.classList.add('is-hero-loaded');
    });
  });

  if (revealEls.length > 0 && 'IntersectionObserver' in window) {
    const viewportH = window.innerHeight || document.documentElement.clientHeight;
    const pendingEls = [];

    revealEls.forEach(function (el) {
      const rect = el.getBoundingClientRect();
      if (rect.top <= viewportH * 0.88) {
        el.classList.add('is-visible');
      } else {
        el.classList.add('is-pending');
        pendingEls.push(el);
      }
    });

    if (pendingEls.length > 0) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.remove('is-pending');
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -56px 0px' }
      );

      pendingEls.forEach(function (el) {
        observer.observe(el);
      });

      // Safety fallback: reveal anything already scrolled past
      function revealPassedFallback() {
        const currentH = window.innerHeight || document.documentElement.clientHeight;
        pendingEls.forEach(function (el) {
          if (!el.classList.contains('is-pending')) return;
          const rect = el.getBoundingClientRect();
          if (rect.top <= currentH * 0.92) {
            el.classList.remove('is-pending');
            el.classList.add('is-visible');
            observer.unobserve(el);
          }
        });
      }

      window.addEventListener('scroll', revealPassedFallback, { passive: true });
      window.addEventListener('resize', revealPassedFallback, { passive: true });
    }
  }
})();
