/* ==========================================================================
   Sharon Derik 3D — Navy/Cyan Islands, Enlarged Billboards & Skill Physics
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { ISLAND_DISTRICTS, PROJECTS_DATA } from '../data/portfolio-data.js';

function createSignTexture(title, subtitle, accent = '#FF5A1F', width = 768, height = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Deep navy gradient surface
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#0a162d');
  grad.addColorStop(1, '#060d1c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle cyan top highlight + border
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(0, 0, width, 6);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, width - 4, height - 4);

  // Eyebrow subtitle
  ctx.fillStyle = '#38BDF8';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(subtitle.toUpperCase(), width / 2, Math.round(height * 0.30));

  // Large clear title
  ctx.fillStyle = '#f5f4f0';
  const titleSize = Math.round(height * 0.25);
  ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", sans-serif`;
  const titleY = Math.round(height * 0.64);
  ctx.fillText(title, width / 2, titleY);

  // Crisp accent underline inside canvas
  const barW = Math.min(width * 0.52, ctx.measureText(title).width + 36);
  ctx.fillStyle = accent;
  ctx.fillRect((width - barW) / 2, titleY + 20, barW, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSkillBlockTexture(label) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Deep navy tile face
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#12264a');
  grad.addColorStop(1, '#091428');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Crisp cyan frame + orange top-right accent pip
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);

  ctx.fillStyle = '#FF5A1F';
  ctx.fillRect(28, 28, 34, 10);

  // Bold tool label centered
  ctx.fillStyle = '#f5f4f0';
  const fontSize = label.length > 9 ? 30 : (label.length > 6 ? 38 : 48);
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 134);

  // Bottom cyan accent underline
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(64, 198, 128, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorldIslands(scene, textureLoader, audio, onLoadProgress) {
  const interactables = [];
  const clickableMeshes = [];
  const animatedObjects = [];
  const physicsProps = [];
  const skillBlocks = [];

  // Shared Navy & Cyan Architectural Materials
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x111e38,
    roughness: 0.68,
    metalness: 0.24
  });
  const deckTrimMat = new THREE.MeshStandardMaterial({
    color: 0x1a2c4f,
    roughness: 0.42,
    metalness: 0.48
  });
  const rockUnderMat = new THREE.MeshStandardMaterial({
    color: 0x091326,
    roughness: 0.9,
    metalness: 0.1,
    flatShading: true
  });
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x152544,
    roughness: 0.5,
    metalness: 0.34
  });
  const orangeGlowBarMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.55,
    roughness: 0.25
  });

  // Drivable regions registry for seamless clamping
  const circleRegions = [];
  const rectRegions = [];
  const capsuleRegions = [];

  function addFloatingCircleIsland(cx, cz, radius, accentHex) {
    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const deck = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.96, 1.4, 28), deckMat);
    deck.position.y = -0.7;
    deck.receiveShadow = true;
    group.add(deck);

    // Emissive perimeter ring for subtle bloom
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius - 0.15, 0.15, 8, 44),
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 1.25,
        roughness: 0.25
      })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.04;
    group.add(rim);

    const under = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.9, radius * 0.78, 8), rockUnderMat);
    under.rotation.x = Math.PI;
    under.position.y = -1.4 - (radius * 0.78) / 2;
    group.add(under);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.48, radius * 0.5, 32),
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.02;
    group.add(innerRing);

    scene.add(group);
    circleRegions.push({ x: cx, z: cz, r: radius - 1.4 });
    return group;
  }

  function addBridge(x1, z1, x2, z2, width = 8, accentHex = '#38BDF8') {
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

    const railMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.1,
      roughness: 0.3
    });
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, len), railMat);
    leftRail.position.set(-width / 2 + 0.25, 0.14, 0);
    const rightRail = leftRail.clone();
    rightRail.position.x = width / 2 - 0.25;
    group.add(leftRail, rightRail);

    const dashCount = Math.floor(len / 5);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.36 });
    for (let i = 0; i < dashCount; i++) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 1.8), dashMat);
      dash.position.set(0, 0.02, -len / 2 + 2.5 + i * 5);
      group.add(dash);
    }

    scene.add(group);
    capsuleRegions.push({ x1, z1, x2, z2, halfWidth: width / 2 - 1.1 });
  }

  // 1. Build 5 Circular Islands (Navy/Cyan world + single Orange #FF5A1F Home accent)
  addFloatingCircleIsland(0, 0, 22, '#FF5A1F'); // Home
  addFloatingCircleIsland(-48, -16, 18, '#38BDF8'); // About & Skills
  addFloatingCircleIsland(48, -16, 18, '#38BDF8'); // Services & Process
  addFloatingCircleIsland(42, 34, 18, '#22D3EE'); // Experience & Education
  addFloatingCircleIsland(-42, 34, 18, '#38BDF8'); // Contact

  // Grand Rectangular Selected Work Promenade
  const workGroup = new THREE.Group();
  workGroup.position.set(0, 0, -65);
  const workDeck = new THREE.Mesh(new THREE.BoxGeometry(52, 1.6, 48), deckMat);
  workDeck.position.y = -0.8;
  workDeck.receiveShadow = true;
  workGroup.add(workDeck);

  const workBorder = new THREE.Mesh(
    new THREE.BoxGeometry(52.4, 0.22, 48.4),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.35 })
  );
  workBorder.position.y = 0.05;
  workGroup.add(workBorder);

  const workUnder = new THREE.Mesh(new THREE.ConeGeometry(28, 18, 6), rockUnderMat);
  workUnder.rotation.x = Math.PI;
  workUnder.position.y = -10.6;
  workGroup.add(workUnder);
  scene.add(workGroup);

  rectRegions.push({ minX: -24.5, maxX: 24.5, minZ: -87.5, maxZ: -42.5 });

  // 2. Connect Islands with Cyan Sky-Bridges
  addBridge(0, -14, 0, -48, 10.5, '#38BDF8'); // Home -> Selected Work
  addBridge(-12, -4, -44, -14.66, 9.5, '#38BDF8'); // Home -> About & Skills
  addBridge(12, -4, 44, -14.66, 9.5, '#38BDF8'); // Home -> Services
  addBridge(10, 8.1, 38, 30.76, 9.5, '#22D3EE'); // Home -> Journey
  addBridge(-10, 8.1, -38, 30.76, 9.5, '#38BDF8'); // Home -> Contact
  addBridge(-46, -2, -43, 20, 8, '#0EA5E9'); // About <-> Contact
  addBridge(46, -2, 43, 20, 8, '#0EA5E9'); // Services <-> Journey

  // 3. Home Plaza Monuments: Enlarged Signboard with Accent Glow + SD Monogram + Stat Totems
  const homeGroup = new THREE.Group();
  const homeSignTex = createSignTexture('SHARON DERIK', 'UI/UX & Product Designer', '#FF5A1F', 860, 260);
  const homeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(16.8, 5.1),
    new THREE.MeshBasicMaterial({ map: homeSignTex })
  );
  homeSign.position.set(0, 6.8, -11.4);
  homeSign.userData = { interactType: 'district', id: 'home' };
  clickableMeshes.push(homeSign);
  homeGroup.add(homeSign);

  const signFrame = new THREE.Mesh(new THREE.BoxGeometry(17.3, 5.5, 0.42), deckTrimMat);
  signFrame.position.set(0, 6.8, -11.65);
  signFrame.castShadow = true;
  signFrame.userData = { interactType: 'district', id: 'home' };
  clickableMeshes.push(signFrame);
  homeGroup.add(signFrame);

  // Orange accent underline glow bar under Home signboard
  const homeUnderline = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.18, 0.48), orangeGlowBarMat);
  homeUnderline.position.set(0, 3.92, -11.4);
  homeGroup.add(homeUnderline);

  // Rotating 3D SD Emblem above Home Plaza
  const sdEmblem = new THREE.Group();
  sdEmblem.position.set(0, 2.2, -4);
  const sdBase = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.5, 0.35, 16), deckTrimMat);
  sdBase.receiveShadow = true;
  sdBase.userData = { interactType: 'district', id: 'home' };
  clickableMeshes.push(sdBase);
  sdEmblem.add(sdBase);

  const sdBlockNavy = new THREE.MeshStandardMaterial({ color: 0x0d1b36, roughness: 0.3, metalness: 0.6 });
  const sdBlockOrange = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff5a1f,
    emissiveIntensity: 1.15
  });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 0.32), sdBlockNavy);
  bar1.position.set(-0.2, 1.5, 0);
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 0.32), sdBlockNavy);
  bar2.position.set(-0.75, 1.15, 0);
  const bar3 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 0.32), sdBlockNavy);
  bar3.position.set(0, 0.85, 0);
  const bar4 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, 0.32), sdBlockOrange);
  bar4.position.set(0.75, 0.95, 0);
  const bar5 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.32, 0.32), sdBlockOrange);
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
    const t = createSignTexture(val, lbl, '#FF5A1F', 360, 180);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.75), new THREE.MeshBasicMaterial({ map: t }));
    board.position.set(sx, 1.95, sz);
    board.lookAt(0, 1.95, 10);
    homeGroup.add(board);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 8), deckTrimMat);
    post.position.set(sx, 0.55, sz);
    post.castShadow = true;
    homeGroup.add(post);
  });
  scene.add(homeGroup);

  // 4. Register All 6 District Interactive Trigger Zones & Enlarged Glowing Billboards
  ISLAND_DISTRICTS.forEach((d) => {
    const [dx, dz] = d.coords;

    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(dx, 0, dz);

    if (d.id !== 'home') {
      const signTex = createSignTexture(d.name, `${d.code} · District`, '#FF5A1F', 768, 256);
      const signContainer = new THREE.Group();
      signContainer.position.set(0, 5.4, 0);

      // Enlarged District Billboard (10.2 x 3.4) with glowing #FF5A1F accent underline bar
      const signBacking = new THREE.Mesh(
        new THREE.BoxGeometry(10.45, 3.56, 0.2),
        deckTrimMat
      );
      signBacking.castShadow = true;

      const signFront = new THREE.Mesh(
        new THREE.PlaneGeometry(10.2, 3.38),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signFront.position.z = 0.11;

      const signBack = new THREE.Mesh(
        new THREE.PlaneGeometry(10.2, 3.38),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signBack.position.z = -0.11;
      signBack.rotation.y = Math.PI;

      const underlineGlow = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 0.16, 0.34),
        orangeGlowBarMat
      );
      underlineGlow.position.set(0, -1.88, 0);

      signContainer.add(signBacking, signFront, signBack, underlineGlow);
      signContainer.lookAt(-dx, 5.4, -dz);
      signContainer.userData = { interactType: 'district', id: d.id };
      clickableMeshes.push(signFront, signBack, signBacking);
      beaconGroup.add(signContainer);
      animatedObjects.push({ mesh: signContainer, type: 'float', baseY: 5.4, phase: dx * 0.1 });

      // Glowing interactive trigger pad
      const pad = new THREE.Mesh(
        new THREE.RingGeometry(2.6, 3.25, 32),
        new THREE.MeshBasicMaterial({ color: d.color, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.y = 0.05;
      beaconGroup.add(pad);

      // Clickable orb core (bloom emissive)
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.88, 0),
        new THREE.MeshStandardMaterial({
          color: d.color,
          emissive: d.color,
          emissiveIntensity: 1.3,
          roughness: 0.2,
          metalness: 0.45
        })
      );
      orb.position.set(0, 2.2, 0);
      orb.castShadow = true;
      orb.userData = { interactType: 'district', id: d.id };
      clickableMeshes.push(orb);
      beaconGroup.add(orb);
      animatedObjects.push({ mesh: orb, type: 'spinBob', baseY: 2.2, speed: 1.1, phase: dz });
    }

    // District-specific signature 3D props (strictly Navy/Cyan + pushable labeled skill blocks)
    if (d.id === 'about') {
      const skillLabels = ['Figma', 'React', 'Framer', 'Webflow', 'Adobe XD', 'Photoshop', 'Illustrator', 'HTML / CSS'];
      skillLabels.forEach((label, i) => {
        const ang = (i / skillLabels.length) * Math.PI * 2 + 0.3;
        const r = i % 2 === 0 ? 10.5 : 8.2;
        const bx = dx + Math.cos(ang) * r;
        const bz = dz + Math.sin(ang) * r;

        const tex = createSkillBlockTexture(label);
        const sideMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.35,
          metalness: 0.2,
          emissive: 0x0a2540,
          emissiveIntensity: 0.25
        });
        const cube = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.45, 1.45), sideMat);
        cube.position.set(bx, 0.725, bz);
        cube.rotation.y = ang * 0.4;
        cube.castShadow = true;
        cube.receiveShadow = true;
        scene.add(cube);

        skillBlocks.push({
          mesh: cube,
          x: bx,
          z: bz,
          homeX: bx,
          homeZ: bz,
          vx: 0,
          vz: 0,
          radius: 0.92,
          halfSize: 0.725,
          rotY: cube.rotation.y
        });
      });
    } else if (d.id === 'services') {
      [-7.5, 0, 7.5].forEach((px, idx) => {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.75, 1.0, 3.8 + idx * 0.6, 6),
          new THREE.MeshStandardMaterial({ color: 0x142544, emissive: 0x38bdf8, emissiveIntensity: 0.55, roughness: 0.3 })
        );
        col.position.set(px, 2.0, -7);
        col.castShadow = true;
        beaconGroup.add(col);
      });
    } else if (d.id === 'journey') {
      [0, 1, 2, 3].forEach((step) => {
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(2.6, 1.4 + step * 1.1, 2.6),
          new THREE.MeshStandardMaterial({ color: 0x11223d, emissive: 0x22d3ee, emissiveIntensity: 0.38 + step * 0.12 })
        );
        pillar.position.set(-7.5 + step * 5, (1.4 + step * 1.1) / 2, -6);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        beaconGroup.add(pillar);
      });
    } else if (d.id === 'contact') {
      const spire = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 8.5, 6),
        new THREE.MeshStandardMaterial({ color: 0x122240, emissive: 0x38bdf8, emissiveIntensity: 0.65 })
      );
      spire.position.set(0, 4.25, -6);
      spire.castShadow = true;
      beaconGroup.add(spire);
      const ringA = new THREE.Mesh(
        new THREE.TorusGeometry(3.4, 0.12, 8, 32),
        new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.35 })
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

  // Also place 4 featured pushable skill blocks near Home Plaza west edge so visitors immediately see & push them
  [
    [-11.5, -5.5, 'Figma'],
    [-9.8, -6.2, 'React'],
    [-10.6, -4.4, 'Framer'],
    [-12.2, -4.0, 'Webflow']
  ].forEach(([bx, bz, label], idx) => {
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 1.35, 1.35),
      new THREE.MeshStandardMaterial({
        map: createSkillBlockTexture(label),
        roughness: 0.35,
        metalness: 0.2,
        emissive: 0x0a2540,
        emissiveIntensity: 0.25
      })
    );
    cube.position.set(bx, 0.675, bz);
    cube.rotation.y = idx * 0.25;
    cube.castShadow = true;
    cube.receiveShadow = true;
    scene.add(cube);

    skillBlocks.push({
      mesh: cube,
      x: bx,
      z: bz,
      homeX: bx,
      homeZ: bz,
      vx: 0,
      vz: 0,
      radius: 0.85,
      halfSize: 0.675,
      rotY: cube.rotation.y
    });
  });

  // 5. Build 3D Project Pedestals with Lazy-Loaded Thumbnail Textures
  const showcaseProjects = PROJECTS_DATA.filter((p) => Array.isArray(p.pedestalPos));
  const lazyTextureQueue = [];

  const loadPedestalTexture = (item) => {
    if (item.loaded) return;
    item.loaded = true;
    textureLoader.load(
      item.thumbnail,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        item.mat.map = tex;
        item.mat.color.setHex(0xffffff);
        item.mat.needsUpdate = true;
      }
    );
  };

  showcaseProjects.forEach((proj, idx) => {
    const [px, pz] = proj.pedestalPos;
    const isCrowdFix = proj.id === 'crowdfix';
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);

    const scale = isCrowdFix ? 1.55 : 1.0;

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8 * scale, 2.2 * scale, 0.75, 16),
      deckTrimMat
    );
    base.position.y = 0.375;
    base.castShadow = true;
    base.receiveShadow = true;
    pGroup.add(base);

    // Pedestal ring in cyan (orange #FF5A1F on flagship CrowdFix only)
    const ringColor = isCrowdFix ? 0xff5a1f : 0x38bdf8;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2.5 * scale, 2.85 * scale, 28),
      new THREE.MeshBasicMaterial({ color: ringColor, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    pGroup.add(ring);

    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.32 * scale, 2.1 * scale, 0.32 * scale), deckTrimMat);
    stand.position.y = 1.4 * scale;
    pGroup.add(stand);

    const frameW = 4.6 * scale;
    const frameH = 3.0 * scale;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(frameW + 0.3, frameH + 0.3, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x0b162d, roughness: 0.3, metalness: 0.65 })
    );
    frame.position.set(0, 2.95 * scale, 0);
    frame.rotation.x = -0.14;
    frame.castShadow = true;
    frame.userData = { interactType: 'project', id: proj.id };
    clickableMeshes.push(frame);
    pGroup.add(frame);

    const placeholderTex = createSignTexture(proj.title, 'Preview Loading', '#38BDF8', 512, 320);
    const screenMat = new THREE.MeshBasicMaterial({ map: placeholderTex, color: 0xffffff });
    const entry = { x: px, z: pz, thumbnail: proj.thumbnail, mat: screenMat, loaded: false };
    lazyTextureQueue.push(entry);

    // Only eager-load flagship CrowdFix after scene geometry completes; all other pedestals lazy-load near Selected Work
    if (isCrowdFix) {
      setTimeout(() => loadPedestalTexture(entry), 120);
    } else {
      setTimeout(() => loadPedestalTexture(entry), 1400 + idx * 350);
    }

    const screen = new THREE.Mesh(new THREE.PlaneGeometry(frameW, frameH), screenMat);
    screen.position.set(0, 2.95 * scale, 0.13);
    screen.rotation.x = -0.14;
    screen.userData = { interactType: 'project', id: proj.id };
    clickableMeshes.push(screen);
    pGroup.add(screen);

    // Floating Nameplate above screen (navy/cyan + #FF5A1F accent)
    const plateTex = createSignTexture(proj.title, proj.subtitle, '#FF5A1F', 560, 165);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4 * scale, 1.3 * scale),
      new THREE.MeshBasicMaterial({ map: plateTex, side: THREE.DoubleSide })
    );
    plate.position.set(0, 5.25 * scale, 0);
    plate.userData = { interactType: 'project', id: proj.id };
    clickableMeshes.push(plate);
    pGroup.add(plate);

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

  // Enlarged All 18 Projects Archive Portal at [0, -78] with accent underline glow
  const portalGroup = new THREE.Group();
  portalGroup.position.set(0, 0, -78);
  const portalTex = createSignTexture('ALL 18 PROJECTS', 'UX · Dashboards · Web Concepts', '#FF5A1F', 768, 240);
  const portalSign = new THREE.Mesh(
    new THREE.PlaneGeometry(10.6, 3.3),
    new THREE.MeshBasicMaterial({ map: portalTex, side: THREE.DoubleSide })
  );
  portalSign.position.set(0, 5.6, 0);
  portalSign.userData = { interactType: 'district', id: 'projects' };
  clickableMeshes.push(portalSign);
  portalGroup.add(portalSign);

  const portalUnderline = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 0.34), orangeGlowBarMat);
  portalUnderline.position.set(0, 3.72, 0);
  portalGroup.add(portalUnderline);

  const archTorus = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.24, 10, 32, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 1.25 })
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

  // 6. Tactile Bumper Cones (#FF5A1F) & Glowing Cyan Spheres
  const propCoords = [
    [-6, -3], [6, -3], [-10, 6], [10, 6],
    [-40, -14], [-54, -20], [40, -14], [54, -20],
    [-6, -54], [6, -54], [-8, -72], [8, -72],
    [38, 28], [46, 38], [-38, 28], [-46, 38]
  ];
  const coneMat = new THREE.MeshStandardMaterial({
    color: 0xff5a1f,
    emissive: 0xff5a1f,
    emissiveIntensity: 0.75,
    roughness: 0.32
  });
  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.15,
    roughness: 0.22
  });
  propCoords.forEach(([px, pz], idx) => {
    const isOrb = idx % 2 === 0;
    const mesh = isOrb
      ? new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), sphereMat)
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

  // Helper: Clamp entity onto nearest valid island, promenade, or sky-bridge
  const drivableBounds = {
    clampPoint(x, z) {
      let bestDist = Infinity;
      let bestX = x;
      let bestZ = z;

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

  if (onLoadProgress) onLoadProgress(1, 1);

  return {
    interactables,
    clickableMeshes,
    drivableBounds,
    resetProps() {
      for (const b of skillBlocks) {
        b.x = b.homeX;
        b.z = b.homeZ;
        b.vx = 0;
        b.vz = 0;
        b.mesh.position.set(b.homeX, b.halfSize, b.homeZ);
        b.mesh.rotation.set(0, b.rotY, 0);
      }
    },
    update(dt, elapsed, hoverPos) {
      // Lazy-load any remaining showcase textures immediately when entering Selected Work zone
      if (hoverPos.z < -20) {
        for (const item of lazyTextureQueue) {
          if (!item.loaded) loadPedestalTexture(item);
        }
      }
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

      // Pushable Labeled Skill Blocks Physics (hovercraft + block-to-block + island clamping)
      for (let i = 0; i < skillBlocks.length; i++) {
        const b = skillBlocks[i];
        const dx = b.x - hoverPos.x;
        const dz = b.z - hoverPos.z;
        const dist = Math.hypot(dx, dz);
        const hitDist = 1.9 + b.radius;

        if (dist < hitDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = hitDist - dist;
          b.x += nx * overlap * 0.55;
          b.z += nz * overlap * 0.55;
          b.vx += nx * (9.5 + overlap * 16);
          b.vz += nz * (9.5 + overlap * 16);
          audio.playBump();
        }
      }

      // Block-to-block impulse & separation
      for (let i = 0; i < skillBlocks.length; i++) {
        for (let j = i + 1; j < skillBlocks.length; j++) {
          const a = skillBlocks[i];
          const b = skillBlocks[j];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const dist = Math.hypot(dx, dz);
          const minD = a.radius + b.radius;
          if (dist < minD && dist > 0.001) {
            const nx = dx / dist;
            const nz = dz / dist;
            const sep = (minD - dist) * 0.5;
            a.x -= nx * sep;
            a.z -= nz * sep;
            b.x += nx * sep;
            b.z += nz * sep;
            const relVx = a.vx - b.vx;
            const relVz = a.vz - b.vz;
            const vn = relVx * nx + relVz * nz;
            if (vn > 0) {
              a.vx -= nx * vn * 0.6;
              a.vz -= nz * vn * 0.6;
              b.vx += nx * vn * 0.6;
              b.vz += nz * vn * 0.6;
            }
          }
        }
      }

      // Integrate skill block motion, sliding friction & edge bounce
      for (let i = 0; i < skillBlocks.length; i++) {
        const b = skillBlocks[i];
        b.x += b.vx * dt;
        b.z += b.vz * dt;
        const friction = Math.pow(0.05, dt);
        b.vx *= friction;
        b.vz *= friction;

        const clamped = drivableBounds.clampPoint(b.x, b.z);
        if (clamped.clamped) {
          b.x = clamped.x;
          b.z = clamped.z;
          b.vx *= -0.45;
          b.vz *= -0.45;
        }

        const spd = Math.hypot(b.vx, b.vz);
        b.rotY += (b.vx - b.vz) * 0.06 * dt;
        b.mesh.position.set(b.x, b.halfSize, b.z);
        b.mesh.rotation.y = b.rotY;
        b.mesh.rotation.z = THREE.MathUtils.clamp(-b.vx * 0.045, -0.35, 0.35);
        b.mesh.rotation.x = THREE.MathUtils.clamp(b.vz * 0.045, -0.35, 0.35);
        if (spd < 0.08) {
          b.vx = 0;
          b.vz = 0;
        }
      }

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
