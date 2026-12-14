/* ==========================================================================
   Sharon Derik 3D — Floating Islands, Sky-Bridges, Monuments & 3D Projects
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { ISLAND_DISTRICTS, PROJECTS_DATA } from '../data/portfolio-data.js';

function createSignTexture(title, subtitle, accent = '#FC3910', width = 640, height = 240) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Deep obsidian background
  ctx.fillStyle = '#0c101d';
  ctx.fillRect(0, 0, width, height);

  // Subtle top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, width, 10);

  // Border
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Subtitle
  ctx.fillStyle = accent;
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(subtitle.toUpperCase(), width / 2, 78);

  // Title
  ctx.fillStyle = '#f5f4f0';
  ctx.font = '800 54px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(title, width / 2, 152);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorldIslands(scene, textureLoader, audio, onLoadProgress) {
  const interactables = [];
  const clickableMeshes = [];
  const animatedObjects = [];
  const physicsProps = [];

  // Shared Architectural Materials
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x151b2c,
    roughness: 0.72,
    metalness: 0.22
  });
  const deckTrimMat = new THREE.MeshStandardMaterial({
    color: 0x222b42,
    roughness: 0.45,
    metalness: 0.45
  });
  const rockUnderMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f1b,
    roughness: 0.92,
    metalness: 0.08,
    flatShading: true
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x1d253b,
    roughness: 0.55,
    metalness: 0.3
  });

  // Drivable regions registry for seamless clamping
  const circleRegions = [];
  const rectRegions = [];
  const capsuleRegions = [];

  function addFloatingCircleIsland(cx, cz, radius, accentHex) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    // Top drivable deck (top surface exactly at y = 0)
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.96, 1.4, 24), deckMat);
    deck.position.y = -0.7;
    deck.receiveShadow = true;
    group.add(deck);

    // Glowing perimeter ring
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.15, 0.14, 8, 40),
      new THREE.MeshBasicMaterial({ color: accentHex })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    group.add(rim);

    // Underside faceted floating rock cone
    const under = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.9, radius * 0.78, 8), rockUnderMat);
    under.rotation.x = Math.PI;
    under.position.y = -1.4 - (radius * 0.78) / 2;
    group.add(under);

    // Grid inlay ring on deck
    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.48, radius * 0.5, 32),
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.02;
    group.add(innerRing);

    scene.add(group);
    circleRegions.push({ x: cx, z: cz, r: radius - 1.4 });
    return group;
  }

  function addBridge(x1, z1, x2, z2, width = 8, accentHex = '#38bdf8') {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const group = new THREE.Group();
    group.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    group.rotation.y = angle;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(width, 0.9, len), roadMat);
    slab.position.y = -0.45;
    slab.receiveShadow = true;
    group.add(slab);

    // Glowing side rails
    const railMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.75 });
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.25, len), railMat);
    leftRail.position.set(-width / 2 + 0.25, 0.14, 0);
    const rightRail = leftRail.clone();
    rightRail.position.x = width / 2 - 0.25;
    group.add(leftRail, rightRail);

    // Center dashed chevrons
    const dashCount = Math.floor(len / 5);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf5f4f0, transparent: true, opacity: 0.35 });
    for (let i = 0; i < dashCount; i++) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 1.8), dashMat);
      dash.position.set(0, 0.02, -len / 2 + 2.5 + i * 5);
      group.add(dash);
    }

    scene.add(group);
    capsuleRegions.push({ x1, z1, x2, z2, halfWidth: width / 2 - 1.1 });
  }

  // 1. Build 5 Circular Islands + Rectangular Grand Work Promenade
  addFloatingCircleIsland(0, 0, 22, '#FC3910'); // Home
  addFloatingCircleIsland(-48, -16, 18, '#38BDF8'); // About & Skills
  addFloatingCircleIsland(48, -16, 18, '#F59E0B'); // Services & Process
  addFloatingCircleIsland(42, 34, 18, '#14B8A6'); // Experience & Education
  addFloatingCircleIsland(-42, 34, 18, '#A855F7'); // Contact

  // Grand Rectangular Selected Work Promenade: center (0, -65), width 52, depth 48
  const workGroup = new THREE.Group();
  workGroup.position.set(0, 0, -65);
  const workDeck = new THREE.Mesh(new THREE.BoxGeometry(52, 1.6, 48), deckMat);
  workDeck.position.y = -0.8;
  workDeck.receiveShadow = true;
  workGroup.add(workDeck);

  const workBorder = new THREE.Mesh(
    new THREE.BoxGeometry(52.4, 0.22, 48.4),
    new THREE.MeshBasicMaterial({ color: 0x2e7cf6, wireframe: true, transparent: true, opacity: 0.35 })
  );
  workBorder.position.y = 0.05;
  workGroup.add(workBorder);

  const workUnder = new THREE.Mesh(new THREE.ConeGeometry(28, 18, 6), rockUnderMat);
  workUnder.rotation.x = Math.PI;
  workUnder.position.y = -10.6;
  workGroup.add(workUnder);
  scene.add(workGroup);

  rectRegions.push({ minX: -24.5, maxX: 24.5, minZ: -87.5, maxZ: -42.5 });

  // 2. Connect Islands with Sky-Bridges (center-to-center collinear geometry, generous 9.5u width)
  addBridge(0, -14, 0, -48, 10.5, '#2E7CF6'); // Home -> Selected Work
  addBridge(-12, -4, -44, -14.66, 9.5, '#38BDF8'); // Home -> About (exact 3:1 axis)
  addBridge(12, -4, 44, -14.66, 9.5, '#F59E0B'); // Home -> Services (exact 3:1 axis)
  addBridge(10, 8.1, 38, 30.76, 9.5, '#14B8A6'); // Home -> Journey (exact 42:34 axis)
  addBridge(-10, 8.1, -38, 30.76, 9.5, '#A855F7'); // Home -> Contact (exact -42:34 axis)
  // Outer loop connectors
  addBridge(-46, -2, -43, 20, 8, '#64748B'); // About <-> Contact
  addBridge(46, -2, 43, 20, 8, '#64748B'); // Services <-> Journey

  // 3. Home Plaza Monuments: Giant SD Monogram + Title Sign + Stat Pillars
  const homeGroup = new THREE.Group();
  // Monumental Signboard behind SD sculpture
  const homeSignTex = createSignTexture('SHARON DERIK', 'UI/UX & Product Designer', '#FC3910', 800, 240);
  const homeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 4.2),
    new THREE.MeshBasicMaterial({ map: homeSignTex })
  );
  homeSign.position.set(0, 6.2, -11);
  homeSign.userData = { interactType: 'district', id: 'home' };
  clickableMeshes.push(homeSign);
  homeGroup.add(homeSign);

  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(14.5, 4.7, 0.4), deckTrimMat);
  signFrame.position.set(0, 6.2, -11.25);
  signFrame.castShadow = true;
  signFrame.userData = { interactType: 'district', id: 'home' };
  clickableMeshes.push(signFrame);
  homeGroup.add(signFrame);

  // Rotating 3D SD Emblem above Home Plaza
  const sdEmblem = new THREE.Group();
  sdEmblem.position.set(0, 2.2, -4);
  const sdBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.35, 16), deckTrimMat);
  sdBase.userData = { interactType: 'district', id: 'home' };
  clickableMeshes.push(sdBase);
  sdEmblem.add(sdBase);

  const sdBlockObs = new THREE.MeshStandardMaterial({ color: 0x0b0e17, roughness: 0.3, metalness: 0.6 });
  const sdBlockRed = new THREE.MeshStandardMaterial({ color: 0xfc3910, emissive: 0xfc3910, emissiveIntensity: 0.45 });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 0.32), sdBlockObs);
  bar1.position.set(-0.2, 1.5, 0);
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 0.32), sdBlockObs);
  bar2.position.set(-0.75, 1.15, 0);
  const bar3 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 0.32), sdBlockObs);
  bar3.position.set(0, 0.85, 0);
  const bar4 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 0.32), sdBlockRed);
  bar4.position.set(0.75, 0.95, 0);
  const bar5 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 0.32), sdBlockRed);
  bar5.position.set(0.15, 0.48, 0);
  sdEmblem.add(bar1, bar2, bar3, bar4, bar5);
  homeGroup.add(sdEmblem);
  animatedObjects.push({ mesh: sdEmblem, type: 'spin', speed: 0.5 });

  // 4 Stat Totems on Home Plaza
  const statCoords = [
    [-12, 4, '10+', 'Projects Done'],
    [-8, 12, '2+', 'Years Exp'],
    [8, 12, '10+', 'Tools Mastered'],
    [12, 4, '∞', 'Ideas to Build']
  ];
  statCoords.forEach(([sx, sz, val, lbl]) => {
    const t = createSignTexture(val, lbl, '#38BDF8', 360, 180);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: t }));
    board.position.set(sx, 1.9, sz);
    board.lookAt(0, 1.9, 10);
    homeGroup.add(board);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 8), deckTrimMat);
    post.position.set(sx, 0.55, sz);
    homeGroup.add(post);
  });
  scene.add(homeGroup);

  // 4. Register All 6 District Interactive Trigger Zones & Floating Beacons
  ISLAND_DISTRICTS.forEach((d) => {
    const [dx, dz] = d.coords;

    // District Beacon Arch / Hologram Totem
    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(dx, 0, dz);

    if (d.id !== 'home') {
      const signTex = createSignTexture(d.name, `${d.code} · District`, d.color, 640, 210);
      const signContainer = new THREE.Group();
      signContainer.position.set(0, 4.6, 0);

      // Slim backing frame + back-to-back front-facing planes so text is never mirrored from any side
      const signBacking = new THREE.Mesh(
        new THREE.BoxGeometry(7.35, 2.48, 0.16),
        deckTrimMat
      );
      const signFront = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 2.35),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signFront.position.z = 0.09;
      const signBack = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 2.35),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signBack.position.z = -0.09;
      signBack.rotation.y = Math.PI;

      signContainer.add(signBacking, signFront, signBack);
      // Orient directly toward Home Plaza (0, 4.6, 0)
      signContainer.lookAt(-dx, 4.6, -dz);
      beaconGroup.add(signContainer);
      animatedObjects.push({ mesh: signContainer, type: 'float', baseY: 4.6, phase: dx * 0.1 });

      // Glowing interactive trigger pad
      const pad = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3.2, 32),
        new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.05;
      beaconGroup.add(pad);

      // Clickable orb core
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.85, 0),
        new THREE.MeshStandardMaterial({
          color: d.color,
          emissive: d.color,
          emissiveIntensity: 0.75,
          roughness: 0.2,
          metalness: 0.5
        })
      );
      orb.position.set(0, 2.1, 0);
      orb.userData = { interactType: 'district', id: d.id };
      clickableMeshes.push(orb);
      beaconGroup.add(orb);
      animatedObjects.push({ mesh: orb, type: 'spinBob', baseY: 2.1, speed: 1.1, phase: dz });
    }

    // District-specific signature 3D props
    if (d.id === 'about') {
      // Orbiting 8 Tool Monoliths
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const cube = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 0.95, 0.95),
          new THREE.MeshStandardMaterial({ color: 0x1c2742, emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.3 })
        );
        cube.position.set(Math.cos(ang) * 10, 1.8 + (i % 2) * 0.7, Math.sin(ang) * 10);
        cube.castShadow = true;
        beaconGroup.add(cube);
        animatedObjects.push({ mesh: cube, type: 'spinBob', baseY: cube.position.y, speed: 0.9, phase: i });
      }
    } else if (d.id === 'services') {
      // Three rotating service pylons
      [-7.5, 0, 7.5].forEach((px, idx) => {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 1.0, 3.8 + idx * 0.6, 6),
          new THREE.MeshStandardMaterial({ color: 0x1e2438, emissive: 0xf59e0b, emissiveIntensity: 0.22 })
        );
        col.position.set(px, 2.0, -7);
        col.castShadow = true;
        beaconGroup.add(col);
      });
    } else if (d.id === 'journey') {
      // Ascending Timeline Steps
      [0, 1, 2, 3].forEach((step) => {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.4 + step * 1.1, 2.6),
          new THREE.MeshStandardMaterial({ color: 0x152232, emissive: 0x14b8a6, emissiveIntensity: 0.18 + step * 0.08 })
        );
        pillar.position.set(-7.5 + step * 5, (1.4 + step * 1.1) / 2, -6);
        pillar.castShadow = true;
        beaconGroup.add(pillar);
      });
    } else if (d.id === 'contact') {
      // Transmission Spire with Orbital Rings
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 8.5, 6),
        new THREE.MeshStandardMaterial({ color: 0x1c1830, emissive: 0xa855f7, emissiveIntensity: 0.35 })
      );
      spire.position.set(0, 4.25, -6);
      beaconGroup.add(spire);
      const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(3.4, 0.1, 8, 32),
        new THREE.MeshBasicMaterial({ color: 0xa855f7 })
      );
      ringA.position.set(0, 6.2, -6);
      beaconGroup.add(ringA);
      animatedObjects.push({ mesh: ringA, type: 'spin', speed: 0.9 });
    }

    scene.add(beaconGroup);

    interactables.push({
      type: 'district',
      id: d.id,
      label: `${d.code} · ${d.name}`,
      prompt: `Press [ENTER] or Click to Open ${d.name}`,
      x: dx,
      z: d.id === 'home' ? 2 : dz,
      radius: d.id === 'home' ? 11 : (d.id === 'projects' ? 6.5 : 7.5)
    });
  });

  // 5. Build 3D Project Pedestals with Real Thumbnail Textures on the Work Promenade
  const showcaseProjects = PROJECTS_DATA.filter((p) => Array.isArray(p.pedestalPos));
  let loadedTexCount = 0;

  showcaseProjects.forEach((proj) => {
    const [px, pz] = proj.pedestalPos;
    const isCrowdFix = proj.id === 'crowdfix';
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);

    const scale = isCrowdFix ? 1.55 : 1.0;

    // Pedestal base
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8 * scale, 2.2 * scale, 0.75, 16),
      deckTrimMat
    );
    base.position.y = 0.375;
    base.castShadow = true;
    base.receiveShadow = true;
    pGroup.add(base);

    // Trigger ring around pedestal
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.5 * scale, 2.85 * scale, 28),
      new THREE.MeshBasicMaterial({ color: proj.accent, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    pGroup.add(ring);

    // Display Screen Stand
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 2.1 * scale, 0.32 * scale), deckTrimMat);
    stand.position.y = 1.4 * scale;
    pGroup.add(stand);

    // Angled Display Frame
    const frameW = 4.6 * scale;
    const frameH = 3.0 * scale;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(frameW + 0.3, frameH + 0.3, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x0f1422, roughness: 0.3, metalness: 0.65 })
    );
    frame.position.set(0, 2.95 * scale, 0);
    frame.rotation.x = -0.14;
    frame.castShadow = true;
    frame.userData = { interactType: 'project', id: proj.id };
    clickableMeshes.push(frame);
    pGroup.add(frame);

    // Real Project Thumbnail Texture on Screen
    const screenMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    textureLoader.load(
      proj.thumbnail,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        screenMat.map = tex;
        screenMat.needsUpdate = true;
        loadedTexCount++;
        if (onLoadProgress) onLoadProgress(loadedTexCount, showcaseProjects.length);
      },
      undefined,
      () => {
        loadedTexCount++;
        if (onLoadProgress) onLoadProgress(loadedTexCount, showcaseProjects.length);
      }
    );

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(frameW, frameH), screenMat);
    screen.position.set(0, 2.95 * scale, 0.13);
    screen.rotation.x = -0.14;
    screen.userData = { interactType: 'project', id: proj.id };
    clickableMeshes.push(screen);
    pGroup.add(screen);

    // Floating Nameplate above screen
    const plateTex = createSignTexture(proj.title, proj.subtitle, proj.accent, 520, 150);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0 * scale, 1.15 * scale),
      new THREE.MeshBasicMaterial({ map: plateTex, side: THREE.DoubleSide })
    );
    plate.position.set(0, 5.15 * scale, 0);
    plate.userData = { interactType: 'project', id: proj.id };
    clickableMeshes.push(plate);
    pGroup.add(plate);

    // Face inward toward promenade center
    if (px < -5) pGroup.rotation.y = Math.PI / 2.8;
    else if (px > 5) pGroup.rotation.y = -Math.PI / 2.8;

    scene.add(pGroup);

    interactables.push({
      type: 'project',
      id: proj.id,
      label: proj.title,
      prompt: `Press [ENTER] or Click to Inspect ${proj.title}`,
      x: px,
      z: pz,
      radius: 4.5 * scale
    });
  });

  // All 18 Projects Archive Portal at [0, -78]
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0, -78);
  const portalTex = createSignTexture('ALL 18 PROJECTS', 'UX · Dashboards · Web Concepts', '#38BDF8', 680, 200);
  const portalSign = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 2.5),
    new THREE.MeshBasicMaterial({ map: portalTex, side: THREE.DoubleSide })
  );
  portalSign.position.set(0, 5.2, 0);
  portalSign.userData = { interactType: 'district', id: 'projects' };
  clickableMeshes.push(portalSign);
  portalGroup.add(portalSign);

  const archTorus = new THREE.Mesh(
    new THREE.TorusGeometry(3.6, 0.24, 10, 32, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x2e7cf6, emissiveIntensity: 0.7 })
  );
  archTorus.position.set(0, 0.4, 0);
  portalGroup.add(archTorus);
  scene.add(portalGroup);

  interactables.push({
    type: 'district',
    id: 'projects',
    label: 'All 18 Projects Archive',
    prompt: 'Press [ENTER] or Click to Browse All 18 Projects',
    x: 0,
    z: -78,
    radius: 5.5
  });

  // 6. Tactile Interactive Physics Props (Bumper Pylons & Glowing Spheres)
  const propCoords = [
    [-6, -3], [6, -3], [-10, 6], [10, 6],
    [-40, -14], [-54, -20], [40, -14], [54, -20],
    [-6, -54], [6, -54], [-8, -72], [8, -72],
    [38, 28], [46, 38], [-38, 28], [-46, 38]
  ];
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0xfc3910,
    emissive: 0xfc3910,
    emissiveIntensity: 0.3,
    roughness: 0.35
  });
  propCoords.forEach(([px, pz], idx) => {
    const isOrb = idx % 2 === 0;
    const mesh = isOrb
      ? new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 14, 12),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.25 })
        )
      : new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.25, 8), coneMat);
    mesh.position.set(px, isOrb ? 0.55 : 0.625, pz);
    mesh.castShadow = true;
    scene.add(mesh);

    physicsProps.push({
      mesh,
      homeX: px,
      homeZ: pz,
      x: px,
      z: pz,
      vx: 0,
      vz: 0,
      radius: 0.6,
      baseY: mesh.position.y
    });
  });

  // Helper: Clamp hovercraft onto nearest valid island, promenade, or sky-bridge
  const drivableBounds = {
    clampPoint(x, z) {
      let bestDist = Infinity;
      let bestX = x;
      let bestZ = z;

      // Check circular islands
      for (const c of circleRegions) {
        const dx = x - c.x;
        const dz = z - c.z;
        const d = Math.hypot(dx, dz);
        if (d <= c.r) return { x, z, clamped: false };
        const edgeDist = d - c.r;
        if (edgeDist < bestDist) {
          bestDist = edgeDist;
          bestX = c.x + (dx / d) * c.r;
          bestZ = c.z + (dz / d) * c.r;
        }
      }

      // Check rectangular work promenade
      for (const r of rectRegions) {
        const cx = THREE.MathUtils.clamp(x, r.minX, r.maxX);
        const cz = THREE.MathUtils.clamp(z, r.minZ, r.maxZ);
        const d = Math.hypot(x - cx, z - cz);
        if (d === 0) return { x, z, clamped: false };
        if (d < bestDist) {
          bestDist = d;
          bestX = cx;
          bestZ = cz;
        }
      }

      // Check capsule sky-bridges
      for (const cap of capsuleRegions) {
        const abx = cap.x2 - cap.x1;
        const abz = cap.z2 - cap.z1;
        const lenSq = abx * abx + abz * abz;
        const t = THREE.MathUtils.clamp(((x - cap.x1) * abx + (z - cap.z1) * abz) / lenSq, 0, 1);
        const px = cap.x1 + abx * t;
        const pz = cap.z1 + abz * t;
        const dx = x - px;
        const dz = z - pz;
        const d = Math.hypot(dx, dz);
        if (d <= cap.halfWidth) return { x, z, clamped: false };
        const edgeDist = d - cap.halfWidth;
        if (edgeDist < bestDist) {
          bestDist = edgeDist;
          bestX = px + (dx / d) * cap.halfWidth;
          bestZ = pz + (dz / d) * cap.halfWidth;
        }
      }

      return { x: bestX, z: bestZ, clamped: true };
    }
  };

  return {
    interactables,
    clickableMeshes,
    drivableBounds,
    update(dt, elapsed, hoverPos) {
      animatedObjects.forEach((obj) => {
        if (obj.type === 'spin') {
          obj.mesh.rotation.y = elapsed * obj.speed;
        } else if (obj.type === 'float') {
          obj.mesh.position.y = obj.baseY + Math.sin(elapsed * 1.5 + obj.phase) * 0.25;
        } else if (obj.type === 'spinBob') {
          obj.mesh.rotation.y = elapsed * obj.speed;
          obj.mesh.position.y = obj.baseY + Math.sin(elapsed * 2 + obj.phase) * 0.22;
        }
      });

      // Bumper physics props
      physicsProps.forEach((p) => {
        const dx = p.x - hoverPos.x;
        const dz = p.z - hoverPos.z;
        const dist = Math.hypot(dx, dz);
        const hitDist = 2.0 + p.radius;

        if (dist < hitDist && dist > 0.001) {
          const push = (hitDist - dist) * 18;
          p.vx += (dx / dist) * push;
          p.vz += (dz / dist) * push;
          audio.playBump();
        }

        // Gentle spring back toward home spot
        p.vx += (p.homeX - p.x) * 0.9 * dt;
        p.vz += (p.homeZ - p.z) * 0.9 * dt;
        p.vx *= Math.pow(0.15, dt);
        p.vz *= Math.pow(0.15, dt);

        p.x += p.vx * dt;
        p.z += p.vz * dt;

        p.mesh.position.set(p.x, p.baseY, p.z);
        p.mesh.rotation.z = -p.vx * 0.08;
        p.mesh.rotation.x = p.vz * 0.08;
      });
    },
    getNearestInteractable(x, z) {
      let best = null;
      let bestDist = Infinity;
      for (const item of interactables) {
        const d = Math.hypot(x - item.x, z - item.z);
        if (d <= item.radius && d < bestDist) {
          best = item;
          bestDist = d;
        }
      }
      return best;
    }
  };
}
