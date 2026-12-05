/**
 * Game V2.0: Core coordinator for REAL WORLD – Đà Nẵng 3D Graphics Overhaul Edition
 * Manages the WebGLRenderer, calibrated HDR PostProcessingPipeline (ACES Filmic + Bloom + FXAA/SMAA),
 * software WebGL pacing, rigged 3D Streetwear Explorer & GLB presets, rideable 3D Scooter,
 * 12 Đà Nẵng landmarks (including Cầu Trần Thị Lý), dynamic Weather/Rain, and HUD synchronization.
 */
import * as THREE from 'three';
import { World } from '../world/World';
import { Player } from '../player/Player';
import { ScooterVehicle } from '../player/ScooterVehicle';
import { ThirdPersonCamera } from '../player/ThirdPersonCamera';
import { CharacterController } from '../player/CharacterController';
import { InputManager } from './InputManager';
import { AudioEngine } from './AudioEngine';
import { PostProcessingPipeline } from './PostProcessingPipeline';
import {
  CheckinViewpoint,
  GameScreenState,
  GraphicsQuality,
  LandmarkLocation,
  PlayerStats,
  TimeOfDay,
  WeatherCondition,
} from '../types/game';

export class Game {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private postProcessing: PostProcessingPipeline;
  private world: World;
  private player: Player;
  private scooter: ScooterVehicle;
  private thirdPersonCamera: ThirdPersonCamera;
  private controller: CharacterController;
  public inputManager: InputManager;
  public audioEngine: AudioEngine;

  private isSoftwareGl: boolean;
  private frameId: number = 0;
  private lastTime: number = 0;
  private isDestroyed: boolean = false;

  public gameState: GameScreenState = 'TITLE';

  // 12 Iconic Landmarks across the expanded Đà Nẵng City-to-Sea Open World
  public landmarks: LandmarkLocation[] = [
    {
      id: 'dragon_bridge',
      name: 'Cầu Rồng Đà Nẵng',
      subtitle: 'Biểu tượng rồng vàng vươn ra biển lớn',
      description:
        'Cây cầu thép vòm độc nhất vô nhị dài 666m mô phỏng hình rồng thời Lý bắc qua sông Hàn, phun lửa và phun nước rực rỡ.',
      x: 0,
      z: 0,
      radius: 34,
      category: 'bridge',
    },
    {
      id: 'han_river_swing_bridge',
      name: 'Cầu Quay Sông Hàn',
      subtitle: 'Cây cầu quay dây văng đầu tiên của Việt Nam',
      description:
        'Niềm tự hào của người dân Đà Nẵng nối liền trục đường Hùng Vương sầm uất với đại lộ Phạm Văn Đồng hướng thẳng ra biển.',
      x: 0,
      z: 135,
      radius: 32,
      category: 'bridge',
    },
    {
      id: 'tran_thi_ly_bridge',
      name: 'Cầu Trần Thị Lý',
      subtitle: 'Cánh buồm dây văng nghiêng vươn ra Biển Đông',
      description:
        'Tuyệt tác cầu dây văng trụ tháp đơn nghiêng 12° tạo hình cánh buồm căng gió rực sáng đèn LED đổi màu phía Nam sông Hàn.',
      x: 0,
      z: -155,
      radius: 32,
      category: 'bridge',
    },
    {
      id: 'carp_dragon_statue',
      name: 'Tượng Cá Chép Hóa Rồng',
      subtitle: 'Biểu tượng khát vọng phồn vinh bên bờ Đông',
      description:
        'Tác phẩm đá cẩm thạch trắng nặng gần 200 tấn phun nước nghệ thuật hướng ra sông Hàn giữa quảng trường Trần Hưng Đạo.',
      x: 46,
      z: 22,
      radius: 15,
      category: 'park',
    },
    {
      id: 'love_lock_bridge',
      name: 'Cầu Tình Yêu Đà Nẵng',
      subtitle: 'Cầu tàu đèn lồng trái tim đỏ trên mặt sông',
      description:
        'Cầu tàu lãng mạn vươn ra mặt nước sông Hàn với hàng trăm ổ khóa tình yêu mạ vàng và những trụ đèn trái tim lung linh.',
      x: 24,
      z: 38,
      radius: 14,
      category: 'bridge',
    },
    {
      id: 'han_market',
      name: 'Chợ Hàn Đà Nẵng',
      subtitle: 'Khu chợ truyền thống hai tầng nổi tiếng bậc nhất',
      description:
        'Trung tâm giao thương sầm uất giữa bốn tuyến phố Trần Phú – Bạch Đằng – Hùng Vương – Trần Quốc Toản với hàng trăm sạp đặc sản miền Trung.',
      x: -92,
      z: 105,
      radius: 26,
      category: 'market',
    },
    {
      id: 'tran_phu_heritage',
      name: 'Phố Trung Tâm Trần Phú',
      subtitle: 'Trục phố thương mại, ngân hàng & Tòa nhà Hành Chính',
      description:
        'Tuyến phố huyết mạch song song với đường Bạch Đằng, nổi bật với Trung tâm Hành chính Đà Nẵng và dãy cửa hiệu nhộn nhịp.',
      x: -152,
      z: 38,
      radius: 26,
      category: 'market',
    },
    {
      id: 'bach_dang_street',
      name: 'Phố Đi Bộ Bạch Đằng',
      subtitle: 'Tuyến phố cà phê & ẩm thực ven sông Hàn',
      description:
        'Không gian dạo bộ lộng gió bên bờ Tây sông Hàn với các quán cà phê ban công, khách sạn cao tầng và ánh đèn rực rỡ.',
      x: -82,
      z: -48,
      radius: 28,
      category: 'market',
    },
    {
      id: 'terrace_viewpoint',
      name: 'Vọng Cảnh Đài Bờ Tây',
      subtitle: 'Điểm check-in ngắm toàn cảnh Cầu Rồng & Thang Xoắn',
      description:
        'Quảng trường ven sông lý tưởng để chiêm ngưỡng trọn vẹn nhịp vòm 5 ống vàng, bụng rồng luồn gầm cầu và thang xoắn đi bộ.',
      x: -43,
      z: -19.5,
      radius: 14,
      category: 'park',
    },
    {
      id: 'riverside_park',
      name: 'Công Viên Điêu Khắc Bạch Đằng',
      subtitle: 'Vườn tượng đá cẩm thạch Non Nước bên sông',
      description:
        'Công viên cây xanh thoáng đãng trưng bày các tác phẩm điêu khắc đá mỹ nghệ tinh xảo của làng nghề Ngũ Hành Sơn.',
      x: -52,
      z: 42,
      radius: 22,
      category: 'park',
    },
    {
      id: 'vo_van_kiet_boulevard',
      name: 'Đại Lộ Võ Văn Kiệt',
      subtitle: 'Trục đại lộ hiện đại nối Cầu Rồng thẳng ra biển',
      description:
        'Đại lộ rộng mở rợp bóng dừa và cao ốc khách sạn hiện đại dẫn lối từ đầu Cầu Rồng ra thẳng Công viên Biển Đông.',
      x: 162,
      z: 0,
      radius: 28,
      category: 'avenue',
    },
    {
      id: 'my_khe_beach',
      name: 'Bãi Biển Mỹ Khê & Công Viên Biển Đông',
      subtitle: 'Một trong những bãi biển quyến rũ nhất hành tinh',
      description:
        'Bờ cát vàng mịn thoai thoải ôm lấy làn nước xanh ngọc của Biển Đông với hàng dừa nghiêng bóng, bán đảo Sơn Trà phía Bắc và thuyền thúng truyền thống.',
      x: 286,
      z: 0,
      radius: 42,
      category: 'beach',
    },
  ];

  // 6 Curated Cinematic Postcard Check-in Viewpoints across Đà Nẵng
  public checkinViewpoints: CheckinViewpoint[] = [
    {
      id: 'checkin_carp_dragon',
      name: 'Quảng Trường Cá Chép Hóa Rồng',
      subtitle: 'Góc máy bưu thiếp nhìn trọn Cá Chép Hóa Rồng & Rồng Vàng phun lửa',
      x: 88.0,
      z: 25.5,
      camPos: [95.0, 6.1, 31.5],
      lookAt: [38.0, 10.2, 4.0],
      fov: 46,
      triggersDragonFire: true,
    },
    {
      id: 'checkin_dragon_head',
      name: 'Đài Ngắm Đầu Rồng CNC & Thang Xoắn',
      subtitle: 'Cận cảnh đầu Rồng thép CNC, bụng rồng luồn gầm và tháp thang xoắn gạch xanh',
      x: 58.0,
      z: -15.5,
      camPos: [76.0, 7.2, -23.0],
      lookAt: [55.0, 14.2, 0.0],
      fov: 46,
      triggersDragonFire: true,
    },
    {
      id: 'checkin_love_pier',
      name: 'Cầu Tình Yêu & Đèn Trái Tim',
      subtitle: 'Ngắm hàng trụ đèn trái tim đỏ soi bóng xuống dòng sông Hàn',
      x: 34.0,
      z: 38.0,
      camPos: [45.0, 5.8, 46.5],
      lookAt: [6.0, 8.2, 12.0],
      fov: 48,
    },
    {
      id: 'checkin_west_terrace',
      name: 'Vọng Cảnh Đài Bạch Đằng · Bờ Tây',
      subtitle: 'Toàn cảnh nhịp vòm 5 ống vàng uốn lượn dài 666m nhìn từ bờ Tây',
      x: -43.5,
      z: -19.5,
      camPos: [-61.0, 6.8, -28.0],
      lookAt: [12.0, 11.2, 0.0],
      fov: 48,
    },
    {
      id: 'checkin_han_swing',
      name: 'Đài Ngắm Cầu Quay Sông Hàn 90°',
      subtitle: 'Chiêm ngưỡng nhịp dây văng xoay 90° trên trụ mâm xoay và cặp trụ đồng hồ cát',
      x: 46.0,
      z: 118.0,
      camPos: [58.0, 13.5, 102.0],
      lookAt: [0.0, 11.5, 135.0],
      fov: 48,
    },
    {
      id: 'checkin_cho_han',
      name: 'Cổng Chính Nhà Lồng Chợ Hàn',
      subtitle: 'Kiến trúc nhà lồng đồng hồ truyền thống giữa phố thương mại',
      x: -88.5,
      z: 104.5,
      camPos: [-74.0, 6.4, 105.0],
      lookAt: [-108.0, 9.0, 105.0],
      fov: 50,
    },
    {
      id: 'checkin_my_khe',
      name: 'Công Viên Biển Đông · Mỹ Khê',
      subtitle: 'Tượng đài Âu Cơ, rặng dừa nghiêng bóng và sóng biển xanh ngọc',
      x: 274.0,
      z: 4.0,
      camPos: [261.0, 6.8, 18.5],
      lookAt: [315.0, 5.5, -18.0],
      fov: 50,
    },
  ];

  // Player RPG & Traversal stats
  private stats: PlayerStats = {
    level: 1,
    xp: 50,
    maxXp: 100,
    moneyVnd: 90000,
    stamina: 100,
    maxStamina: 100,
    speed: 0,
    speedKmh: 0,
    isGrounded: true,
    isSprinting: false,
    isRiding: false,
    nearScooter: true,
    currentLandmark: 'Ven Bờ Đông Sông Hàn · Trần Hưng Đạo',
    nearCheckinName: 'Quảng Trường Cá Chép Hóa Rồng',
    isCheckinCameraActive: false,
    hanBridgeSwung: false,
    hanBridgeAngleDeg: 0,
  };

  private visitedLandmarks: Set<string> = new Set();
  private visitedCheckins: Set<string> = new Set();
  private nearestCheckin: CheckinViewpoint | null = null;
  private onStatsUpdate?: (
    stats: PlayerStats,
    playerX: number,
    playerZ: number,
    playerRotY: number,
    scooterX: number,
    scooterZ: number,
    modelName: string
  ) => void;
  private onLandmarkDiscovery?: (landmark: LandmarkLocation) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // 1. Detect Software WebGL from GPU renderer string
    this.isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // 2. Setup Three.js WebGLRenderer with ACES Filmic Tone Mapping
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);

    // 3. Initialize Core Subsystems
    this.audioEngine = new AudioEngine();
    this.inputManager = new InputManager();
    this.inputManager.bindCanvas(this.canvas);

    this.world = new World(this.renderer, this.isSoftwareGl);
    this.player = new Player();
    this.world.scene.add(this.player.mesh);

    this.scooter = new ScooterVehicle();
    this.world.scene.add(this.scooter.mesh);

    this.buildCheckinFloorMedallions();

    // GTA V closer over-the-shoulder camera with 3D Ray-AABB obstacle collision
    this.thirdPersonCamera = new ThirdPersonCamera(width / height, this.world.collisionSystem);
    this.controller = new CharacterController(
      this.player,
      this.scooter,
      this.world.collisionSystem,
      this.audioEngine
    );
    this.thirdPersonCamera.snapBehind(this.player.getPosition(), this.player.mesh.rotation.y);

    // 4. Calibrated HDR Post-Processing Pipeline (Bloom + ACES Output + Natural Grade + FXAA/SMAA)
    this.postProcessing = new PostProcessingPipeline(
      this.renderer,
      this.world.scene,
      this.thirdPersonCamera.camera,
      width,
      height,
      this.isSoftwareGl
    );

    this.syncNightLights();

    // Pre-warm PBR shaders on hardware WebGL
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.world.scene, this.thirdPersonCamera.camera);
    }

    this.tick = this.tick.bind(this);
    this.handleResize = this.handleResize.bind(this);

    window.addEventListener('resize', this.handleResize);

    this.lastTime = performance.now();
    this.frameId = requestAnimationFrame(this.tick);
  }

  public setCallbacks(
    onStatsUpdate: (
      stats: PlayerStats,
      playerX: number,
      playerZ: number,
      playerRotY: number,
      scooterX: number,
      scooterZ: number,
      modelName: string
    ) => void,
    onLandmarkDiscovery: (landmark: LandmarkLocation) => void
  ) {
    this.onStatsUpdate = onStatsUpdate;
    this.onLandmarkDiscovery = onLandmarkDiscovery;
  }

  public startGame() {
    this.gameState = 'PLAYING';
    this.thirdPersonCamera.snapBehind(this.player.getPosition(), this.player.mesh.rotation.y);
    this.audioEngine.startAtmosphere();
  }

  private syncNightLights() {
    const settings = this.world.weather.getSettings();
    const isNightOrSunset =
      settings.timeOfDay === 'night' || settings.timeOfDay === 'sunset';
    const isRain = settings.weatherCondition === 'rain';
    this.scooter.setNightMode(isNightOrSunset || isRain);
    this.postProcessing.setNightBloomBoost(isNightOrSunset, isRain);
  }

  public setTimeOfDay(time: TimeOfDay) {
    this.world.weather.setTimeOfDay(time);
    this.world.updateNightMode();
    this.syncNightLights();
  }

  public setWeatherCondition(condition: WeatherCondition) {
    this.world.setWeatherCondition(condition);
    this.syncNightLights();
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    if (!this.isSoftwareGl) {
      const targetRatio =
        quality === 'low'
          ? 1.0
          : quality === 'medium'
            ? Math.min(window.devicePixelRatio, 1.25)
            : quality === 'high'
              ? Math.min(window.devicePixelRatio, 1.65)
              : Math.min(window.devicePixelRatio, 2.0);
      this.renderer.setPixelRatio(targetRatio);
    }
    this.world.setGraphicsQuality(quality);
    this.postProcessing.setQuality(quality);
  }

  public triggerDragonShow(mode: 'fire' | 'water') {
    this.world.triggerDragonShow(mode);
    this.audioEngine.playDragonShowSound(mode);
  }

  public toggleHanBridgeSwing(): boolean {
    const swung = this.world.toggleHanBridgeSwing();
    this.audioEngine.playClick();
    return swung;
  }

  private buildCheckinFloorMedallions() {
    const outerMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.3,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const outerGeo = new THREE.RingGeometry(1.12, 1.38, 32);
    outerGeo.rotateX(-Math.PI / 2);
    const innerGeo = new THREE.CircleGeometry(1.12, 32);
    innerGeo.rotateX(-Math.PI / 2);
    const crossBarGeo = new THREE.PlaneGeometry(0.14, 1.45);
    crossBarGeo.rotateX(-Math.PI / 2);

    for (const vp of this.checkinViewpoints) {
      const groundY = this.world.collisionSystem.getGroundHeight(vp.x, vp.z, 3.0) + 0.025;
      const medallion = new THREE.Group();
      medallion.position.set(vp.x, groundY, vp.z);

      medallion.add(new THREE.Mesh(innerGeo, innerMat));
      medallion.add(new THREE.Mesh(outerGeo, outerMat));

      const bar1 = new THREE.Mesh(crossBarGeo, outerMat);
      bar1.position.y = 0.004;
      const bar2 = new THREE.Mesh(crossBarGeo, outerMat);
      bar2.rotation.y = Math.PI / 2;
      bar2.position.y = 0.004;
      medallion.add(bar1, bar2);

      this.world.scene.add(medallion);
    }
  }

  public toggleCheckinView() {
    if (this.gameState !== 'PLAYING') return;

    if (this.thirdPersonCamera.isCheckinActive()) {
      this.thirdPersonCamera.clearCheckinView();
      this.audioEngine.playClick();
      return;
    }

    if (!this.nearestCheckin) return;

    const vp = this.nearestCheckin;
    this.thirdPersonCamera.setCheckinView(vp.camPos, vp.lookAt, vp.fov);
    this.audioEngine.playClick();

    if (vp.triggersDragonFire) {
      this.triggerDragonShow('fire');
    }

    if (!this.visitedCheckins.has(vp.id)) {
      this.visitedCheckins.add(vp.id);
      this.stats.xp += 30;
      this.stats.moneyVnd += 25000;
      this.audioEngine.playDiscoveryChime();

      if (this.stats.xp >= this.stats.maxXp) {
        this.stats.level += 1;
        this.stats.xp -= this.stats.maxXp;
        this.stats.maxXp = Math.round(this.stats.maxXp * 1.5);
      }
    }
  }

  public toggleVehicle() {
    if (this.gameState !== 'PLAYING') return;
    this.thirdPersonCamera.clearCheckinView();
    this.controller.toggleVehicle();
  }

  public teleportTo(x: number, z: number) {
    this.thirdPersonCamera.clearCheckinView();
    this.controller.teleportTo(x, z);
    const pPos = this.player.getPosition();
    this.thirdPersonCamera.snapBehind(pPos, this.player.mesh.rotation.y);
    this.audioEngine.playClick();
  }

  private handleResize() {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height, false);
    this.thirdPersonCamera.updateAspect(width / height);
    this.postProcessing.setSize(width, height);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDestroyed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick() {
    if (this.isDestroyed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    const { dx, dy, zoom } = this.inputManager.consumeLookDeltas();
    if (this.gameState === 'PLAYING') {
      this.thirdPersonCamera.addLookDelta(dx, dy);
      if (zoom !== 0) {
        this.thirdPersonCamera.addZoom(zoom);
      }
      if (this.inputManager.consumeVehicleToggle()) {
        this.toggleVehicle();
      }
      if (this.inputManager.consumeCheckinToggle()) {
        this.toggleCheckinView();
      }
      if (this.inputManager.consumeHanBridgeSwingToggle()) {
        this.toggleHanBridgeSwing();
      }
    }

    const pPos = this.player.getPosition();

    // Update world waves, wind foliage, weather, 6-class traffic, and texel-snapped directional shadow
    this.world.update(dt, pPos);

    if (this.gameState === 'TITLE') {
      this.thirdPersonCamera.updateCinematic(dt);
      this.player.update(0, true, dt, false, 0);
    } else if (this.gameState === 'PLAYING') {
      const input = this.inputManager.getState();
      if (
        this.thirdPersonCamera.isCheckinActive() &&
        (input.forward || input.backward || input.left || input.right || input.jump)
      ) {
        this.thirdPersonCamera.clearCheckinView();
      }

      this.controller.update(input, this.thirdPersonCamera.yaw, dt);

      const groundHeight = this.world.collisionSystem.getGroundHeight(pPos.x, pPos.z, pPos.y);
      this.thirdPersonCamera.update(
        pPos,
        groundHeight,
        dt,
        this.controller.isRiding,
        this.controller.driveSpeed,
        this.player.mesh.rotation.y
      );

      this.checkLandmarks();
      this.syncStats();
    }

    this.postProcessing.render(this.world.scene, this.thirdPersonCamera.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private getDistrictLabel(x: number, y: number, z: number): string {
    if (x >= 262) return 'Bãi Biển Mỹ Khê · Sơn Trà';
    if (x >= 195) return 'Khu Phố Biển Võ Nguyên Giáp';
    if (Math.abs(x) <= 124) {
      if (Math.abs(z - 135) <= 8.8) {
        return y >= 4.2 ? 'Trên Cầu Quay Sông Hàn' : 'Gầm Chui Cầu Sông Hàn';
      }
      if (Math.abs(z) <= 9.8) {
        return y >= 4.2 ? 'Trên Cầu Rồng Đà Nẵng' : 'Gầm Chui Cầu Rồng';
      }
      if (Math.abs(z + 155) <= 8.8) {
        return y >= 4.2 ? 'Trên Cầu Trần Thị Lý' : 'Gầm Chui Cầu Trần Thị Lý';
      }
    }
    if (x >= 126) return 'Khu Đông Sông Hàn · Sơn Trà';
    if (x <= -135) return 'Phố Trần Phú · Hải Châu';
    if (x <= -86 && z >= 72) return 'Khu Phố Thương Mại Chợ Hàn';
    if (x < 0) return 'Ven Bờ Tây Sông Hàn · Bạch Đằng';
    return 'Ven Bờ Đông Sông Hàn · Trần Hưng Đạo';
  }

  private checkLandmarks() {
    const pPos = this.player.getPosition();
    let currentFound = this.getDistrictLabel(pPos.x, pPos.y, pPos.z);

    for (const lm of this.landmarks) {
      const dist = Math.hypot(pPos.x - lm.x, pPos.z - lm.z);
      if (dist <= lm.radius) {
        currentFound = lm.name;

        if (!this.visitedLandmarks.has(lm.id)) {
          this.visitedLandmarks.add(lm.id);
          this.stats.xp += 25;
          this.stats.moneyVnd += 20000;
          this.audioEngine.playDiscoveryChime();

          if (this.stats.xp >= this.stats.maxXp) {
            this.stats.level += 1;
            this.stats.xp -= this.stats.maxXp;
            this.stats.maxXp = Math.round(this.stats.maxXp * 1.5);
          }

          if (this.onLandmarkDiscovery) {
            this.onLandmarkDiscovery(lm);
          }
        }
        break;
      }
    }
    this.stats.currentLandmark = currentFound;

    let closestVp: CheckinViewpoint | null = null;
    let minVpDist = 9.5;
    for (const vp of this.checkinViewpoints) {
      const d = Math.hypot(pPos.x - vp.x, pPos.z - vp.z);
      if (d <= minVpDist) {
        minVpDist = d;
        closestVp = vp;
      }
    }
    this.nearestCheckin = closestVp;
  }

  private syncStats() {
    this.stats.speed = this.controller.currentSpeed;
    this.stats.speedKmh = this.controller.currentSpeed * 3.6;
    this.stats.isGrounded = this.controller.isGrounded;
    this.stats.isRiding = this.controller.isRiding;
    this.stats.nearScooter = this.controller.isNearScooter();
    this.stats.isSprinting =
      this.inputManager.getState().sprint && this.controller.currentSpeed > 4.8;
    this.stats.stamina = this.controller.stamina;
    this.stats.nearCheckinName = this.nearestCheckin ? this.nearestCheckin.name : null;
    this.stats.isCheckinCameraActive = this.thirdPersonCamera.isCheckinActive();
    this.stats.hanBridgeSwung = this.world.isHanBridgeSwung();
    this.stats.hanBridgeAngleDeg = this.world.getHanBridgeAngleDeg();

    if (this.onStatsUpdate) {
      const pos = this.player.getPosition();
      const sPos = this.controller.getScooterPosition();
      this.onStatsUpdate(
        this.stats,
        pos.x,
        pos.z,
        this.player.mesh.rotation.y,
        sPos.x,
        sPos.z,
        this.player.getActiveModelName()
      );
    }
  }

  public async loadCustomGLB(source: string, name?: string) {
    return await this.player.loadGLB(source, name);
  }

  public resetToDefaultCharacter() {
    this.player.resetToProcedural();
  }

  public getPlayer(): Player {
    return this.player;
  }

  public destroy() {
    this.isDestroyed = true;
    window.removeEventListener('resize', this.handleResize);
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.inputManager.destroy();
    this.postProcessing.dispose();
    this.world.zoneManager.dispose();
    this.renderer.dispose();
  }
}
