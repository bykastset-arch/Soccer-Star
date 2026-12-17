import * as THREE from 'three';
import {
  createAdBoardTexture,
  createBallTexture,
  createContactShadowTexture,
  createJerseyTexture,
  createNetTexture,
  createPitchTexture,
} from './textures';

export interface PlayerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftHand: THREE.Mesh;
  rightHand: THREE.Mesh;
  pelvisMesh: THREE.Mesh;
  craniumMesh: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  jerseyMesh: THREE.Mesh;
  leftBoot: THREE.Mesh;
  rightBoot: THREE.Mesh;
  shadow: THREE.Mesh;
  dispose: () => void;
}

export interface PlayerModelOptions {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  jerseyNumber: number;
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'fade' | 'curly' | 'mohawk';
  bootColor: string;
  isGoalkeeper?: boolean;
  maxAnisotropy: number;
  shadowTexture: THREE.Texture;
}

export function createPlayerModel(opts: PlayerModelOptions): PlayerRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  // Soft radial contact shadow grounded at y=0.015
  const shadowMat = new THREE.MeshBasicMaterial({
    map: opts.shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinTone,
    roughness: 0.58,
    metalness: 0.02,
  });
  const jerseyTex = createJerseyTexture(
    opts.primaryColor,
    opts.secondaryColor,
    opts.accentColor,
    opts.jerseyNumber,
    opts.maxAnisotropy
  );
  const jerseyMat = new THREE.MeshStandardMaterial({
    map: jerseyTex,
    roughness: 0.72,
    metalness: 0.04,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: opts.secondaryColor,
    roughness: 0.76,
    metalness: 0.04,
  });
  const socksMat = new THREE.MeshStandardMaterial({
    color: opts.primaryColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: opts.bootColor,
    roughness: 0.32,
    metalness: 0.18,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: opts.hairColor,
    roughness: 0.88,
    metalness: 0.02,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.42,
    metalness: 0.05,
  });

  // Hip/Pelvis height = 0.92m above ground
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.16, 12), shortsMat);
  pelvis.position.y = 0.92;
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  // Torso group pivoted at pelvis
  const torso = new THREE.Group();
  torso.position.y = 0.98;
  bodyPivot.add(torso);

  const jerseyGeo = new THREE.CylinderGeometry(0.22, 0.18, 0.48, 16);
  // U=0.5 is at local -Z (back of player), facing the camera when player faces -Z
  const jerseyMesh = new THREE.Mesh(jerseyGeo, jerseyMat);
  jerseyMesh.position.y = 0.24;
  jerseyMesh.rotation.y = 0;
  jerseyMesh.castShadow = true;
  torso.add(jerseyMesh);

  // Collar accent
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.022, 8, 16),
    new THREE.MeshStandardMaterial({ color: opts.accentColor, roughness: 0.5 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.48;
  torso.add(collar);

  // Head group
  const head = new THREE.Group();
  head.position.y = 0.55;
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinMat);
  neck.position.y = -0.02;
  head.add(neck);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 16), skinMat);
  cranium.position.y = 0.12;
  cranium.castShadow = true;
  head.add(cranium);

  // Hair variations
  if (opts.hairStyle === 'mohawk') {
    const mohawk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.22), hairMat);
    mohawk.position.set(0, 0.25, -0.01);
    head.add(mohawk);
  } else if (opts.hairStyle === 'curly') {
    const curls = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), hairMat);
    curls.scale.set(1.04, 0.75, 1.06);
    curls.position.set(0, 0.17, -0.02);
    head.add(curls);
  } else {
    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairMat
    );
    hairCap.position.set(0, 0.135, -0.01);
    hairCap.rotation.x = -0.22;
    head.add(hairCap);
  }

  // Arms
  const buildArm = (side: -1 | 1): { arm: THREE.Group; hand: THREE.Mesh } => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.25, 0.43, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.052, 0.2, 10), jerseyMat);
    sleeve.position.y = -0.08;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.25, 10), skinMat);
    forearm.position.y = -0.28;
    forearm.castShadow = true;
    armGroup.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(opts.isGoalkeeper ? 0.065 : 0.045, 10, 10),
      opts.isGoalkeeper ? gloveMat : skinMat
    );
    hand.scale.set(1, 1.2, 0.7);
    hand.position.y = -0.42;
    armGroup.add(hand);

    torso.add(armGroup);
    return { arm: armGroup, hand };
  };

  const { arm: leftArm, hand: leftHand } = buildArm(-1);
  const { arm: rightArm, hand: rightHand } = buildArm(1);

  // Legs pivoted at hip (y=0.88)
  const buildLeg = (side: -1 | 1): { leg: THREE.Group; boot: THREE.Mesh } => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.11, 0.88, 0);

    const shortLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.074, 0.26, 12), shortsMat);
    shortLeg.position.y = -0.12;
    shortLeg.castShadow = true;
    legGroup.add(shortLeg);

    const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.055, 0.18, 10), skinMat);
    knee.position.y = -0.32;
    legGroup.add(knee);

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.34, 12), socksMat);
    sock.position.y = -0.56;
    sock.castShadow = true;
    legGroup.add(sock);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.24), bootMat);
    boot.position.set(0, -0.79, 0.045);
    boot.castShadow = true;
    legGroup.add(boot);

    bodyPivot.add(legGroup);
    return { leg: legGroup, boot };
  };

  const { leg: leftLeg, boot: leftBoot } = buildLeg(-1);
  const { leg: rightLeg, boot: rightBoot } = buildLeg(1);

  const dispose = () => {
    jerseyTex.dispose();
    group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material.dispose();
      }
    });
  };

  return {
    group,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftHand,
    rightHand,
    pelvisMesh: pelvis,
    craniumMesh: cranium,
    leftLeg,
    rightLeg,
    jerseyMesh,
    leftBoot,
    rightBoot,
    shadow,
    dispose,
  };
}

export interface GoalRig {
  group: THREE.Group;
  netBack: THREE.Mesh;
  netBackBasePos: Float32Array;
  rippleTimer: number;
  ripplePoint: THREE.Vector3;
}

export function createGoalModel(): GoalRig {
  const group = new THREE.Group();
  // Regulation FIFA size: 7.32m wide, 2.44m high, 2.2m deep
  const halfW = 3.66;
  const h = 2.44;
  const depth = 2.2;
  const postRadius = 0.065;

  const metalMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    metalness: 0.72,
    roughness: 0.24,
  });

  const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, h, 16);
  const leftPost = new THREE.Mesh(postGeo, metalMat);
  leftPost.position.set(-halfW, h / 2, 0);
  leftPost.castShadow = true;
  group.add(leftPost);

  const rightPost = new THREE.Mesh(postGeo, metalMat);
  rightPost.position.set(halfW, h / 2, 0);
  rightPost.castShadow = true;
  group.add(rightPost);

  const crossbarGeo = new THREE.CylinderGeometry(postRadius, postRadius, halfW * 2 + postRadius * 2, 16);
  const crossbar = new THREE.Mesh(crossbarGeo, metalMat);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, h, 0);
  crossbar.castShadow = true;
  group.add(crossbar);

  // Back support bars (dark anodized steel)
  const supportMat = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.8,
    roughness: 0.3,
  });

  [-halfW, halfW].forEach((x) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, h, 0),
      new THREE.Vector3(x, h * 0.92, -depth * 0.75),
      new THREE.Vector3(x, 0.05, -depth),
      new THREE.Vector3(x, 0.04, 0),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.035, 8, false), supportMat);
    tube.castShadow = true;
    group.add(tube);
  });

  const groundBackBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, halfW * 2, 10),
    supportMat
  );
  groundBackBar.rotation.z = Math.PI / 2;
  groundBackBar.position.set(0, 0.04, -depth);
  group.add(groundBackBar);

  // Net mesh with dynamic vertex deformation capability
  const netTex = createNetTexture();
  const netMat = new THREE.MeshStandardMaterial({
    map: netTex,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.85,
    alphaTest: 0.08,
    depthWrite: false,
  });

  const netBackGeo = new THREE.PlaneGeometry(halfW * 2, h, 24, 12);
  const netBack = new THREE.Mesh(netBackGeo, netMat);
  netBack.position.set(0, h / 2, -depth);
  group.add(netBack);

  const netBackBasePos = new Float32Array(netBackGeo.attributes.position.array);

  const netTop = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, depth, 8, 4), netMat);
  netTop.rotation.x = Math.PI / 2;
  netTop.position.set(0, h, -depth / 2);
  group.add(netTop);

  [-halfW, halfW].forEach((x) => {
    const netSide = new THREE.Mesh(new THREE.PlaneGeometry(depth, h, 6, 4), netMat);
    netSide.rotation.y = Math.PI / 2;
    netSide.position.set(x, h / 2, -depth / 2);
    group.add(netSide);
  });

  return {
    group,
    netBack,
    netBackBasePos,
    rippleTimer: 0,
    ripplePoint: new THREE.Vector3(),
  };
}

export interface BallRig {
  group: THREE.Group;
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
}

export function createBallModel(maxAnisotropy: number, shadowTex: THREE.Texture): BallRig {
  const group = new THREE.Group();
  const ballTex = createBallTexture(maxAnisotropy);
  const mat = new THREE.MeshPhysicalMaterial({
    map: ballTex,
    roughness: 0.34,
    metalness: 0.05,
    clearcoat: 0.4,
    clearcoatRoughness: 0.25,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 28, 28), mat);
  mesh.castShadow = true;
  group.add(mesh);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.52,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;

  return { group, mesh, shadow };
}

export interface StadiumRig {
  group: THREE.Group;
  crowdInstanced: THREE.InstancedMesh;
  crowdBaseTransforms: { x: number; y: number; z: number; rotY: number; scale: number; phase: number }[];
  updateCrowd: (time: number, excitement: number) => void;
}

export function createStadium(maxAnisotropy: number): StadiumRig {
  const group = new THREE.Group();

  // Outer Stadium Turf Apron (eliminates floating void)
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#112a1a',
    roughness: 0.95,
    metalness: 0.0,
  });
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(240, 200), apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = -0.02;
  apron.receiveShadow = true;
  group.add(apron);

  // Main Pitch Plane (width 78m along X, length 116m along Z so goal is at -Z)
  // Our pitch texture has length along U (X) and width along V (Y), so rotate Y by PI/2
  const pitchTex = createPitchTexture(maxAnisotropy);
  const pitchMat = new THREE.MeshStandardMaterial({
    map: pitchTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  // Texture ratio: 105m length + margins (~115m) along Z, 68m width + margins (~78m) along X
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(115, 78), pitchMat);
  pitch.rotation.x = -Math.PI / 2;
  pitch.rotation.z = Math.PI / 2;
  pitch.position.y = 0.0;
  pitch.receiveShadow = true;
  group.add(pitch);

  // Corner flags (4 composite poles + flags)
  const flagPoleMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.4 });
  const flagClothMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.7, side: THREE.DoubleSide });
  const cornerCoords: [number, number][] = [
    [-34, -52.5],
    [34, -52.5],
    [-34, 52.5],
    [34, 52.5],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 8), flagPoleMat);
    pole.position.set(cx, 0.75, cz);
    pole.castShadow = true;
    group.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.3), flagClothMat);
    cloth.position.set(cx + 0.22, 1.32, cz);
    group.add(cloth);
  });

  // Glowing LED Perimeter Ad Boards
  const adTex = createAdBoardTexture(maxAnisotropy);
  const adMat = new THREE.MeshStandardMaterial({
    map: adTex,
    emissive: '#ffffff',
    emissiveMap: adTex,
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });

  const northBoard = new THREE.Mesh(new THREE.BoxGeometry(74, 1.05, 0.3), adMat);
  northBoard.position.set(0, 0.52, -57.5);
  group.add(northBoard);

  const westBoard = new THREE.Mesh(new THREE.BoxGeometry(114, 1.05, 0.3), adMat);
  westBoard.rotation.y = Math.PI / 2;
  westBoard.position.set(-39, 0.52, 0);
  group.add(westBoard);

  const eastBoard = new THREE.Mesh(new THREE.BoxGeometry(114, 1.05, 0.3), adMat);
  eastBoard.rotation.y = Math.PI / 2;
  eastBoard.position.set(39, 0.52, 0);
  group.add(eastBoard);

  // Stadium Concrete Tiers (North behind goal, West, East, South)
  const standMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.85,
    metalness: 0.1,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.45,
    metalness: 0.55,
  });

  const buildStand = (w: number, d: number, x: number, z: number, rotY: number) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(x, 0, z);
    sGroup.rotation.y = rotY;
    for (let tier = 0; tier < 4; tier++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d / 4), standMat);
      step.position.set(0, 1.1 + tier * 2.1, -tier * (d / 4));
      step.receiveShadow = true;
      sGroup.add(step);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 2, 0.6, d * 0.9), roofMat);
    roof.position.set(0, 12.2, -d * 0.45);
    sGroup.add(roof);
    group.add(sGroup);
  };

  buildStand(86, 16, 0, -64, 0);
  buildStand(126, 16, -46, 0, Math.PI / 2);
  buildStand(126, 16, 46, 0, -Math.PI / 2);
  buildStand(86, 16, 0, 64, Math.PI);

  // 4 Floodlight Pylons in Stadium Corners
  const pylonMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.75, roughness: 0.35 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fef9c3',
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const pylonPos: [number, number][] = [
    [-46, -63],
    [46, -63],
    [-46, 63],
    [46, 63],
  ];
  pylonPos.forEach(([px, pz]) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.0, 32, 8), pylonMat);
    tower.position.set(px, 16, pz);
    group.add(tower);

    const head = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.2, 0.8), lampMat);
    head.position.set(px, 32, pz);
    head.lookAt(0, 0, 0);
    group.add(head);
  });

  // Instanced Crowd Spectators (~1200 fans seated across the stands)
  const crowdBaseTransforms: { x: number; y: number; z: number; rotY: number; scale: number; phase: number }[] = [];
  const palette = [
    new THREE.Color('#10b981'),
    new THREE.Color('#ef4444'),
    new THREE.Color('#3b82f6'),
    new THREE.Color('#f59e0b'),
    new THREE.Color('#e2e8f0'),
    new THREE.Color('#0f172a'),
  ];

  // North stand spectators (facing +Z)
  for (let tier = 0; tier < 4; tier++) {
    for (let x = -38; x <= 38; x += 1.65) {
      crowdBaseTransforms.push({
        x: x + (Math.random() - 0.5) * 0.4,
        y: 2.4 + tier * 2.1,
        z: -64 - tier * 4 + (Math.random() - 0.5) * 0.5,
        rotY: 0,
        scale: 0.88 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }
  // West & East stands
  for (let tier = 0; tier < 4; tier++) {
    for (let z = -54; z <= 54; z += 2.2) {
      crowdBaseTransforms.push({
        x: -46 - tier * 4,
        y: 2.4 + tier * 2.1,
        z,
        rotY: Math.PI / 2,
        scale: 0.88 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
      });
      crowdBaseTransforms.push({
        x: 46 + tier * 4,
        y: 2.4 + tier * 2.1,
        z,
        rotY: -Math.PI / 2,
        scale: 0.88 + Math.random() * 0.24,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  const fanGeo = new THREE.CapsuleGeometry(0.22, 0.45, 4, 6);
  const fanMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 });
  const crowdInstanced = new THREE.InstancedMesh(fanGeo, fanMat, crowdBaseTransforms.length);
  const dummy = new THREE.Object3D();

  crowdBaseTransforms.forEach((c, idx) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(0, c.rotY, 0);
    dummy.scale.setScalar(c.scale);
    dummy.updateMatrix();
    crowdInstanced.setMatrixAt(idx, dummy.matrix);
    crowdInstanced.setColorAt(idx, palette[idx % palette.length]);
  });
  crowdInstanced.instanceMatrix.needsUpdate = true;
  if (crowdInstanced.instanceColor) crowdInstanced.instanceColor.needsUpdate = true;
  crowdInstanced.computeBoundingSphere();
  crowdInstanced.frustumCulled = false;
  group.add(crowdInstanced);

  const updateCrowd = (time: number, excitement: number) => {
    const bounceAmp = 0.05 + excitement * 0.32;
    const speed = 2.6 + excitement * 7.0;
    for (let i = 0; i < crowdBaseTransforms.length; i++) {
      const c = crowdBaseTransforms[i];
      const dy = Math.abs(Math.sin(time * speed + c.phase)) * bounceAmp;
      dummy.position.set(c.x, c.y + dy, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.setScalar(c.scale);
      dummy.updateMatrix();
      crowdInstanced.setMatrixAt(i, dummy.matrix);
    }
    crowdInstanced.instanceMatrix.needsUpdate = true;
  };

  return { group, crowdInstanced, crowdBaseTransforms, updateCrowd };
}
