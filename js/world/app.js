/* ==========================================================================
   Sharon Derik 3D — Main Three.js Application Controller
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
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
  const fallbackEl = document.getElementById('webglFallback');

  const isMobile =
    window.matchMedia('(hover: none) and (pointer: coarse)').matches || window.innerWidth < 820;

  // 1. Initialize Renderer with Graceful WebGL Fallback
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    if (fallbackEl) fallbackEl.classList.add('is-visible');
    if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
    return;
  }

  if (!renderer.getContext()) {
    if (fallbackEl) fallbackEl.classList.add('is-visible');
    if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.4 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isMobile ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  // 2. Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.2, 460);
  camera.position.set(0, 12, 24);

  // 3. Systems
  const audio = new WorldAudio();
  const ui = new WorldUI(audio);
  const particles = new ParticleEngine(scene, isMobile);
  const hovercraft = new Hovercraft(scene, particles, audio);
  const env = buildEnvironment(scene, isMobile);

  const textureLoader = new THREE.TextureLoader();

  const updateProgress = (pct, label) => {
    const p = Math.min(100, Math.round(pct));
    if (progressFill) progressFill.style.width = p + '%';
    if (progressPct) progressPct.textContent = p + '%';
    if (progressLabel && label) progressLabel.textContent = label;
  };

  updateProgress(35, 'Building floating islands & hovercraft...');

  // 4. Auto-Enter 3D World Immediately on Land
  let started = true;
  let paused = false;
  let loaderDismissed = false;

  const dismissLoader = () => {
    if (loaderDismissed) return;
    loaderDismissed = true;
    updateProgress(100, 'Ready');
    if (loaderOverlay) loaderOverlay.classList.add('is-hidden');
  };

  const minimizeLandingHero = () => {
    if (landingHeroCard) landingHeroCard.classList.add('is-minimized');
  };

  const world = buildWorldIslands(scene, textureLoader, audio, (loaded, total) => {
    const pct = 40 + (loaded / Math.max(1, total)) * 60;
    updateProgress(pct, `Loading showcases (${loaded}/${total})...`);
    if (loaded >= total) {
      setTimeout(dismissLoader, 180);
    }
  });

  // Ensure world appears right away even if textures are still finishing
  setTimeout(dismissLoader, 700);

  if (flyExploreBtn) {
    flyExploreBtn.addEventListener('click', () => {
      minimizeLandingHero();
      ui.showToast('Use WASD / Arrows to fly · Space to Jump');
    });
  }

  function updateSoundBtn() {
    if (!soundBtn) return;
    soundBtn.classList.toggle('is-on', audio.enabled);
    soundBtn.innerHTML = audio.enabled
      ? '🔊 <span class="hud-btn-label">Sound On</span>'
      : '🔇 <span class="hud-btn-label">Sound Off</span>';
  }

  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      audio.toggle();
      updateSoundBtn();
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
      if (landingHeroCard) landingHeroCard.classList.remove('is-minimized');
      ui.showToast('Hovercraft reset to Home Plaza');
    });
  }

  // 5. Controls State (Keyboard, Mouse Orbit, Raycast Click & Touch Joystick)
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
    // Allow typing freely inside contact form inputs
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

  // Mouse camera orbit + 3D object raycast click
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

  // Proximity prompt click
  if (ui.zonePromptBtn) {
    ui.zonePromptBtn.addEventListener('click', () => {
      if (!ui.currentInteractable) return;
      if (ui.currentInteractable.type === 'project') ui.openProject(ui.currentInteractable.id);
      else ui.openDistrict(ui.currentInteractable.id);
    });
  }

  // Top HUD Section Navigation (Autopilot Hovercraft along exact sky-bridges via Home hub)
  document.querySelectorAll('.hud-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-district');
      const d = ISLAND_DISTRICTS.find((x) => x.id === id);
      if (!d) return;
      if (id !== 'home') minimizeLandingHero();
      else if (landingHeroCard) landingHeroCard.classList.remove('is-minimized');

      const curDistToHome = Math.hypot(hovercraft.position.x, hovercraft.position.z);
      const waypoints = [];

      // Find nearest island center to current hovercraft position
      let currentIsland = ISLAND_DISTRICTS[0];
      let bestDist = Infinity;
      ISLAND_DISTRICTS.forEach((isl) => {
        const dist = Math.hypot(hovercraft.position.x - isl.coords[0], hovercraft.position.z - isl.coords[1]);
        if (dist < bestDist) {
          bestDist = dist;
          currentIsland = isl;
        }
      });

      // If starting from another outer island, route cleanly back along its bridge to Home (0, 0) first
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
        // Align final parking spot right along the bridge axis just before the district orb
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

  // 6. Mobile Virtual Joystick & Action Buttons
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

  // 7. Resize Handling
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // 8. Main Animation Loop
  const clock = new THREE.Clock();
  const camTargetPos = new THREE.Vector3();
  const camLookAt = new THREE.Vector3();
  let lastZoneId = null;

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const elapsed = clock.elapsedTime;

    if (!paused) {
      env.update(elapsed);
      particles.update(dt, elapsed);

      const { speed } = started && !ui.isOpen
        ? hovercraft.update(dt, elapsed, input, world.drivableBounds)
        : { speed: 0 };

      world.update(dt, elapsed, hovercraft.position);

      // Smooth Camera Follow + Intro Orbit
      if (!started) {
        const orbitAngle = elapsed * 0.16;
        camTargetPos.set(Math.sin(orbitAngle) * 26, 13, Math.cos(orbitAngle) * 26);
        camera.position.lerp(camTargetPos, 0.06);
        camera.lookAt(0, 2.5, -4);
      } else {
        // Slowly return mouse yaw offset toward zero while driving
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
      }

      // Proximity Detection
      const nearest = world.getNearestInteractable(hovercraft.position.x, hovercraft.position.z);
      if (nearest?.id !== lastZoneId) {
        if (nearest && started) audio.playZoneChime();
        lastZoneId = nearest ? nearest.id : null;
      }
      ui.setPrompt(nearest);
      ui.updateDistrictHUD(hovercraft.position.x, hovercraft.position.z, speed);
    }

    renderer.render(scene, camera);
  }

  animate();
})();
