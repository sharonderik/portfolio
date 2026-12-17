/* ==========================================================================
   Sharon Derik — GSAP & ScrollTrigger Choreography
   Uses immediateRender: false so sections remain visible if JS is slow.
   ========================================================================== */

(function () {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced || typeof window.gsap === 'undefined') {
    return;
  }

  const gsap = window.gsap;
  if (typeof window.ScrollTrigger !== 'undefined') {
    gsap.registerPlugin(window.ScrollTrigger);
  }

  gsap.context(() => {
    /* 1. Hero Entrance (keeps opacity: 1 immediately so hero copy & KPIs never flash invisible) */
    const heroEls = document.querySelectorAll('.gsap-hero');
    if (heroEls.length) {
      gsap.from(heroEls, {
        y: 8,
        duration: 0.22,
        stagger: 0.03,
        ease: 'power2.out',
        clearProps: 'transform'
      });
    }

    /* 2. Scroll-triggered Reveals (fast <250ms reveal, immediateRender: false) */
    const revealEls = document.querySelectorAll('.gsap-reveal');
    revealEls.forEach((el) => {
      gsap.from(el, {
        y: 12,
        opacity: 0,
        duration: 0.22,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: el,
          start: 'top 92%',
          once: true
        }
      });
    });

    /* 3. Staggered Card Grids (skip above-the-fold hero KPI bars so KPIs stay opacity: 1 at load) */
    document.querySelectorAll('.gsap-stagger-group:not(.cs-metrics-bar):not(.stats-strip)').forEach((group) => {
      const items = group.querySelectorAll('.gsap-stagger-item');
      if (!items.length) return;
      gsap.from(items, {
        y: 14,
        opacity: 0,
        duration: 0.24,
        stagger: 0.04,
        ease: 'power2.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: group,
          start: 'top 92%',
          once: true
        }
      });
    });

    /* 4. Subtle Parallax on Hero Spotlight & Featured Visual */
    document.querySelectorAll('.gsap-parallax').forEach((el) => {
      gsap.to(el, {
        yPercent: -6,
        ease: 'none',
        scrollTrigger: {
          trigger: el,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true
        }
      });
    });

    /* 5. Magnetic Buttons on Desktop */
    if (window.matchMedia('(pointer: fine)').matches) {
      document.querySelectorAll('.btn-magnetic').forEach((btn) => {
        btn.addEventListener('mousemove', (e) => {
          const r = btn.getBoundingClientRect();
          const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
          const dy = (e.clientY - (r.top + r.height / 2)) * 0.18;
          gsap.to(btn, { x: dx, y: dy, duration: 0.25, ease: 'power2.out' });
        });
        btn.addEventListener('mouseleave', () => {
          gsap.to(btn, { x: 0, y: 0, duration: 0.4, ease: 'elastic.out(1, 0.5)' });
        });
      });
    }
  });
})();
