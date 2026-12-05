/**
 * Weather & Atmospheric HDRI System V2.0
 * - Smoothly transitions between Morning, Noon, Sunset (Golden Hour), and Night
 * - Supports Clear, Cloudy, and Tropical Rain weather modes
 * - Generates a live sky-matched HDRI Environment Map via PMREMGenerator so wet asphalt,
 *   Han River water, skyscrapers, and vehicle clearcoats reflect the exact Đà Nẵng sky & city lights
 * - Zero-GC 3D GPU Rain Streak System following the player camera
 */
import * as THREE from 'three';
import { GraphicsQuality, TimeOfDay, WeatherCondition, WeatherSettings } from '../types/game';
import { SkyHorizon } from './SkyHorizon';
import { TextureGenerator } from './textures/TextureGenerator';

export class Weather {
  private renderer: THREE.WebGLRenderer;
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private scene: THREE.Scene;
  public skyHorizon: SkyHorizon;

  public currentTime: TimeOfDay = 'sunset';
  public currentCondition: WeatherCondition = 'clear';
  public currentQuality: GraphicsQuality = 'high';

  // Current smoothly damped values
  private curSunElevation: number = 0.14;
  private curSunAzimuth: number = -1.32;
  private curSunIntensity: number = 2.65;
  private curHemiIntensity: number = 0.92;
  private curWetness: number = 0.42;
  private curCloudDensity: number = 0.56;
  private curStarOpacity: number = 0.14;

  private curSunColor = new THREE.Color('#ffb347');
  private curHemiSkyColor = new THREE.Color('#7c8db5');
  private curHemiGroundColor = new THREE.Color('#1f2636');
  private curFogColor = new THREE.Color('#4a556e');

  private curZenith = new THREE.Color();
  private curUpperMid = new THREE.Color();
  private curHorizon = new THREE.Color();
  private curSunGlow = new THREE.Color();
  private curCloudLit = new THREE.Color();
  private curCloudShadow = new THREE.Color();
  private curOrbColor = new THREE.Color();
  private curMistColor = new THREE.Color();

  private transitionRemaining: number = 0;
  private currentEnvRenderTarget: THREE.WebGLRenderTarget | null = null;

  // 3D Rain Particle Streaks (Zero-GC pre-allocated LineSegments)
  private rainLines: THREE.LineSegments;
  private rainMat: THREE.LineBasicMaterial;
  private rainDrops: Float32Array;
  private rainSpeeds: Float32Array;
  private readonly RAIN_COUNT = 1300;

  public readonly sunOffset = new THREE.Vector3(0, 80, 0);

  private basePresets: Record<TimeOfDay, Omit<WeatherSettings, 'weatherCondition'>> = {
    morning: {
      timeOfDay: 'morning',
      sunElevation: 0.44,
      sunAzimuth: 1.25,
      sunColor: '#fffbeb',
      sunIntensity: 2.35,
      skyColor: '#93c5fd',
      groundFogColor: '#cbd5e1',
      dragonLightIntensity: 0.08,
      streetLightIntensity: 0.0,
      wetness: 0.15,
    },
    noon: {
      timeOfDay: 'noon',
      sunElevation: 1.22,
      sunAzimuth: 0.15,
      sunColor: '#ffffff',
      sunIntensity: 2.85,
      skyColor: '#7dd3fc',
      groundFogColor: '#bae6fd',
      dragonLightIntensity: 0.0,
      streetLightIntensity: 0.0,
      wetness: 0.05,
    },
    // Balanced Đà Nẵng Golden Hour: warm directional sun + cool twilight sky bounce + distant slate haze (NO orange fog wash!)
    sunset: {
      timeOfDay: 'sunset',
      sunElevation: 0.145,
      sunAzimuth: -1.28, // Sun setting behind Sơn Trà / Hải Vân North-West bay ridge!
      sunColor: '#ffae42',
      sunIntensity: 2.65,
      skyColor: '#7c8eb8',
      groundFogColor: '#4f5670',
      dragonLightIntensity: 0.88,
      streetLightIntensity: 0.85,
      wetness: 0.46, // Coastal evening road sheen matching reference photos!
    },
    night: {
      timeOfDay: 'night',
      sunElevation: -0.48,
      sunAzimuth: -2.1,
      sunColor: '#60a5fa',
      sunIntensity: 0.48,
      skyColor: '#1e293b',
      groundFogColor: '#0b1324',
      dragonLightIntensity: 1.0,
      streetLightIntensity: 1.0,
      wetness: 0.36,
    },
  };

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    dirLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.dirLight = dirLight;
    this.hemiLight = hemiLight;

    this.skyHorizon = new SkyHorizon();
    this.scene.add(this.skyHorizon.mesh);

    // Initialize 3D Rain Streak System
    const positions = new Float32Array(this.RAIN_COUNT * 6); // 2 vertices per raindrop streak
    this.rainDrops = new Float32Array(this.RAIN_COUNT * 3);
    this.rainSpeeds = new Float32Array(this.RAIN_COUNT);

    for (let i = 0; i < this.RAIN_COUNT; i++) {
      const rx = (Math.random() - 0.5) * 76;
      const ry = Math.random() * 34;
      const rz = (Math.random() - 0.5) * 76;
      this.rainDrops[i * 3] = rx;
      this.rainDrops[i * 3 + 1] = ry;
      this.rainDrops[i * 3 + 2] = rz;
      this.rainSpeeds[i] = 26 + Math.random() * 12;
    }

    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    rainGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 120);

    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      fog: false,
    });
    this.rainLines = new THREE.LineSegments(rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.scene.add(this.rainLines);

    // Snap initial state immediately on boot
    this.snapToCurrentTargets();
    this.bakeAtmosphericEnvironmentMap();
  }

  public setTimeOfDay(time: TimeOfDay) {
    if (this.currentTime === time) return;
    this.currentTime = time;
    this.transitionRemaining = 1.6;
    this.bakeAtmosphericEnvironmentMap();
  }

  public setWeatherCondition(condition: WeatherCondition) {
    if (this.currentCondition === condition) return;
    this.currentCondition = condition;
    this.transitionRemaining = 1.6;
    this.bakeAtmosphericEnvironmentMap();
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    this.currentQuality = quality;
    this.updateFogRange();
  }

  public getSettings(): WeatherSettings {
    const base = this.basePresets[this.currentTime];
    const isRain = this.currentCondition === 'rain';
    const isCloudy = this.currentCondition === 'cloudy';
    const overcastDim = isRain ? 0.48 : isCloudy ? 0.72 : 1.0;
    const wetness = isRain ? 0.96 : isCloudy ? Math.max(0.32, base.wetness) : base.wetness;

    return {
      ...base,
      weatherCondition: this.currentCondition,
      sunIntensity: base.sunIntensity * overcastDim,
      dragonLightIntensity:
        isRain || isCloudy ? Math.max(0.55, base.dragonLightIntensity) : base.dragonLightIntensity,
      streetLightIntensity:
        isRain ? Math.max(0.75, base.streetLightIntensity) : base.streetLightIntensity,
      wetness,
    };
  }

  private updateFogRange() {
    const isRain = this.currentCondition === 'rain';
    const isCloudy = this.currentCondition === 'cloudy';

    let near = 195;
    let far = 760;
    if (this.currentQuality === 'low') {
      near = 115;
      far = 360;
    } else if (this.currentQuality === 'medium') {
      near = 155;
      far = 520;
    } else if (this.currentQuality === 'high') {
      near = 185;
      far = 680;
    } else {
      near = 215;
      far = 820;
    }

    if (isRain) {
      near *= 0.55;
      far *= 0.62;
    } else if (isCloudy) {
      near *= 0.82;
      far *= 0.85;
    }

    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = near;
      this.scene.fog.far = far;
    } else {
      this.scene.fog = new THREE.Fog(this.curFogColor, near, far);
    }
  }

  /**
   * Bakes a zero-404 procedural HDRI Environment Map matching the active sky, sun azimuth,
   * and city lights so wet roads, water, glass towers, and vehicles reflect true Đà Nẵng colors!
   */
  private bakeAtmosphericEnvironmentMap() {
    const pal = this.skyHorizon.getPalette(this.currentTime, this.currentCondition);
    const settings = this.getSettings();

    const envScene = new THREE.Scene();

    // 1. Sky & Ground Reflection Sphere
    const domeGeo = new THREE.SphereGeometry(40, 24, 16);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: pal.zenith.clone() },
        uMid: { value: pal.upperMid.clone() },
        uHor: { value: pal.horizon.clone() },
        uGround: { value: new THREE.Color(0x141a24) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uHor;
        uniform vec3 uGround;
        varying vec3 vDir;
        void main() {
          if (vDir.y < 0.0) {
            vec3 g = mix(uHor * 0.45, uGround, smoothstep(0.0, -0.45, vDir.y));
            gl_FragColor = vec4(g, 1.0);
          } else {
            vec3 s = mix(uHor, uMid, smoothstep(0.0, 0.28, vDir.y));
            s = mix(s, uTop, smoothstep(0.24, 0.85, vDir.y));
            gl_FragColor = vec4(s * 1.15, 1.0);
          }
        }
      `,
    });
    envScene.add(new THREE.Mesh(domeGeo, domeMat));

    // 2. Bright HDR-intensity Sun Orb for crisp specular highlights on car clearcoat & wet asphalt
    const orbElev = settings.sunElevation < 0 ? 0.45 : Math.max(0.1, settings.sunElevation);
    const cosE = Math.cos(orbElev);
    const sinE = Math.sin(orbElev);
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(2.8, 12, 12),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(settings.sunColor).multiplyScalar(
          this.currentCondition === 'rain' ? 1.2 : 3.2
        ),
      })
    );
    sunOrb.position.set(
      Math.sin(settings.sunAzimuth) * cosE * 34,
      sinE * 34,
      Math.cos(settings.sunAzimuth) * cosE * 34
    );
    envScene.add(sunOrb);

    // 3. Warm Golden Dragon Bridge & City Horizon Light Ribbons (reflects warm gold & cyan on wet asphalt!)
    if (this.currentTime === 'sunset' || this.currentTime === 'night' || this.currentCondition === 'rain') {
      const cityColors = [0xf59e0b, 0xfbbf24, 0x38bdf8, 0xf43f5e, 0xfef08a, 0xa855f7];
      for (let i = 0; i < 18; i++) {
        const angle = (i / 18) * Math.PI * 2;
        const panel = new THREE.Mesh(
          new THREE.PlaneGeometry(4.2, 2.2),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(cityColors[i % cityColors.length]).multiplyScalar(1.8),
            side: THREE.DoubleSide,
          })
        );
        panel.position.set(Math.cos(angle) * 32, 1.4, Math.sin(angle) * 32);
        panel.lookAt(0, 1.4, 0);
        envScene.add(panel);
      }
    }

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const nextTarget = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();

    const prevTarget = this.currentEnvRenderTarget;
    this.currentEnvRenderTarget = nextTarget;
    this.scene.environment = nextTarget.texture;
    if (prevTarget) {
      prevTarget.dispose();
    }
  }

  private snapToCurrentTargets() {
    const settings = this.getSettings();
    const pal = this.skyHorizon.getPalette(this.currentTime, this.currentCondition);

    this.curSunElevation = settings.sunElevation;
    this.curSunAzimuth = settings.sunAzimuth;
    this.curSunIntensity = settings.sunIntensity;
    this.curHemiIntensity = settings.timeOfDay === 'night' ? 0.45 : 0.92;
    this.curWetness = settings.wetness;
    this.curCloudDensity = pal.cloudDensity;
    this.curStarOpacity = pal.starOpacity;

    this.curSunColor.set(settings.sunColor);
    this.curHemiSkyColor.set(settings.skyColor);
    this.curHemiGroundColor.set(settings.timeOfDay === 'night' ? 0x090f1c : 0x1e293b);
    this.curFogColor.set(settings.groundFogColor);
    if (this.currentCondition === 'rain') {
      this.curFogColor.lerp(new THREE.Color(0x334155), 0.55);
    } else if (this.currentCondition === 'cloudy') {
      this.curFogColor.lerp(new THREE.Color(0x64748b), 0.35);
    }

    this.curZenith.copy(pal.zenith);
    this.curUpperMid.copy(pal.upperMid);
    this.curHorizon.copy(pal.horizon);
    this.curSunGlow.copy(pal.sunGlow);
    this.curCloudLit.copy(pal.cloudLit);
    this.curCloudShadow.copy(pal.cloudShadow);
    this.curOrbColor.copy(pal.orbColor);
    this.curMistColor.copy(pal.mistColor);

    this.applyCurrentInterpolatedState();
    this.updateFogRange();
  }

  private applyCurrentInterpolatedState() {
    const sunDist = 128;
    const clampedElev = Math.max(0.14, Math.abs(this.curSunElevation));
    const cosEle = Math.cos(clampedElev);
    const sinEle = Math.sin(clampedElev);

    this.sunOffset.set(
      Math.sin(this.curSunAzimuth) * cosEle * sunDist,
      Math.max(22, sinEle * sunDist),
      Math.cos(this.curSunAzimuth) * cosEle * sunDist
    );

    this.dirLight.position.copy(this.dirLight.target.position).add(this.sunOffset);
    this.dirLight.color.copy(this.curSunColor);
    this.dirLight.intensity = this.curSunIntensity;

    this.hemiLight.color.copy(this.curHemiSkyColor);
    this.hemiLight.groundColor.copy(this.curHemiGroundColor);
    this.hemiLight.intensity = this.curHemiIntensity;

    this.scene.background = null;
    if (this.scene.fog) {
      this.scene.fog.color.copy(this.curFogColor);
    }

    const isNightOrSunset =
      this.currentTime === 'night' ||
      this.currentTime === 'sunset' ||
      this.currentCondition === 'rain';

    this.skyHorizon.updateAtmosphere(
      this.curZenith,
      this.curUpperMid,
      this.curHorizon,
      this.curSunGlow,
      this.curCloudLit,
      this.curCloudShadow,
      this.curOrbColor,
      this.curMistColor,
      this.curStarOpacity,
      this.curCloudDensity,
      this.curSunElevation,
      this.curSunAzimuth,
      isNightOrSunset
    );

    TextureGenerator.setWetness(this.curWetness);
  }

  public update(dt: number, focusPos?: THREE.Vector3) {
    // 1. Smooth exponential damping when switching Time of Day or Weather
    if (this.transitionRemaining > 0) {
      this.transitionRemaining = Math.max(0, this.transitionRemaining - dt);
      const alpha = 1 - Math.exp(-3.6 * dt);

      const settings = this.getSettings();
      const pal = this.skyHorizon.getPalette(this.currentTime, this.currentCondition);

      this.curSunElevation = THREE.MathUtils.lerp(this.curSunElevation, settings.sunElevation, alpha);
      this.curSunAzimuth = THREE.MathUtils.lerp(this.curSunAzimuth, settings.sunAzimuth, alpha);
      this.curSunIntensity = THREE.MathUtils.lerp(this.curSunIntensity, settings.sunIntensity, alpha);
      this.curHemiIntensity = THREE.MathUtils.lerp(
        this.curHemiIntensity,
        settings.timeOfDay === 'night' ? 0.45 : 0.92,
        alpha
      );
      this.curWetness = THREE.MathUtils.lerp(this.curWetness, settings.wetness, alpha);
      this.curCloudDensity = THREE.MathUtils.lerp(this.curCloudDensity, pal.cloudDensity, alpha);
      this.curStarOpacity = THREE.MathUtils.lerp(this.curStarOpacity, pal.starOpacity, alpha);

      _tmpColor.set(settings.sunColor);
      this.curSunColor.lerp(_tmpColor, alpha);

      _tmpColor.set(settings.skyColor);
      this.curHemiSkyColor.lerp(_tmpColor, alpha);

      _tmpColor.set(settings.timeOfDay === 'night' ? 0x090f1c : 0x1e293b);
      this.curHemiGroundColor.lerp(_tmpColor, alpha);

      _tmpColor.set(settings.groundFogColor);
      if (this.currentCondition === 'rain') {
        _tmpColor.lerp(_rainFogTint, 0.55);
      } else if (this.currentCondition === 'cloudy') {
        _tmpColor.lerp(_cloudyFogTint, 0.35);
      }
      this.curFogColor.lerp(_tmpColor, alpha);

      this.curZenith.lerp(pal.zenith, alpha);
      this.curUpperMid.lerp(pal.upperMid, alpha);
      this.curHorizon.lerp(pal.horizon, alpha);
      this.curSunGlow.lerp(pal.sunGlow, alpha);
      this.curCloudLit.lerp(pal.cloudLit, alpha);
      this.curCloudShadow.lerp(pal.cloudShadow, alpha);
      this.curOrbColor.lerp(pal.orbColor, alpha);
      this.curMistColor.lerp(pal.mistColor, alpha);

      this.applyCurrentInterpolatedState();
      this.updateFogRange();
    }

    // 2. Update 3D Tropical Rain Streaks around player when raining
    const targetRainOpacity = this.currentCondition === 'rain' ? 0.46 : 0.0;
    this.rainMat.opacity = THREE.MathUtils.damp(this.rainMat.opacity, targetRainOpacity, 5.0, dt);
    this.rainLines.visible = this.rainMat.opacity > 0.01;

    if (this.rainLines.visible) {
      const cx = focusPos ? focusPos.x : 0;
      const cz = focusPos ? focusPos.z : 0;
      const posAttr = this.rainLines.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const activeCount = this.currentQuality === 'low' ? 450 : this.RAIN_COUNT;

      for (let i = 0; i < activeCount; i++) {
        let ry = this.rainDrops[i * 3 + 1] - this.rainSpeeds[i] * dt;
        let rx = this.rainDrops[i * 3] - 3.2 * dt; // Slight coastal wind slant
        if (ry < 2.8) {
          ry = 34 + (i % 7);
          rx = ((i * 37.3) % 76) - 38;
        }
        this.rainDrops[i * 3] = rx;
        this.rainDrops[i * 3 + 1] = ry;

        const wx = cx + rx;
        const wz = cz + this.rainDrops[i * 3 + 2];
        const idx6 = i * 6;
        arr[idx6] = wx;
        arr[idx6 + 1] = ry;
        arr[idx6 + 2] = wz;
        arr[idx6 + 3] = wx + 0.14;
        arr[idx6 + 4] = ry + 1.25;
        arr[idx6 + 5] = wz;
      }
      posAttr.needsUpdate = true;
    }

    this.skyHorizon.update(dt);
  }
}

const _tmpColor = new THREE.Color();
const _rainFogTint = new THREE.Color(0x334155);
const _cloudyFogTint = new THREE.Color(0x64748b);
