/**
 * ScooterVehicle: Detailed 12-part procedural 3D Vietnamese Urban Scooter (Honda SH / Vespa style)
 * Bottom-center pivot at Y = 0 so tires rest flush on bridges, asphalt, and My Khe beach sand.
 * Oriented along +Z forward with animated steering fork, spinning spoked alloy wheels,
 * folding kickstand, Đà Nẵng 43-C1 license plate, brake taillight, and night LED headlight beam.
 */
import * as THREE from 'three';

export class ScooterVehicle {
  public mesh: THREE.Group;

  private bodyTiltGroup: THREE.Group;
  private steeringGroup: THREE.Group;
  private frontWheel: THREE.Group;
  private rearWheel: THREE.Group;
  private kickstandGroup: THREE.Group;

  private headlightBulbMat: THREE.MeshStandardMaterial;
  private taillightMat: THREE.MeshStandardMaterial;
  private meterMat: THREE.MeshBasicMaterial;
  private headlightSpot: THREE.SpotLight;

  private isNight: boolean = false;
  private isParkedState: boolean = true;
  private wheelSpin: number = 0;

  constructor() {
    this.mesh = new THREE.Group();
    this.mesh.name = 'DaNangUrbanScooter';
    this.mesh.rotation.order = 'YXZ';

    // Soft radial contact shadow under the scooter
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 58);
    grad.addColorStop(0, 'rgba(0,0,0,0.52)');
    grad.addColorStop(0.65, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 2.25),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.025;
    this.mesh.add(shadowPlane);

    // Body tilt group (allows slight parked lean onto kickstand when dismounted)
    this.bodyTiltGroup = new THREE.Group();
    this.mesh.add(this.bodyTiltGroup);

    // Shared PBR Materials with varied roughness & metalness
    const paintMat = new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c, // Pearl Crimson Red
      roughness: 0.2,
      metalness: 0.38,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    });
    const trimDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.82,
      metalness: 0.12,
    });
    const leatherSeatMat = new THREE.MeshStandardMaterial({
      color: 0x291d18,
      roughness: 0.62,
      metalness: 0.06,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.16,
      metalness: 0.92,
    });
    const alloyMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.3,
      metalness: 0.8,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.88,
      metalness: 0.05,
    });

    this.headlightBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.6,
      roughness: 0.1,
    });

    this.taillightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.7,
      roughness: 0.25,
    });

    // 1. Wheels (Radius ~ 0.25m, center at Y = 0.25m)
    this.frontWheel = this.createWheelAssembly(tireMat, alloyMat, chromeMat);
    this.frontWheel.position.set(0, 0.25, 0.64);
    this.bodyTiltGroup.add(this.frontWheel);

    this.rearWheel = this.createWheelAssembly(tireMat, alloyMat, chromeMat);
    this.rearWheel.position.set(0, 0.25, -0.58);
    this.bodyTiltGroup.add(this.rearWheel);

    // 2. Step-Through Floorboard & Underframe Chassis
    const floorboard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.66), trimDarkMat);
    floorboard.position.set(0, 0.24, 0.06);
    floorboard.castShadow = true;
    floorboard.receiveShadow = true;
    this.bodyTiltGroup.add(floorboard);

    // Anti-slip ribs on floorboard
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.48), alloyMat);
      rib.position.set(i * 0.07, 0.285, 0.06);
      this.bodyTiltGroup.add(rib);
    }

    // 3. Sculpted Rear Side Fairings & Under-Seat Body Cowl (Extruded beveled profile)
    const rearShape = new THREE.Shape();
    rearShape.moveTo(-0.74, 0.34);
    rearShape.lineTo(-0.12, 0.26);
    rearShape.lineTo(0.02, 0.68);
    rearShape.lineTo(-0.68, 0.74);
    rearShape.closePath();

    const rearCowlGeo = new THREE.ExtrudeGeometry(rearShape, {
      depth: 0.38,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.03,
      bevelSegments: 3,
    });
    rearCowlGeo.rotateY(Math.PI / 2); // Extrude along X, profile in Z-Y
    rearCowlGeo.center();
    const rearCowl = new THREE.Mesh(rearCowlGeo, paintMat);
    rearCowl.position.set(0, 0.52, -0.34);
    rearCowl.castShadow = true;
    rearCowl.receiveShadow = true;
    this.bodyTiltGroup.add(rearCowl);

    // Chrome side accent strips along rear cowl
    for (const side of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.032, 0.56), chromeMat);
      strip.position.set(side * 0.22, 0.53, -0.36);
      strip.rotation.x = -0.1;
      this.bodyTiltGroup.add(strip);
    }

    // 4. Two-Tier Stitched Espresso Leather Saddle (Y ~ 0.74m rider seat)
    const riderSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.42), leatherSeatMat);
    riderSaddle.position.set(0, 0.72, -0.18);
    riderSaddle.castShadow = true;
    this.bodyTiltGroup.add(riderSaddle);

    const pillionSaddle = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.12, 0.34), leatherSeatMat);
    pillionSaddle.position.set(0, 0.76, -0.52);
    pillionSaddle.castShadow = true;
    this.bodyTiltGroup.add(pillionSaddle);

    // Chrome rear passenger grab rail
    const grabRail = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.018, 8, 18, Math.PI),
      chromeMat
    );
    grabRail.rotation.x = Math.PI / 2;
    grabRail.rotation.z = Math.PI;
    grabRail.position.set(0, 0.77, -0.66);
    this.bodyTiltGroup.add(grabRail);

    // 5. Front Leg-Shield Apron & Aerodynamic Nose Bezel
    const shieldGroup = new THREE.Group();
    shieldGroup.position.set(0, 0.62, 0.44);
    shieldGroup.rotation.x = -0.26;
    this.bodyTiltGroup.add(shieldGroup);

    const outerApron = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.66, 0.14), paintMat);
    outerApron.castShadow = true;
    shieldGroup.add(outerApron);

    const innerKneePanel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.62, 0.06), trimDarkMat);
    innerKneePanel.position.set(0, -0.01, -0.08);
    shieldGroup.add(innerKneePanel);

    // Chrome V-shaped front grille emblem
    const vGrilleL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.24, 0.02), chromeMat);
    vGrilleL.position.set(0.07, 0.08, 0.075);
    vGrilleL.rotation.z = 0.32;
    shieldGroup.add(vGrilleL);

    const vGrilleR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.24, 0.02), chromeMat);
    vGrilleR.position.set(-0.07, 0.08, 0.075);
    vGrilleR.rotation.z = -0.32;
    shieldGroup.add(vGrilleR);

    // Amber front turn signals
    const blinkerMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    for (const side of [-1, 1]) {
      const blinker = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.025), blinkerMat);
      blinker.position.set(side * 0.16, 0.06, 0.072);
      blinker.rotation.z = side * 0.18;
      shieldGroup.add(blinker);
    }

    // 6. Steering Assembly (Handlebars, Headlight Cowl, Speedometer, Mirrors, Front Fork & Fender)
    this.steeringGroup = new THREE.Group();
    this.steeringGroup.position.set(0, 0.95, 0.36);
    this.bodyTiltGroup.add(this.steeringGroup);

    // Telescopic front fork tubes reaching down toward front wheel hub
    for (const side of [-1, 1]) {
      const forkTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.76, 10), alloyMat);
      forkTube.position.set(side * 0.09, -0.36, 0.14);
      forkTube.rotation.x = 0.36;
      this.steeringGroup.add(forkTube);
    }

    // Front wheel fender
    const frontFender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.29, 0.15, 14, 1, false, 0, Math.PI * 0.72),
      paintMat
    );
    frontFender.rotation.z = Math.PI / 2;
    frontFender.rotation.x = -0.35;
    frontFender.position.set(0, -0.68, 0.28);
    this.steeringGroup.add(frontFender);

    // Handlebar central cowl + LED Headlight
    const barCowl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.2), paintMat);
    barCowl.position.set(0, 0.05, 0.04);
    barCowl.castShadow = true;
    this.steeringGroup.add(barCowl);

    const headlightLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.078, 0.078, 0.04, 16),
      this.headlightBulbMat
    );
    headlightLens.rotation.x = Math.PI / 2;
    headlightLens.position.set(0, 0.05, 0.145);
    this.steeringGroup.add(headlightLens);

    const headlightRim = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 20), chromeMat);
    headlightRim.position.set(0, 0.05, 0.155);
    this.steeringGroup.add(headlightRim);

    // Illuminated digital LCD speedometer cluster facing rider
    const meterCanvas = this.createSpeedometerTexture();
    this.meterMat = new THREE.MeshBasicMaterial({ map: meterCanvas });
    const meterScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.075), this.meterMat);
    meterScreen.position.set(0, 0.125, -0.02);
    meterScreen.rotation.x = -0.95;
    meterScreen.rotation.y = Math.PI;
    this.steeringGroup.add(meterScreen);

    // Chrome handlebars + black rubber grips + brake levers + oval mirrors
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.66, 10), chromeMat);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, 0.05, 0.01);
    this.steeringGroup.add(crossBar);

    for (const side of [-1, 1]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.13, 10), trimDarkMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(side * 0.3, 0.05, 0.0);
      this.steeringGroup.add(grip);

      const lever = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.016), alloyMat);
      lever.position.set(side * 0.28, 0.045, 0.045);
      lever.rotation.y = side * -0.2;
      this.steeringGroup.add(lever);

      // Mirror stalk & housing
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 8), chromeMat);
      stalk.position.set(side * 0.23, 0.15, 0.02);
      stalk.rotation.z = side * -0.28;
      this.steeringGroup.add(stalk);

      const mirrorHead = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), chromeMat);
      mirrorHead.scale.set(1.25, 0.85, 0.45);
      mirrorHead.position.set(side * 0.28, 0.24, 0.02);
      this.steeringGroup.add(mirrorHead);
    }

    // 7. Exhaust Muffler + Brushed Heat Shield (Right side = -X when facing +Z)
    const mufflerGroup = new THREE.Group();
    mufflerGroup.position.set(-0.2, 0.28, -0.48);
    mufflerGroup.rotation.x = 0.16;
    this.bodyTiltGroup.add(mufflerGroup);

    const mufflerCan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.044, 0.48, 12),
      trimDarkMat
    );
    mufflerCan.rotation.x = Math.PI / 2;
    mufflerGroup.add(mufflerCan);

    const heatShield = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.07, 0.34), chromeMat);
    heatShield.position.set(-0.052, 0.01, 0.02);
    mufflerGroup.add(heatShield);

    // 8. Rear Taillight, Mudguard & Đà Nẵng License Plate (43-C1 888.88)
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.075, 0.05), this.taillightMat);
    tailLight.position.set(0, 0.67, -0.76);
    this.bodyTiltGroup.add(tailLight);

    const rearMudguard = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.22, 0.03), trimDarkMat);
    rearMudguard.position.set(0, 0.49, -0.78);
    rearMudguard.rotation.x = 0.28;
    this.bodyTiltGroup.add(rearMudguard);

    const plateMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.17, 0.12),
      new THREE.MeshStandardMaterial({
        map: this.createDaNangPlateTexture(),
        roughness: 0.35,
        metalness: 0.2,
      })
    );
    plateMesh.position.set(0, 0.51, -0.805);
    plateMesh.rotation.y = Math.PI;
    plateMesh.rotation.x = -0.28;
    this.bodyTiltGroup.add(plateMesh);

    // 9. Folding Left Kickstand (+X is rider's left side)
    this.kickstandGroup = new THREE.Group();
    this.kickstandGroup.position.set(0.18, 0.21, -0.05);
    this.bodyTiltGroup.add(this.kickstandGroup);

    const standRod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 0.28, 8), alloyMat);
    standRod.position.set(0.05, -0.11, -0.04);
    standRod.rotation.z = 0.38;
    standRod.rotation.x = -0.25;
    this.kickstandGroup.add(standRod);

    // 10. Real Road-Illuminating Night Headlight SpotLight (No shadow caster to preserve GPU budget)
    this.headlightSpot = new THREE.SpotLight(0xfef3c7, 0, 34, Math.PI * 0.24, 0.55, 1.4);
    this.headlightSpot.position.set(0, 1.0, 0.55);
    this.headlightSpot.target.position.set(0, 0.1, 14.0);
    this.headlightSpot.castShadow = false;
    this.mesh.add(this.headlightSpot);
    this.mesh.add(this.headlightSpot.target);

    this.setParked(true);
  }

  private createWheelAssembly(
    tireMat: THREE.Material,
    alloyMat: THREE.Material,
    chromeMat: THREE.Material
  ): THREE.Group {
    const wheel = new THREE.Group();

    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.065, 12, 24), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.castShadow = true;
    wheel.add(tire);

    const rimHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.09, 12), alloyMat);
    rimHub.rotation.z = Math.PI / 2;
    wheel.add(rimHub);

    // 5-spoke star alloy wheel
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.16, 0.026), alloyMat);
      spoke.position.set(0, Math.cos(angle) * 0.08, Math.sin(angle) * 0.08);
      spoke.rotation.x = -angle;
      wheel.add(spoke);
    }

    const brakeDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 16), chromeMat);
    brakeDisc.rotation.z = Math.PI / 2;
    brakeDisc.position.x = 0.048;
    wheel.add(brakeDisc);

    return wheel;
  }

  private createSpeedometerTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 120, 56);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('READY', 64, 38);
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('ĐÀ NẴNG 43', 64, 54);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createDaNangPlateTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 96;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 128, 96);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 120, 88);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('43-C1', 64, 42);
    ctx.fillText('888.88', 64, 78);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public setParked(parked: boolean) {
    this.isParkedState = parked;
    if (parked) {
      this.kickstandGroup.rotation.set(0, 0, 0);
      this.bodyTiltGroup.rotation.z = -0.07; // Gentle parked rest on left kickstand
      this.steeringGroup.rotation.y = 0.24;
    } else {
      // Fold kickstand cleanly up along chassis
      this.kickstandGroup.rotation.set(1.25, 0, -0.3);
      this.bodyTiltGroup.rotation.z = 0;
    }
    this.refreshLights(false);
  }

  public setNightMode(isNight: boolean) {
    this.isNight = isNight;
    this.refreshLights(false);
  }

  private refreshLights(isBraking: boolean) {
    if (this.isParkedState) {
      this.headlightSpot.intensity = 0;
      this.headlightBulbMat.emissiveIntensity = this.isNight ? 0.45 : 0.2;
      this.taillightMat.emissiveIntensity = this.isNight ? 0.5 : 0.25;
    } else {
      this.headlightSpot.intensity = this.isNight ? 18.0 : 2.5;
      this.headlightBulbMat.emissiveIntensity = this.isNight ? 2.4 : 0.95;
      this.taillightMat.emissiveIntensity = isBraking ? 3.0 : this.isNight ? 1.2 : 0.6;
    }
  }

  public updateVisuals(speed: number, steerAngle: number, isBraking: boolean, dt: number) {
    if (!this.isParkedState) {
      this.steeringGroup.rotation.y = steerAngle * 0.52;
      this.wheelSpin += (speed * dt) / 0.25;
      this.frontWheel.rotation.x = this.wheelSpin;
      this.rearWheel.rotation.x = this.wheelSpin;
      this.refreshLights(isBraking);
    }
  }
}
