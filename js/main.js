/* ==========================================================================
   Sharon Derik — Core Interactive Scripts
   ========================================================================== */

(function () {
  'use strict';

  const header = document.getElementById('siteHeader');
  const progressBar = document.getElementById('scrollProgress');
  const navToggle = document.getElementById('navToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const toastEl = document.getElementById('toast');

  /* 1. Scroll progress & sticky header state */
  function handleScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

    if (progressBar) {
      progressBar.style.width = pct.toFixed(2) + '%';
    }
    if (header) {
      header.classList.toggle('is-scrolled', scrollTop > 24);
    }
  }
  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll();

  /* 2. Mobile drawer */
  function setDrawerOpen(isOpen) {
    if (!navToggle || !mobileDrawer) return;
    navToggle.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.classList.toggle('is-open', isOpen);
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      setDrawerOpen(!expanded);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setDrawerOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
        setDrawerOpen(false);
      }
    });
  }

  /* 3. Toast notification helper */
  let toastTimer;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 2400);
  }

  /* 4. Click-to-copy elements ([data-copy]) */
  document.querySelectorAll('[data-copy]').forEach((el) => {
    el.addEventListener('click', async () => {
      const value = el.getAttribute('data-copy');
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast('Copied: ' + value);
      } catch {
        showToast(value);
      }
    });
  });

  /* 5. Hero rotating specialty text */
  const specialtyEl = document.getElementById('heroSpecialty');
  if (specialtyEl) {
    const phrases = [
      'UX Strategy & Research',
      'Mobile App Design',
      'SaaS & Dashboard UI',
      'Design Systems',
      'Interactive Prototyping'
    ];
    let idx = 0;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReduced) {
      setInterval(() => {
        idx = (idx + 1) % phrases.length;
        specialtyEl.style.opacity = '0';
        specialtyEl.style.transform = 'translateY(6px)';
        setTimeout(() => {
          specialtyEl.textContent = phrases[idx];
          specialtyEl.style.opacity = '1';
          specialtyEl.style.transform = 'translateY(0)';
        }, 200);
      }, 2800);
      specialtyEl.style.transition = 'opacity 0.22s ease, transform 0.22s ease';
    }
  }

  /* 6. Static-host friendly Contact Form */
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('cfName')?.value || '').trim();
      const email = (document.getElementById('cfEmail')?.value || '').trim();
      const type = (document.getElementById('cfType')?.value || '').trim();
      const budget = (document.getElementById('cfBudget')?.value || '').trim();
      const message = (document.getElementById('cfMessage')?.value || '').trim();

      if (!name || !email || !message) {
        showToast('Please fill in your name, email, and project details.');
        return;
      }

      const subject = encodeURIComponent(`Portfolio Inquiry from ${name} — ${type || 'UI/UX Project'}`);
      const bodyText = `Hi Sharon,\n\nName: ${name}\nEmail: ${email}\nProject Type: ${type || 'Not specified'}\nBudget: ${budget || 'Open to discuss'}\n\nProject Details:\n${message}`;
      const mailtoUrl = `mailto:sharonderik4@gmail.com?subject=${subject}&body=${encodeURIComponent(bodyText)}`;
      const waUrl = `https://wa.me/919567738318?text=${encodeURIComponent(bodyText)}`;

      formStatus.innerHTML = `
        <strong>Ready to send, ${escapeHtml(name)}!</strong> Choose how you'd like to deliver your brief:
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;">
          <a href="${mailtoUrl}" class="btn btn-primary" style="padding:9px 16px;font-size:0.82rem;">Open in Email App →</a>
          <a href="${waUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary" style="padding:9px 16px;font-size:0.82rem;">Send via WhatsApp ↗</a>
        </div>
      `;
      formStatus.classList.add('is-visible');
      showToast('Brief prepared — pick Email or WhatsApp to send');
    });
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  /* 7. All Projects Directory Filters */
  const filterTabs = document.querySelectorAll('[data-filter]');
  const filterCards = document.querySelectorAll('[data-category]');
  const filterCountEl = document.getElementById('filterCount');

  if (filterTabs.length && filterCards.length) {
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-filter');
        filterTabs.forEach((t) => t.classList.toggle('is-active', t === tab));

        let visible = 0;
        filterCards.forEach((card) => {
          const cats = (card.getAttribute('data-category') || '').split(/\s+/);
          const match = target === 'all' || cats.includes(target);
          card.classList.toggle('is-hidden', !match);
          if (match) visible++;
        });

        if (filterCountEl) {
          filterCountEl.textContent = `Showing ${visible} project${visible === 1 ? '' : 's'}`;
        }

        if (window.ScrollTrigger) {
          window.ScrollTrigger.refresh();
        }
      });
    });
  }

  /* 8. Image Lightbox Modal (Case Study Screens & Wireframes) */
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose = document.getElementById('lightboxClose');

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  if (lightbox && lightboxImg) {
    document.querySelectorAll('[data-lightbox]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const img = trigger.querySelector('img') || trigger;
        const src = trigger.getAttribute('data-lightbox') || img.getAttribute('src');
        const cap = trigger.getAttribute('data-caption') || img.getAttribute('alt') || '';
        if (!src) return;
        lightboxImg.src = src;
        lightboxImg.alt = cap;
        if (lightboxCaption) lightboxCaption.textContent = cap;
        lightbox.classList.add('is-open');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      });
    });

    if (lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
    }
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && lightbox.classList.contains('is-open')) {
        closeLightbox();
      }
    });
  }

  /* 9. Case Study Sticky TOC Active Section Spy */
  const tocLinks = document.querySelectorAll('.cs-toc-list a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const sections = Array.from(tocLinks)
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            tocLinks.forEach((a) => {
              a.classList.toggle('is-active', a.getAttribute('href') === id);
            });
          }
        });
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /* 10. Subtle 3D tilt hover on spotlight & wide cards (desktop only) */
  if (window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 3.5).toFixed(2)}deg) rotateY(${(x * 3.5).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = '';
      });
    });
  }
})();
