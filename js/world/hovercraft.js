/* ==========================================================================
   Sharon Derik 3D — Off-White Hovercraft, Glass Canopy & Thruster Trail
   ========================================================================== */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export class Hovercraft {
  constructor(scene, particles, audio) {
    this.scene = scene;
    this.particles = particles;
    this.audio = audio;

    this.group = new THREE.Group();
    this.visual = new THREE.Group();
    this.group.add(this.visual);

    // Physics state
    this.position = new THREE.Vector3(0, 0, 10);
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.yaw = 0; // 0 faces -Z
    this.angularVel = 0;
    this.hoverY = 0;
    this.verticalVel = 0;
    this.grounded = true;
    this.boostTimer = 0;

    // Autopilot waypoint queue when user clicks HUD section button
    this.autopilotQueue = [];

    this.leftPod = null;
    this.rightPod = null;
    this.leftPlume = null;
    this.rightPlume = null;
    this.repulsorRings = [];
    this.shadowMesh = null;

    // World-space twin thruster ribbon trails (pre-allocated for zero GC overhead)
    this.trailLength = 22;
    this.leftTrailPts = [];
    this.rightTrailPts = [];
    this.leftTrailLine = null;
    this.rightTrailLine = null;

    this.buildMesh();
    this.buildTrails();
    this.group.position.copy(this.position);
    scene.add(this.group);
  }

  buildMesh() {
    const offWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xf3f0e8,
      roughness: 0.26,
      metalness: 0.16
    });
    const navyTrimMat = new THREE.MeshStandardMaterial({
      color: 0x0f1f3d,
      roughness: 0.38,
      metalness: 0.55
    });
    const glassCanopyMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.16,
      roughness: 0.06,
      metalness: 0.08,
      transparent: true,
      opacity: 0.44,
      clearcoat: 1.0,
      depthWrite: false
    });
    const orangeAccentMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      emissive: 0xff5a1f,
      emissiveIntensity: 1.05,
      roughness: 0.28
    });
    const cyanGlowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92
    });

    // Main sculpted off-white lower chassis with subtle navy belly skirt
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 3.15), navyTrimMat);
    skirt.position.y = 0.36;
    skirt.castShadow = true;
    this.visual.add(skirt);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, 3.25), offWhiteMat);
    hull.position.y = 0.58;
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.visual.add(hull);

    // Aerodynamic off-white upper deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.24, 2.55), offWhiteMat);
    deck.position.set(0, 0.84, 0.05);
    deck.castShadow = true;
    deck.receiveShadow = true;
    this.visual.add(deck);

    // Tapered front off-white nose fairing
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 4), offWhiteMat);
    nose.rotation.x = -Math.PI / 2;
    nose.rotation.z = Math.PI / 4;
    nose.scale.set(1.12, 0.52, 1.0);
    nose.position.set(0, 0.65, -2.05);
    nose.castShadow = true;
    this.visual.add(nose);

    // Sleek small clear glass cockpit canopy (replaces the old dark dome)
    const cockpitRim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 1.15), navyTrimMat);
    cockpitRim.position.set(0, 0.96, -0.2);
    this.visual.add(cockpitRim);

    const canopyGeo = new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const canopy = new THREE.Mesh(canopyGeo, glassCanopyMat);
    canopy.scale.set(0.78, 0.58, 1.32);
    canopy.position.set(0, 0.96, -0.2);
    this.visual.add(canopy);

    // Orange #FF5A1F racing stripe accents (spine, dual hood pinstripes & rear diffuser bar)
    const centerStripe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 1.65), orangeAccentMat);
    centerStripe.position.set(0, 0.97, 0.98);
    this.visual.add(centerStripe);

    const noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.05), orangeAccentMat);
    noseStripe.position.set(0, 0.88, -1.35);
    noseStripe.rotation.x = 0.18;
    this.visual.add(noseStripe);

    [-0.56, 0.56].forEach((sx) => {
      const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 2.35), orangeAccentMat);
      sideStripe.position.set(sx, 0.95, 0.08);
      this.visual.add(sideStripe);
    });

    // Twin front LED headlamps (bright cyan)
    const headLightGeo = new THREE.BoxGeometry(0.28, 0.08, 0.12);
    const hlLeft = new THREE.Mesh(headLightGeo, cyanGlowMat);
    hlLeft.position.set(-0.56, 0.66, -1.62);
    const hlRight = hlLeft.clone();
    hlRight.position.x = 0.56;
    this.visual.add(hlLeft, hlRight);

    // Twin articulated off-white side vector-thruster nacelles with orange accent stripes & thruster cones
    const plumeGeo = new THREE.ConeGeometry(0.22, 1.45, 12);
    plumeGeo.translate(0, -0.725, 0);
    plumeGeo.rotateX(-Math.PI / 2);

    const createPod = (side) => {
      const podGroup = new THREE.Group();
      podGroup.position.set(side * 1.24, 0.58, 0.55);

      const wingStrut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.72), navyTrimMat);
      wingStrut.position.set(-side * 0.25, 0.04, 0);
      podGroup.add(wingStrut);

      const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.65, 16), offWhiteMat);
      podBody.rotation.x = Math.PI / 2;
      podBody.castShadow = true;
      podGroup.add(podBody);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.32, 14), navyTrimMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.z = 0.88;
      podGroup.add(nozzle);

      const core = new THREE.Mesh(
        new THREE.CircleGeometry(0.21, 14),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      core.position.z = 1.05;
      podGroup.add(core);

      const plume = new THREE.Mesh(
        plumeGeo,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      plume.position.z = 1.04;
      podGroup.add(plume);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 1.2), orangeAccentMat);
      trim.position.set(side * 0.33, 0.04, 0);
      podGroup.add(trim);

      return { podGroup, plume };
    };

    const leftRes = createPod(-1);
    const rightRes = createPod(1);
    this.leftPod = leftRes.podGroup;
    this.rightPod = rightRes.podGroup;
    this.leftPlume = leftRes.plume;
    this.rightPlume = rightRes.plume;
    this.visual.add(this.leftPod, this.rightPod);

    // 4 Hover repulsor rings under hull
    const ringGeo = new THREE.RingGeometry(0.22, 0.34, 18);
    const offsets = [
      [-0.65, -0.95],
      [0.65, -0.95],
      [-0.75, 0.95],
      [0.75, 0.95]
    ];
    offsets.forEach(([ox, oz]) => {
      const r = new THREE.Mesh(ringGeo, cyanGlowMat.clone());
      r.rotation.x = -Math.PI / 2;
      r.position.set(ox, 0.28, oz);
      this.visual.add(r);
      this.repulsorRings.push(r);
    });

    // Soft ground contact shadow
    const shadowGeo = new THREE.CircleGeometry(1.75, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x020612,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.04;
    this.group.add(this.shadowMesh);

    // Soft local underglow light attached to hovercraft
    const glowLight = new THREE.PointLight(0x38bdf8, 2.0, 12, 2);
    glowLight.position.set(0, 0.6, 1.3);
    this.visual.add(glowLight);
  }

  buildTrails() {
    for (let i = 0; i < this.trailLength; i++) {
      this.leftTrailPts.push(new THREE.Vector3(this.position.x - 1.24, 0.58, this.position.z + 1.6));
      this.rightTrailPts.push(new THREE.Vector3(this.position.x + 1.24, 0.58, this.position.z + 1.6));
    }

    const createTrailLine = (pts) => {
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      this.scene.add(line);
      return line;
    };

    this.leftTrailLine = createTrailLine(this.leftTrailPts);
    this.rightTrailLine = createTrailLine(this.rightTrailPts);
  }

  updateTrails(dirX, dirZ, speedRatio) {
    const sideX = Math.cos(this.yaw) * 1.24;
    const sideZ = -Math.sin(this.yaw) * 1.24;
    const baseRearX = this.position.x - dirX * 1.62;
    const baseRearZ = this.position.z - dirZ * 1.62;
    const y = this.hoverY + 0.58;

    for (let i = this.trailLength - 1; i > 0; i--) {
      this.leftTrailPts[i].copy(this.leftTrailPts[i - 1]);
      this.rightTrailPts[i].copy(this.rightTrailPts[i - 1]);
    }
    this.leftTrailPts[0].set(baseRearX - sideX, y, baseRearZ - sideZ);
    this.rightTrailPts[0].set(baseRearX + sideX, y, baseRearZ + sideZ);

    const syncLine = (line, pts) => {
      const attr = line.geometry.attributes.position;
      for (let i = 0; i < this.trailLength; i++) {
        attr.setXYZ(i, pts[i].x, pts[i].y, pts[i].z);
      }
      attr.needsUpdate = true;
      line.material.opacity = 0.15 + speedRatio * 0.72;
    };

    syncLine(this.leftTrailLine, this.leftTrailPts);
    syncLine(this.rightTrailLine, this.rightTrailPts);

    const plumeScaleZ = 0.35 + speedRatio * 1.55 + (this.boostTimer > 0 ? 0.9 : 0);
    const plumeOpacity = 0.25 + speedRatio * 0.65;
    if (this.leftPlume && this.rightPlume) {
      this.leftPlume.scale.set(1, 1, plumeScaleZ);
      this.rightPlume.scale.set(1, 1, plumeScaleZ);
      this.leftPlume.material.opacity = plumeOpacity;
      this.rightPlume.material.opacity = plumeOpacity;
      const boostHex = this.boostTimer > 0 ? 0xff5a1f : 0x38bdf8;
      this.leftPlume.material.color.setHex(boostHex);
      this.rightPlume.material.color.setHex(boostHex);
    }
  }

  jump() {
    if (this.grounded) {
      this.verticalVel = 8.4;
      this.grounded = false;
      this.boostTimer = 0.45;
      this.particles.emitBurst(this.position.x, this.position.y + 0.35, this.position.z, 20);
      this.audio.playJump();
    }
  }

  setAutopilotPath(points) {
    this.autopilotQueue = points.map(([x, z]) => new THREE.Vector2(x, z));
  }

  reset() {
    this.position.set(0, 0, 10);
    this.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.angularVel = 0;
    this.hoverY = 0;
    this.verticalVel = 0;
    this.grounded = true;
    this.autopilotQueue = [];
    for (let i = 0; i < this.trailLength; i++) {
      this.leftTrailPts[i].set(this.position.x - 1.24, 0.58, this.position.z + 1.62);
      this.rightTrailPts[i].set(this.position.x + 1.24, 0.58, this.position.z + 1.62);
    }
  }

  update(dt, elapsed, input, drivableBounds) {
    let forwardInput = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    let turnInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    if (Math.abs(input.joyY) > 0.05 || Math.abs(input.joyX) > 0.05) {
      forwardInput = -input.joyY;
      turnInput = -input.joyX;
    }

    if (Math.abs(forwardInput) > 0.1 || Math.abs(turnInput) > 0.1) {
      this.autopilotQueue = [];
    }

    if (this.autopilotQueue.length > 0) {
      const target = this.autopilotQueue[0];
      const dx = target.x - this.position.x;
      const dz = target.y - this.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 2.6) {
        this.autopilotQueue.shift();
      } else {
        const desiredYaw = Math.atan2(-dx, -dz);
        let diff = desiredYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        turnInput = THREE.MathUtils.clamp(diff * 2.5, -1, 1);
        forwardInput = Math.abs(diff) > 0.9 ? 0.25 : (dist > 6 ? 1.0 : 0.72);
      }
    }

    if (this.boostTimer > 0) this.boostTimer -= dt;

    // Turning physics
    const turnSpeed = 2.65;
    this.angularVel += (turnInput * turnSpeed - this.angularVel) * Math.min(1, dt * 8.5);
    this.yaw += this.angularVel * dt;

    // Forward thrust
    const maxAccel = this.boostTimer > 0 ? 44 : 30;
    const dirX = -Math.sin(this.yaw);
    const dirZ = -Math.cos(this.yaw);

    this.velocity.x += dirX * forwardInput * maxAccel * dt;
    this.velocity.z += dirZ * forwardInput * maxAccel * dt;

    const damping = Math.pow(0.08, dt);
    this.velocity.x *= damping;
    this.velocity.z *= damping;

    const nextX = this.position.x + this.velocity.x * dt;
    const nextZ = this.position.z + this.velocity.z * dt;

    const clamped = drivableBounds.clampPoint(nextX, nextZ);
    if (clamped.clamped) {
      this.velocity.x *= 0.35;
      this.velocity.z *= 0.35;
    }
    this.position.x = clamped.x;
    this.position.z = clamped.z;

    // Jump & gravity
    if (!this.grounded) {
      this.verticalVel -= 21 * dt;
      this.hoverY += this.verticalVel * dt;
      if (this.hoverY <= 0) {
        this.hoverY = 0;
        this.verticalVel = 0;
        this.grounded = true;
      }
    }

    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    const speedRatio = Math.min(1, speed / 22);
    this.audio.updateEngine(speedRatio);

    // Rear thruster particles + glowing thruster trails
    if (speed > 1.2 || this.boostTimer > 0) {
      const rearX = this.position.x - dirX * 1.65;
      const rearZ = this.position.z - dirZ * 1.65;
      const sideX = Math.cos(this.yaw) * 1.2;
      const sideZ = -Math.sin(this.yaw) * 1.2;
      this.particles.emit(rearX + sideX, this.hoverY + 0.56, rearZ + sideZ, -this.velocity.x * 0.25, 0.15, -this.velocity.z * 0.25);
      this.particles.emit(rearX - sideX, this.hoverY + 0.56, rearZ - sideZ, -this.velocity.x * 0.25, 0.15, -this.velocity.z * 0.25);
    }
    this.updateTrails(dirX, dirZ, speedRatio);

    // Apply transforms & expressive tilt/bobbing
    const bob = Math.sin(elapsed * 3.4) * 0.09;
    this.group.position.set(this.position.x, 0, this.position.z);
    this.visual.position.y = this.hoverY + bob;
    this.visual.rotation.y = this.yaw;

    const targetRoll = THREE.MathUtils.clamp(this.angularVel * 0.14, -0.26, 0.26);
    const targetPitch = THREE.MathUtils.clamp(-forwardInput * 0.09, -0.14, 0.14);
    this.visual.rotation.z += (targetRoll - this.visual.rotation.z) * Math.min(1, dt * 8);
    this.visual.rotation.x += (targetPitch - this.visual.rotation.x) * Math.min(1, dt * 8);

    if (this.leftPod && this.rightPod) {
      const podTilt = forwardInput * 0.22;
      this.leftPod.rotation.x = podTilt + this.angularVel * 0.12;
      this.rightPod.rotation.x = podTilt - this.angularVel * 0.12;
    }

    const shadowScale = Math.max(0.55, 1 - this.hoverY * 0.12);
    if (this.shadowMesh) {
      this.shadowMesh.scale.setScalar(shadowScale);
      this.shadowMesh.material.opacity = Math.max(0.15, 0.42 - this.hoverY * 0.08);
    }
    this.repulsorRings.forEach((ring, i) => {
      const pulse = 0.85 + Math.sin(elapsed * 7 + i) * 0.15;
      ring.scale.setScalar(pulse);
    });

    return { speed, speedRatio };
  }
}
