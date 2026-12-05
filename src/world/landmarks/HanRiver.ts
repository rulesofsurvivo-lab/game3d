/**
 * HanRiver (Sông Hàn) - High-Fidelity 3D Water, Stone Quay Balustrades & Multi-Deck Cruisers
 * Features physical clearcoat water with scrolling wave Normal Maps + GLSL vertex waves,
 * weathered stone revetment walls with granite coping, open ornate cast-iron balustrades,
 * twin-globe riverside heritage lamps, and multi-deck Da Nang sightseeing boats.
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';

export class HanRiver {
  public mesh: THREE.Group;
  private waterMesh: THREE.Mesh;
  private waterMaterial: THREE.MeshPhysicalMaterial;
  private waterTexture: THREE.Texture;
  private waterNormalMap: THREE.DataTexture;
  private waveUniform = { value: 0 };
  private lampGlassMat: THREE.MeshStandardMaterial;
  private boatCabinLightMat: THREE.MeshStandardMaterial;
  private cruisers: THREE.Group[] = [];
  private animTimer: number = 0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'HanRiver';

    // 1. MULTI-LAYER PBR WATER WITH TANGENT NORMAL WAVES & VERTEX DISPLACEMENT (Z: -215 to +235)
    const waterGeo = new THREE.PlaneGeometry(70, 450, 64, 160);
    waterGeo.rotateX(-Math.PI / 2);

    this.waterTexture = TextureGenerator.getWaterRippleTexture().clone();
    this.waterTexture.wrapS = THREE.RepeatWrapping;
    this.waterTexture.wrapT = THREE.RepeatWrapping;
    this.waterTexture.repeat.set(4, 25);
    this.waterTexture.colorSpace = THREE.SRGBColorSpace;
    this.waterTexture.needsUpdate = true;

    this.waterNormalMap = TextureGenerator.getWaterWaveNormalMap().clone();
    this.waterNormalMap.wrapS = THREE.RepeatWrapping;
    this.waterNormalMap.wrapT = THREE.RepeatWrapping;
    this.waterNormalMap.repeat.set(7, 42);
    this.waterNormalMap.needsUpdate = true;

    this.waterMaterial = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: this.waterTexture,
        normalMap: this.waterNormalMap,
        color: 0x0f4c75,
        roughness: 0.08,
        metalness: 0.78,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        ior: 1.333,
        reflectivity: 0.95,
        transparent: true,
        opacity: 0.95,
      }),
      1.25,
      1.75
    );

    // Inject multi-harmonic 3D wave vertex displacement + golden horizon shimmer while preserving full PBR reflections
    const waveTimeUniform = this.waveUniform;
    this.waterMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uWaveTime = waveTimeUniform;
      shader.vertexShader = `uniform float uWaveTime;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float riverWave = sin(transformed.x * 0.32 + uWaveTime * 1.9) * 0.055
                        + cos(transformed.z * 0.22 - uWaveTime * 1.5) * 0.048
                        + sin((transformed.x + transformed.z) * 0.45 + uWaveTime * 2.4) * 0.025;
        transformed.y += riverWave;
        `
      );
    };

    this.waterMesh = new THREE.Mesh(waterGeo, this.waterMaterial);
    this.waterMesh.position.set(0, 0.75, 10);
    this.waterMesh.receiveShadow = true;
    this.mesh.add(this.waterMesh);

    // Deep dark river bed
    const bedGeo = new THREE.PlaneGeometry(74, 450);
    bedGeo.rotateX(-Math.PI / 2);
    const bedMesh = new THREE.Mesh(
      bedGeo,
      new THREE.MeshStandardMaterial({ color: 0x06101c, roughness: 0.98 })
    );
    bedMesh.position.set(0, -1.2, 10);
    this.mesh.add(bedMesh);

    // 2. WEATHERED BLOCK STONE EMBANKMENT QUAY WALLS + GRANITE COPING
    const wallSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 2, 42);
    const stoneWallMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: wallSet.map,
        normalMap: wallSet.normalMap,
        roughnessMap: wallSet.roughnessMap,
        roughness: 0.84,
        metalness: 0.1,
      }),
      1.25,
      0.85
    );

    const copingSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 1, 48);
    const copingMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: copingSet.map,
        normalMap: copingSet.normalMap,
        roughnessMap: copingSet.roughnessMap,
        roughness: 0.58,
        metalness: 0.08,
      }),
      1.1,
      0.95,
      true
    );

    const wallGeo = new THREE.BoxGeometry(1.2, 3.2, 450);
    const copingGeo = new THREE.BoxGeometry(1.45, 0.24, 450);

    [-35.6, 35.6].forEach((wx) => {
      const quayWall = new THREE.Mesh(wallGeo, stoneWallMat);
      quayWall.position.set(wx, 1.5, 10);
      quayWall.receiveShadow = true;
      this.mesh.add(quayWall);

      const coping = new THREE.Mesh(copingGeo, copingMat);
      coping.position.set(wx, 3.12, 10);
      coping.castShadow = true;
      coping.receiveShadow = true;
      this.mesh.add(coping);
    });

    // Cast-iron Mooring Bollards
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.86 });
    for (let z = -180; z <= 195; z += 24) {
      if (Math.abs(z) < 14 || Math.abs(z - 135) < 13 || Math.abs(z + 155) < 13) continue;
      [-35.35, 35.35].forEach((bx) => {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.58), bollardMat);
        base.position.set(bx, 3.26, z);
        this.mesh.add(base);

        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.42, 10), bollardMat);
        post.position.set(bx, 3.45, z);
        post.castShadow = true;
        this.mesh.add(post);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bollardMat);
        cap.position.set(bx, 3.66, z);
        this.mesh.add(cap);
      });
    }

    this.lampGlassMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      roughness: 0.15,
    });

    this.boatCabinLightMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.12,
    });

    // 3. OPEN ORNATE RIVERSIDE BALUSTRADES & HERITAGE TWIN-GLOBE LAMPS
    this.createEmbankmentBalustrades(-35.15, 1);
    this.createEmbankmentBalustrades(35.15, -1);

    // 4. MULTI-DECK HAN RIVER SIGHTSEEING CRUISE BOATS
    this.createCruiseBoat(-14, 52, 0.14, 0x0284c7);
    this.createCruiseBoat(16, -54, -0.22, 0x7c3aed);
    this.createCruiseBoat(-12, -116, 0.08, 0x1d4ed8);
    this.createCruiseBoat(14, 172, -0.14, 0xd97706);
  }

  private createEmbankmentBalustrades(xPos: number, dir: number) {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.82,
    });
    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.88,
    });

    // Open gateways at Z=-155 (Cầu Trần Thị Lý), Z=0 (Cầu Rồng), Z=38 East (Cầu Tình Yêu), and Z=135 (Cầu Sông Hàn)
    const segments =
      xPos > 0
        ? [
            { zStart: -192, zEnd: -165.5 },
            { zStart: -144.5, zEnd: -14 },
            { zStart: 14, zEnd: 34.2 },
            { zStart: 41.8, zEnd: 124.5 },
            { zStart: 145.5, zEnd: 205 },
          ]
        : [
            { zStart: -192, zEnd: -165.5 },
            { zStart: -144.5, zEnd: -14 },
            { zStart: 14, zEnd: 124.5 },
            { zStart: 145.5, zEnd: 205 },
          ];

    segments.forEach(({ zStart, zEnd }) => {
      const segLen = zEnd - zStart;
      const centerZ = (zStart + zEnd) / 2;

      // Top handrail & lower rail (open see-through balustrade instead of solid opaque slab!)
      [3.98, 3.38].forEach((ry, idx) => {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(idx === 0 ? 0.14 : 0.08, idx === 0 ? 0.08 : 0.06, segLen),
          ironMat
        );
        rail.position.set(xPos, ry, centerZ);
        rail.castShadow = true;
        this.mesh.add(rail);
      });

      // Vertical ornate spindles & stone newel pillars every 2m
      for (let z = zStart + 1; z <= zEnd - 1; z += 2.0) {
        const isMajorPost = Math.abs(Math.round(z - zStart) % 8) === 0;
        if (isMajorPost) {
          const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 0.24), ironMat);
          pillar.position.set(xPos, 3.62, z);
          pillar.castShadow = true;
          this.mesh.add(pillar);

          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), brassTrimMat);
          finial.position.set(xPos, 4.14, z);
          this.mesh.add(finial);
        } else {
          const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.72, 6), ironMat);
          baluster.position.set(xPos, 3.65, z);
          this.mesh.add(baluster);
        }
      }

      // Twin-Globe Heritage Promenade Street Lamps every 24m
      for (let z = zStart + 12; z <= zEnd - 10; z += 24) {
        this.createHeritageLamp(xPos - dir * 1.35, z, ironMat, brassTrimMat);
      }
    });
  }

  private createHeritageLamp(
    x: number,
    z: number,
    ironMat: THREE.Material,
    brassMat: THREE.Material
  ) {
    const lampGroup = new THREE.Group();
    lampGroup.position.set(x, 3.1, z);

    // Fluted base plinth
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.65, 8), ironMat);
    plinth.position.y = 0.32;
    plinth.castShadow = true;
    lampGroup.add(plinth);

    // Tapered column
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, 3.8, 8), ironMat);
    post.position.y = 2.4;
    post.castShadow = true;
    lampGroup.add(post);

    // Ornate cross-arm
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.15), brassMat);
    crossArm.position.y = 4.25;
    lampGroup.add(crossArm);

    // Twin luminous globes
    [-0.52, 0.52].forEach((zOff) => {
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.14, 8), brassMat);
      holder.position.set(0, 4.34, zOff);
      lampGroup.add(holder);

      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), this.lampGlassMat);
      globe.position.set(0, 4.56, zOff);
      lampGroup.add(globe);
    });

    this.mesh.add(lampGroup);
  }

  private createCruiseBoat(x: number, z: number, rotY: number, accentHex: number) {
    const boatGroup = new THREE.Group();
    boatGroup.position.set(x, 0.75, z);
    boatGroup.rotation.y = rotY;

    const hullWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.15 });
    const hullAccentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.32, metalness: 0.25 });
    const woodSet = TextureGenerator.clonePBRSet(TextureGenerator.getTeakWoodPBRSet(), 2, 4);
    const deckWoodMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: woodSet.map,
        normalMap: woodSet.normalMap,
        roughness: 0.58,
      }),
      1.0,
      0.7
    );
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

    // 1. Main Hull + Pointed Bow Wedge + Waterline Stripe
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.45, 11.5), hullWhiteMat);
    hull.position.y = 0.55;
    hull.castShadow = true;
    boatGroup.add(hull);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.68, 0.35, 11.55), hullAccentMat);
    stripe.position.y = 0.35;
    boatGroup.add(stripe);

    const bowGeo = new THREE.ConeGeometry(3.25, 4.2, 4);
    bowGeo.rotateY(Math.PI / 4);
    bowGeo.rotateX(Math.PI / 2);
    bowGeo.scale(1.0, 0.45, 1.0);
    const bow = new THREE.Mesh(bowGeo, hullWhiteMat);
    bow.position.set(0, 0.62, 7.6);
    bow.castShadow = true;
    boatGroup.add(bow);

    // 2. Teak Wood Main Promenade Deck
    const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 12.2), deckWoodMat);
    mainDeck.position.set(0, 1.32, 0.4);
    boatGroup.add(mainDeck);

    // 3. Lower Passenger Cabin with Panoramic Lit Windows
    const cabinBody = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.65, 8.2), hullWhiteMat);
    cabinBody.position.set(0, 2.18, -0.2);
    cabinBody.castShadow = true;
    boatGroup.add(cabinBody);

    // Glowing panoramic window bands along port & starboard sides
    [-1.82, 1.82].forEach((sideX) => {
      for (let wz = -3.2; wz <= 2.8; wz += 1.5) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.85), this.boatCabinLightMat);
        win.rotation.y = sideX > 0 ? Math.PI / 2 : -Math.PI / 2;
        win.position.set(sideX, 2.25, wz);
        boatGroup.add(win);
      }

      // Orange Lifebuoys (Phao cứu sinh)
      [-2.0, 1.8].forEach((bz) => {
        const buoy = new THREE.Mesh(
          new THREE.TorusGeometry(0.24, 0.07, 8, 16),
          new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })
        );
        buoy.rotation.y = Math.PI / 2;
        buoy.position.set(sideX * 1.02, 1.65, bz);
        boatGroup.add(buoy);
      });
    });

    // 4. Upper Sightseeing Sun Deck, Wheelhouse & Canopy Roof
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.16, 8.8), deckWoodMat);
    upperDeck.position.set(0, 3.06, -0.2);
    boatGroup.add(upperDeck);

    // Captain Wheelhouse at front of upper deck
    const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.25, 2.2), hullWhiteMat);
    wheelhouse.position.set(0, 3.72, 2.6);
    boatGroup.add(wheelhouse);

    // Upper Canopy Awning supported by steel stanchions
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.12, 5.8), hullAccentMat);
    canopy.position.set(0, 4.42, -1.5);
    canopy.castShadow = true;
    boatGroup.add(canopy);

    [-1.65, 1.65].forEach((px) => {
      [-4.0, -1.5, 1.0].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), railMat);
        post.position.set(px, 3.75, pz);
        boatGroup.add(post);
      });
    });

    // 5. Mast & Vietnamese National Flag
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 8), railMat);
    mast.position.set(0, 4.9, 3.4);
    boatGroup.add(mast);

    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.72),
      new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide })
    );
    flag.position.set(0.58, 5.75, 3.4);
    boatGroup.add(flag);

    this.cruisers.push(boatGroup);
    this.mesh.add(boatGroup);
  }

  public setNightMode(isNight: boolean, intensity: number) {
    this.lampGlassMat.emissiveIntensity = isNight ? 1.85 : 0.18;
    this.boatCabinLightMat.emissiveIntensity = isNight ? 1.45 * Math.max(0.6, intensity) : 0.15;
  }

  public update(dt: number) {
    this.animTimer += dt;
    this.waveUniform.value = this.animTimer;

    // Flowing Han River current & dual wave normal drift
    this.waterTexture.offset.y += dt * 0.035;
    this.waterTexture.offset.x = Math.sin(this.animTimer * 0.4) * 0.02;

    this.waterNormalMap.offset.y -= dt * 0.055;
    this.waterNormalMap.offset.x += dt * 0.018;

    // Gentle buoyant roll & pitch on sightseeing cruisers
    this.cruisers.forEach((boat, idx) => {
      const phase = this.animTimer * 1.4 + idx * 1.7;
      boat.position.y = 0.75 + Math.sin(phase) * 0.045;
      boat.rotation.z = Math.cos(phase * 0.85) * 0.018;
    });
  }
}
