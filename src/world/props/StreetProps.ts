/**
 * StreetProps V2.0: High-Detail Vietnamese Urban Infrastructure, Wet-Reflective PBR Roadways,
 * Wind-Swaying 3D Tropical Street Trees, Illuminated Stainless Bollards, Tactile Strips,
 * Cast-Iron Slatted Park Benches, Hydrangea/Hibiscus Stone Planters, and Đà Nẵng Signage.
 */
import * as THREE from 'three';
import { TextureGenerator } from '../textures/TextureGenerator';

export class StreetProps {
  public mesh: THREE.Group;
  public streetLamps: THREE.Mesh[] = [];
  public bollardGlowMats: THREE.MeshStandardMaterial[] = [];

  private static windUniform = { value: 0 };
  private static canopyMats: THREE.MeshStandardMaterial[] = [];
  private static signalTimer: number = 0;

  // Shared live traffic signal materials for North-South ('ns') and East-West ('ew') axes
  private static nsRedMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 0.08, roughness: 0.2 });
  private static nsAmberMat = new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xf59e0b, emissiveIntensity: 0.08, roughness: 0.2 });
  private static nsGreenMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x10b981, emissiveIntensity: 1.5, roughness: 0.2 });
  private static ewRedMat = new THREE.MeshStandardMaterial({ color: 0x450a0a, emissive: 0xef4444, emissiveIntensity: 1.5, roughness: 0.2 });
  private static ewAmberMat = new THREE.MeshStandardMaterial({ color: 0x451a03, emissive: 0xf59e0b, emissiveIntensity: 0.08, roughness: 0.2 });
  private static ewGreenMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, emissive: 0x10b981, emissiveIntensity: 0.08, roughness: 0.2 });

  public static updateWind(dt: number) {
    this.windUniform.value += dt;
    this.signalTimer = (this.signalTimer + dt) % 24.0;
    const t = this.signalTimer;

    // 24s 4-stage signal cycle:
    // 0..10s: NS Green, EW Red | 10..12s: NS Amber, EW Red | 12..22s: NS Red, EW Green | 22..24s: NS Red, EW Amber
    const nsState = t < 10.0 ? 'green' : t < 12.0 ? 'amber' : 'red';
    const ewState = t < 12.0 ? 'red' : t < 22.0 ? 'green' : 'amber';

    this.nsGreenMat.emissiveIntensity = nsState === 'green' ? 1.55 : 0.06;
    this.nsAmberMat.emissiveIntensity = nsState === 'amber' ? 1.55 : 0.06;
    this.nsRedMat.emissiveIntensity = nsState === 'red' ? 1.55 : 0.06;

    this.ewGreenMat.emissiveIntensity = ewState === 'green' ? 1.55 : 0.06;
    this.ewAmberMat.emissiveIntensity = ewState === 'amber' ? 1.55 : 0.06;
    this.ewRedMat.emissiveIntensity = ewState === 'red' ? 1.55 : 0.06;
  }

  public static isSignalGreen(axis: 'ns' | 'ew'): boolean {
    const t = this.signalTimer;
    return axis === 'ns' ? t < 10.2 : t >= 12.0 && t < 22.2;
  }

  private static getWindFoliageMaterial(hexColor: number, textured: boolean = true): THREE.MeshStandardMaterial {
    const cacheKey = `${hexColor}_${textured ? 'tex' : 'plain'}`;
    const existing = this.canopyMats.find((m) => m.userData.cacheKey === cacheKey);
    if (existing) return existing;

    const foliageSet = textured
      ? TextureGenerator.clonePBRSet(TextureGenerator.getFoliageCanopyPBRSet(), 2, 2)
      : undefined;

    const mat = new THREE.MeshStandardMaterial({
      color: hexColor,
      map: foliageSet?.map,
      normalMap: foliageSet?.normalMap,
      roughnessMap: foliageSet?.roughnessMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughness: 0.72,
      metalness: 0.02,
    });
    mat.userData.cacheKey = cacheKey;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = StreetProps.windUniform;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec4 worldPosTmp = modelMatrix * vec4(transformed, 1.0);
        float swayWeight = clamp((worldPosTmp.y - 4.2) * 0.22, 0.0, 1.0);
        transformed.x += sin(uWindTime * 1.65 + worldPosTmp.x * 0.45 + worldPosTmp.z * 0.35) * 0.08 * swayWeight;
        transformed.z += cos(uWindTime * 1.35 + worldPosTmp.z * 0.4 + worldPosTmp.x * 0.25) * 0.065 * swayWeight;
        `
      );
    };
    this.canopyMats.push(mat);
    return mat;
  }

  private computeCleanSegments(
    rangeMin: number,
    rangeMax: number,
    gaps: number[],
    gapHalfWidth: number
  ): Array<[number, number]> {
    if (!gaps.length) return [[rangeMin, rangeMax]];
    const sorted = [...gaps].sort((a, b) => a - b);
    const segments: Array<[number, number]> = [];
    let cursor = rangeMin;

    for (const g of sorted) {
      const gStart = g - gapHalfWidth;
      const gEnd = g + gapHalfWidth;
      if (gEnd <= cursor) continue;
      if (gStart > rangeMax) break;
      if (gStart > cursor + 0.5) {
        segments.push([cursor, Math.min(rangeMax, gStart)]);
      }
      cursor = Math.max(cursor, gEnd);
    }
    if (cursor < rangeMax - 0.5) {
      segments.push([cursor, rangeMax]);
    }
    return segments;
  }

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'StreetPropsGroupV2';
  }

  /**
   * Flush wet-reflective asphalt intersection apron connecting bridge approaches (±71m) seamlessly
   * into riverside avenues (±78m) with zero concrete curb speed-bumps or grass gaps.
   */
  public createBridgeIntersectionApron(
    centerZ: number,
    minX: number,
    maxX: number,
    widthZ: number = 16.4
  ): THREE.Group {
    const group = new THREE.Group();
    const lenX = Math.abs(maxX - minX);
    const midX = (minX + maxX) * 0.5;

    const asphaltSet = TextureGenerator.clonePBRSet(
      TextureGenerator.getAsphaltPBRSet(),
      Math.max(1, Math.round(lenX / 6)),
      2
    );
    const asphaltMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        aoMap: asphaltSet.aoMap,
        aoMapIntensity: 0.5,
        roughness: 0.72,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      1.1,
      1.05,
      true
    );

    const apronGeo = new THREE.PlaneGeometry(lenX, widthZ);
    apronGeo.rotateX(-Math.PI / 2);
    const apron = new THREE.Mesh(apronGeo, asphaltMat);
    apron.position.set(midX, 3.013, centerZ);
    apron.receiveShadow = true;
    group.add(apron);

    this.mesh.add(group);
    return group;
  }

  /**
   * Realistic 4-lane PBR Asphalt Roadway (14m width) with wet/sunset clearcoat reflections,
   * segmented stone curbs (open at cross-street & bridge intersections!), storm drains, manholes, and crosswalks.
   */
  public createRoadway(
    centerX: number,
    startZ: number,
    endZ: number,
    roadWidth: number = 14.0,
    extraCrosswalkZs: number[] = [],
    intersectionGapsZ: number[] = [-155, -112, 0, 76, 135]
  ): THREE.Group {
    const roadGroup = new THREE.Group();
    const minZ = Math.min(startZ, endZ);
    const maxZ = Math.max(startZ, endZ);
    const length = maxZ - minZ;
    const midZ = (startZ + endZ) / 2;

    const curbSegments = this.computeCleanSegments(minZ, maxZ, intersectionGapsZ, 9.6);

    // 1. Wet-Reflective Multi-Map PBR Basalt Asphalt Surface
    const asphaltSet = TextureGenerator.clonePBRSet(
      TextureGenerator.getAsphaltPBRSet(),
      2,
      Math.max(2, Math.round(length / 8))
    );
    const asphaltMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        aoMap: asphaltSet.aoMap,
        aoMapIntensity: 0.55,
        roughness: 0.72,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.22,
      }),
      1.1,
      1.05,
      true
    );

    const roadGeo = new THREE.PlaneGeometry(roadWidth, length);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
    roadMesh.position.set(centerX, 3.01, midZ);
    roadMesh.receiveShadow = true;
    roadGroup.add(roadMesh);

    // 2. Segmented Chamfered Concrete Curbs (open at every cross-street & bridge entrance!)
    const curbSet = TextureGenerator.clonePBRSet(
      TextureGenerator.getConcreteWallPBRSet(),
      1,
      Math.max(2, Math.round(length / 10))
    );
    const curbMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: curbSet.map,
        normalMap: curbSet.normalMap,
        aoMap: curbSet.aoMap,
        roughness: 0.76,
      }),
      1.0,
      0.75,
      true
    );

    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.34,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const isInsideGap = (zVal: number) =>
      intersectionGapsZ.some((g) => Math.abs(zVal - g) < 9.8);

    [-1, 1].forEach((sign) => {
      for (const [segZ1, segZ2] of curbSegments) {
        const segLen = segZ2 - segZ1;
        const segMid = (segZ1 + segZ2) * 0.5;
        const curbGeo = new THREE.BoxGeometry(0.34, 0.17, segLen);
        const curb = new THREE.Mesh(curbGeo, curbMat);
        curb.position.set(centerX + sign * (roadWidth / 2 + 0.17), 3.085, segMid);
        curb.castShadow = true;
        curb.receiveShadow = true;
        roadGroup.add(curb);
      }

      for (let gz = minZ + 18; gz <= maxZ - 18; gz += 26) {
        if (isInsideGap(gz)) continue;
        const grateGeo = new THREE.PlaneGeometry(0.44, 0.96);
        grateGeo.rotateX(-Math.PI / 2);
        const grate = new THREE.Mesh(grateGeo, ironMat);
        grate.position.set(centerX + sign * (roadWidth / 2 - 0.3), 3.016, gz);
        roadGroup.add(grate);
      }
    });

    // Round cast-iron manhole covers along inner lane
    for (let mz = minZ + 32; mz <= maxZ - 32; mz += 48) {
      if (isInsideGap(mz)) continue;
      const manhole = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.014, 16), ironMat);
      manhole.position.set(centerX + 1.8, 3.015, mz);
      roadGroup.add(manhole);
    }

    // 3. Segmented Double Center Median Lines & White Edge Lines (cleanly broken inside intersections!)
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const whiteLineMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.38,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    for (const [segZ1, segZ2] of curbSegments) {
      const segLen = segZ2 - segZ1;
      const segMid = (segZ1 + segZ2) * 0.5;

      [-0.15, 0.15].forEach((offset) => {
        const lineGeo = new THREE.PlaneGeometry(0.11, segLen);
        lineGeo.rotateX(-Math.PI / 2);
        const line = new THREE.Mesh(lineGeo, yellowMat);
        line.position.set(centerX + offset, 3.016, segMid);
        roadGroup.add(line);
      });

      [-roadWidth / 2 + 0.55, roadWidth / 2 - 0.55].forEach((edgeX) => {
        const edgeGeo = new THREE.PlaneGeometry(0.12, segLen);
        edgeGeo.rotateX(-Math.PI / 2);
        const edgeLine = new THREE.Mesh(edgeGeo, whiteLineMat);
        edgeLine.position.set(centerX + edgeX, 3.016, segMid);
        roadGroup.add(edgeLine);
      });
    }

    // 4. White Dashed Lane Dividers (skipping intersection boxes)
    [-3.5, 3.5].forEach((laneX) => {
      const dashLength = 3.8;
      const totalPeriod = 8.0;
      const count = Math.floor(length / totalPeriod);

      for (let i = 0; i < count; i++) {
        const dashZ = minZ + i * totalPeriod + dashLength / 2;
        if (isInsideGap(dashZ)) continue;
        const dashGeo = new THREE.PlaneGeometry(0.15, dashLength);
        dashGeo.rotateX(-Math.PI / 2);
        const dash = new THREE.Mesh(dashGeo, whiteLineMat);
        dash.position.set(centerX + laneX, 3.017, dashZ);
        roadGroup.add(dash);
      }
    });

    // 5. Crisp Zebra Crosswalks & Stop Lines
    const crosswalks = [-14, 14, -26, 26, ...extraCrosswalkZs];
    crosswalks.forEach((crossZ) => {
      if (crossZ < minZ + 6 || crossZ > maxZ - 6) return;
      const stopLineGeo = new THREE.PlaneGeometry(roadWidth - 1.1, 0.36);
      stopLineGeo.rotateX(-Math.PI / 2);
      const stopLine = new THREE.Mesh(stopLineGeo, whiteLineMat);
      stopLine.position.set(centerX, 3.019, crossZ + (crossZ >= 0 ? 3.4 : -3.4));
      roadGroup.add(stopLine);

      for (let x = -roadWidth / 2 + 1.15; x <= roadWidth / 2 - 1.15; x += 1.18) {
        const stripeGeo = new THREE.PlaneGeometry(0.62, 4.4);
        stripeGeo.rotateX(-Math.PI / 2);
        const stripe = new THREE.Mesh(stripeGeo, whiteLineMat);
        stripe.position.set(centerX + x, 3.019, crossZ);
        roadGroup.add(stripe);
      }
    });

    this.mesh.add(roadGroup);
    return roadGroup;
  }

  /**
   * East-West asphalt boulevard/cross-street with segmented curbs at North-South avenue intersections
   */
  public createEastWestRoadway(
    centerZ: number,
    startX: number,
    endX: number,
    roadWidth: number = 14.0,
    intersectionGapsX: number[] = []
  ): THREE.Group {
    const roadGroup = new THREE.Group();
    const minX = Math.min(startX, endX);
    const maxX = Math.max(startX, endX);
    const length = maxX - minX;
    const midX = (startX + endX) / 2;

    const curbSegments = this.computeCleanSegments(minX, maxX, intersectionGapsX, 8.8);
    const isInsideGapX = (xVal: number) =>
      intersectionGapsX.some((gx) => Math.abs(xVal - gx) < 9.0);

    const asphaltSet = TextureGenerator.clonePBRSet(
      TextureGenerator.getAsphaltPBRSet(),
      Math.max(2, Math.round(length / 8)),
      2
    );
    const asphaltMat = TextureGenerator.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: asphaltSet.map,
        normalMap: asphaltSet.normalMap,
        roughnessMap: asphaltSet.roughnessMap,
        aoMap: asphaltSet.aoMap,
        aoMapIntensity: 0.55,
        roughness: 0.72,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      1.1,
      1.05,
      true
    );
    const roadGeo = new THREE.PlaneGeometry(length, roadWidth);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
    roadMesh.position.set(midX, 3.014, centerZ);
    roadMesh.receiveShadow = true;
    roadGroup.add(roadMesh);

    const curbSet = TextureGenerator.clonePBRSet(
      TextureGenerator.getConcreteWallPBRSet(),
      Math.max(2, Math.round(length / 8)),
      1
    );
    const curbMat = TextureGenerator.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: curbSet.map,
        normalMap: curbSet.normalMap,
        aoMap: curbSet.aoMap,
        roughness: 0.76,
      }),
      1.0,
      0.75,
      true
    );

    [-1, 1].forEach((sign) => {
      for (const [segX1, segX2] of curbSegments) {
        const segLen = segX2 - segX1;
        const segMid = (segX1 + segX2) * 0.5;
        const curb = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.17, 0.34), curbMat);
        curb.position.set(segMid, 3.085, centerZ + sign * (roadWidth / 2 + 0.17));
        curb.castShadow = true;
        curb.receiveShadow = true;
        roadGroup.add(curb);
      }
    });

    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.42,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    for (const [segX1, segX2] of curbSegments) {
      const segLen = segX2 - segX1;
      const segMid = (segX1 + segX2) * 0.5;
      [-0.15, 0.15].forEach((offset) => {
        const lineGeo = new THREE.PlaneGeometry(segLen, 0.11);
        lineGeo.rotateX(-Math.PI / 2);
        const line = new THREE.Mesh(lineGeo, yellowMat);
        line.position.set(segMid, 3.02, centerZ + offset);
        roadGroup.add(line);
      });
    }

    const whiteLineMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.38,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const laneHalf = roadWidth >= 16 ? 4.2 : 3.4;
    [-laneHalf, laneHalf].forEach((laneZ) => {
      const dashLen = 3.8;
      const period = 8.0;
      const count = Math.floor(length / period);
      for (let i = 0; i < count; i++) {
        const dx = minX + i * period + dashLen / 2;
        if (isInsideGapX(dx)) continue;
        const dashGeo = new THREE.PlaneGeometry(dashLen, 0.15);
        dashGeo.rotateX(-Math.PI / 2);
        const dash = new THREE.Mesh(dashGeo, whiteLineMat);
        dash.position.set(dx, 3.021, centerZ + laneZ);
        roadGroup.add(dash);
      }
    });

    [minX + 5.2, maxX - 5.2].forEach((cx) => {
      if (length < 22 || isInsideGapX(cx)) return;
      for (let z = -roadWidth / 2 + 1.1; z <= roadWidth / 2 - 1.1; z += 1.2) {
        const stripeGeo = new THREE.PlaneGeometry(4.0, 0.62);
        stripeGeo.rotateX(-Math.PI / 2);
        const stripe = new THREE.Mesh(stripeGeo, whiteLineMat);
        stripe.position.set(cx, 3.022, centerZ + z);
        roadGroup.add(stripe);
      }
    });

    this.mesh.add(roadGroup);
    return roadGroup;
  }

  /**
   * Natural Multi-Layered 3D Tropical Urban Shade Tree (Cây Bàng / Sao Đen / Bằng Lăng Đà Nẵng)
   * Built as a 14-part botanical composite: cast-iron tree grate + stone collar, flared LatheGeometry
   * root base, curved organic trunk + 5 spreading boughs, 11 layered dappled PBR leaf-cluster pads,
   * and delicate tropical blossom panicles nestled naturally on sunlit green foliage (zero clay spheres!).
   */
  public createTropicalStreetTree(
    x: number,
    y: number,
    z: number,
    scale: number = 1.0,
    blossomVariant: 'green' | 'bougainvillea' | 'lagerstroemia' = 'green'
  ): THREE.Group {
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    tree.scale.setScalar(scale);

    // 1. Stone tree-pit collar + slotted dark cast-iron urban tree grate
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.84 });
    const grateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.42 });
    const pitRim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 1.56), collarMat);
    pitRim.position.y = 0.05;
    pitRim.receiveShadow = true;
    const ironGrate = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.11, 1.34), grateMat);
    ironGrate.position.y = 0.055;
    ironGrate.receiveShadow = true;
    tree.add(pitRim, ironGrate);

    // 2. Flared Root Buttress Collar (LatheGeometry) + Curved Organic Trunk + 5 Spreading Boughs
    const barkSet = TextureGenerator.getPalmBarkPBRSet();
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkSet.map,
      normalMap: barkSet.normalMap,
      color: 0x523d2e,
      roughness: 0.9,
    });

    const rootProfile = [
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.31, 0.32),
      new THREE.Vector2(0.24, 0.85),
    ];
    const rootBase = new THREE.Mesh(new THREE.LatheGeometry(rootProfile, 10), barkMat);
    rootBase.castShadow = true;
    rootBase.receiveShadow = true;
    tree.add(rootBase);

    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.65, 0),
      new THREE.Vector3(0.09, 2.0, -0.06),
      new THREE.Vector3(-0.07, 3.45, 0.07),
      new THREE.Vector3(0.04, 4.75, 0.0),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 9, 0.21, 8, false), barkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const limbDirs = [
      new THREE.Vector3(1.65, 5.75, 0.95),
      new THREE.Vector3(-1.55, 5.65, 0.88),
      new THREE.Vector3(0.25, 5.95, -1.6),
      new THREE.Vector3(-1.15, 6.15, -1.05),
      new THREE.Vector3(1.15, 6.25, -0.75),
    ];
    limbDirs.forEach((endPt, idx) => {
      const forkY = 3.55 + (idx % 2) * 0.45;
      const limbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, forkY, 0),
        new THREE.Vector3(endPt.x * 0.52, (forkY + endPt.y) * 0.5 + 0.18, endPt.z * 0.52),
        endPt,
      ]);
      const limb = new THREE.Mesh(new THREE.TubeGeometry(limbCurve, 6, 0.095, 6, false), barkMat);
      limb.castShadow = true;
      tree.add(limb);
    });

    // 3. Layered Flattened Botanical Canopy Pads with Dappled Leaf PBR Map & Wind Sway
    const deepLeafMat = StreetProps.getWindFoliageMaterial(0x1f5130, true);
    const midLeafMat = StreetProps.getWindFoliageMaterial(0x2d6e3e, true);
    const sunlitLeafMat = StreetProps.getWindFoliageMaterial(0x428a4c, true);

    const boughLayers = [
      // Lower shaded bough tier (wide horizontal tropical umbrella spread)
      { x: 1.75, y: 5.55, z: 1.0, rx: 1.55, ry: 0.62, rz: 1.42, mat: deepLeafMat },
      { x: -1.65, y: 5.5, z: 0.92, rx: 1.5, ry: 0.6, rz: 1.38, mat: deepLeafMat },
      { x: 0.25, y: 5.7, z: -1.68, rx: 1.62, ry: 0.64, rz: 1.45, mat: midLeafMat },
      { x: -1.25, y: 5.85, z: -1.1, rx: 1.42, ry: 0.58, rz: 1.35, mat: deepLeafMat },
      { x: 1.3, y: 5.9, z: -0.82, rx: 1.4, ry: 0.58, rz: 1.32, mat: midLeafMat },
      // Mid overlapping foliage tier
      { x: 0.75, y: 6.35, z: 0.55, rx: 1.68, ry: 0.68, rz: 1.55, mat: midLeafMat },
      { x: -0.78, y: 6.3, z: 0.45, rx: 1.62, ry: 0.66, rz: 1.5, mat: sunlitLeafMat },
      { x: 0.0, y: 6.45, z: -0.75, rx: 1.65, ry: 0.66, rz: 1.52, mat: midLeafMat },
      // Upper sunlit crown tier
      { x: 0.45, y: 6.95, z: 0.15, rx: 1.38, ry: 0.58, rz: 1.32, mat: sunlitLeafMat },
      { x: -0.42, y: 6.9, z: -0.2, rx: 1.32, ry: 0.56, rz: 1.28, mat: sunlitLeafMat },
      { x: 0.0, y: 7.32, z: 0.0, rx: 1.15, ry: 0.5, rz: 1.12, mat: sunlitLeafMat },
    ];

    const leafClusterGeo = new THREE.IcosahedronGeometry(1.0, 1);
    boughLayers.forEach((c, idx) => {
      const pad = new THREE.Mesh(leafClusterGeo, c.mat);
      pad.position.set(c.x, c.y, c.z);
      pad.scale.set(c.rx, c.ry, c.rz);
      pad.rotation.set((idx % 3) * 0.12 - 0.1, idx * 1.15, ((idx + 1) % 3) * 0.1 - 0.08);
      pad.castShadow = true;
      pad.receiveShadow = true;
      tree.add(pad);
    });

    // 4. Delicate Natural Tropical Blossom Sprays (Hoa giấy hồng / Bằng lăng tím nhạt điểm xuyết trên nền lá xanh)
    if (blossomVariant !== 'green') {
      const bloomHex = blossomVariant === 'bougainvillea' ? 0xf472b6 : 0xc084fc;
      const bloomMat = StreetProps.getWindFoliageMaterial(bloomHex, false);
      const bloomGeo = new THREE.DodecahedronGeometry(0.28, 0);
      const sprayCoords = [
        [1.85, 5.92, 1.05],
        [-1.62, 5.88, 0.95],
        [0.85, 6.78, 0.62],
        [-0.82, 6.72, 0.48],
        [0.28, 6.12, -1.65],
        [0.12, 7.52, 0.1],
      ];
      sprayCoords.forEach(([bx, by, bz], bIdx) => {
        const spray = new THREE.Mesh(bloomGeo, bloomMat);
        spray.position.set(bx, by, bz);
        spray.scale.set(1.35, 0.58, 1.25);
        spray.rotation.y = bIdx * 0.9;
        tree.add(spray);
      });
    }

    this.mesh.add(tree);
    return tree;
  }

  /**
   * Illuminated Brushed Stainless-Steel Sidewalk Bollards (Trụ đèn LED inox vỉa hè Đà Nẵng)
   * Matches the glowing warm sidewalk bollards lining the avenue in all 4 reference images!
   */
  public createSidewalkBollardRow(x: number, y: number, zPositions: number[]) {
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.88,
      roughness: 0.2,
    });
    const baseCollarMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.7,
      roughness: 0.35,
    });
    const ledGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.15,
    });
    this.bollardGlowMats.push(ledGlowMat);

    const shaftGeo = new THREE.CylinderGeometry(0.11, 0.115, 0.56, 14);
    const lensGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.14, 14);
    const capGeo = new THREE.CylinderGeometry(0.112, 0.112, 0.06, 14);
    const collarGeo = new THREE.CylinderGeometry(0.14, 0.15, 0.04, 14);

    for (const bz of zPositions) {
      const bollard = new THREE.Group();
      bollard.position.set(x, y, bz);

      const collar = new THREE.Mesh(collarGeo, baseCollarMat);
      collar.position.y = 0.02;
      const shaft = new THREE.Mesh(shaftGeo, steelMat);
      shaft.position.y = 0.3;
      shaft.castShadow = true;
      const lens = new THREE.Mesh(lensGeo, ledGlowMat);
      lens.position.y = 0.65;
      const cap = new THREE.Mesh(capGeo, steelMat);
      cap.position.y = 0.75;

      bollard.add(collar, shaft, lens, cap);
      this.mesh.add(bollard);
    }
  }

  /**
   * Sidewalk Tactile Blind-Guide Paving Strip (Lối gạch dẫn hướng người khiếm thị trên vỉa hè)
   */
  public createTactilePavingStrip(x: number, y: number, startZ: number, endZ: number) {
    const len = Math.abs(endZ - startZ);
    const midZ = (startZ + endZ) * 0.5;
    const stripMat = new THREE.MeshStandardMaterial({
      color: 0x9ca3af,
      roughness: 0.58,
      metalness: 0.12,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const stripGeo = new THREE.BoxGeometry(0.42, 0.012, len);
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(x, y + 0.006, midZ);
    strip.receiveShadow = true;
    this.mesh.add(strip);
  }

  /**
   * Sculpted Cast-Iron & Slatted Teak Park Bench (Ghế gỗ công viên tay vịn gang đúc)
   */
  public createParkBench(x: number, y: number, z: number, rotY: number = 0): THREE.Group {
    const bench = new THREE.Group();
    bench.position.set(x, y, z);
    bench.rotation.y = rotY;

    const teakSet = TextureGenerator.getTeakWoodPBRSet();
    const woodMat = new THREE.MeshStandardMaterial({
      map: teakSet.map,
      normalMap: teakSet.normalMap,
      roughness: 0.56,
    });
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x18202c,
      metalness: 0.78,
      roughness: 0.36,
    });

    // 3 Cast-iron frame legs + curved armrests
    [-0.82, 0, 0.82].forEach((lx) => {
      const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.065), ironMat);
      frontLeg.position.set(lx, 0.22, 0.2);
      const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.86, 0.065), ironMat);
      backLeg.position.set(lx, 0.43, -0.22);
      backLeg.rotation.x = -0.14;
      const seatSupport = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.05, 0.5), ironMat);
      seatSupport.position.set(lx, 0.42, 0);
      bench.add(frontLeg, backLeg, seatSupport);

      if (lx !== 0) {
        const arm = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.026, 8, 14, Math.PI), ironMat);
        arm.rotation.y = Math.PI / 2;
        arm.position.set(lx, 0.46, -0.02);
        bench.add(arm);
      }
    });

    // 4 Seat slats + 4 angled backrest slats
    const slatGeo = new THREE.BoxGeometry(1.88, 0.032, 0.095);
    for (let s = 0; s < 4; s++) {
      const seatSlat = new THREE.Mesh(slatGeo, woodMat);
      seatSlat.position.set(0, 0.455, -0.15 + s * 0.115);
      seatSlat.castShadow = true;
      seatSlat.receiveShadow = true;
      bench.add(seatSlat);

      const backSlat = new THREE.Mesh(slatGeo, woodMat);
      backSlat.position.set(0, 0.56 + s * 0.105, -0.21 - s * 0.018);
      backSlat.rotation.x = -0.16;
      backSlat.castShadow = true;
      bench.add(backSlat);
    }

    this.mesh.add(bench);
    return bench;
  }

  /**
   * Cut-Granite Flower Planter Box with Hydrangeas / Hibiscus & Warm Garden Lantern
   * (Bồn hoa cẩm tú cầu tím hồng & hoa dâm bụt cam ven sông Đà Nẵng)
   */
  public createFlowerPlanter(
    x: number,
    y: number,
    z: number,
    width: number = 2.4,
    depth: number = 1.15,
    variant: 'hydrangea' | 'hibiscus' = 'hydrangea'
  ): THREE.Group {
    const planter = new THREE.Group();
    planter.position.set(x, y, z);

    const stoneSet = TextureGenerator.clonePBRSet(TextureGenerator.getConcreteWallPBRSet(), 2, 1);
    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneSet.map,
      normalMap: stoneSet.normalMap,
      color: 0x94a3b8,
      roughness: 0.78,
    });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.96 });

    const box = new THREE.Mesh(new THREE.BoxGeometry(width, 0.46, depth), stoneMat);
    box.position.y = 0.23;
    box.castShadow = true;
    box.receiveShadow = true;

    const coping = new THREE.Mesh(new THREE.BoxGeometry(width + 0.1, 0.06, depth + 0.1), stoneMat);
    coping.position.y = 0.47;

    const soil = new THREE.Mesh(new THREE.BoxGeometry(width - 0.16, 0.05, depth - 0.16), soilMat);
    soil.position.y = 0.45;
    planter.add(box, coping, soil);

    const leafMat = StreetProps.getWindFoliageMaterial(0x1f6335);
    const bloomColors =
      variant === 'hydrangea'
        ? [0xc084fc, 0xe879f9, 0xf472b6]
        : [0xf97316, 0xef4444, 0xfb923c];

    const moundCount = Math.max(3, Math.round(width * 1.8));
    const bushGeo = new THREE.DodecahedronGeometry(0.32, 1);
    const bloomGeo = new THREE.SphereGeometry(0.11, 8, 8);

    for (let i = 0; i < moundCount; i++) {
      const bx = -width * 0.36 + (i / Math.max(1, moundCount - 1)) * (width * 0.72);
      const bz = ((i % 2) - 0.5) * (depth * 0.34);
      const bush = new THREE.Mesh(bushGeo, leafMat);
      bush.position.set(bx, 0.62, bz);
      bush.scale.set(1.25, 0.85, 1.15);
      bush.castShadow = true;
      planter.add(bush);

      // 3 Vibrant flower clusters per bush mound
      for (let f = 0; f < 3; f++) {
        const fMat = new THREE.MeshStandardMaterial({
          color: bloomColors[(i + f) % bloomColors.length],
          roughness: 0.55,
        });
        const bloom = new THREE.Mesh(bloomGeo, fMat);
        const angle = (f / 3) * Math.PI * 2 + i;
        bloom.position.set(
          bx + Math.cos(angle) * 0.18,
          0.78 + (f % 2) * 0.06,
          bz + Math.sin(angle) * 0.16
        );
        planter.add(bloom);
      }
    }

    // Mini warm garden lantern inside planter
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    });
    this.bollardGlowMats.push(lampMat);
    const miniPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.045, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 })
    );
    miniPost.position.set(width * 0.36, 0.62, depth * 0.22);
    const miniLens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), lampMat);
    miniLens.position.set(width * 0.36, 0.84, depth * 0.22);
    planter.add(miniPost, miniLens);

    this.mesh.add(planter);
    return planter;
  }

  /**
   * Architectural Dark-Granite "ĐÀ NẴNG RIVERSIDE" Monument Sign (seen in reference image 4)
   */
  public createMonumentSign(x: number, y: number, z: number, rotY: number = 0) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.rotation.y = rotY;

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.38,
      metalness: 0.25,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 0.65), stoneMat);
    plinth.position.y = 0.11;
    const monolith = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.05, 0.36), stoneMat);
    monolith.position.y = 0.72;
    monolith.castShadow = true;
    group.add(plinth, monolith);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 220;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 512, 220);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, 484, 192);

      // Wave emblem
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 7;
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        ctx.moveTo(52, 82 + w * 26);
        ctx.quadraticCurveTo(82, 66 + w * 26, 112, 82 + w * 26);
        ctx.quadraticCurveTo(142, 98 + w * 26, 172, 82 + w * 26);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText('ĐÀ NẴNG', 200, 106);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 28px sans-serif';
      ctx.fillText('RIVERSIDE PROMENADE', 200, 152);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });

    [-0.185, 0.185].forEach((zOff) => {
      const plateGeo = new THREE.PlaneGeometry(2.38, 0.94);
      if (zOff < 0) plateGeo.rotateY(Math.PI);
      const plate = new THREE.Mesh(plateGeo, faceMat);
      plate.position.set(0, 0.72, zOff);
      group.add(plate);
    });

    this.mesh.add(group);
  }

  /**
   * Vietnamese Urban Concrete Utility / Power Pole (Cột điện đô thị)
   */
  public createUtilityPole(x: number, y: number, z: number) {
    const poleGroup = new THREE.Group();
    poleGroup.position.set(x, y, z);

    const concMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 8.2, 10), concMat);
    pole.position.y = 4.1;
    pole.castShadow = true;
    poleGroup.add(pole);

    [6.8, 7.6].forEach((cy) => {
      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.08), steelMat);
      crossArm.position.y = cy;
      poleGroup.add(crossArm);

      [-0.65, 0, 0.65].forEach((ix) => {
        const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 8), concMat);
        insulator.position.set(ix, cy + 0.11, 0);
        poleGroup.add(insulator);
      });
    });

    this.mesh.add(poleGroup);
  }

  /**
   * Da Nang Iconic Blue Street Name Sign (Biển tên đường Đà Nẵng)
   */
  public createStreetNameSign(x: number, y: number, z: number, streetName: string, rotY: number = 0) {
    const signGroup = new THREE.Group();
    signGroup.position.set(x, y, z);
    signGroup.rotation.y = rotY;

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.28 });
    const poleGeo = new THREE.CylinderGeometry(0.045, 0.055, 3.2, 10);
    poleGeo.translate(0, 1.6, 0);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.castShadow = true;
    signGroup.add(pole);

    const boardMat = new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.35 });
    const boardGeo = new THREE.BoxGeometry(1.02, 0.38, 0.04);
    const board = new THREE.Mesh(boardGeo, boardMat);
    board.position.set(0, 3.0, 0);
    board.castShadow = true;
    signGroup.add(board);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 176;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(0, 0, 512, 176);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 492, 156);
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ĐƯỜNG', 256, 52);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(streetName.replace(/^Đường\s+/i, ''), 256, 118);
    }
    const textTex = new THREE.CanvasTexture(canvas);
    textTex.colorSpace = THREE.SRGBColorSpace;
    const textMat = new THREE.MeshBasicMaterial({ map: textTex });

    [-0.024, 0.024].forEach((zOff) => {
      const plateGeo = new THREE.PlaneGeometry(0.98, 0.34);
      if (zOff < 0) plateGeo.rotateY(Math.PI);
      const plate = new THREE.Mesh(plateGeo, textMat);
      plate.position.set(0, 3.0, zOff);
      signGroup.add(plate);
    });

    this.mesh.add(signGroup);
  }

  /**
   * Traffic Light Post with live 3-phase Red/Yellow/Green + Pedestrian Walk Signal synced to AI traffic
   */
  public createTrafficLight(
    x: number,
    y: number,
    z: number,
    rotY: number = 0,
    axis: 'ns' | 'ew' = 'ns'
  ) {
    const tlGroup = new THREE.Group();
    tlGroup.position.set(x, y, z);
    tlGroup.rotation.y = rotY;

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.28 });

    const mastGeo = new THREE.CylinderGeometry(0.09, 0.125, 5.9, 10);
    mastGeo.translate(0, 2.95, 0);
    const mast = new THREE.Mesh(mastGeo, metalMat);
    mast.castShadow = true;
    tlGroup.add(mast);

    const armGeo = new THREE.CylinderGeometry(0.068, 0.075, 5.4, 10);
    armGeo.rotateZ(Math.PI / 2);
    armGeo.translate(2.7, 5.65, 0);
    const arm = new THREE.Mesh(armGeo, metalMat);
    arm.castShadow = true;
    tlGroup.add(arm);

    const boxMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.36), boxMat);
    box.position.set(4.5, 5.25, 0);
    box.castShadow = true;
    tlGroup.add(box);

    // Pedestrian signal box on lower mast
    const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.56, 0.26), boxMat);
    pedBox.position.set(0.22, 2.85, 0);
    tlGroup.add(pedBox);

    const redMat = axis === 'ns' ? StreetProps.nsRedMat : StreetProps.ewRedMat;
    const amberMat = axis === 'ns' ? StreetProps.nsAmberMat : StreetProps.ewAmberMat;
    const greenMat = axis === 'ns' ? StreetProps.nsGreenMat : StreetProps.ewGreenMat;
    const pedGreenMat = axis === 'ns' ? StreetProps.ewGreenMat : StreetProps.nsGreenMat;

    const redLens = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), redMat);
    redLens.position.set(4.5, 5.6, 0.16);
    const amberLens = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), amberMat);
    amberLens.position.set(4.5, 5.25, 0.16);
    const greenLens = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), greenMat);
    greenLens.position.set(4.5, 4.9, 0.16);

    const pedWalkLens = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), pedGreenMat);
    pedWalkLens.position.set(0.22, 2.74, 0.12);

    tlGroup.add(redLens, amberLens, greenLens, pedWalkLens);
    this.mesh.add(tlGroup);
  }

  /**
   * Modern Danabus Public Transit Shelter with Illuminated Đà Nẵng Skyline Lightbox Poster
   */
  public createBusShelter(x: number, y: number, z: number, rotY: number = 0) {
    const shelter = new THREE.Group();
    shelter.position.set(x, y, z);
    shelter.rotation.y = rotY;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.28 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      clearcoat: 0.9,
    });
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62 });

    [-2.1, 0, 2.1].forEach((posX) => {
      const postGeo = new THREE.CylinderGeometry(0.055, 0.06, 2.8, 10);
      postGeo.translate(0, 1.4, 0);
      const post = new THREE.Mesh(postGeo, frameMat);
      post.position.set(posX, 0, -0.82);
      post.castShadow = true;
      shelter.add(post);
    });

    // Arched cantilever dark-steel roof canopy
    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.09, 2.25), frameMat);
    roof.position.set(0, 2.78, 0.1);
    roof.rotation.x = 0.05;
    roof.castShadow = true;
    shelter.add(roof);

    const backGlass = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.2, 0.04), glassMat);
    backGlass.position.set(0, 1.4, -0.82);
    shelter.add(backGlass);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.07, 0.44), benchWoodMat);
    bench.position.set(-0.4, 0.48, -0.5);
    bench.castShadow = true;
    shelter.add(bench);

    // Illuminated Đà Nẵng Sông Hàn tourism poster lightbox (matching reference image 3!)
    const posterCanvas = document.createElement('canvas');
    posterCanvas.width = 256;
    posterCanvas.height = 384;
    const pCtx = posterCanvas.getContext('2d');
    if (pCtx) {
      const grad = pCtx.createLinearGradient(0, 0, 0, 384);
      grad.addColorStop(0, '#1e3a8a');
      grad.addColorStop(0.55, '#c026d3');
      grad.addColorStop(1, '#0f172a');
      pCtx.fillStyle = grad;
      pCtx.fillRect(0, 0, 256, 384);
      pCtx.fillStyle = '#fbbf24';
      for (let b = 0; b < 9; b++) {
        const bh = 50 + (b % 3) * 35;
        pCtx.fillRect(18 + b * 25, 225 - bh, 18, bh);
      }
      pCtx.fillStyle = '#ffffff';
      pCtx.font = 'bold 28px sans-serif';
      pCtx.textAlign = 'center';
      pCtx.fillText('Đà Nẵng', 128, 72);
      pCtx.fillStyle = '#fde68a';
      pCtx.font = 'bold 20px sans-serif';
      pCtx.fillText('Thành Phố Sông Hàn', 128, 104);
    }
    const posterTex = new THREE.CanvasTexture(posterCanvas);
    posterTex.colorSpace = THREE.SRGBColorSpace;
    const lightboxMat = new THREE.MeshStandardMaterial({
      map: posterTex,
      emissiveMap: posterTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const lightbox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.85, 0.12), lightboxMat);
    lightbox.position.set(1.85, 1.4, -0.2);
    lightbox.rotation.y = Math.PI * 0.5;
    shelter.add(lightbox);

    this.mesh.add(shelter);
  }

  public createFireHydrant(x: number, y: number, z: number) {
    const hydrant = new THREE.Group();
    hydrant.position.set(x, y, z);

    const redPaintMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.45 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.85, roughness: 0.2 });

    const bodyGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.85, 10);
    bodyGeo.translate(0, 0.42, 0);
    const body = new THREE.Mesh(bodyGeo, redPaintMat);
    body.castShadow = true;
    hydrant.add(body);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      redPaintMat
    );
    cap.position.y = 0.84;
    hydrant.add(cap);

    [-0.14, 0.14].forEach((xOff) => {
      const nozzleGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8);
      nozzleGeo.rotateZ(Math.PI / 2);
      const nozzle = new THREE.Mesh(nozzleGeo, brassMat);
      nozzle.position.set(xOff, 0.6, 0);
      hydrant.add(nozzle);
    });

    this.mesh.add(hydrant);
  }

  public createWasteBins(x: number, y: number, z: number, rotY: number = 0) {
    const bins = new THREE.Group();
    bins.position.set(x, y, z);
    bins.rotation.y = rotY;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.42 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42 });

    const greenBin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 0.38), greenMat);
    greenBin.position.set(-0.24, 0.39, 0);
    greenBin.castShadow = true;
    bins.add(greenBin);

    const orangeBin = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.78, 0.38), orangeMat);
    orangeBin.position.set(0.24, 0.39, 0);
    orangeBin.castShadow = true;
    bins.add(orangeBin);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 0.46), frameMat);
    hood.position.set(0, 0.86, 0);
    hood.castShadow = true;
    bins.add(hood);

    this.mesh.add(bins);
  }

  public setNightMode(isNight: boolean) {
    const intensity = isNight ? 1.4 : 0.2;
    for (let i = 0; i < this.bollardGlowMats.length; i++) {
      this.bollardGlowMats[i].emissiveIntensity = intensity;
    }
  }
}
