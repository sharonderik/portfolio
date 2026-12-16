/* ==========================================================================
   Sharon Derik 3D — HUD, Slide-Over Panels, Radar & Contact Interactions
   Preserves 100% of existing portfolio copy, links, and project data.
   ========================================================================== */

import {
  PORTFOLIO_PROFILE,
  ABOUT_DATA,
  SERVICES_DATA,
  JOURNEY_DATA,
  PROJECTS_DATA,
  ISLAND_DISTRICTS
} from '../data/portfolio-data.js';

export class WorldUI {
  constructor(audio) {
    this.audio = audio;
    this.panel = document.getElementById('infoPanel');
    this.backdrop = document.getElementById('panelBackdrop');
    this.panelEyebrow = document.getElementById('panelEyebrow');
    this.panelTitle = document.getElementById('panelTitle');
    this.panelBody = document.getElementById('panelBody');
    this.panelClose = document.getElementById('panelClose');

    this.zonePrompt = document.getElementById('zonePrompt');
    this.zonePromptText = document.getElementById('zonePromptText');
    this.zonePromptBtn = document.getElementById('zonePromptBtn');

    this.locationLabel = document.getElementById('hudLocation');
    this.speedLabel = document.getElementById('radarSpeed');
    this.radarCanvas = document.getElementById('radarCanvas');
    this.radarCtx = this.radarCanvas ? this.radarCanvas.getContext('2d') : null;
    this.toastEl = document.getElementById('toast');

    this.isOpen = false;
    this.currentInteractable = null;
    this.toastTimer = null;
    this.mediaMeta = {};

    fetch('content.json')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.projects)) {
          data.projects.forEach((p) => {
            this.mediaMeta[p.id] = p;
          });
        }
      })
      .catch(() => {});

    if (this.panelClose) {
      this.panelClose.addEventListener('click', () => this.closePanel());
    }
    if (this.backdrop) {
      this.backdrop.addEventListener('click', () => this.closePanel());
    }
  }

  showToast(msg) {
    if (!this.toastEl) return;
    this.toastEl.textContent = msg;
    this.toastEl.classList.add('is-visible');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('is-visible');
    }, 2400);
  }

  setPrompt(interactable) {
    this.currentInteractable = interactable;
    if (!this.zonePrompt || !this.zonePromptText) return;
    if (interactable) {
      this.zonePromptText.textContent = interactable.prompt;
      this.zonePrompt.classList.add('is-visible');
    } else {
      this.zonePrompt.classList.remove('is-visible');
    }
  }

  updateDistrictHUD(x, z, speed) {
    if (this.speedLabel) {
      this.speedLabel.textContent = `${Math.round(speed * 3.6)} KM/H`;
    }

    // Find closest district for top-left label & active pill
    let closest = ISLAND_DISTRICTS[0];
    let minD = Infinity;
    for (const d of ISLAND_DISTRICTS) {
      const dist = Math.hypot(x - d.coords[0], z - d.coords[1]);
      if (dist < minD) {
        minD = dist;
        closest = d;
      }
    }

    if (this.locationLabel) {
      this.locationLabel.textContent = `${closest.code} · ${closest.name}`;
    }

    document.querySelectorAll('.hud-nav-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-district') === closest.id);
    });

    this.drawRadar(x, z);
  }

  drawRadar(hx, hz) {
    const ctx = this.radarCtx;
    if (!ctx) return;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    ctx.clearRect(0, 0, w, h);

    // Map world bounds x:[-70..70], z:[-100..55] to radar
    const toRadar = (wx, wz) => [
      ((wx + 72) / 144) * (w - 16) + 8,
      ((wz + 98) / 156) * (h - 22) + 8
    ];

    // Bridges lines
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    const pairs = [
      [[0, 0], [0, -64]],
      [[0, 0], [-48, -16]],
      [[0, 0], [48, -16]],
      [[0, 0], [42, 34]],
      [[0, 0], [-42, 34]]
    ];
    pairs.forEach(([a, b]) => {
      const [x1, y1] = toRadar(a[0], a[1]);
      const [x2, y2] = toRadar(b[0], b[1]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    });

    // District dots
    ISLAND_DISTRICTS.forEach((d) => {
      const [rx, ry] = toRadar(d.coords[0], d.coords[1]);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(rx, ry, d.id === 'projects' ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Hovercraft live dot
    const [px, py] = toRadar(hx, hz);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ff5a1f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  openDistrict(id) {
    if (id === 'home') this.openHomePanel();
    else if (id === 'about') this.openAboutPanel();
    else if (id === 'projects') this.openProjectsArchivePanel();
    else if (id === 'services') this.openServicesPanel();
    else if (id === 'journey') this.openJourneyPanel();
    else if (id === 'contact') this.openContactPanel();
  }

  openProject(projectId) {
    const proj = PROJECTS_DATA.find((p) => p.id === projectId);
    if (!proj) return;

    this.panelEyebrow.textContent = `Project ${proj.index} · ${proj.subtitle}`;
    this.panelTitle.textContent = proj.title;

    const tagsHtml = proj.tags.map((t) => `<span class="panel-tag">${t}</span>`).join('');
    const protoBtn = proj.prototypeUrl
      ? `<a href="${proj.prototypeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Figma Prototype ↗</a>`
      : '';

    const meta = this.mediaMeta[proj.id] || {};
    const fit = meta.heroFit || meta.cardFit || 'contain';
    const isHeroImg = meta.heroImage === proj.thumbnail;
    const w = isHeroImg ? (meta.heroWidth || 1200) : (meta.cardWidth || 1200);
    const h = isHeroImg ? (meta.heroHeight || 1115) : (meta.cardHeight || 1100);
    const cssBgUrl = '../' + proj.thumbnail.replace(/^\.\.\//, '');

    this.panelBody.innerHTML = `
      <div class="media media--card panel-cover" data-project-id="${proj.id}" data-media-slot="card" data-fit="${fit}" style="--img: url('${cssBgUrl}')">
        <img src="${proj.thumbnail}" alt="${proj.title} — ${proj.subtitle}" loading="lazy" decoding="async" width="${w}" height="${h}">
      </div>
      <div class="panel-tags">${tagsHtml}</div>
      <p class="panel-prose">${proj.description}</p>
      <div class="panel-actions">
        <a href="${proj.caseStudyUrl}" class="btn btn-primary">View Full Case Study →</a>
        ${protoBtn}
        <button type="button" class="btn btn-ghost" id="panelAllProjectsBtn">Browse All 18 Projects</button>
      </div>
    `;

    const allBtn = document.getElementById('panelAllProjectsBtn');
    if (allBtn) {
      allBtn.addEventListener('click', () => this.openProjectsArchivePanel());
    }

    this.showPanel();
  }

  openHomePanel() {
    this.panelEyebrow.textContent = `00 · ${PORTFOLIO_PROFILE.availability}`;
    this.panelTitle.textContent = PORTFOLIO_PROFILE.name;

    const statsHtml = PORTFOLIO_PROFILE.stats
      .map((s) => `<div class="panel-card"><h4 style="color:#fc3910;font-size:1.45rem;">${s.value}</h4><p>${s.label}</p></div>`)
      .join('');
    const skillsHtml = PORTFOLIO_PROFILE.skillPills.map((p) => `<span class="panel-tag">${p}</span>`).join('');

    this.panelBody.innerHTML = `
      <p style="font-family:var(--font-mono);font-size:0.8rem;color:var(--w-cyan);margin-bottom:10px;text-transform:uppercase;">${PORTFOLIO_PROFILE.title}</p>
      <p class="panel-prose">${PORTFOLIO_PROFILE.heroLead}</p>
      <div class="panel-tags">${skillsHtml}</div>
      <div class="panel-grid-2">${statsHtml}</div>
      <div class="panel-actions">
        <a href="home.html" class="btn btn-primary">View Classic 2D Portfolio →</a>
        <a href="projects.html" class="btn btn-secondary">All 18 Projects →</a>
        <a href="${PORTFOLIO_PROFILE.resumeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost" aria-label="Download Resume PDF">Resume PDF ↗</a>
      </div>
    `;
    this.showPanel();
  }

  openAboutPanel() {
    this.panelEyebrow.textContent = ABOUT_DATA.eyebrow;
    this.panelTitle.textContent = 'About & Skills';

    const paras = ABOUT_DATA.paragraphs.map((p) => `<p class="panel-prose">${p}</p>`).join('');
    const tools = ABOUT_DATA.tools.map((t) => `<span class="panel-tag">${t}</span>`).join('');
    const traits = ABOUT_DATA.traits
      .map((tr) => `<div class="panel-card"><h4>${tr.glyph} ${tr.title}</h4><p>${tr.description}</p></div>`)
      .join('');

    this.panelBody.innerHTML = `
      <h3 style="font-family:var(--font-display);font-size:1.3rem;margin-bottom:14px;">${ABOUT_DATA.headline}</h3>
      ${paras}
      <div style="margin:18px 0;">
        <div style="font-family:var(--font-mono);font-size:0.72rem;color:var(--w-muted);text-transform:uppercase;margin-bottom:8px;">Tools &amp; Technologies</div>
        <div class="panel-tags">${tools}</div>
      </div>
      <div class="panel-grid-2">${traits}</div>
      <div class="panel-actions">
        <a href="${PORTFOLIO_PROFILE.resumeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Download Resume ↗</a>
      </div>
    `;
    this.showPanel();
  }

  openProjectsArchivePanel() {
    this.panelEyebrow.textContent = '02 · Selected Work & Complete Archive';
    this.panelTitle.textContent = 'All 18 Projects';

    const renderList = (cat) => {
      const filtered = cat === 'all' ? PROJECTS_DATA : PROJECTS_DATA.filter((p) => p.category === cat);
      return filtered
        .map((p) => {
          const meta = this.mediaMeta[p.id] || {};
          const fit = meta.cardFit || 'contain';
          const w = meta.cardWidth || 1200;
          const h = meta.cardHeight || 1100;
          const cssBgUrl = '../' + p.thumbnail.replace(/^\.\.\//, '');
          return `
        <div class="panel-project-row">
          <div class="media media--thumb" data-project-id="${p.id}" data-media-slot="card" data-fit="${fit}" style="--img: url('${cssBgUrl}')">
            <img src="${p.thumbnail}" alt="${p.title}" loading="lazy" decoding="async" width="${w}" height="${h}">
          </div>
          <div>
            <h5>${p.title}</h5>
            <p>${p.description}</p>
          </div>
          <a href="${p.caseStudyUrl}" class="btn btn-ghost">View →</a>
        </div>`;
        })
        .join('');
    };

    this.panelBody.innerHTML = `
      <p class="panel-prose">UI/UX case studies, SaaS dashboards, and web experiences — built in Figma, shipped with intent. Click any project to view its full case study.</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
        <button type="button" class="btn btn-ghost is-active-cat" data-pcat="all" style="border-color:var(--w-spark);color:#fff;">All (18)</button>
        <button type="button" class="btn btn-ghost" data-pcat="uiux">UI / UX (8)</button>
        <button type="button" class="btn btn-ghost" data-pcat="dashboard">Dashboards (3)</button>
        <button type="button" class="btn btn-ghost" data-pcat="web">Web Design (7)</button>
      </div>
      <div class="panel-project-list" id="panelProjList">${renderList('all')}</div>
      <div class="panel-actions">
        <a href="projects.html" class="btn btn-primary">Open Dedicated Projects Page ↗</a>
        <a href="web-concepts.html" class="btn btn-secondary">Web Concepts Gallery ↗</a>
      </div>
    `;

    const listEl = document.getElementById('panelProjList');
    this.panelBody.querySelectorAll('[data-pcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.panelBody.querySelectorAll('[data-pcat]').forEach((b) => {
          b.style.borderColor = '';
          b.style.color = '';
        });
        btn.style.borderColor = 'var(--w-spark)';
        btn.style.color = '#fff';
        listEl.innerHTML = renderList(btn.getAttribute('data-pcat'));
      });
    });

    this.showPanel();
  }

  openServicesPanel() {
    this.panelEyebrow.textContent = SERVICES_DATA.eyebrow;
    this.panelTitle.textContent = 'Services, Process & Design in Motion';

    const servicesHtml = SERVICES_DATA.services
      .map(
        (s) => `
      <div class="panel-card">
        <div style="font-family:var(--font-mono);font-size:0.7rem;color:var(--w-spark);margin-bottom:4px;">${s.num}</div>
        <h4>${s.title}</h4>
        <p>${s.description}</p>
        <ul>${s.deliverables.map((d) => `<li>${d}</li>`).join('')}</ul>
      </div>`
      )
      .join('');

    const processHtml = SERVICES_DATA.process
      .map(
        (p) => `
      <div class="panel-card">
        <div style="font-family:var(--font-mono);font-size:0.72rem;color:var(--w-cyan);margin-bottom:4px;">Step ${p.step}</div>
        <h4>${p.title}</h4>
        <p>${p.description}</p>
        <div class="panel-tags" style="margin-bottom:0;">${p.pills.map((x) => `<span class="panel-tag">${x}</span>`).join('')}</div>
      </div>`
      )
      .join('');

    const motionPillars = SERVICES_DATA.designInMotion.pillars
      .map((m) => `<div class="panel-card"><h4>${m.glyph} ${m.title}</h4><p>${m.subtitle}</p></div>`)
      .join('');

    this.panelBody.innerHTML = `
      <div class="panel-project-list">${servicesHtml}</div>
      <h3 style="font-family:var(--font-display);margin:24px 0 12px;">04 / Design Process</h3>
      <div class="panel-project-list">${processHtml}</div>
      <h3 style="font-family:var(--font-display);margin:24px 0 8px;">${SERVICES_DATA.designInMotion.headline}</h3>
      <p class="panel-prose">${SERVICES_DATA.designInMotion.description}</p>
      <div class="panel-grid-2">${motionPillars}</div>
    `;
    this.showPanel();
  }

  openJourneyPanel() {
    this.panelEyebrow.textContent = JOURNEY_DATA.eyebrow;
    this.panelTitle.textContent = JOURNEY_DATA.headline;

    const itemsHtml = JOURNEY_DATA.items
      .map(
        (item) => `
      <div class="panel-card">
        <div style="display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:6px;">
          <span style="font-family:var(--font-mono);font-size:0.72rem;color:var(--w-teal);">${item.year} · ${item.type}</span>
        </div>
        <h4>${item.org}</h4>
        <p style="color:#93c5fd;margin-bottom:8px;font-weight:600;">${item.role}</p>
        <p>${item.description}</p>
      </div>`
      )
      .join('');

    this.panelBody.innerHTML = `
      <div class="panel-project-list">${itemsHtml}</div>
      <div class="panel-actions">
        <a href="${PORTFOLIO_PROFILE.resumeUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Download Full Resume ↗</a>
      </div>
    `;
    this.showPanel();
  }

  openContactPanel() {
    const c = PORTFOLIO_PROFILE.contact;
    this.panelEyebrow.textContent = '05 · Available for Work';
    this.panelTitle.textContent = c.headline;

    this.panelBody.innerHTML = `
      <p class="panel-prose">${c.description}</p>
      <div class="panel-grid-2">
        <div class="panel-card">
          <h4>Email</h4>
          <p><a href="mailto:${c.email}" style="color:var(--w-ink);">${c.email}</a></p>
          <button type="button" class="btn btn-ghost" id="copyEmailBtn" style="margin-top:8px;">Copy Email</button>
        </div>
        <div class="panel-card">
          <h4>WhatsApp &amp; Location</h4>
          <p>${c.whatsappNumber}</p>
          <p style="margin-top:4px;">${c.location} · ${c.availabilityStatus}</p>
        </div>
      </div>

      <div class="panel-actions" style="margin-top:8px;margin-bottom:20px;">
        <a href="${c.whatsappUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">Chat on WhatsApp ↗</a>
        <a href="${c.linkedinUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">LinkedIn ↗</a>
        <a href="${c.instagramUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary">Instagram ↗</a>
      </div>

      <h3 style="font-family:var(--font-display);margin-bottom:8px;">Start a Conversation</h3>
      <form class="panel-form" id="worldContactForm">
        <input id="wHoney" name="_honey" type="text" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;opacity:0;height:0;width:0;pointer-events:none;">
        <div class="panel-form-field">
          <label for="wName">Your Name</label>
          <input id="wName" name="name" type="text" placeholder="John Doe" required>
        </div>
        <div class="panel-form-field">
          <label for="wEmail">Email Address</label>
          <input id="wEmail" name="email" type="email" placeholder="john@example.com" required>
        </div>
        <div class="panel-form-field">
          <label for="wType">Project Type</label>
          <select id="wType" name="type">
            <option value="">Select an option</option>
            <option value="UI/UX Design">UI/UX &amp; Product Design</option>
            <option value="Mobile or SaaS Interface">Mobile or SaaS Interface</option>
            <option value="Website or Landing Page">Website or Landing Page</option>
            <option value="Brand &amp; Graphic Design">Brand &amp; Graphic Design</option>
            <option value="Full-time Opportunity">Full-time Opportunity</option>
          </select>
        </div>
        <div class="panel-form-field">
          <label for="wBudget">Budget Range (Optional)</label>
          <input id="wBudget" name="budget" type="text" placeholder="e.g. ₹50k–₹1L or open to discuss">
        </div>
        <div class="panel-form-field">
          <label for="wMsg">Project Details</label>
          <textarea id="wMsg" name="message" rows="3" placeholder="Tell me about your project..." required></textarea>
        </div>
        <button type="submit" class="btn btn-primary">Send Message →</button>
        <div id="wFormOut" role="status" aria-live="polite" style="font-size:0.86rem;color:#5eead4;"></div>
      </form>
    `;

    const copyBtn = document.getElementById('copyEmailBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(c.email);
        } catch {
          // Clipboard fallback ignored; UI still confirms email
        }
        copyBtn.textContent = 'Copied ✓';
        this.showToast('Copied: ' + c.email);
        setTimeout(() => {
          copyBtn.textContent = 'Copy Email';
        }, 2000);
      });
    }

    const form = document.getElementById('worldContactForm');
    const out = document.getElementById('wFormOut');
    if (form && out) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('wName').value.trim();
        const email = document.getElementById('wEmail').value.trim();
        const type = document.getElementById('wType').value.trim();
        const budget = document.getElementById('wBudget').value.trim();
        const msg = document.getElementById('wMsg').value.trim();
        const honey = (document.getElementById('wHoney')?.value || '').trim();

        if (!name || !email || !msg) {
          this.showToast('Please fill in your name, email, and project details.');
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          this.showToast('Please enter a valid email address.');
          return;
        }

        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn ? submitBtn.textContent : 'Send Message →';
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Sending...';
        }
        out.style.color = '#94a3b8';
        out.textContent = 'Sending your message directly to Sharon...';

        try {
          const res = await fetch(`https://formsubmit.co/ajax/${c.email}`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json'
            },
            body: JSON.stringify({
              name,
              email,
              _replyto: email,
              project_type: type || 'UI/UX',
              budget: budget || 'Open',
              message: msg,
              _subject: `Portfolio Inquiry from ${name} — ${type || 'UI/UX'}`,
              _template: 'table',
              _captcha: 'false',
              _honey: honey
            })
          });

          const data = await res.json().catch(() => ({}));
          if (!res.ok || data.success === false || data.success === 'false') {
            const serverMsg = String(data.message || '');
            if (/activate|confirm/i.test(serverMsg)) {
              out.style.color = '#fde68a';
              out.textContent = `Check ${c.email} (Inbox/Spam) once and click "Activate Form" to enable instant direct delivery from this domain.`;
              this.showToast('Check your email once to activate direct sending');
              return;
            }
            throw new Error(serverMsg || 'Delivery failed');
          }

          form.reset();
          out.style.color = '#5eead4';
          out.textContent = `✓ Message sent! Thanks, ${name} — Sharon will reply to ${email} soon.`;
          this.showToast('Message sent directly to Sharon!');
        } catch (err) {
          const body = `Hi Sharon,\n\nName: ${name}\nEmail: ${email}\nProject: ${type || 'UI/UX'}\nBudget: ${budget || 'Open'}\n\n${msg}`;
          const waUrl = `${c.whatsappUrl}?text=${encodeURIComponent(body)}`;
          out.style.color = '#fca5a5';
          out.innerHTML = '';
          const msgNode = document.createTextNode(`Could not reach mail relay (${err.message || 'network issue'}). Try again or `);
          const waLink = document.createElement('a');
          waLink.href = waUrl;
          waLink.target = '_blank';
          waLink.rel = 'noopener noreferrer';
          waLink.style.cssText = 'text-decoration:underline;color:#fff;';
          waLink.textContent = 'send via WhatsApp ↗';
          out.appendChild(msgNode);
          out.appendChild(waLink);
          this.showToast('Could not send message — please try again');
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
          }
        }
      });
    }

    this.showPanel();
  }

  showPanel() {
    this.isOpen = true;
    if (this.panelBody) this.panelBody.scrollTop = 0;
    this.panel.classList.add('is-open');
    this.panel.setAttribute('aria-hidden', 'false');
    this.backdrop.classList.add('is-open');
    this.audio.playPanelOpen();
  }

  closePanel() {
    this.isOpen = false;
    this.panel.classList.remove('is-open');
    this.panel.setAttribute('aria-hidden', 'true');
    this.backdrop.classList.remove('is-open');
  }
}
