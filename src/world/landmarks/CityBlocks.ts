/**
 * CityBlocks: Commercial shophouses along Bạch Đằng street (West Bank)
 * and modern glass hotel towers along Trần Hưng Đạo street (East Bank).
 */
import * as THREE from 'three';

export class CityBlocks {
  public mesh: THREE.Group;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'CityBlocks';

    // Materials
    const groundAsphaltMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
    });
    const sidewalkMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.8,
    });
    const glassTowerMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7, // Reflective sky blue modern glass
      roughness: 0.1,
      metalness: 0.9,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c, // Traditional terracotta red tile roofs
      roughness: 0.8,
    });

    // 1. BASE STREET GROUND (X: -140 to 140, Z: -140 to 140)
    // West bank ground
    const westGroundGeo = new THREE.PlaneGeometry(70, 280);
    westGroundGeo.rotateX(-Math.PI / 2);
    const westGround = new THREE.Mesh(westGroundGeo, groundAsphaltMat);
    westGround.position.set(-70, 2.98, 0);
    westGround.receiveShadow = true;
    this.mesh.add(westGround);

    // East bank ground
    const eastGroundGeo = new THREE.PlaneGeometry(70, 280);
    eastGroundGeo.rotateX(-Math.PI / 2);
    const eastGround = new THREE.Mesh(eastGroundGeo, groundAsphaltMat);
    eastGround.position.set(70, 2.98, 0);
    eastGround.receiveShadow = true;
    this.mesh.add(eastGround);

    // Bạch Đằng Riverside Street (X = -78, running Z: -130 to 130)
    const bdStreetGeo = new THREE.BoxGeometry(12, 0.05, 260);
    const bdStreet = new THREE.Mesh(bdStreetGeo, groundAsphaltMat);
    bdStreet.position.set(-78, 3.01, 0);
    bdStreet.receiveShadow = true;
    this.mesh.add(bdStreet);

    // Trần Hưng Đạo Riverside Street (X = 78, running Z: -130 to 130)
    const thdStreetGeo = new THREE.BoxGeometry(12, 0.05, 260);
    const thdStreet = new THREE.Mesh(thdStreetGeo, groundAsphaltMat);
    thdStreet.position.set(78, 3.01, 0);
    thdStreet.receiveShadow = true;
    this.mesh.add(thdStreet);

    // 2. WEST BANK: DA NANG SHOPHOUSES & CAFES (X = -100)
    const shophouseThemes = [
      { name: 'Cà Phê Sông Hàn', color: 0xfef08a, bannerColor: 0xd97706, floors: 4 },
      { name: 'Đặc Sản Đà Nẵng', color: 0xbfdbfe, bannerColor: 0x2563eb, floors: 3 },
      { name: 'Bánh Mì & Mì Quảng', color: 0xfecaca, bannerColor: 0xdc2626, floors: 4 },
      { name: 'Khách Sạn Bạch Đằng', color: 0xe2e8f0, bannerColor: 0x0284c7, floors: 5 },
      { name: 'Quán Trà Sữa Check-in', color: 0xdcfce7, bannerColor: 0x16a34a, floors: 3 },
    ];

    for (let i = 0; i < 8; i++) {
      const zPos = -85 + i * 24;
      if (Math.abs(zPos) < 16) continue; // Leave wide avenue approach to Dragon Bridge

      const theme = shophouseThemes[i % shophouseThemes.length];
      const houseHeight = theme.floors * 3.4;

      const houseGroup = new THREE.Group();
      houseGroup.position.set(-100, 3.0, zPos);

      // Building main body
      const houseMat = new THREE.MeshStandardMaterial({
        color: theme.color,
        roughness: 0.7,
      });
      const bodyGeo = new THREE.BoxGeometry(18, houseHeight, 18);
      bodyGeo.translate(0, houseHeight / 2, 0);
      const body = new THREE.Mesh(bodyGeo, houseMat);
      body.castShadow = true;
      body.receiveShadow = true;
      houseGroup.add(body);

      // Terracotta pitched roof
      const roofGeo = new THREE.ConeGeometry(13.5, 3.5, 4);
      roofGeo.rotateY(Math.PI / 4);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(0, houseHeight + 1.75, 0);
      roof.castShadow = true;
      houseGroup.add(roof);

      // Balconies and windows facing street
      for (let f = 1; f < theme.floors; f++) {
        const balconyGeo = new THREE.BoxGeometry(2.0, 0.8, 12);
        const balconyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 });
        const balcony = new THREE.Mesh(balconyGeo, balconyMat);
        balcony.position.set(9.2, f * 3.4, 0);
        balcony.castShadow = true;
        houseGroup.add(balcony);

        // Lit warm window glass
        const winGeo = new THREE.PlaneGeometry(10, 1.8);
        winGeo.rotateY(Math.PI / 2);
        const winMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1 });
        const windowMesh = new THREE.Mesh(winGeo, winMat);
        windowMesh.position.set(9.02, f * 3.4 + 1.2, 0);
        houseGroup.add(windowMesh);
      }

      // Ground floor shop awning / canopy
      const awningGeo = new THREE.BoxGeometry(3.5, 0.4, 14);
      const awningMat = new THREE.MeshStandardMaterial({ color: theme.bannerColor, roughness: 0.5 });
      const awning = new THREE.Mesh(awningGeo, awningMat);
      awning.position.set(10.2, 3.2, 0);
      awning.rotation.z = -0.15;
      awning.castShadow = true;
      houseGroup.add(awning);

      this.mesh.add(houseGroup);
    }

    // 3. EAST BANK: MODERN HOTEL & COMMERCIAL TOWERS (X = 105)
    for (let i = 0; i < 6; i++) {
      const zPos = -75 + i * 30;
      if (Math.abs(zPos) < 18) continue; // Bridge avenue

      const towerHeight = 32 + (i % 3) * 14;
      const towerGroup = new THREE.Group();
      towerGroup.position.set(105, 3.0, zPos);

      // Glass Tower Box
      const towerGeo = new THREE.BoxGeometry(22, towerHeight, 22);
      towerGeo.translate(0, towerHeight / 2, 0);
      const tower = new THREE.Mesh(towerGeo, glassTowerMat);
      tower.castShadow = true;
      tower.receiveShadow = true;
      towerGroup.add(tower);

      // Architectural spire / crown
      const crownGeo = new THREE.BoxGeometry(16, 4, 16);
      crownGeo.translate(0, towerHeight + 2, 0);
      const crown = new THREE.Mesh(crownGeo, sidewalkMat);
      towerGroup.add(crown);

      this.mesh.add(towerGroup);
    }
  }
}
