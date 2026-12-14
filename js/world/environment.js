/* ==========================================================================
   Sharon Derik 3D — Twilight Sky Dome, Mountains, Lighting & Distant Islands
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function buildEnvironment(scene, isMobile = false) {
  // Atmospheric fog matching twilight horizon
  scene.fog = new THREE.FogExp2(0x0d1324, 0.0046);

  // Gradient Sky Dome Shader
  const skyGeo = new THREE.SphereGeometry(320, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x060913) },
      midColor: { value: new THREE.Color(0x111a33) },
      horizonColor: { value: new THREE.Color(0x2a1f32) },
      glowColor: { value: new THREE.Color(0xfc3910) }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 glowColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.08, 0.25, h));
        col = mix(col, topColor, smoothstep(0.22, 0.8, h));
        float sunBand = exp(-abs(h - 0.03) * 16.0) * 0.22;
        col += glowColor * sunBand;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Cinematic 3-Point Lighting
  const hemiLight = new THREE.HemisphereLight(0x88b4ff, 0x1b1628, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffead6, 1.9);
  sunLight.position.set(55, 78, 42);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 1024 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  const d = 105;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
  rimLight.position.set(-60, 35, -75);
  scene.add(rimLight);

  // Distant Stylized Floating Mountain Peaks & Background Monoliths
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x11172a,
    roughness: 0.9,
    metalness: 0.1,
    flatShading: true
  });
  const underCapMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f1c,
    roughness: 0.95,
    flatShading: true
  });
  const accentBeaconMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const animFloaters = [];
  const count = isMobile ? 14 : 24;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
    const dist = 128 + (i % 4) * 26;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist - 18;
    const radius = 10 + (i % 5) * 4.5;
    const height = 14 + (i % 4) * 9;

    const mGroup = new THREE.Group();
    mGroup.position.set(x, -8 + (i % 5) * 4, z);

    const peak = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), mountainMat);
    peak.position.y = height * 0.5;
    mGroup.add(peak);

    const base = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.92, height * 0.75, 6), underCapMat);
    base.rotation.x = Math.PI;
    base.position.y = -height * 0.36;
    mGroup.add(base);

    if (i % 3 === 0) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.65, 0.18, 6, 18),
        accentBeaconMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = height * 0.15;
      mGroup.add(ring);
    }

    scene.add(mGroup);
    animFloaters.push({ mesh: mGroup, baseY: mGroup.position.y, phase: i * 0.7 });
  }

  // Soft stylized floating cloud/mist rings below the archipelago
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0x1c2745,
    transparent: true,
    opacity: 0.25
  });
  for (let c = 0; c < (isMobile ? 8 : 16); c++) {
    const cloud = new THREE.Mesh(new THREE.CylinderGeometry(14 + (c % 4) * 6, 10, 0.8, 12), cloudMat);
    const a = (c / 16) * Math.PI * 2;
    cloud.position.set(Math.cos(a) * (75 + (c % 3) * 25), -14 - (c % 4) * 3, Math.sin(a) * (85 + (c % 3) * 20) - 18);
    scene.add(cloud);
    animFloaters.push({ mesh: cloud, baseY: cloud.position.y, phase: c * 1.1 });
  }

  return {
    update(elapsed) {
      animFloaters.forEach((f) => {
        f.mesh.position.y = f.baseY + Math.sin(elapsed * 0.45 + f.phase) * 0.85;
      });
    }
  };
}
