/**
 * PostProcessingPipeline: Calibrated PBR Post-Processing Composer for Đà Nẵng 3D V2.0
 * Combines:
 * 1. HalfFloat HDR RenderPass
 * 2. Restrained UnrealBloomPass (golden bridge LEDs, streetlamps, sunset glints — zero white blowout)
 * 3. ACES Filmic OutputPass (tone mapping + sRGB conversion)
 * 4. Subtle GTA V Natural Contrast & Micro-Vignette ShaderPass
 * 5. Anti-Aliasing (FXAA on HIGH, SMAA on ULTRA)
 * Automatically bypassed on software WebGL or LOW/MEDIUM presets for 60 FPS performance.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/examples/jsm/postprocessing/SMAAPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { GraphicsQuality } from '../types/game';

const NaturalGradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uContrast: { value: 1.045 },
    uSaturation: { value: 1.08 },
    uVignette: { value: 0.14 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;

      // Subtle S-curve micro-contrast without crushing shadows or clipping highlights
      col = clamp((col - 0.5) * uContrast + 0.5, 0.0, 1.0);

      // Gentle vibrance/saturation balance
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Soft optical lens vignette at screen corners ( simulates subtle screen-edge AO )
      vec2 centered = vUv - 0.5;
      float distSq = dot(centered, centered);
      col *= 1.0 - distSq * uVignette * 1.8;

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), texel.a);
    }
  `,
};

export class PostProcessingPipeline {
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private fxaaPass: ShaderPass | null = null;
  private smaaPass: SMAAPass | null = null;

  private isSoftwareGl: boolean;
  private quality: GraphicsQuality = 'high';
  private width: number;
  private height: number;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    width: number,
    height: number,
    isSoftwareGl: boolean
  ) {
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    if (!this.isSoftwareGl) {
      const pixelRatio = renderer.getPixelRatio();
      const renderTarget = new THREE.WebGLRenderTarget(
        Math.floor(this.width * pixelRatio),
        Math.floor(this.height * pixelRatio),
        {
          type: THREE.HalfFloatType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
        }
      );

      this.composer = new EffectComposer(renderer, renderTarget);
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(this.width, this.height);

      const renderPass = new RenderPass(scene, camera);
      this.composer.addPass(renderPass);

      // Calibrated high-threshold bloom so only genuine light sources & specular glints glow
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.floor(this.width * 0.5), Math.floor(this.height * 0.5)),
        0.24,
        0.38,
        0.92
      );
      this.composer.addPass(this.bloomPass);

      // Tone mapping (ACES Filmic) & linear-to-sRGB output
      const outputPass = new OutputPass();
      this.composer.addPass(outputPass);

      // Subtle GTA V color grade & soft vignette
      this.gradePass = new ShaderPass(NaturalGradeShader);
      this.composer.addPass(this.gradePass);

      // Fast FXAA for HIGH quality
      this.fxaaPass = new ShaderPass(FXAAShader);
      this.updateFxaaResolution();
      this.composer.addPass(this.fxaaPass);

      // Subpixel Morphological Anti-Aliasing for ULTRA quality
      this.smaaPass = new SMAAPass();
      this.smaaPass.enabled = false;
      this.composer.addPass(this.smaaPass);

      this.setQuality('high');
    }
  }

  private updateFxaaResolution() {
    if (!this.fxaaPass) return;
    const pixelRatio = this.renderer.getPixelRatio();
    this.fxaaPass.material.uniforms['resolution'].value.set(
      1 / (this.width * pixelRatio),
      1 / (this.height * pixelRatio)
    );
  }

  public setQuality(quality: GraphicsQuality) {
    this.quality = quality;
    if (!this.composer || this.isSoftwareGl) return;

    const pixelRatio = this.renderer.getPixelRatio();
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.updateFxaaResolution();

    if (this.bloomPass && this.gradePass && this.fxaaPass && this.smaaPass) {
      if (quality === 'ultra') {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.27;
        this.bloomPass.threshold = 0.9;
        this.gradePass.enabled = true;
        this.fxaaPass.enabled = false;
        this.smaaPass.enabled = true;
      } else if (quality === 'high') {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.22;
        this.bloomPass.threshold = 0.92;
        this.gradePass.enabled = true;
        this.fxaaPass.enabled = true;
        this.smaaPass.enabled = false;
      } else {
        this.bloomPass.enabled = false;
        this.gradePass.enabled = false;
        this.fxaaPass.enabled = false;
        this.smaaPass.enabled = false;
      }
    }
  }

  public setNightBloomBoost(isNightOrSunset: boolean, isRain: boolean) {
    if (!this.bloomPass) return;
    const baseStrength = this.quality === 'ultra' ? 0.27 : 0.22;
    const boost = (isNightOrSunset ? 0.05 : -0.04) + (isRain ? 0.04 : 0);
    this.bloomPass.strength = Math.max(0.14, baseStrength + boost);
  }

  public setSize(width: number, height: number) {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (!this.composer || this.isSoftwareGl) return;

    const pixelRatio = this.renderer.getPixelRatio();
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(this.width, this.height);
    this.updateFxaaResolution();
  }

  public render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    if (
      this.isSoftwareGl ||
      !this.composer ||
      this.quality === 'low' ||
      this.quality === 'medium'
    ) {
      this.renderer.render(scene, camera);
    } else {
      this.composer.render();
    }
  }

  public dispose() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
  }
}
