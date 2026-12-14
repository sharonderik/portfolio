/* ==========================================================================
   Sharon Derik 3D — Custom Futuristic Hovercraft Vehicle & Physics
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
    this.repulsorRings = [];
    this.shadowMesh = null;

    this.buildMesh();
    this.group.position.copy(this.position);
    scene.add(this.group);
  }

  buildMesh() {
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x161c2c,
      roughness: 0.35,
      metalness: 0.72
    });
    const ceramicMat = new THREE.MeshStandardMaterial({
      color: 0xefede7,
      roughness: 0.28,
      metalness: 0.25
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f1a2e,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.35,
      clearcoat: 1.0
    });
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xfc3910,
      emissive: 0xfc3910,
      emissiveIntensity: 0.8,
      roughness: 0.3
    });
    const cyanGlowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9
    });

    // Main sculpted fuselage
    const hullGeo = new THREE.BoxGeometry(1.75, 0.44, 3.25);
    const hull = new THREE.Mesh(hullGeo, obsidianMat);
    hull.position.y = 0.55;
    hull.castShadow = true;
    this.visual.add(hull);

    // Aerodynamic pearl ceramic upper deck
    const deckGeo = new THREE.BoxGeometry(1.36, 0.26, 2.55);
    const deck = new THREE.Mesh(deckGeo, ceramicMat);
    deck.position.set(0, 0.82, 0.05);
    deck.castShadow = true;
    this.visual.add(deck);

    // Tapered front nose fairing
    const noseGeo = new THREE.ConeGeometry(0.92, 1.35, 4);
    const nose = new THREE.Mesh(noseGeo, ceramicMat);
    nose.rotation.x = -Math.PI / 2;
    nose.rotation.z = Math.PI / 4;
    nose.scale.set(1.15, 0.55, 1.0);
    nose.position.set(0, 0.65, -2.05);
    nose.castShadow = true;
    this.visual.add(nose);

    // Smoked glass cockpit canopy
    const canopyGeo = new THREE.SphereGeometry(0.68, 20, 14);
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    canopy.scale.set(0.88, 0.52, 1.55);
    canopy.position.set(0, 1.02, -0.15);
    canopy.castShadow = true;
    this.visual.add(canopy);

    // Signature vermilion racing spine & nose trim
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 1.25), sparkMat);
    spine.position.set(0, 0.98, 0.95);
    this.visual.add(spine);

    // Twin front LED headlamps
    const headLightGeo = new THREE.BoxGeometry(0.28, 0.08, 0.12);
    const hlLeft = new THREE.Mesh(headLightGeo, cyanGlowMat);
    hlLeft.position.set(-0.56, 0.66, -1.62);
    const hlRight = hlLeft.clone();
    hlRight.position.x = 0.56;
    this.visual.add(hlLeft, hlRight);

    // Twin articulated side vector-thruster nacelles
    const createPod = (side) => {
      const podGroup = new THREE.Group();
      podGroup.position.set(side * 1.24, 0.58, 0.55);

      const wingStrut = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.72), obsidianMat);
      wingStrut.position.set(-side * 0.25, 0.04, 0);
      podGroup.add(wingStrut);

      const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 1.65, 14), ceramicMat);
      podBody.rotation.x = Math.PI / 2;
      podBody.castShadow = true;
      podGroup.add(podBody);

      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.32, 14), obsidianMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.z = 0.88;
      podGroup.add(nozzle);

      const core = new THREE.Mesh(new THREE.CircleGeometry(0.21, 14), cyanGlowMat);
      core.position.z = 1.05;
      podGroup.add(core);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 1.15), sparkMat);
      trim.position.set(side * 0.33, 0.05, 0);
      podGroup.add(trim);

      return podGroup;
    };

    this.leftPod = createPod(-1);
    this.rightPod = createPod(1);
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
      r.position.set(ox, 0.3, oz);
      this.visual.add(r);
      this.repulsorRings.push(r);
    });

    // Soft ground contact shadow + cyan underglow disc
    const shadowGeo = new THREE.CircleGeometry(1.7, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x02040a,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    this.shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.shadowMesh.rotation.x = -Math.PI / 2;
    this.shadowMesh.position.y = 0.04;
    this.group.add(this.shadowMesh);

    // Soft local light attached to hovercraft
    const glowLight = new THREE.PointLight(0x38bdf8, 1.8, 11, 2);
    glowLight.position.set(0, 0.6, 1.2);
    this.visual.add(glowLight);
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
  }

  update(dt, elapsed, input, drivableBounds) {
    // Input vector
    let forwardInput = (input.forward ? 1 : 0) - (input.backward ? 1 : 0);
    let turnInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    // Override with joystick if active
    if (Math.abs(input.joyY) > 0.05 || Math.abs(input.joyX) > 0.05) {
      forwardInput = -input.joyY;
      turnInput = -input.joyX;
    }

    // Cancel autopilot if user manually steers
    if (Math.abs(forwardInput) > 0.1 || Math.abs(turnInput) > 0.1) {
      this.autopilotQueue = [];
    }

    // Autopilot steering along queued bridge waypoints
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

    // Lateral damping (subtle hover drift feel)
    const damping = Math.pow(0.08, dt);
    this.velocity.x *= damping;
    this.velocity.z *= damping;

    // Integrate position
    const nextX = this.position.x + this.velocity.x * dt;
    const nextZ = this.position.z + this.velocity.z * dt;

    // Clamp cleanly to drivable islands & sky-bridges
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

    // Emit rear thruster particles
    if (speed > 1.2 || this.boostTimer > 0) {
      const rearX = this.position.x - dirX * 1.65;
      const rearZ = this.position.z - dirZ * 1.65;
      const sideX = Math.cos(this.yaw) * 1.2;
      const sideZ = -Math.sin(this.yaw) * 1.2;
      this.particles.emit(rearX + sideX, this.hoverY + 0.56, rearZ + sideZ, -this.velocity.x * 0.25, 0.15, -this.velocity.z * 0.25);
      this.particles.emit(rearX - sideX, this.hoverY + 0.56, rearZ - sideZ, -this.velocity.x * 0.25, 0.15, -this.velocity.z * 0.25);
    }

    // Apply transforms & expressive tilt/bobbing
    const bob = Math.sin(elapsed * 3.4) * 0.09;
    this.group.position.set(this.position.x, 0, this.position.z);
    this.visual.position.y = this.hoverY + bob;
    this.visual.rotation.y = this.yaw;

    // Bank into turns & pitch on acceleration
    const targetRoll = THREE.MathUtils.clamp(this.angularVel * 0.14, -0.26, 0.26);
    const targetPitch = THREE.MathUtils.clamp(-forwardInput * 0.09, -0.14, 0.14);
    this.visual.rotation.z += (targetRoll - this.visual.rotation.z) * Math.min(1, dt * 8);
    this.visual.rotation.x += (targetPitch - this.visual.rotation.x) * Math.min(1, dt * 8);

    // Articulate side thruster pods
    if (this.leftPod && this.rightPod) {
      const podTilt = forwardInput * 0.22;
      this.leftPod.rotation.x = podTilt + this.angularVel * 0.12;
      this.rightPod.rotation.x = podTilt - this.angularVel * 0.12;
    }

    // Pulse repulsor rings & scale contact shadow during jump
    const shadowScale = Math.max(0.55, 1 - this.hoverY * 0.12);
    if (this.shadowMesh) {
      this.shadowMesh.scale.setScalar(shadowScale);
      this.shadowMesh.material.opacity = Math.max(0.15, 0.45 - this.hoverY * 0.08);
    }
    this.repulsorRings.forEach((ring, i) => {
      const pulse = 0.85 + Math.sin(elapsed * 7 + i) * 0.15;
      ring.scale.setScalar(pulse);
    });

    return { speed, speedRatio };
  }
}
