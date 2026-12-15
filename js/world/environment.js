/* ==========================================================================
   Sharon Derik 3D — Deep Navy Sky Dome, Cyan Horizon, Fog & Rim Lighting
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function buildEnvironment(scene, isMobile = false) {
  // Atmospheric distance fog in deep navy so distant islands remain visible with depth
  scene.fog = new THREE.FogExp2(0x0b1730, 0.0029);

  // Deep Navy Gradient Sky Dome with Soft Cyan Horizon Glow
  const skyGeo = new THREE.SphereGeometry(340, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x050914) },
      midColor: { value: new THREE.Color(0x0b1630) },
      horizonColor: { value: new THREE.Color(0x0f2544) },
      glowColor: { value: new THREE.Color(0x38bdf8) }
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
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.08, 0.28, h));
        col = mix(col, topColor, smoothstep(0.24, 0.85, h));
        float horizonBand = exp(-abs(h - 0.02) * 14.0) * 0.24;
        col += glowColor * horizonBand;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // Brighter Key + Soft Fill + Dual Cyan Rim Lighting
  const hemiLight = new THREE.HemisphereLight(0x9ad8ff, 0x0c1b36, 1.35);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4e8, 2.65);
  sunLight.position.set(55, 82, 46);
  sunLight.castShadow = true;
  const shadowSize = isMobile ? 512 : 2048;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  const d = 105;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.radius = isMobile ? 2 : 3.2;
  scene.add(sunLight);

  // Dual rim lights to separate floating islands & distant silhouettes from the navy sky
  const rimLightBackLeft = new THREE.DirectionalLight(0x38bdf8, 1.25);
  rimLightBackLeft.position.set(-68, 34, -85);
  scene.add(rimLightBackLeft);

  const rimLightBackRight = new THREE.DirectionalLight(0x22d3ee, 0.95);
  rimLightBackRight.position.set(74, 28, -68);
  scene.add(rimLightBackRight);

  // Distant Stylized Floating Mountain Islands (Navy & Cyan only)
  const mountainMat = new THREE.MeshStandardMaterial({
    color: 0x152544,
    roughness: 0.78,
    metalness: 0.18,
    flatShading: true
  });
  const underCapMat = new THREE.MeshStandardMaterial({
    color: 0x0b152b,
    roughness: 0.92,
    metalness: 0.1,
    flatShading: true
  });
  const accentBeaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.35,
    roughness: 0.25
  });

  const animFloaters = [];
  const count = isMobile ? 12 : 22;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
    const dist = 122 + (i % 4) * 22;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist - 18;
    const radius = 10 + (i % 5) * 4.5;
    const height = 14 + (i % 4) * 9;

    const mGroup = new THREE.Group();
    mGroup.position.set(x, -6 + (i % 5) * 4, z);

    const peak = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 6), mountainMat);
    peak.position.y = height * 0.5;
    mGroup.add(peak);

    const base = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.92, height * 0.75, 6), underCapMat);
    base.rotation.x = Math.PI;
    base.position.y = -height * 0.36;
    mGroup.add(base);

    if (i % 2 === 0) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.68, 0.2, 6, 18),
        accentBeaconMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = height * 0.16;
      mGroup.add(ring);
    }

    scene.add(mGroup);
    animFloaters.push({ mesh: mGroup, baseY: mGroup.position.y, phase: i * 0.7 });
  }

  // Soft stylized cyan-navy mist rings below the archipelago
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0x163156,
    transparent: true,
    opacity: 0.24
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
