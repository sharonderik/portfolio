/* ==========================================================================
   Sharon Derik 3D — Main Three.js Application Controller
   ========================================================================== */

import * as THREE from '../vendor/three/build/three.module.min.js';
import { ISLAND_DISTRICTS } from '../data/portfolio-data.js';
import { WorldAudio } from './audio.js';
import { ParticleEngine } from './particles.js';
import { Hovercraft } from './hovercraft.js';
import { buildEnvironment } from './environment.js';
import { buildWorldIslands } from './islands.js';
import { WorldUI } from './ui.js';

(function initApp() {
  const canvas = document.getElementById('worldCanvas');
  const loaderOverlay = document.getElementById('loaderOverlay');
  const progressFill = document.getElementById('loaderProgressFill');
  const progressPct = document.getElementById('loaderProgressPct');
  const progressLabel = document.getElementById('loaderStatusLabel');
  const landingHeroCard = document.getElementById('landingHeroCard');
  const flyExploreBtn = document.getElementById('flyExploreBtn');
  const soundBtn = document.getElementById('hudSoundBtn');
  const pauseBtn = document.getElementById('hudPauseBtn');
  const resetBtn = document.getElementById('hudResetBtn');
  const pauseModal = document.getElementById('pauseModal');
  const pauseCloseBtn = document.getElementById('pauseCloseBtn');
  const resumeBtn = document.getElementById('resumeBtn');
  const controlsLegend = document.getElementById('controlsLegend');
  const controlsToggleBtn = document.getElementById('controlsToggleBtn');
  const perfBanner = document.getElementById('perfBanner');
  const perfBannerClose = document.getElementById('perfBannerClose');
  const fallbackEl = document.getElementById('webglFallback');

  const isMobile =
    window.matchMedia('(hover: none) and (pointer: coarse)').matches || window.innerWidth < 820;

  const showFallback = () => {
    window.__WORLD_READY = true;
    try {
      window.location.replace('home.html');
    } catch {
      if (fallbackEl) fallbackEl.classList.add('is-visible');
      if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
    }
  };

  const updateProgress = (pct, label) => {
    const p = Math.min(100, Math.round(pct));
    if (progressFill) progressFill.style.width = p + '%';
    if (progressPct) progressPct.textContent = p + '%';
    if (progressLabel && label) progressLabel.textContent = label;
  };

  // 1. Initialize Renderer with Cascading Fallbacks
  let renderer = null;
  const rendererAttempts = [
    { canvas, antialias: !isMobile, powerPreference: 'high-performance' },
    { canvas, antialias: false, powerPreference: 'default' },
    { canvas, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false }
  ];
  for (const opts of rendererAttempts) {
    try {
      const candidate = new THREE.WebGLRenderer(opts);
      if (candidate && candidate.getContext()) {
        renderer = candidate;
        break;
      }
    } catch {
      renderer = null;
    }
  }

  if (!renderer || !renderer.getContext()) {
    showFallback();
    return;
  }

  let ctxLostTimer = null;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    clearTimeout(ctxLostTimer);
    ctxLostTimer = setTimeout(() => {
      showFallback();
    }, 2500);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    clearTimeout(ctxLostTimer);
    if (fallbackEl) fallbackEl.classList.remove('is-visible');
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;

  // 2. Scene, Camera & Core World Systems
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 460);
  camera.position.set(0, 12, 24);

  const audio = new WorldAudio();
  const ui = new WorldUI(audio);
  let particles;
  let hovercraft;
  let env;
  let world;

  const textureLoader = new THREE.TextureLoader();

  let loaderDismissed = false;
  const dismissLoader = () => {
    window.__WORLD_READY = true;
    if (fallbackEl) fallbackEl.classList.remove('is-visible');
    if (loaderDismissed) return;
    loaderDismissed = true;
    updateProgress(100, 'Ready');
    if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
  };

  try {
    updateProgress(45, 'Building navy skyline & lighting...');
    particles = new ParticleEngine(scene, isMobile);
    hovercraft = new Hovercraft(scene, particles, audio);
    env = buildEnvironment(scene, isMobile);

    updateProgress(75, 'Assembling islands & skill blocks...');
    world = buildWorldIslands(scene, textureLoader, audio, (loaded, total) => {
      const pct = 75 + (loaded / Math.max(1, total)) * 25;
      updateProgress(pct, 'Entering 3D Archipelago...');
    });

    // Render frame 0 synchronously & mark world ready immediately (works even in background tabs)
    renderer.render(scene, camera);
    dismissLoader();
  } catch (err) {
    console.error('3D initialization error:', err);
    showFallback();
    return;
  }

  // 3. Subtle Post-Processing Bloom on Emissive Materials (Desktop 60fps; direct fast render on Mobile)
  let composer = null;
  let bloomPass = null;
  if (!isMobile) {
    (async function initBloom() {
      try {
        const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
          import('../vendor/three/examples/jsm/postprocessing/EffectComposer.js'),
          import('../vendor/three/examples/jsm/postprocessing/RenderPass.js'),
          import('../vendor/three/examples/jsm/postprocessing/UnrealBloomPass.js'),
          import('../vendor/three/examples/jsm/postprocessing/OutputPass.js')
        ]);

        const nextComposer = new EffectComposer(renderer);
        nextComposer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        nextComposer.setSize(window.innerWidth, window.innerHeight);

        const renderPass = new RenderPass(scene, camera);
        nextComposer.addPass(renderPass);

        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(window.innerWidth, window.innerHeight),
          0.32, // subtle strength
          0.42, // radius
          0.82  // high threshold so only bright emissives bloom
        );
        nextComposer.addPass(bloomPass);

        const outputPass = new OutputPass();
        nextComposer.addPass(outputPass);

        composer = nextComposer;
      } catch {
        // Keep fast direct renderer if postprocessing modules fail to load
        composer = null;
      }
    })();
  }

  let started = true;
  let paused = false;

  const minimizeLandingHero = () => {
    if (landingHeroCard) landingHeroCard.classList.add('is-minimized');
  };

  if (flyExploreBtn) {
    flyExploreBtn.addEventListener('click', () => {
      minimizeLandingHero();
      ui.showToast('Use WASD / ↑ ↓ ← → to fly · Space to Jump');
    });
  }

  function updateSoundBtn() {
    if (!soundBtn) return;
    soundBtn.classList.toggle('is-on', audio.enabled);
    const svgOn = `<svg class="hud-icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>`;
    const svgOff = `<svg class="hud-icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;
    soundBtn.innerHTML = `${audio.enabled ? svgOn : svgOff}<span class="hud-btn-label">${audio.enabled ? 'Sound On' : 'Sound Off'}</span>`;
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      audio.toggle();
      updateSoundBtn();
    });
  }

  if (controlsToggleBtn && controlsLegend) {
    controlsToggleBtn.addEventListener('click', () => {
      const collapsed = controlsLegend.classList.toggle('is-collapsed');
      controlsToggleBtn.setAttribute('aria-expanded', String(!collapsed));
    });
  }

  if (perfBannerClose && perfBanner) {
    perfBannerClose.addEventListener('click', () => {
      perfBanner.classList.remove('is-visible');
    });
  }

  function setPaused(flag) {
    paused = flag;
    if (pauseModal) pauseModal.classList.toggle('is-open', paused);
    if (pauseBtn) pauseBtn.classList.toggle('is-on', paused);
  }

  if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(!paused));
  if (pauseCloseBtn) pauseCloseBtn.addEventListener('click', () => setPaused(false));
  if (resumeBtn) resumeBtn.addEventListener('click', () => setPaused(false));

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      hovercraft.reset();
      world.resetProps();
      if (landingHeroCard) landingHeroCard.classList.remove('is-minimized');
      ui.showToast('Hovercraft reset to Home Plaza');
    });
  }

  // 4. Controls State (Keyboard, Mouse Orbit, Raycast Click & Touch Joystick)
  const input = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    joyX: 0,
    joyY: 0
  };

  let cameraYawOffset = 0;
  let cameraPitchOffset = 0.25;
  let isDragging = false;
  let dragDistance = 0;
  let lastPointer = { x: 0, y: 0 };

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  window.addEventListener('keydown', (e) => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      if (e.key === 'Escape') ui.closePanel();
      return;
    }

    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        input.forward = true;
        minimizeLandingHero();
        break;
      case 'KeyS':
      case 'ArrowDown':
        input.backward = true;
        minimizeLandingHero();
        break;
      case 'KeyA':
      case 'ArrowLeft':
        input.left = true;
        minimizeLandingHero();
        break;
      case 'KeyD':
      case 'ArrowRight':
        input.right = true;
        minimizeLandingHero();
        break;
      case 'Space':
        e.preventDefault();
        minimizeLandingHero();
        if (started && !paused) hovercraft.jump();
        break;
      case 'Enter':
        if (ui.currentInteractable && !ui.isOpen) {
          minimizeLandingHero();
          if (ui.currentInteractable.type === 'project') ui.openProject(ui.currentInteractable.id);
          else ui.openDistrict(ui.currentInteractable.id);
        }
        break;
      case 'Escape':
        if (ui.isOpen) ui.closePanel();
        else if (started) setPaused(!paused);
        break;
      case 'KeyR':
        if (started && !ui.isOpen) {
          hovercraft.reset();
          world.resetProps();
          ui.showToast('Hovercraft reset to Home Plaza');
        }
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        input.forward = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        input.backward = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        input.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        input.right = false;
        break;
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragDistance = 0;
    lastPointer = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    dragDistance += Math.hypot(dx, dy);
    cameraYawOffset -= dx * 0.005;
    cameraPitchOffset = THREE.MathUtils.clamp(cameraPitchOffset + dy * 0.0035, 0.08, 0.78);
    lastPointer = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('pointerup', (e) => {
    if (!isDragging) return;
    isDragging = false;
    if (dragDistance < 6 && started && !paused && !ui.isOpen) {
      pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(world.clickableMeshes, false);
      if (hits.length > 0) {
        const meta = hits[0].object.userData;
        if (meta?.interactType === 'project') ui.openProject(meta.id);
        else if (meta?.interactType === 'district') ui.openDistrict(meta.id);
      }
    }
  });

  if (ui.zonePromptBtn) {
    ui.zonePromptBtn.addEventListener('click', () => {
      if (!ui.currentInteractable) return;
      if (ui.currentInteractable.type === 'project') ui.openProject(ui.currentInteractable.id);
      else ui.openDistrict(ui.currentInteractable.id);
    });
  }

  document.querySelectorAll('.hud-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-district');
      const d = ISLAND_DISTRICTS.find((x) => x.id === id);
      if (!d) return;
      if (id !== 'home') minimizeLandingHero();
      else if (landingHeroCard) landingHeroCard.classList.remove('is-minimized');

      const curDistToHome = Math.hypot(hovercraft.position.x, hovercraft.position.z);
      const waypoints = [];

      let currentIsland = ISLAND_DISTRICTS[0];
      let bestDist = Infinity;
      ISLAND_DISTRICTS.forEach((isl) => {
        const dist = Math.hypot(hovercraft.position.x - isl.coords[0], hovercraft.position.z - isl.coords[1]);
        if (dist < bestDist) {
          bestDist = dist;
          currentIsland = isl;
        }
      });

      if (currentIsland.id !== 'home' && currentIsland.id !== id && curDistToHome > 18) {
        waypoints.push([currentIsland.coords[0] * 0.72, currentIsland.coords[1] * 0.72]);
        waypoints.push([0, 0]);
      }

      if (id === 'home') {
        waypoints.push([0, 4]);
      } else if (id === 'projects') {
        waypoints.push([0, -14]);
        waypoints.push([0, -45]);
      } else {
        const len = Math.hypot(d.coords[0], d.coords[1]) || 1;
        const ux = d.coords[0] / len;
        const uz = d.coords[1] / len;
        waypoints.push([ux * 12, uz * 12]);
        waypoints.push([d.coords[0] - ux * 4.5, d.coords[1] - uz * 4.5]);
      }

      hovercraft.setAutopilotPath(waypoints);
      ui.showToast(`Autopilot engaged → ${d.name}`);
    });
  });

  // 5. Mobile Virtual Joystick & Action Buttons
  const joystick = document.getElementById('touchJoystick');
  const joyKnob = document.getElementById('touchKnob');
  const touchBoost = document.getElementById('touchBoostBtn');
  const touchOpen = document.getElementById('touchOpenBtn');

  if (joystick && joyKnob) {
    let joyActive = false;
    const maxR = 34;

    const updateJoy = (clientX, clientY) => {
      const r = joystick.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      input.joyX = dx / maxR;
      input.joyY = dy / maxR;
    };

    joystick.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      joyActive = true;
      minimizeLandingHero();
      updateJoy(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', (e) => {
      if (joyActive) updateJoy(e.clientX, e.clientY);
    });
    window.addEventListener('pointerup', () => {
      if (!joyActive) return;
      joyActive = false;
      joyKnob.style.transform = 'translate(0px, 0px)';
      input.joyX = 0;
      input.joyY = 0;
    });
  }

  if (touchBoost) {
    touchBoost.addEventListener('click', () => hovercraft.jump());
  }
  if (touchOpen) {
    touchOpen.addEventListener('click', () => {
      if (ui.currentInteractable) {
        if (ui.currentInteractable.type === 'project') ui.openProject(ui.currentInteractable.id);
        else ui.openDistrict(ui.currentInteractable.id);
      } else {
        ui.openProjectsArchivePanel();
      }
    });
  }

  // 6. Resize Handling
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (composer) composer.setSize(window.innerWidth, window.innerHeight);
    if (bloomPass) bloomPass.resolution.set(window.innerWidth, window.innerHeight);
  });

  // 7. Main 60fps Animation Loop & Adaptive Performance Guard
  const clock = new THREE.Clock();
  const camTargetPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let lastZoneId = null;
  let perfFrames = 0;
  let perfAccumDt = 0;
  let perfWarned = false;
  let firstFrameDone = false;

  function animate() {
    requestAnimationFrame(animate);
    const rawDt = clock.getDelta();
    const dt = Math.min(0.05, rawDt);
    const elapsed = clock.elapsedTime;

    if (!paused) {
      env.update(elapsed);
      particles.update(dt, elapsed);

      const { speed } = started && !ui.isOpen
        ? hovercraft.update(dt, elapsed, input, world.drivableBounds)
        : { speed: 0 };

      world.update(dt, elapsed, hovercraft.position);

      if (!isDragging && speed > 2) {
        cameraYawOffset *= Math.pow(0.25, dt);
      }

      const totalAngle = hovercraft.yaw + cameraYawOffset;
      const camDist = isMobile ? 15.5 : 13.5;
      const camHeight = 5.2 + cameraPitchOffset * 11;

      camTargetPos.set(
        hovercraft.position.x + Math.sin(totalAngle) * camDist,
        hovercraft.hoverY + camHeight,
        hovercraft.position.z + Math.cos(totalAngle) * camDist
      );

      camera.position.lerp(camTargetPos, Math.min(1, dt * 6.5));
      camLookAt.set(
        hovercraft.position.x - Math.sin(hovercraft.yaw) * 4,
        hovercraft.hoverY + 1.8,
        hovercraft.position.z - Math.cos(hovercraft.yaw) * 4
      );
      camera.lookAt(camLookAt);

      const nearest = world.getNearestInteractable(hovercraft.position.x, hovercraft.position.z);
      if (nearest?.id !== lastZoneId) {
        if (nearest && started) audio.playZoneChime();
        lastZoneId = nearest ? nearest.id : null;
      }
      ui.setPrompt(nearest);
      ui.updateDistrictHUD(hovercraft.position.x, hovercraft.position.z, speed);

      // Sustained low-FPS detection (after first 2s settle)
      if (!perfWarned && elapsed > 2.5 && rawDt > 0 && rawDt < 0.25) {
        perfFrames++;
        perfAccumDt += rawDt;
        if (perfFrames >= 120) {
          const avgFps = perfFrames / perfAccumDt;
          if (avgFps < 20) {
            perfWarned = true;
            composer = null;
            renderer.shadowMap.enabled = false;
            if (perfBanner) perfBanner.classList.add('is-visible');
          }
          perfFrames = 0;
          perfAccumDt = 0;
        }
      }
    }

    if (composer) composer.render();
    else renderer.render(scene, camera);

    if (!firstFrameDone) {
      firstFrameDone = true;
      setTimeout(dismissLoader, 120);
    }
  }

  animate();
})();
