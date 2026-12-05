/**
 * RiversidePark: High-Detail Waterfront Park & Non Nuoc Sculpture Promenade
 * Features normal-mapped lush lawns, chamfered granite pavers, fibrous bark coconut palms,
 * contoured teak wood benches, veined Non Nuoc white marble sculptures, and mosaic observation terrace.
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';

export class RiversidePark {
  public mesh: THREE.Group;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'RiversidePark';

    // 1. MULTI-MAP PBR MATERIALS
    const grassSet = TextureGenerator.clonePBRSet(TextureGenerator.getLawnGrassPBRSet(), 6, 14);
    const grassMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: grassSet.map,
        normalMap: grassSet.normalMap,
        roughness: 0.86,
      }),
      1.05,
      0.65
    );

    const graniteSet = TextureGenerator.clonePBRSet(TextureGenerator.getGranitePBRSet(), 1.8, 28);
    const graniteWalkMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: graniteSet.map,
        normalMap: graniteSet.normalMap,
        roughnessMap: graniteSet.roughnessMap,
        roughness: 0.68,
        metalness: 0.08,
      }),
      1.25,
      0.85
    );

    const marbleSet = TextureGenerator.clonePBRSet(TextureGenerator.getNonNuocMarblePBRSet(), 2, 2);
    const marbleSculptureMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: marbleSet.map,
        normalMap: marbleSet.normalMap,
        roughnessMap: marbleSet.roughnessMap,
        roughness: 0.16,
        metalness: 0.08,
        clearcoat: 0.65,
        clearcoatRoughness: 0.12,
      }),
      0.9,
      1.2
    );

    const teakSet = TextureGenerator.clonePBRSet(TextureGenerator.getTeakWoodPBRSet(), 1, 3);
    const woodMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: teakSet.map,
        normalMap: teakSet.normalMap,
        roughness: 0.54,
        metalness: 0.05,
      }),
      1.0,
      0.75
    );

    const barkSet = TextureGenerator.getPalmBarkPBRSet();
    const palmBarkMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: barkSet.map,
        normalMap: barkSet.normalMap,
        roughness: 0.92,
        metalness: 0.04,
      }),
      1.35,
      0.6
    );

    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.42,
      metalness: 0.86,
    });

    const curbSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 1, 16);
    const curbMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: curbSet.map,
        normalMap: curbSet.normalMap,
        roughness: 0.82,
      }),
      1.0,
      0.7
    );

    // 2. PARK LAWNS & DECORATIVE FLOWER BEDS (North & South of bridge approach)
    [52, -52].forEach((lz) => {
      const curbBorder = new THREE.Mesh(new THREE.BoxGeometry(31.5, 0.22, 76.5), curbMat);
      curbBorder.position.set(-52.5, 3.06, lz);
      curbBorder.receiveShadow = true;
      this.mesh.add(curbBorder);

      const lawn = new THREE.Mesh(new THREE.BoxGeometry(30.8, 0.2, 75.8), grassMat);
      lawn.position.set(-52.5, 3.1, lz);
      lawn.receiveShadow = true;
      this.mesh.add(lawn);
    });

    // 3. WATERFRONT GRANITE PROMENADE (X: -43 to -35.5, Z: -125 to 125)
    const prom = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.2, 250), graniteWalkMat);
    prom.position.set(-39.3, 3.1, 0);
    prom.receiveShadow = true;
    this.mesh.add(prom);

    // 4. REALISTIC ORGANIC COCONUT PALM TREES WITH NORMAL-MAPPED BARK
    const palmPositions = [
      { x: -44, z: 24, scale: 1.1, rotY: 0.3 },
      { x: -44, z: 46, scale: 1.0, rotY: 1.2 },
      { x: -44, z: 68, scale: 1.15, rotY: -0.8 },
      { x: -44, z: -24, scale: 1.05, rotY: 2.1 },
      { x: -44, z: -46, scale: 1.1, rotY: -1.5 },
      { x: -44, z: -68, scale: 0.95, rotY: 0.7 },
      { x: -61, z: 36, scale: 1.2, rotY: 0.4 },
      { x: -61, z: -36, scale: 1.15, rotY: -0.6 },
      { x: -58, z: 64, scale: 1.08, rotY: 1.8 },
      { x: -58, z: -64, scale: 1.05, rotY: -2.0 },
    ];

    palmPositions.forEach((pos) => {
      this.createRealisticPalmTree(pos.x, 3.18, pos.z, pos.scale, pos.rotY, palmBarkMat, curbMat);
    });

    // 5. CONTOURED TEAK WOOD & CAST IRON PARK BENCHES
    const benchZList = [18, 38, 58, 78, -22, -40, -58, -78];
    benchZList.forEach((bz) => {
      const bench = this.createRealisticBench(woodMat, castIronMat);
      bench.position.set(-41.2, 3.2, bz);
      bench.rotation.y = Math.PI / 2;
      this.mesh.add(bench);
    });

    // 6. NON NUOC WHITE MARBLE SCULPTURE INSTALLATIONS (Tượng Đá Non Nước)
    const sculptures = [
      { x: -48, z: 30, scale: 1.3 },
      { x: -48, z: -30, scale: 1.35 },
    ];

    sculptures.forEach((sc) => {
      // Multi-tiered chamfered granite pedestal
      const base1 = new THREE.Mesh(
        new THREE.BoxGeometry(3.0 * sc.scale, 0.35, 3.0 * sc.scale),
        graniteWalkMat
      );
      base1.position.set(sc.x, 3.35, sc.z);
      base1.castShadow = true;
      base1.receiveShadow = true;
      this.mesh.add(base1);

      const base2 = new THREE.Mesh(
        new THREE.BoxGeometry(2.2 * sc.scale, 0.75, 2.2 * sc.scale),
        graniteWalkMat
      );
      base2.position.set(sc.x, 3.9, sc.z);
      base2.castShadow = true;
      this.mesh.add(base2);

      // Brass plaque on pedestal front
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.32, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.88, roughness: 0.25 })
      );
      plaque.position.set(sc.x + 1.11 * sc.scale, 3.92, sc.z);
      this.mesh.add(plaque);

      // Polished Veined Non Nuoc Marble Sculpture
      const statueGeo = new THREE.TorusKnotGeometry(0.85 * sc.scale, 0.26 * sc.scale, 80, 16, 2, 3);
      const statue = new THREE.Mesh(statueGeo, marbleSculptureMat);
      statue.position.set(sc.x, 5.45 * sc.scale, sc.z);
      statue.castShadow = true;
      this.mesh.add(statue);
    });

    // 7. OBSERVATION VIEWPOINT TERRACE (Vọng Cảnh Đài Cầu Rồng - Clear of Spiral Staircase at Z=-11.95!)
    const terraceZ = -19.5;
    const terraceStep1 = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.3, 0.28, 32), graniteWalkMat);
    terraceStep1.position.set(-41.5, 3.24, terraceZ);
    terraceStep1.receiveShadow = true;
    this.mesh.add(terraceStep1);

    const terraceStep2 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.28, 32), marbleSculptureMat);
    terraceStep2.position.set(-41.5, 3.48, terraceZ);
    terraceStep2.receiveShadow = true;
    this.mesh.add(terraceStep2);

    // Decorative stainless railing around terrace
    for (let a = -Math.PI * 0.45; a <= Math.PI * 0.45; a += Math.PI / 10) {
      const rx = -41.5 + Math.cos(a) * 5.0;
      const rz = terraceZ + Math.sin(a) * 5.0;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.98, 8), castIronMat);
      post.position.set(rx, 4.1, rz);
      post.castShadow = true;
      this.mesh.add(post);
    }

    // Coin-operated Tourist Panoramic Binoculars (Ống nhòm ngắm Cầu Rồng)
    const binoGroup = new THREE.Group();
    binoGroup.position.set(-37.2, 3.62, terraceZ);
    const binoStand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 1.35, 10), castIronMat);
    binoStand.position.y = 0.67;
    binoStand.castShadow = true;
    binoGroup.add(binoStand);

    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 });
    [-0.08, 0.08].forEach((zOff) => {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.42, 10), chromeMat);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(0.05, 1.42, zOff);
      binoGroup.add(barrel);
    });
    this.mesh.add(binoGroup);
  }

  private createRealisticPalmTree(
    x: number,
    y: number,
    z: number,
    scale: number,
    rotY: number,
    trunkMat: THREE.Material,
    curbMat: THREE.Material
  ) {
    const palm = new THREE.Group();
    palm.position.set(x, y, z);
    palm.rotation.y = rotY;
    palm.scale.set(scale, scale, scale);

    // Circular stone tree pit collar at base so trunk is grounded cleanly
    const treeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.16, 14), curbMat);
    treeRing.position.y = 0.06;
    treeRing.receiveShadow = true;
    palm.add(treeRing);

    const trunkHeight = 7.4;
    const segments = 10;
    const trunkRadiusBottom = 0.34;
    const trunkRadiusTop = 0.18;

    const trunkGroup = new THREE.Group();
    let currentY = 0;
    let currentLean = 0;

    for (let s = 0; s < segments; s++) {
      const t = s / segments;
      const r1 = THREE.MathUtils.lerp(trunkRadiusBottom, trunkRadiusTop, t);
      const r2 = THREE.MathUtils.lerp(trunkRadiusBottom, trunkRadiusTop, (s + 1) / segments);
      const segH = trunkHeight / segments;

      const segGeo = new THREE.CylinderGeometry(r2, r1, segH + 0.04, 12);
      segGeo.translate(0, segH / 2, 0);
      const segMesh = new THREE.Mesh(segGeo, trunkMat);
      segMesh.position.set(currentLean, currentY, 0);
      segMesh.rotation.z = -0.045;
      segMesh.castShadow = true;
      trunkGroup.add(segMesh);

      currentY += segH;
      currentLean += 0.052;
    }
    palm.add(trunkGroup);

    // 14 Multi-tiered cascading feathery fronds
    const frondDarkMat = new THREE.MeshStandardMaterial({
      color: 0x166534,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    const frondLightMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.48,
      side: THREE.DoubleSide,
    });

    const frondCount = 14;
    for (let f = 0; f < frondCount; f++) {
      const angle = (f / frondCount) * Math.PI * 2 + (f % 3) * 0.08;
      const tier = f % 2;
      const droop = tier === 0 ? 0.62 : 0.42;

      const frondGroup = new THREE.Group();
      frondGroup.position.set(currentLean, currentY, 0);
      frondGroup.rotation.y = angle;

      const stemPoints = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.35, 1.25),
        new THREE.Vector3(0, 0.12, 2.65),
        new THREE.Vector3(0, -0.68, 3.85),
      ];
      const stemCurve = new THREE.CatmullRomCurve3(stemPoints);
      const stemMesh = new THREE.Mesh(
        new THREE.TubeGeometry(stemCurve, 12, 0.032, 6, false),
        trunkMat
      );
      stemMesh.castShadow = true;
      frondGroup.add(stemMesh);

      // Angled V-shaped pinnate leaflets along both sides of the rachis
      for (let l = 1; l <= 8; l++) {
        const u = l / 8;
        const pt = stemCurve.getPointAt(u * 0.95);
        const leafSpan = Math.sin(u * Math.PI) * 0.52 + 0.14;

        [-1, 1].forEach((side) => {
          const leafletGeo = new THREE.PlaneGeometry(leafSpan, 0.24);
          const leaflet = new THREE.Mesh(leafletGeo, tier === 0 ? frondDarkMat : frondLightMat);
          leaflet.position.set(side * leafSpan * 0.46, pt.y - 0.04, pt.z);
          leaflet.rotation.set(droop * 0.5, side * 0.25, -side * 0.38);
          leaflet.castShadow = true;
          frondGroup.add(leaflet);
        });
      }

      palm.add(frondGroup);
    }

    // Tropical Green Coconut Cluster
    const coconutMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.45 });
    for (let c = 0; c < 6; c++) {
      const cAngle = (c / 6) * Math.PI * 2;
      const coconut = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), coconutMat);
      coconut.scale.set(1, 1.25, 1);
      coconut.position.set(
        currentLean + Math.cos(cAngle) * 0.34,
        currentY - 0.24,
        Math.sin(cAngle) * 0.34
      );
      coconut.castShadow = true;
      palm.add(coconut);
    }

    this.mesh.add(palm);
  }

  private createRealisticBench(woodMat: THREE.Material, ironMat: THREE.Material): THREE.Group {
    const bench = new THREE.Group();
    const slatLength = 2.05;
    const slatThickness = 0.038;
    const slatWidth = 0.088;

    for (let i = 0; i < 4; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(slatWidth, slatThickness, slatLength), woodMat);
      slat.position.set(-0.18 + i * 0.115, 0.46, 0);
      slat.castShadow = true;
      bench.add(slat);
    }

    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(slatThickness, slatWidth, slatLength), woodMat);
      slat.position.set(-0.26 - i * 0.015, 0.63 + i * 0.125, 0);
      slat.rotation.z = -0.14;
      slat.castShadow = true;
      bench.add(slat);
    }

    [-slatLength / 2 + 0.14, slatLength / 2 - 0.14].forEach((zPos) => {
      const frontLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.46, 8), ironMat);
      frontLeg.position.set(0.16, 0.23, zPos);
      frontLeg.castShadow = true;
      bench.add(frontLeg);

      const backSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.92, 8), ironMat);
      backSupport.position.set(-0.22, 0.45, zPos);
      backSupport.rotation.z = -0.08;
      backSupport.castShadow = true;
      bench.add(backSupport);

      const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.065), ironMat);
      armRest.position.set(-0.02, 0.66, zPos);
      armRest.castShadow = true;
      bench.add(armRest);
    });

    return bench;
  }
}
