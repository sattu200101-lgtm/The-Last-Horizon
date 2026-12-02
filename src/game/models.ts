import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';
import { EnemySpawn } from './types';

export interface ArticulatedActor {
  group: THREE.Group;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  cape?: THREE.Object3D;
  weaponPivot?: THREE.Object3D;
  wings?: [THREE.Object3D, THREE.Object3D];
  core?: THREE.Object3D;
  echoMark?: THREE.Mesh;
  hitFlashMeshes: THREE.Mesh[];
}

function addContactShadow(parent: THREE.Group, shadowTex: THREE.CanvasTexture, radius = 0.85): void {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const disc = new THREE.Mesh(geo, mat);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  parent.add(disc);
}

export function createArinModel(
  tex: ProceduralTextureSet,
  tunicColor = 0x2f5e4e,
  accentColor = 0xd4af6a
): ArticulatedActor {
  const group = new THREE.Group();
  const hitFlashMeshes: THREE.Mesh[] = [];
  addContactShadow(group, tex.contactShadow, 0.85);

  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.78, metalness: 0.08 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: tunicColor, roughness: 0.82, metalness: 0.05 });
  const goldMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.28, metalness: 0.85 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbe5f0, roughness: 0.22, metalness: 0.92 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xebb896, roughness: 0.72, metalness: 0.0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.85, metalness: 0.02 });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x7a232e,
    roughness: 0.88,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Legs (pivoted at hip y = 0.85)
  const makeLeg = (xOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.85, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.48, 8), leatherMat);
    thigh.position.y = -0.24;
    thigh.castShadow = true;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.38, 0.26), leatherMat);
    boot.position.set(0, -0.66, 0.03);
    boot.castShadow = true;
    legPivot.add(thigh, boot);
    hitFlashMeshes.push(thigh, boot);
    return legPivot;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  group.add(leftLeg, rightLeg);

  // Torso + Belt + Pauldrons
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.72, 10), tunicMat);
  torso.position.y = 1.22;
  torso.castShadow = true;
  group.add(torso);
  hitFlashMeshes.push(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.12, 10), goldMat);
  belt.position.y = 0.92;
  group.add(belt);

  const pauldronL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), goldMat);
  pauldronL.position.set(-0.34, 1.52, 0);
  const pauldronR = pauldronL.clone();
  pauldronR.position.x = 0.34;
  group.add(pauldronL, pauldronR);

  // Flowing Cape
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.54, -0.2);
  const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.95, 0.04), capeMat);
  capeMesh.position.set(0, -0.46, -0.05);
  capeMesh.rotation.x = 0.14;
  capeMesh.castShadow = true;
  capePivot.add(capeMesh);
  group.add(capePivot);

  // Head + Hair
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), skinMat);
  head.position.y = 1.78;
  head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.225, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hair.position.set(0, 1.82, -0.02);
  hair.rotation.x = -0.15;
  group.add(head, hair);

  // Left Arm (Shield / Bow)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 1.48, 0);
  const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.52, 8), tunicMat);
  lSleeve.position.y = -0.24;
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.06, 8), goldMat);
  shield.rotation.z = Math.PI / 2;
  shield.position.set(-0.1, -0.35, 0.12);
  leftArm.add(lSleeve, shield);
  group.add(leftArm);

  // Right Arm (Echo Mark Gauntlet + Dawn Sword)
  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 1.48, 0);
  const rSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.52, 8), tunicMat);
  rSleeve.position.y = -0.24;
  const echoMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x3b82f6,
    emissiveIntensity: 1.6,
    roughness: 0.2,
    metalness: 0.5,
  });
  const echoMark = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), echoMat);
  echoMark.position.set(0, -0.5, 0.04);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.5, 0.06);
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.24, 8), goldMat);
  hilt.rotation.x = Math.PI / 2;
  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.05), goldMat);
  crossguard.position.z = 0.1;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.025, 0.96), steelMat);
  blade.position.z = 0.6;
  blade.castShadow = true;
  weaponPivot.add(hilt, crossguard, blade);
  rightArm.add(rSleeve, echoMark, weaponPivot);
  group.add(rightArm);

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    cape: capePivot,
    weaponPivot,
    echoMark,
    hitFlashMeshes,
  };
}

export function createHorseModel(tex: ProceduralTextureSet): ArticulatedActor {
  const group = new THREE.Group();
  const hitFlashMeshes: THREE.Mesh[] = [];
  addContactShadow(group, tex.contactShadow, 1.35);

  const coatMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.65, metalness: 0.02 });
  const maneMat = new THREE.MeshStandardMaterial({ color: 0xc2b29b, roughness: 0.85, metalness: 0.0 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x6b3a24, roughness: 0.72, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af6a, roughness: 0.3, metalness: 0.85 });

  // Body
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.1, 8, 12), coatMat);
  body.rotation.x = Math.PI / 2;
  body.position.set(0, 1.15, 0);
  body.castShadow = true;
  group.add(body);

  // Saddle
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.7), saddleMat);
  saddle.position.set(0, 1.54, -0.05);
  const stirrup = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.15), goldMat);
  stirrup.position.set(0, 1.48, -0.05);
  group.add(saddle, stirrup);

  // Neck + Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.75, 10), coatMat);
  neck.position.set(0, 1.58, 0.68);
  neck.rotation.x = 0.45;
  neck.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.56), coatMat);
  head.position.set(0, 1.88, 1.02);
  head.rotation.x = 0.35;
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.16), maneMat);
  mane.position.set(0, 1.72, 0.56);
  mane.rotation.x = 0.45;
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.75, 8), maneMat);
  tail.position.set(0, 1.05, -0.95);
  tail.rotation.x = -0.35;
  group.add(neck, head, mane, tail);

  // 4 Legs
  const makeHoofLeg = (x: number, z: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.95, z);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.92, 8), coatMat);
    shin.position.y = -0.46;
    shin.castShadow = true;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 8), saddleMat);
    hoof.position.y = -0.9;
    leg.add(shin, hoof);
    return leg;
  };
  const leftLeg = makeHoofLeg(-0.24, 0.55);
  const rightLeg = makeHoofLeg(0.24, 0.55);
  const backL = makeHoofLeg(-0.24, -0.55);
  const backR = makeHoofLeg(0.24, -0.55);
  group.add(leftLeg, rightLeg, backL, backR);

  return { group, leftLeg, rightLeg, leftArm: backL, rightArm: backR, cape: tail, hitFlashMeshes };
}

export function createNpcModel(
  tex: ProceduralTextureSet,
  bodyColor: number,
  cloakColor: number,
  isAutomaton = false
): ArticulatedActor {
  const group = new THREE.Group();
  const hitFlashMeshes: THREE.Mesh[] = [];
  addContactShadow(group, tex.contactShadow, 0.75);

  if (isAutomaton) {
    // Clockwork Scholar Pip (floating brass orb + wings + eye lens)
    const brass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.88 });
    const glow = new THREE.MeshStandardMaterial({ color: 0x60a5fa, emissive: 0x3b82f6, emissiveIntensity: 1.8 });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 1), brass);
    core.position.y = 1.35;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), glow);
    eye.position.set(0, 1.38, 0.26);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 24), brass);
    ring.position.y = 1.35;
    ring.rotation.x = Math.PI / 3;
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.04), glow);
    wingL.position.set(-0.46, 1.4, 0);
    const wingR = wingL.clone();
    wingR.position.x = 0.46;
    group.add(core, eye, ring, wingL, wingR);
    return { group, core, wings: [wingL, wingR], hitFlashMeshes };
  }

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.8, metalness: 0.05 });
  const cloakMat = new THREE.MeshStandardMaterial({ color: cloakColor, roughness: 0.85, metalness: 0.04 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b490, roughness: 0.75 });

  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.25, 10), bodyMat);
  robe.position.y = 0.65;
  robe.castShadow = true;
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.42, 10), cloakMat);
  mantle.position.y = 1.18;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), skinMat);
  head.position.y = 1.56;
  head.castShadow = true;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 10), cloakMat);
  hood.position.set(0, 1.74, -0.03);
  hood.rotation.x = -0.15;

  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), cloakMat);
  armL.position.set(-0.32, 1.08, 0.05);
  armL.rotation.z = 0.2;
  const armR = armL.clone();
  armR.position.x = 0.32;
  armR.rotation.z = -0.2;

  group.add(robe, mantle, head, hood, armL, armR);
  return { group, core: hood, hitFlashMeshes };
}

export function createEnemyModel(tex: ProceduralTextureSet, spawn: EnemySpawn): ArticulatedActor {
  const group = new THREE.Group();
  const hitFlashMeshes: THREE.Mesh[] = [];
  const scale = spawn.isBoss ? (spawn.type === 'void_king' ? 1.9 : 1.75) : 1.0;
  addContactShadow(group, tex.contactShadow, 0.9 * scale);

  const register = (...meshes: THREE.Mesh[]) => {
    meshes.forEach((m) => {
      m.castShadow = true;
      hitFlashMeshes.push(m);
    });
  };

  if (spawn.type === 'wolf') {
    const fur = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.88, metalness: 0.05 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.5 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.85, 6, 10), fur);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 8), fur);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.88, 0.72);
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5), fur);
    earL.position.set(-0.12, 1.08, 0.52);
    const earR = earL.clone();
    earR.position.x = 0.12;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
    eyeL.position.set(-0.1, 0.94, 0.75);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.55, 6), fur);
    legL.position.set(-0.18, 0.28, 0.35);
    const legR = legL.clone();
    legR.position.x = 0.18;
    const backL = legL.clone();
    backL.position.z = -0.35;
    const backR = legR.clone();
    backR.position.z = -0.35;
    group.add(body, head, earL, earR, eyeL, eyeR, legL, legR, backL, backR);
    register(body, head, legL, legR);
    return { group, leftLeg: legL, rightLeg: legR, hitFlashMeshes };
  }

  if (spawn.type === 'flying_drake' || spawn.type === 'solar_wyrm' || spawn.type === 'aether_warden') {
    const isSolar = spawn.type === 'solar_wyrm';
    const isAether = spawn.type === 'aether_warden';
    const bodyColor = isSolar ? 0xc2410c : isAether ? 0xe0f2fe : 0x38bdf8;
    const wingColor = isSolar ? 0xf59e0b : isAether ? 0xfde047 : 0x0284c7;
    const scaleMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: isAether ? 0.22 : 0.55,
      metalness: isAether ? 0.85 : 0.2,
    });
    const wingMat = new THREE.MeshStandardMaterial({
      color: wingColor,
      emissive: wingColor,
      emissiveIntensity: 0.35,
      roughness: 0.45,
      side: THREE.DoubleSide,
    });

    const core = new THREE.Group();
    core.position.y = 1.9 * scale;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32 * scale, 0.9 * scale, 8, 12), scaleMat);
    torso.rotation.x = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.28 * scale, 0.72 * scale, 7), scaleMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 0.22 * scale, 0.82 * scale);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2 * scale, 1.1 * scale, 7), scaleMat);
    tail.rotation.x = -Math.PI / 2;
    tail.position.set(0, -0.08 * scale, -0.95 * scale);

    const wingL = new THREE.Mesh(new THREE.BoxGeometry(1.8 * scale, 0.06, 0.85 * scale), wingMat);
    wingL.position.set(-1.05 * scale, 0.1 * scale, 0);
    const wingR = wingL.clone();
    wingR.position.x = 1.05 * scale;

    core.add(torso, head, tail, wingL, wingR);
    group.add(core);
    register(torso, head, wingL, wingR);
    return { group, core, wings: [wingL, wingR], hitFlashMeshes };
  }

  if (spawn.type === 'leviathan') {
    const seaMat = new THREE.MeshStandardMaterial({ color: 0x0891b2, roughness: 0.28, metalness: 0.45 });
    const finMat = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 0.6 });
    const core = new THREE.Group();
    const seg1 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), seaMat);
    seg1.position.set(0, 1.4, 0);
    const seg2 = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), seaMat);
    seg2.position.set(0, 2.2, 0.55);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 6), finMat);
    crown.position.set(0, 3.0, 0.55);
    const finL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.6), finMat);
    finL.position.set(-1.1, 1.6, 0);
    const finR = finL.clone();
    finR.position.x = 1.1;
    core.add(seg1, seg2, crown, finL, finR);
    group.add(core);
    register(seg1, seg2, crown);
    return { group, core, wings: [finL, finR], hitFlashMeshes };
  }

  // Bipedal Warriors / Giants / Forest Stalker / Malakor / Chronos / Void King
  const isVoid = spawn.type === 'void_king';
  const isIce = spawn.type === 'ice_giant';
  const isForest = spawn.type === 'forest_stalker';
  const isMachine = spawn.type === 'ancient_machine';

  const armorColor = isVoid
    ? 0x1b0e24
    : isIce
      ? 0x7dd3fc
      : isForest
        ? 0x2d4a35
        : isMachine
          ? 0xb45309
          : 0x3f2e4d;
  const glowColor = isVoid
    ? 0xf43f5e
    : isIce
      ? 0x38bdf8
      : isForest
        ? 0x34d399
        : isMachine
          ? 0xfacc15
          : 0xc084fc;

  const armorMat = new THREE.MeshStandardMaterial({
    color: armorColor,
    roughness: isMachine || isVoid ? 0.25 : 0.65,
    metalness: isMachine || isVoid ? 0.85 : 0.25,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowColor,
    emissive: glowColor,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.13 * scale, 0.9 * scale, 8), armorMat);
  legL.position.set(-0.24 * scale, 0.45 * scale, 0);
  const legR = legL.clone();
  legR.position.x = 0.24 * scale;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.45 * scale, 0.34 * scale, 1.0 * scale, 8), armorMat);
  torso.position.y = 1.4 * scale;
  const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * scale, 0), glowMat);
  chestCore.position.set(0, 1.45 * scale, 0.32 * scale);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.44 * scale, 0.38 * scale), armorMat);
  head.position.y = 2.15 * scale;

  const crown = new THREE.Mesh(
    isVoid ? new THREE.TorusGeometry(0.36 * scale, 0.05 * scale, 8, 20) : new THREE.ConeGeometry(0.28 * scale, 0.45 * scale, 6),
    glowMat
  );
  crown.position.y = 2.55 * scale;
  if (isVoid) crown.rotation.x = Math.PI / 2;

  const rightArm = new THREE.Group();
  rightArm.position.set(0.55 * scale, 1.75 * scale, 0);
  const armMeshR = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * scale, 0.1 * scale, 0.75 * scale, 8), armorMat);
  armMeshR.position.y = -0.35 * scale;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12 * scale, 0.06 * scale, 1.35 * scale), glowMat);
  blade.position.set(0, -0.65 * scale, 0.65 * scale);
  rightArm.add(armMeshR, blade);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.55 * scale, 1.75 * scale, 0);
  const armMeshL = armMeshR.clone();
  leftArm.add(armMeshL);

  group.add(legL, legR, torso, chestCore, head, crown, rightArm, leftArm);
  register(legL, legR, torso, head, armMeshR, armMeshL);

  return { group, leftLeg: legL, rightLeg: legR, leftArm, rightArm, core: crown, hitFlashMeshes };
}

export function createCottageModel(tex: ProceduralTextureSet): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.stoneWall, roughness: 0.85, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.88 });
  const timberMat = new THREE.MeshStandardMaterial({ map: tex.timber, roughness: 0.76 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8c3b2b, roughness: 0.72 });
  const windowMat = new THREE.MeshStandardMaterial({ color: 0xffd17a, emissive: 0xf59e0b, emissiveIntensity: 0.85 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, 4.6), stoneMat);
  base.position.y = 0.3;
  base.receiveShadow = true;
  base.castShadow = true;

  const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 4.2), wallMat);
  walls.position.y = 1.9;
  walls.castShadow = true;
  walls.receiveShadow = true;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.3, 2.2, 4), roofMat);
  roof.position.y = 4.3;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.0, 0.65), stoneMat);
  chimney.position.set(1.4, 4.1, -0.8);
  chimney.castShadow = true;

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.85, 0.14), timberMat);
  door.position.set(0, 1.4, 2.12);

  const winL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.12), windowMat);
  winL.position.set(-1.45, 2.0, 2.12);
  const winR = winL.clone();
  winR.position.x = 1.45;

  g.add(base, walls, roof, chimney, door, winL, winR);
  return g;
}

export function createShrineModel(tex: ProceduralTextureSet, crystalColor = 0x60a5fa): { group: THREE.Group; crystal: THREE.Mesh } {
  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.runeStone, roughness: 0.55, metalness: 0.2 });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: crystalColor,
    emissive: crystalColor,
    emissiveIntensity: 0.9,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
  });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 0.45, 8), stoneMat);
  dais.position.y = 0.22;
  dais.receiveShadow = true;

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.2, 0.45), stoneMat);
  pillarL.position.set(-1.35, 1.8, 0);
  pillarL.castShadow = true;
  const pillarR = pillarL.clone();
  pillarR.position.x = 1.35;

  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.2, 8, 20, Math.PI), stoneMat);
  arch.position.y = 3.35;

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crystalMat);
  crystal.position.y = 2.25;

  g.add(dais, pillarL, pillarR, arch, crystal);
  return { group: g, crystal };
}

export function createChestModel(): { group: THREE.Group; lid: THREE.Mesh } {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3e22, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xca8a04,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.88,
  });

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 0.78), woodMat);
  box.position.y = 0.325;
  box.castShadow = true;
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.19, 0.12, 0.82), goldMat);
  band.position.y = 0.52;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 1.15, 10, 1, false, 0, Math.PI), woodMat);
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.65;
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.08), goldMat);
  clasp.position.set(0, 0.6, 0.42);

  g.add(box, band, lid, clasp);
  return { group: g, lid };
}
