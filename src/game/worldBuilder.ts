import * as THREE from 'three';
import { createChestModel, createCottageModel, createShrineModel } from './models';
import { ProceduralTextureSet } from './textures';
import { RegionId } from './types';
import { getRegionAt, getTerrainHeight, REGIONS, WATER_LEVEL, WORLD_POIS } from './worldData';

export interface BuiltWorld {
  terrainMesh: THREE.Mesh;
  waterMesh: THREE.Mesh;
  skyOmen: THREE.Group;
  shrineCrystals: Array<{ id: string; mesh: THREE.Mesh; baseY: number }>;
  chestLids: Map<string, THREE.Mesh>;
  poiMarkers: Map<string, THREE.Group>;
  floatingClouds: THREE.Group;
  weatherParticles: THREE.Points;
}

const REGION_GROUND_COLORS: Record<RegionId, THREE.Color> = {
  greenhaven: new THREE.Color(0x4b7a3d),
  whispering_forest: new THREE.Color(0x274d3b),
  frostfang: new THREE.Color(0xdbe8f5),
  sunken_kingdom: new THREE.Color(0x226878),
  golden_desert: new THREE.Color(0xd8a354),
  shadowlands: new THREE.Color(0x2a1f2d),
  celestial_islands: new THREE.Color(0xdae7f2),
  forgotten_capital: new THREE.Color(0x69707d),
  void_realm: new THREE.Color(0x1f1126),
};

export function buildOpenWorld(scene: THREE.Scene, tex: ProceduralTextureSet): BuiltWorld {
  // 1. Continuous 9-Biome Terrain Mesh (520x520 world units, 180x180 segments)
  const size = 520;
  const segs = 180;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i) - 35; // shift center slightly north to encompass Void Realm (-180) and Celestial (+95)
    posAttr.setZ(i, z);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    const reg = getRegionAt(x, z);
    tmpColor.copy(REGION_GROUND_COLORS[reg.id]);

    // Sand/shore tint near water
    if (y < WATER_LEVEL + 0.55 && reg.id !== 'sunken_kingdom' && reg.id !== 'frostfang') {
      tmpColor.lerp(new THREE.Color(0xc2b280), 0.55);
    }
    // Snow caps on high peaks
    if (y > 14 && reg.id !== 'celestial_islands' && reg.id !== 'void_realm') {
      tmpColor.lerp(new THREE.Color(0xf1f5f9), 0.72);
    }
    // Subtle micro variation
    const n = (Math.sin(x * 0.21) + Math.cos(z * 0.23)) * 0.03;
    colors[i * 3] = Math.min(1, Math.max(0, tmpColor.r + n));
    colors[i * 3 + 1] = Math.min(1, Math.max(0, tmpColor.g + n));
    colors[i * 3 + 2] = Math.min(1, Math.max(0, tmpColor.b + n));
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex.terrainDetail,
    roughness: 0.9,
    metalness: 0.04,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 2. Water Plane (Crystal river, Oasis & Sunken Kingdom)
  const waterGeo = new THREE.PlaneGeometry(520, 520);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x2694b0,
    map: tex.waterRipple,
    transparent: true,
    opacity: 0.76,
    roughness: 0.14,
    metalness: 0.18,
    clearcoat: 0.9,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, WATER_LEVEL, -35);
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // 3. Dramatic Red Omen Rift in the Northern Sky (Visible across the whole world!)
  const skyOmen = new THREE.Group();
  skyOmen.position.set(0, 88, -210);
  const riftRing = new THREE.Mesh(
    new THREE.TorusGeometry(24, 1.8, 12, 48),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.85 })
  );
  const riftCore = new THREE.Mesh(
    new THREE.CircleGeometry(21, 32),
    new THREE.MeshBasicMaterial({ color: 0x3b0764, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  const innerHalo = new THREE.Mesh(
    new THREE.TorusGeometry(15, 0.8, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.9 })
  );
  skyOmen.add(riftRing, riftCore, innerHalo);
  scene.add(skyOmen);

  // 4. Greenhaven Village Architecture (Cottages + Timber Bridge)
  const cottageCoords: Array<[number, number, number]> = [
    [-12, -10, 0.4],
    [13, -8, -0.5],
    [-15, 4, 1.2],
    [12, 6, -1.3],
    [0, -18, 0.0],
  ];
  for (const [cx, cz, rot] of cottageCoords) {
    const cot = createCottageModel(tex);
    cot.position.set(cx, getTerrainHeight(cx, cz) - 0.1, cz);
    cot.rotation.y = rot;
    scene.add(cot);
  }
  // Wooden river bridge at (0, 16)
  const bridge = new THREE.Group();
  const bridgeDeck = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.35, 11.5),
    new THREE.MeshStandardMaterial({ map: tex.timber, roughness: 0.78 })
  );
  bridgeDeck.position.set(0, 1.15, 16);
  bridgeDeck.castShadow = true;
  bridgeDeck.receiveShadow = true;
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 11.5), new THREE.MeshStandardMaterial({ map: tex.timber }));
  railL.position.set(-2.05, 1.7, 16);
  const railR = railL.clone();
  railR.position.x = 2.05;
  bridge.add(bridgeDeck, railL, railR);
  scene.add(bridge);

  // 5. Golden Desert Pyramids & Obelisks
  const desertSandMat = new THREE.MeshStandardMaterial({ color: 0xd9a04e, map: tex.stoneWall, roughness: 0.82 });
  const goldCapMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.9 });
  const buildPyramid = (px: number, pz: number, baseSize: number, height: number) => {
    const pGroup = new THREE.Group();
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(baseSize, height, 4), desertSandMat);
    pyr.position.y = height / 2;
    pyr.rotation.y = Math.PI / 4;
    pyr.castShadow = true;
    pyr.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(baseSize * 0.22, height * 0.22, 4), goldCapMat);
    cap.position.y = height * 0.89;
    cap.rotation.y = Math.PI / 4;
    pGroup.add(pyr, cap);
    pGroup.position.set(px, getTerrainHeight(px, pz) - 0.5, pz);
    scene.add(pGroup);
  };
  buildPyramid(94, 48, 12, 16);
  buildPyramid(78, 56, 7.5, 10);

  // 6. Sunken Kingdom Marble Colonnades & Pearl Dome
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xcbe9f0, map: tex.stoneWall, roughness: 0.48, metalness: 0.1 });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rx = -85 + Math.cos(ang) * 14;
    const rz = 65 + Math.sin(ang) * 14;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.78, 7.5, 10), marbleMat);
    col.position.set(rx, getTerrainHeight(rx, rz) + 3.5, rz);
    scene.add(col);
  }

  // 7. Forgotten Capital Grand Ruined Arches & Statues
  const ruinMat = new THREE.MeshStandardMaterial({ color: 0x7c8699, map: tex.stoneWall, roughness: 0.75 });
  for (let i = -2; i <= 2; i++) {
    if (i === 0) continue;
    const ax = i * 9;
    const az = -104;
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.8, 9.5, 1.8), ruinMat);
    col.position.set(ax, getTerrainHeight(ax, az) + 4.5, az);
    col.castShadow = true;
    scene.add(col);
  }
  const grandArch = new THREE.Mesh(new THREE.TorusGeometry(9, 1.1, 8, 24, Math.PI), ruinMat);
  grandArch.position.set(0, getTerrainHeight(0, -122) + 2, -122);
  scene.add(grandArch);

  // 8. Shadowlands Obsidian Spires
  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1e1326, roughness: 0.3, metalness: 0.65 });
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2;
    const sx = 86 + Math.cos(ang) * 17;
    const sz = -55 + Math.sin(ang) * 17;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 8 + (i % 3) * 3, 5), obsidianMat);
    spire.position.set(sx, getTerrainHeight(sx, sz) + 3.5, sz);
    spire.castShadow = true;
    scene.add(spire);
  }

  // 9. Celestial Islands Marble Pillars, Halo & Sky Waterfall
  const celestialMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 });
  const astralGold = new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xeab308, emissiveIntensity: 0.65 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const cx = 45 + Math.cos(ang) * 12;
    const cz = 95 + Math.sin(ang) * 12;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 6.5, 10), celestialMat);
    pillar.position.set(cx, getTerrainHeight(cx, cz) + 3.2, cz);
    scene.add(pillar);
  }
  const skyFall = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 1.8, 16, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
  );
  skyFall.position.set(57, 8, 95);
  scene.add(skyFall);
  const astralRing = new THREE.Mesh(new THREE.TorusGeometry(6.5, 0.25, 8, 32), astralGold);
  astralRing.position.set(45, getTerrainHeight(45, 95) + 9, 95);
  scene.add(astralRing);

  // 10. Instanced Trees & Flora across Greenhaven, Whispering Forest, Frostfang & Oasis
  buildInstancedFoliage(scene, tex);

  // 11. Floating Clouds
  const floatingClouds = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, transparent: true, opacity: 0.78 });
  const cloudGeo = new THREE.SphereGeometry(5.5, 10, 8);
  for (let i = 0; i < 26; i++) {
    const c = new THREE.Group();
    const angle = (i / 26) * Math.PI * 2;
    const rad = 50 + (i % 4) * 38;
    c.position.set(Math.cos(angle) * rad, 34 + (i % 5) * 6, -30 + Math.sin(angle) * rad);
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(cloudGeo, cloudMat);
      puff.position.set((k - 1) * 4.2, (k % 2) * 1.1, 0);
      puff.scale.set(1.2, 0.55, 0.9);
      c.add(puff);
    }
    floatingClouds.add(c);
  }
  scene.add(floatingClouds);

  // 12. Atmospheric Particle Field (Fireflies / Snow / Embers / Stars)
  const pCount = 900;
  const pPos = new Float32Array(pCount * 3);
  const pColors = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const px = (Math.random() - 0.5) * 360;
    const pz = (Math.random() - 0.5) * 360 - 30;
    const py = getTerrainHeight(px, pz) + 1.5 + Math.random() * 14;
    pPos[i * 3] = px;
    pPos[i * 3 + 1] = py;
    pPos[i * 3 + 2] = pz;

    const reg = getRegionAt(px, pz);
    const col = new THREE.Color(reg.crystalColor || 0xfef08a);
    pColors[i * 3] = col.r;
    pColors[i * 3 + 1] = col.g;
    pColors[i * 3 + 2] = col.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.75,
    map: tex.softGlow,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const weatherParticles = new THREE.Points(pGeo, pMat);
  scene.add(weatherParticles);

  // 13. Build Shrines, Chests, Fishing, Photo & Lore POIs
  const shrineCrystals: Array<{ id: string; mesh: THREE.Mesh; baseY: number }> = [];
  const chestLids = new Map<string, THREE.Mesh>();
  const poiMarkers = new Map<string, THREE.Group>();

  for (const poi of WORLD_POIS) {
    const [px, pz] = poi.position;
    const py = getTerrainHeight(px, pz);

    if (poi.type === 'shrine') {
      const reg = REGIONS[poi.region];
      const { group, crystal } = createShrineModel(tex, reg.crystalColor || 0x60a5fa);
      group.position.set(px, py, pz);
      scene.add(group);
      shrineCrystals.push({ id: poi.id, mesh: crystal, baseY: 2.25 });
      poiMarkers.set(poi.id, group);
    } else if (poi.type === 'chest') {
      const { group, lid } = createChestModel();
      group.position.set(px, py, pz);
      scene.add(group);
      chestLids.set(poi.id, lid);
      poiMarkers.set(poi.id, group);
    } else {
      const g = new THREE.Group();
      const beaconColor =
        poi.type === 'fishing' ? 0x38bdf8 : poi.type === 'photo' ? 0xfbbf24 : 0xa78bfa;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.22, 1.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65 })
      );
      post.position.y = 0.75;
      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.32, 0),
        new THREE.MeshStandardMaterial({ color: beaconColor, emissive: beaconColor, emissiveIntensity: 1.2 })
      );
      orb.position.y = 1.85;
      g.add(post, orb);
      g.position.set(px, Math.max(py, WATER_LEVEL - 0.1), pz);
      scene.add(g);
      poiMarkers.set(poi.id, g);
    }
  }

  return {
    terrainMesh,
    waterMesh,
    skyOmen,
    shrineCrystals,
    chestLids,
    poiMarkers,
    floatingClouds,
    weatherParticles,
  };
}

function buildInstancedFoliage(scene: THREE.Scene, tex: ProceduralTextureSet): void {
  const treeCount = 260;
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 3.2, 7);
  trunkGeo.translate(0, 1.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ map: tex.timber, roughness: 0.88 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const crownGeo = new THREE.ConeGeometry(1.9, 4.4, 7);
  crownGeo.translate(0, 4.4, 0);
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 });
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  crowns.castShadow = true;

  const rockGeo = new THREE.DodecahedronGeometry(1.1, 0);
  rockGeo.translate(0, 0.65, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex.stoneWall, roughness: 0.85 });
  const rockCount = 140;
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  // Deterministic pseudo-random for reproducible lush layout
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  let placedTrees = 0;
  let attempts = 0;
  while (placedTrees < treeCount && attempts < 2000) {
    attempts++;
    const x = (rand() - 0.5) * 320;
    const z = (rand() - 0.5) * 320 - 30;
    const y = getTerrainHeight(x, z);
    if (y < WATER_LEVEL + 0.3) continue;
    // Keep village center & main boss arenas clear
    if (Math.hypot(x, z) < 13) continue;
    const reg = getRegionAt(x, z);
    if (reg.id === 'void_realm' || reg.id === 'sunken_kingdom' || reg.id === 'celestial_islands') continue;

    const s = 0.78 + rand() * 0.65;
    dummy.position.set(x, y - 0.15, z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.9 + rand() * 0.35), s);
    dummy.updateMatrix();
    trunks.setMatrixAt(placedTrees, dummy.matrix);
    crowns.setMatrixAt(placedTrees, dummy.matrix);

    if (reg.id === 'whispering_forest') {
      color.setHSL(0.42 + rand() * 0.08, 0.55, 0.32 + rand() * 0.12);
    } else if (reg.id === 'frostfang') {
      color.setHSL(0.55, 0.35, 0.65 + rand() * 0.2);
    } else if (reg.id === 'golden_desert') {
      color.setHSL(0.28, 0.52, 0.36);
    } else if (reg.id === 'shadowlands') {
      color.setHSL(0.78, 0.25, 0.2);
    } else {
      color.setHSL(0.29 + rand() * 0.06, 0.48, 0.32 + rand() * 0.1);
    }
    crowns.setColorAt(placedTrees, color);
    placedTrees++;
  }
  trunks.count = placedTrees;
  crowns.count = placedTrees;
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  scene.add(trunks, crowns);

  for (let i = 0; i < rockCount; i++) {
    const x = (rand() - 0.5) * 380;
    const z = (rand() - 0.5) * 380 - 30;
    const y = getTerrainHeight(x, z);
    const s = 0.6 + rand() * 1.8;
    dummy.position.set(x, y - 0.2, z);
    dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
    dummy.scale.set(s * 1.2, s * 0.8, s);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    const reg = getRegionAt(x, z);
    color.copy(REGION_GROUND_COLORS[reg.id]).lerp(new THREE.Color(0x64748b), 0.6);
    rocks.setColorAt(i, color);
  }
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);
}
