/* ==========================================================================
   Sharon Derik — Bespoke Case Study Hero Background Canvases
   Powers domain-matched, subtle ambient animations for each case study hero
   while respecting prefers-reduced-motion and offscreen pausing.
   ========================================================================== */

(function () {
  'use strict';

  var canvas = document.querySelector('canvas.cs-hero-bg-canvas[data-hero-theme]');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var theme = canvas.getAttribute('data-hero-theme');
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var width = 0;
  var height = 0;
  var dpr = 1;
  var animId = null;
  var start = performance.now();
  var mouse = { x: -9999, y: -9999, active: false };

  if (theme === 'projects' && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
    var containerEl = canvas.closest('section') || canvas.parentElement;
    if (containerEl) {
      containerEl.addEventListener('mousemove', function (e) {
        var r = canvas.getBoundingClientRect();
        mouse.x = e.clientX - r.left;
        mouse.y = e.clientY - r.top;
        mouse.active = mouse.y >= 0 && mouse.y <= r.height;
      }, { passive: true });
      containerEl.addEventListener('mouseleave', function () {
        mouse.active = false;
      });
    }
  }

  function resize() {
    var parent = canvas.parentElement;
    var rect = parent ? parent.getBoundingClientRect() : { width: window.innerWidth, height: 640 };
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(320, rect.width);
    height = Math.max(360, rect.height);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /* Focus decorative geometry in the upper hero stage (top ~45% of container height)
     so animations remain prominently visible above the fold on load. */
  function upperAnchor() {
    var compact = width < 720;
    return {
      cx: compact ? width * 0.82 : width * 0.78,
      cy: Math.min(height * 0.24, 240),
      compact: compact
    };
  }

  var renderers = {
    lifetrack: function (t) {
      var a = upperAnchor();
      var baseR = a.compact ? 42 : 64;
      var nodes = [
        { color: '20, 184, 166', offset: 0 },
        { color: '16, 185, 129', offset: 1.5 },
        { color: '245, 158, 11', offset: 3.1 },
        { color: '20, 184, 166', offset: 4.7 }
      ];

      for (var ring = 0; ring < 3; ring++) {
        var r = baseR + ring * (a.compact ? 26 : 44);
        ctx.beginPath();
        ctx.arc(a.cx, a.cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(20, 184, 166, ' + (0.14 - ring * 0.03).toFixed(2) + ')';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      for (var i = 0; i < nodes.length; i++) {
        var nd = nodes[i];
        var rOrbit = baseR + (i % 3) * (a.compact ? 26 : 44);
        var ang = t * (0.22 + i * 0.05) + nd.offset;
        var nx = a.cx + Math.cos(ang) * rOrbit;
        var ny = a.cy + Math.sin(ang) * rOrbit;

        ctx.beginPath();
        ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + nd.color + ', 0.72)';
        ctx.fill();

        var pulseR = 6 + ((t * 14 + i * 5) % 16);
        var pulseAlpha = Math.max(0, 0.28 - pulseR * 0.015);
        ctx.beginPath();
        ctx.arc(nx, ny, pulseR, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + nd.color + ', ' + pulseAlpha.toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    },

    spendly: function (t) {
      var paths = [
        { y: 115, amp: 22, freq: 0.0055, speed: 0.9, color: '74, 114, 245', alpha: 0.28 },
        { y: 165, amp: 16, freq: 0.007, speed: 1.25, color: '80, 220, 130', alpha: 0.22 },
        { y: 215, amp: 14, freq: 0.0045, speed: 0.7, color: '74, 114, 245', alpha: 0.16 }
      ];
      var startX = width * 0.36;

      for (var i = 0; i < paths.length; i++) {
        var p = paths[i];
        ctx.beginPath();
        for (var x = startX; x <= width; x += 10) {
          var fade = Math.min(1, (x - startX) / (width * 0.25));
          var y = p.y + Math.sin(x * p.freq + t * p.speed + i) * p.amp * fade;
          if (x === startX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(' + p.color + ', ' + p.alpha + ')';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Sync packet moving smoothly along stream
        var frac = ((t * (0.24 + i * 0.06) + i * 0.37) % 1);
        var px = startX + frac * (width - startX);
        var pf = Math.min(1, (px - startX) / (width * 0.25));
        var py = p.y + Math.sin(px * p.freq + t * p.speed + i) * p.amp * pf;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + p.color + ', 0.85)';
        ctx.fill();
      }
    },

    califit: function (t) {
      var a = upperAnchor();
      var rings = [
        { r: a.compact ? 56 : 86, span: 4.5, speed: 0.28, color: 'rgba(237, 254, 25, 0.34)', lw: 3 },
        { r: a.compact ? 82 : 124, span: 3.4, speed: -0.18, color: 'rgba(237, 254, 25, 0.18)', lw: 1.8 },
        { r: a.compact ? 106 : 162, span: 2.2, speed: 0.12, color: 'rgba(255, 255, 255, 0.10)', lw: 1.2 }
      ];

      for (var i = 0; i < rings.length; i++) {
        var rg = rings[i];
        ctx.beginPath();
        ctx.arc(a.cx, a.cy, rg.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(237, 254, 25, 0.06)';
        ctx.lineWidth = 1;
        ctx.stroke();

        var startA = -Math.PI * 0.5 + Math.sin(t * rg.speed) * 0.35 + t * rg.speed * 0.4;
        ctx.beginPath();
        ctx.arc(a.cx, a.cy, rg.r, startA, startA + rg.span);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = rg.lw;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    },

    viewly: function (t) {
      var a = upperAnchor();
      // Subtle cinema projection cone + animated timeline playhead sweep in upper right
      var beamW = a.compact ? 220 : 380;
      var grad = ctx.createRadialGradient(a.cx, a.cy - 20, 12, a.cx, a.cy + 40, beamW);
      grad.addColorStop(0, 'rgba(237, 30, 36, ' + (0.20 + Math.sin(t * 1.4) * 0.04).toFixed(3) + ')');
      grad.addColorStop(1, 'rgba(237, 30, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(a.cx, a.cy + 20, beamW, 0, Math.PI * 2);
      ctx.fill();

      // Film frame ticks sweeping smoothly in clear upper-right space on desktop
      if (!a.compact) {
        var trackLeft = width * 0.52;
        var trackWidth = width * 0.42;
        var trackY = Math.max(96, a.cy - 28);
        ctx.fillStyle = 'rgba(245, 240, 239, 0.10)';
        ctx.fillRect(trackLeft, trackY, trackWidth, 2);

        var prog = (Math.sin(t * 0.55) * 0.5 + 0.5);
        ctx.fillStyle = 'rgba(237, 30, 36, 0.45)';
        ctx.fillRect(trackLeft, trackY, trackWidth * prog, 2);

        ctx.beginPath();
        ctx.arc(trackLeft + trackWidth * prog, trackY + 1, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(237, 30, 36, 0.85)';
        ctx.fill();
      }
    },

    fruitice: function (t) {
      var orbs = [
        { bx: 0.74, by: 0.18, r: 95, color: '91, 202, 233', sx: 18, sy: 14, sp: 0.55 },
        { bx: 0.86, by: 0.30, r: 78, color: '250, 237, 34', sx: -16, sy: 18, sp: 0.45 },
        { bx: 0.62, by: 0.28, r: 62, color: '91, 202, 233', sx: 14, sy: -12, sp: 0.65 },
        { bx: 0.80, by: 0.12, r: 44, color: '250, 237, 34', sx: -12, sy: 10, sp: 0.8 }
      ];

      for (var i = 0; i < orbs.length; i++) {
        var o = orbs[i];
        var ox = width * o.bx + Math.sin(t * o.sp + i) * o.sx;
        var oy = Math.min(height * o.by, 290) + Math.cos(t * o.sp * 0.9 + i) * o.sy;
        var grad = ctx.createRadialGradient(ox, oy, 4, ox, oy, o.r);
        grad.addColorStop(0, 'rgba(' + o.color + ', 0.24)');
        grad.addColorStop(0.55, 'rgba(' + o.color + ', 0.08)');
        grad.addColorStop(1, 'rgba(' + o.color + ', 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ox, oy, o.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(ox, oy, o.r * 0.38, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(' + o.color + ', 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    },

    loadgo: function (t) {
      // Positioned cleanly across upper-right corridor so left headline stays uncrossed
      var x0 = width * 0.44;
      var y0 = 260;
      var cx1 = width * 0.62;
      var cy1 = 95;
      var x1 = width * 0.92;
      var y1 = 150;

      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -t * 28;
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx1, cy1, x1, y1);
      ctx.strokeStyle = 'rgba(20, 184, 168, 0.42)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Origin & destination markers
      var hubs = [{ x: x0, y: y0, c: '20, 184, 168' }, { x: x1, y: y1, c: '245, 158, 11' }];
      for (var h = 0; h < hubs.length; h++) {
        ctx.beginPath();
        ctx.arc(hubs[h].x, hubs[h].y, 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + hubs[h].c + ', 0.8)';
        ctx.fill();
      }

      // Live dispatch cargo dot moving along quadratic bezier
      var u = (t * 0.22) % 1;
      var inv = 1 - u;
      var mx = inv * inv * x0 + 2 * inv * u * cx1 + u * u * x1;
      var my = inv * inv * y0 + 2 * inv * u * cy1 + u * u * y1;

      var halo = 8 + (Math.sin(t * 4) * 0.5 + 0.5) * 10;
      ctx.beginPath();
      ctx.arc(mx, my, halo, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
    },

    zestzero: function (t) {
      var a = upperAnchor();
      var baseR = a.compact ? 48 : 72;
      for (var i = 0; i < 4; i++) {
        var breathe = Math.sin(t * 0.65 + i * 0.9) * 5;
        var r = baseR + i * (a.compact ? 28 : 42) + breathe;
        ctx.beginPath();
        ctx.arc(a.cx, a.cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(0, 179, 66, 0.18)' : 'rgba(200, 168, 75, 0.18)';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }

      for (var k = 0; k < 6; k++) {
        var ang = t * 0.18 + k * (Math.PI / 3);
        var dist = baseR + (k % 3) * (a.compact ? 28 : 42);
        var sx = a.cx + Math.cos(ang) * dist;
        var sy = a.cy + Math.sin(ang) * dist;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = k % 2 === 0 ? 'rgba(0, 179, 66, 0.7)' : 'rgba(200, 168, 75, 0.72)';
        ctx.fill();
      }
    },

    flowsight: function (t) {
      var startX = width * 0.34;
      var baseWater = 155;
      var baseEnergy = 200;
      var waves = [
        { y: baseWater, amp: 24, freq: 0.0085, speed: 1.1, color: 'rgba(56, 189, 248, 0.34)', lw: 2 },
        { y: baseEnergy, amp: 18, freq: 0.007, speed: -0.85, color: 'rgba(249, 115, 22, 0.30)', lw: 1.8 }
      ];

      for (var i = 0; i < waves.length; i++) {
        var w = waves[i];
        ctx.beginPath();
        for (var x = startX; x <= width; x += 10) {
          var env = Math.min(1, (x - startX) / (width * 0.25));
          var y = w.y + Math.sin(x * w.freq + t * w.speed) * w.amp * env;
          if (x === startX) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = w.color;
        ctx.lineWidth = w.lw;
        ctx.stroke();
      }
    },

    'student-dashboard': function (t) {
      var a = upperAnchor();
      // Subtle coordinate grid + animated academic readiness arcs
      ctx.strokeStyle = 'rgba(30, 144, 255, 0.07)';
      ctx.lineWidth = 1;
      for (var gx = Math.round(width * 0.45); gx < width; gx += 44) {
        ctx.beginPath();
        ctx.moveTo(gx, 40);
        ctx.lineTo(gx, 320);
        ctx.stroke();
      }
      for (var gy = 64; gy <= 284; gy += 44) {
        ctx.beginPath();
        ctx.moveTo(width * 0.45, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      var dials = [
        { r: a.compact ? 42 : 66, sweep: 4.8, speed: 0.25, color: 'rgba(30, 144, 255, 0.42)' },
        { r: a.compact ? 62 : 96, sweep: 3.6, speed: -0.18, color: 'rgba(76, 175, 80, 0.28)' },
        { r: a.compact ? 82 : 126, sweep: 2.2, speed: 0.14, color: 'rgba(255, 193, 7, 0.22)' }
      ];

      for (var i = 0; i < dials.length; i++) {
        var d = dials[i];
        var ang = -Math.PI * 0.5 + Math.sin(t * d.speed) * 0.25 + t * d.speed * 0.35;
        ctx.beginPath();
        ctx.arc(a.cx, a.cy, d.r, ang, ang + d.sweep);
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
    },

    projects: function (t) {
      var a = upperAnchor();
      var cx = a.compact ? width * 0.78 : width * 0.76;
      var cy = Math.min(height * 0.36, 210);

      // Calibration orbital rings representing structured portfolio craft
      var rings = [
        { r: a.compact ? 48 : 78, speed: 0.28, color: 'rgba(252, 57, 16, 0.28)', arc: 2.3 },
        { r: a.compact ? 74 : 118, speed: -0.20, color: 'rgba(44, 85, 219, 0.26)', arc: 3.1 },
        { r: a.compact ? 102 : 162, speed: 0.14, color: 'rgba(245, 244, 240, 0.14)', arc: 1.9 }
      ];

      for (var rIdx = 0; rIdx < rings.length; rIdx++) {
        var rg = rings[rIdx];
        ctx.beginPath();
        ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        ctx.stroke();

        var startAng = t * rg.speed + rIdx * 1.4;
        ctx.beginPath();
        ctx.arc(cx, cy, rg.r, startAng, startAng + rg.arc);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Orbiting marker pip
        var ox = cx + Math.cos(startAng) * rg.r;
        var oy = cy + Math.sin(startAng) * rg.r;
        ctx.beginPath();
        ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = rIdx === 1 ? 'rgba(96, 165, 250, 0.8)' : 'rgba(252, 57, 16, 0.85)';
        ctx.fill();
      }
      ctx.lineCap = 'butt';

      // Interactive 18-node constellation representing all 18 published works
      var nodes = [];
      var count = a.compact ? 12 : 18;
      for (var i = 0; i < count; i++) {
        var baseAngle = (i / count) * Math.PI * 2;
        var orbitR = (a.compact ? 60 : 96) + (i % 4) * (a.compact ? 22 : 34);
        var nx = cx + Math.cos(baseAngle + t * (0.08 + (i % 3) * 0.03)) * orbitR * 1.25;
        var ny = cy + Math.sin(baseAngle + t * (0.07 + (i % 2) * 0.04)) * orbitR * 0.82;

        if (mouse.active) {
          var mdx = mouse.x - nx;
          var mdy = mouse.y - ny;
          var md = Math.sqrt(mdx * mdx + mdy * mdy);
          if (md < 180 && md > 1) {
            var pull = (1 - md / 180) * 14;
            nx += (mdx / md) * pull;
            ny += (mdy / md) * pull;
          }
        }
        nodes.push({ x: nx, y: ny, accent: i % 5 === 0 });
      }

      for (var p = 0; p < nodes.length; p++) {
        for (var q = p + 1; q < nodes.length; q++) {
          var dx = nodes[p].x - nodes[q].x;
          var dy = nodes[p].y - nodes[q].y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < (a.compact ? 85 : 115)) {
            ctx.beginPath();
            ctx.moveTo(nodes[p].x, nodes[p].y);
            ctx.lineTo(nodes[q].x, nodes[q].y);
            ctx.strokeStyle = 'rgba(245, 244, 240, ' + (0.11 * (1 - dist / 115)).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      for (var n = 0; n < nodes.length; n++) {
        var nd = nodes[n];
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, nd.accent ? 3 : 2, 0, Math.PI * 2);
        ctx.fillStyle = nd.accent ? 'rgba(252, 57, 16, 0.78)' : 'rgba(148, 163, 184, 0.65)';
        ctx.fill();
      }
    }
  };

  var drawTheme = renderers[theme];
  if (!drawTheme) return;

  function drawFrame(now) {
    var t = (now - start) * 0.001;
    ctx.clearRect(0, 0, width, height);
    drawTheme(t);
    if (!reducedMotion) {
      animId = requestAnimationFrame(drawFrame);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  if (reducedMotion) {
    drawFrame(performance.now());
  } else {
    animId = requestAnimationFrame(drawFrame);
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        var visible = entries[0] && entries[0].isIntersecting;
        if (visible && !animId) {
          animId = requestAnimationFrame(drawFrame);
        } else if (!visible && animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      });
      obs.observe(canvas);
    }
  }
})();
