/* ==========================================================================
   Sharon Derik 3D — Thruster Exhaust & Atmospheric Particle Engine
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export class ParticleEngine {
  constructor(scene, isMobile = false) {
    this.scene = scene;
    this.maxExhaust = isMobile ? 90 : 180;
    this.exhaustIdx = 0;

    // Thruster exhaust pool
    this.positions = new Float32Array(this.maxExhaust * 3);
    this.velocities = new Float32Array(this.maxExhaust * 3);
    this.lifetimes = new Float32Array(this.maxExhaust);

    for (let i = 0; i < this.maxExhaust; i++) {
      this.positions[i * 3 + 1] = -999;
      this.lifetimes[i] = 0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: isMobile ? 0.26 : 0.32,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.exhaustPoints = new THREE.Points(geo, mat);
    this.exhaustPoints.frustumCulled = false;
    scene.add(this.exhaustPoints);

    // Ambient floating twilight motes
    const moteCount = isMobile ? 140 : 320;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 190;
      motePos[i * 3 + 1] = Math.random() * 24 - 4;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 210 - 15;
    }

    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.22,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    this.motes = new THREE.Points(moteGeo, moteMat);
    scene.add(this.motes);
  }

  emit(x, y, z, vx, vy, vz) {
    const i = this.exhaustIdx;
    this.exhaustIdx = (this.exhaustIdx + 1) % this.maxExhaust;

    this.positions[i * 3] = x + (Math.random() - 0.5) * 0.22;
    this.positions[i * 3 + 1] = y + (Math.random() - 0.5) * 0.12;
    this.positions[i * 3 + 2] = z + (Math.random() - 0.5) * 0.22;

    this.velocities[i * 3] = vx + (Math.random() - 0.5) * 1.4;
    this.velocities[i * 3 + 1] = vy + Math.random() * 0.9;
    this.velocities[i * 3 + 2] = vz + (Math.random() - 0.5) * 1.4;

    this.lifetimes[i] = 0.45 + Math.random() * 0.3;
  }

  emitBurst(x, y, z, count = 18) {
    for (let k = 0; k < count; k++) {
      const ang = (k / count) * Math.PI * 2;
      this.emit(
        x + Math.cos(ang) * 0.8,
        y,
        z + Math.sin(ang) * 0.8,
        Math.cos(ang) * 3.8,
        1.8,
        Math.sin(ang) * 3.8
      );
    }
  }

  update(dt, elapsed) {
    for (let i = 0; i < this.maxExhaust; i++) {
      if (this.lifetimes[i] > 0) {
        this.lifetimes[i] -= dt;
        this.positions[i * 3] += this.velocities[i * 3] * dt;
        this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
        this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
        this.velocities[i * 3] *= 0.94;
        this.velocities[i * 3 + 2] *= 0.94;
        if (this.lifetimes[i] <= 0) {
          this.positions[i * 3 + 1] = -999;
        }
      }
    }
    this.exhaustPoints.geometry.attributes.position.needsUpdate = true;

    // Gentle orbital drift for sky motes
    this.motes.rotation.y = elapsed * 0.008;
    this.motes.position.y = Math.sin(elapsed * 0.35) * 0.6;
  }
}
