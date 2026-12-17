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

  /* 6. Direct In-Page Contact Form Delivery (FormSubmit AJAX) */
  const contactForm = document.getElementById('contactForm');
  const formStatus = document.getElementById('formStatus');
  if (contactForm && formStatus) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (document.getElementById('cfName')?.value || '').trim();
      const email = (document.getElementById('cfEmail')?.value || '').trim();
      const type = (document.getElementById('cfType')?.value || '').trim();
      const budget = (document.getElementById('cfBudget')?.value || '').trim();
      const message = (document.getElementById('cfMessage')?.value || '').trim();
      const honey = (document.getElementById('cfHoney')?.value || '').trim();

      if (!name || !email || !message) {
        showToast('Please fill in your name, email, and project details.');
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showToast('Please enter a valid email address.');
        return;
      }

      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.textContent : 'Send Message →';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Sending...';
      }

      formStatus.innerHTML = 'Sending your message directly to Sharon...';
      formStatus.classList.add('is-visible');

      try {
        const res = await fetch('https://formsubmit.co/ajax/sharonderik4@gmail.com', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            name,
            email,
            _replyto: email,
            project_type: type || 'UI/UX Project',
            budget: budget || 'Open to discuss',
            message,
            _subject: `Portfolio Inquiry from ${name} — ${type || 'UI/UX Project'}`,
            _template: 'table',
            _captcha: 'false',
            _honey: honey
          })
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok || data.success === false || data.success === 'false') {
          const serverMsg = String(data.message || '');
          if (/activate|confirm/i.test(serverMsg)) {
            formStatus.innerHTML = `<strong>Almost done, ${escapeHtml(name)}!</strong> This domain needs one-time email activation at <strong>sharonderik4@gmail.com</strong> (check Inbox/Spam and click Activate Form). Once activated, messages deliver automatically.`;
            showToast('Check sharonderik4@gmail.com once to activate direct sending');
            return;
          }
          throw new Error(serverMsg || 'Delivery failed');
        }

        contactForm.reset();
        formStatus.innerHTML = `<strong>✓ Message sent, ${escapeHtml(name)}!</strong> Your inquiry has been delivered to Sharon's inbox. Expect a reply at <strong>${escapeHtml(email)}</strong> soon.`;
        showToast('Message sent directly to Sharon!');
      } catch (err) {
        const bodyText = `Hi Sharon,\n\nName: ${name}\nEmail: ${email}\nProject Type: ${type || 'Not specified'}\nBudget: ${budget || 'Open to discuss'}\n\nProject Details:\n${message}`;
        const waUrl = `https://wa.me/919567738318?text=${encodeURIComponent(bodyText)}`;
        formStatus.innerHTML = `Couldn't reach the mail relay right now (${escapeHtml(err.message || 'network issue')}). Please try again or <a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:underline;color:inherit;">message directly on WhatsApp ↗</a>.`;
        showToast('Could not send message — please try again');
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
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
      tab.setAttribute('aria-pressed', tab.classList.contains('is-active') ? 'true' : 'false');
    });
    if (filterCountEl) {
      filterCountEl.setAttribute('aria-live', 'polite');
    }
    filterTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-filter');
        filterTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-pressed', active ? 'true' : 'false');
        });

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
    if (lightboxImg) lightboxImg.removeAttribute('src');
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

  /* 11. Shared .media --img sync + live content.json fit override support */
  const mediaEls = document.querySelectorAll('.media');
  if (mediaEls.length) {
    mediaEls.forEach((el) => {
      const img = el.querySelector('img');
      if (img && img.getAttribute('src')) {
        try {
          const absUrl = new URL(img.getAttribute('src'), window.location.href).href;
          el.style.setProperty('--img', "url('" + absUrl + "')");
        } catch {
          el.style.setProperty('--img', "url('" + img.getAttribute('src') + "')");
        }
      }
    });

    const isHomePage = Boolean(document.getElementById('featured') && document.getElementById('work'));
    const isSubdir = window.location.pathname.indexOf('/case-studies/') !== -1;
    const jsonUrl = isSubdir ? '../content.json' : 'content.json';
    fetch(jsonUrl)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data || !Array.isArray(data.projects)) return;
        const map = {};
        data.projects.forEach((p) => { map[p.id] = p; });
        mediaEls.forEach((el) => {
          const pid = el.getAttribute('data-project-id');
          const slot = el.getAttribute('data-media-slot');
          const entry = pid ? map[pid] : null;
          if (!entry) return;
          let fit = el.getAttribute('data-fit');
          if (slot === 'hero' && entry.heroFit) fit = entry.heroFit;
          else if (slot === 'screen' && entry.screenFit) fit = entry.screenFit;
          else if (slot === 'card') {
            if (isHomePage && pid === 'crowdfix' && entry.featuredFit) {
              fit = entry.featuredFit;
            } else if (isHomePage && pid === 'scrapx' && entry.homeCardFit) {
              fit = entry.homeCardFit;
            } else if (entry.cardFit) {
              fit = entry.cardFit;
            }
          }
          if (fit) el.setAttribute('data-fit', fit);
        });
      })
      .catch(() => {});
  }

  /* 12. Clean Section URL Routing on /home (/services, /about, /work, /contact) */
  const isHomePageRoute = Boolean(document.getElementById('featured') && document.getElementById('work'));
  if (isHomePageRoute && window.location.protocol !== 'file:') {
    const sectionRouteMap = {
      '/home': 'hero',
      '/about': 'about',
      '/featured': 'featured',
      '/work': 'work',
      '/services': 'services',
      '/service': 'services',
      '/experience': 'experience',
      '/contact': 'contact'
    };
    const hashToRoute = {
      '#hero': '/home',
      '#about': '/about',
      '#featured': '/featured',
      '#work': '/work',
      '#services': '/services',
      '#experience': '/experience',
      '#contact': '/contact'
    };
    const cleanPath = (window.location.pathname || '/home').replace(/\.html$/i, '').replace(/\/+$/, '') || '/home';
    const initialSectionId = sectionRouteMap[cleanPath];

    if (initialSectionId && initialSectionId !== 'hero') {
      const targetSection = document.getElementById(initialSectionId);
      if (targetSection) {
        requestAnimationFrame(() => {
          const offset = header ? header.offsetHeight + 16 : 84;
          const top = Math.max(0, targetSection.getBoundingClientRect().top + window.scrollY - offset);
          window.scrollTo({ top, behavior: 'auto' });
        });
      }
      if (cleanPath === '/service') {
        window.history.replaceState(null, '', '/services');
      }
    } else if (window.location.pathname.endsWith('.html')) {
      const targetHash = window.location.hash;
      const mapped = targetHash && hashToRoute[targetHash] ? hashToRoute[targetHash] : '/home';
      window.history.replaceState(null, '', mapped);
    }

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const hash = anchor.getAttribute('href');
        const nextRoute = hash ? hashToRoute[hash] : null;
        if (!nextRoute) return;
        const targetEl = document.querySelector(hash);
        if (!targetEl) return;
        e.preventDefault();
        const offset = header ? header.offsetHeight + 16 : 84;
        const top = hash === '#hero' ? 0 : Math.max(0, targetEl.getBoundingClientRect().top + window.scrollY - offset);
        window.scrollTo({ top, behavior: 'smooth' });
        window.history.replaceState(null, '', nextRoute);
      });
    });

    const trackedIds = ['hero', 'about', 'featured', 'work', 'services', 'experience', 'contact'];
    const trackedEls = trackedIds.map((id) => document.getElementById(id)).filter(Boolean);
    if (trackedEls.length && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const nextRoute = hashToRoute['#' + entry.target.id];
            if (nextRoute && window.location.pathname !== nextRoute) {
              window.history.replaceState(null, '', nextRoute);
            }
          }
        });
      }, { rootMargin: '-38% 0px -52% 0px', threshold: 0 });
      trackedEls.forEach((el) => observer.observe(el));
    }
  }
})();
