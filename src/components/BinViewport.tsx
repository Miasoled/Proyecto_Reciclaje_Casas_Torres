import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import {
  BIN_SPECS,
  FINISH_PRESETS,
  type BinFinishPreset,
  type BinId,
} from "../data/bins";
import {
  RECT_BIN_DIMS,
  createBasePlinthGroup,
  createBinWheelsGroup,
  createFlipLidGroup,
  createFrontDecalGeometry,
  createHollowBinBodyGeometry,
  createInnerLinerAssembly,
  createRearHingeAssembly,
  createStationStandGroup,
  createWastePropGroup,
} from "../three/binGeometry";
import {
  createContactShadowTexture,
  createFloorTextures,
  createFrontDecalTexture,
  createLidTopTexture,
  createPolymerGrainTextures,
  createStationHeaderTexture,
  createWallTextures,
} from "../three/textures";

export type LidMode = "latch" | "vaiven";
export type CameraPreset = "frontal" | "perspectiva" | "detalle";
export type QualityMode = "hd" | "4k";

export interface BinViewportProps {
  openBins: Record<BinId, boolean>;
  selectedBinId: BinId;
  lidMode: LidMode;
  showStand: boolean;
  finishPreset: BinFinishPreset;
  qualityMode: QualityMode;
  captureNonce: number;
  cameraPreset: CameraPreset;
  cameraRequestNonce: number;
  dropRequest: { binId: BinId; nonce: number } | null;
  onToggleBin: (id: BinId) => void;
  onSelectBin: (id: BinId) => void;
}

interface BinRuntime {
  id: BinId;
  colorHex: string;
  xPos: number;
  root: THREE.Group;
  lidPivot: THREE.Group;
  wheelsGroup: THREE.Group;
  bodyMat: THREE.MeshPhysicalMaterial;
  lidMat: THREE.MeshPhysicalMaterial;
  frontDecalMat: THREE.MeshStandardMaterial;
  frontTexDark: THREE.CanvasTexture;
  frontTexLight: THREE.CanvasTexture;
  lidAngle: number;
  lidVelocity: number;
  highlightFactor: number;
}

interface ActiveDrop {
  mesh: THREE.Group;
  binId: BinId;
  xPos: number;
  elapsed: number;
  duration: number;
  triggeredClose: boolean;
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export default function BinViewport({
  openBins,
  selectedBinId,
  lidMode,
  showStand,
  finishPreset,
  qualityMode,
  captureNonce,
  cameraPreset,
  cameraRequestNonce,
  dropRequest,
  onToggleBin,
  onSelectBin,
}: BinViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const openBinsRef = useRef(openBins);
  const selectedBinRef = useRef(selectedBinId);
  const lidModeRef = useRef(lidMode);
  const showStandRef = useRef(showStand);
  const finishPresetRef = useRef(finishPreset);
  const qualityModeRef = useRef(qualityMode);
  const onToggleBinRef = useRef(onToggleBin);
  const onSelectBinRef = useRef(onSelectBin);

  const requestRenderRef = useRef<() => void>(() => {});
  const syncStandRef = useRef<(visible: boolean) => void>(() => {});
  const syncFinishRef = useRef<(preset: BinFinishPreset) => void>(() => {});
  const syncQualityRef = useRef<(mode: QualityMode) => void>(() => {});
  const capture4kRef = useRef<() => void>(() => {});
  const cameraTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(1.15, 1.18, 2.32),
    target: new THREE.Vector3(0, 0.54, -0.04),
  });
  const spawnDropRef = useRef<(binId: BinId) => void>(() => {});

  useEffect(() => {
    openBinsRef.current = openBins;
    requestRenderRef.current();
  }, [openBins]);

  useEffect(() => {
    selectedBinRef.current = selectedBinId;
    requestRenderRef.current();
  }, [selectedBinId]);

  useEffect(() => {
    lidModeRef.current = lidMode;
  }, [lidMode]);

  useEffect(() => {
    showStandRef.current = showStand;
    syncStandRef.current(showStand);
    requestRenderRef.current();
  }, [showStand]);

  useEffect(() => {
    finishPresetRef.current = finishPreset;
    syncFinishRef.current(finishPreset);
    requestRenderRef.current();
  }, [finishPreset]);

  useEffect(() => {
    qualityModeRef.current = qualityMode;
    syncQualityRef.current(qualityMode);
    requestRenderRef.current();
  }, [qualityMode]);

  useEffect(() => {
    if (captureNonce > 0) {
      capture4kRef.current();
    }
  }, [captureNonce]);

  useEffect(() => {
    onToggleBinRef.current = onToggleBin;
    onSelectBinRef.current = onSelectBin;
  }, [onToggleBin, onSelectBin]);

  const prevCamTriggerRef = useRef<{
    preset: CameraPreset;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    const prev = prevCamTriggerRef.current;
    const isPresetOrNonceChange =
      prev !== null &&
      (prev.preset !== cameraPreset || prev.nonce !== cameraRequestNonce);
    prevCamTriggerRef.current = {
      preset: cameraPreset,
      nonce: cameraRequestNonce,
    };

    if (!isPresetOrNonceChange && cameraPreset !== "detalle") {
      return;
    }

    const idx = BIN_SPECS.findIndex((b) => b.id === selectedBinId);
    const spacing = RECT_BIN_DIMS.stationSpacing;
    const binX = -((BIN_SPECS.length - 1) * spacing) / 2 + idx * spacing;
    const tr = cameraTransitionRef.current;
    const viewport = mountRef.current;
    const aspect = viewport
      ? viewport.clientWidth / Math.max(1, viewport.clientHeight)
      : window.innerWidth / window.innerHeight;
    const distance = Math.max(
      2.9,
      3.48 / (2 * Math.tan(THREE.MathUtils.degToRad(17.5)) * aspect),
    );

    if (cameraPreset === "frontal") {
      tr.pos.set(0, 0.54 + distance * 0.1, distance);
      tr.target.set(0, 0.54, -0.04);
    } else if (cameraPreset === "perspectiva") {
      tr.pos.set(distance * 0.35, 0.54 + distance * 0.24, distance * 0.96);
      tr.target.set(0, 0.54, -0.04);
    } else {
      tr.pos.set(binX + 0.42, 1.05, 1.18);
      tr.target.set(binX, 0.58, 0.0);
    }
    tr.active = true;
    requestRenderRef.current();
  }, [cameraPreset, cameraRequestNonce, selectedBinId]);

  useEffect(() => {
    if (dropRequest) {
      spawnDropRef.current(dropRequest.binId);
    }
  }, [dropRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const getTargetPixelRatio = (mode: QualityMode) => {
      if (isSoftwareGl) return 1;
      const dpr = window.devicePixelRatio || 1;
      return mode === "4k" ? Math.min(Math.max(dpr, 2), 3) : Math.min(dpr, 2);
    };

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(getTargetPixelRatio(qualityModeRef.current));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    renderer.domElement.addEventListener("webglcontextrestored", onRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xece7de);
    scene.fog = new THREE.Fog(0xece7de, 9.5, 22);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04,
    ).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.52;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
    const initialDistance = Math.max(
      2.9,
      3.48 / (2 * Math.tan(THREE.MathUtils.degToRad(17.5)) * (width / height)),
    );
    camera.position.set(
      initialDistance * 0.35,
      0.54 + initialDistance * 0.24,
      initialDistance * 0.96,
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.54, -0.04);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.85;
    controls.maxDistance = 7.5;
    controls.minPolarAngle = THREE.MathUtils.degToRad(14);
    controls.maxPolarAngle = THREE.MathUtils.degToRad(88);
    controls.minAzimuthAngle = THREE.MathUtils.degToRad(-85);
    controls.maxAzimuthAngle = THREE.MathUtils.degToRad(85);
    controls.update();

    controls.addEventListener("start", () => {
      cameraTransitionRef.current.active = false;
    });
    controls.addEventListener("change", () => {
      requestRender();
    });

    // Warm Daylight Architectural Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xfdfcf8, 0xd4cdc0, 0.68);
    scene.add(hemiLight);

    const shadowRes = isSoftwareGl
      ? 1024
      : Math.min(4096, renderer.capabilities.maxTextureSize);

    const keyLight = new THREE.DirectionalLight(0xfff7ec, 1.42);
    keyLight.position.set(3.4, 5.4, 4.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(shadowRes, shadowRes);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 15;
    keyLight.shadow.camera.left = -2.8;
    keyLight.shadow.camera.right = 2.8;
    keyLight.shadow.camera.top = 2.4;
    keyLight.shadow.camera.bottom = -2.4;
    keyLight.shadow.radius = 2.8;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.018;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe2eeff, 0.62);
    rimLight.position.set(-3.6, 3.2, 2.2);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const topSoftbox = new THREE.RectAreaLight(0xfffdf8, 1.25, 3.8, 1.8);
      topSoftbox.position.set(0, 3.2, 1.3);
      topSoftbox.lookAt(0, 0.65, 0);
      scene.add(topSoftbox);

      const sideSoftbox = new THREE.RectAreaLight(0xeef5ff, 0.72, 2.2, 2.4);
      sideSoftbox.position.set(-2.9, 1.6, 2.1);
      sideSoftbox.lookAt(0, 0.65, 0);
      scene.add(sideSoftbox);
    }

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    const floorTextures = createFloorTextures(maxAnisotropy);
    const wallTextures = createWallTextures(maxAnisotropy);
    const grainTextures = createPolymerGrainTextures(maxAnisotropy);
    const contactTex = createContactShadowTexture();
    const headerTex = createStationHeaderTexture(maxAnisotropy);

    // Honed Terrazzo Floor
    const floorGeo = new THREE.PlaneGeometry(14, 10);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTextures.map,
      roughnessMap: floorTextures.roughnessMap,
      bumpMap: floorTextures.bumpMap,
      bumpScale: 0.002,
      roughness: 0.56,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Warm Oak Slat Acoustic Backdrop
    const wallGeo = new THREE.PlaneGeometry(14, 4.8);
    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTextures.map,
      bumpMap: wallTextures.bumpMap,
      bumpScale: 0.014,
      roughnessMap: wallTextures.roughnessMap,
      roughness: 0.86,
      metalness: 0.0,
    });
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(0, 2.4, -0.82);
    wallMesh.receiveShadow = true;
    scene.add(wallMesh);

    // Clean Architectural Skirting Baseboard
    const baseboardGeo = new THREE.BoxGeometry(14, 0.09, 0.02);
    const baseboardMat = new THREE.MeshStandardMaterial({
      color: 0xd8d2c7,
      roughness: 0.68,
      metalness: 0.02,
    });
    const baseboardMesh = new THREE.Mesh(baseboardGeo, baseboardMat);
    baseboardMesh.position.set(0, 0.045, -0.81);
    baseboardMesh.receiveShadow = true;
    scene.add(baseboardMesh);

    const initialFinish = FINISH_PRESETS[finishPresetRef.current];

    const plinthMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialFinish.plinthHex),
      roughness: 0.62,
      metalness: 0.16,
    });

    const trimMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialFinish.trimHex),
      roughness: 0.2,
      metalness: 0.9,
      envMapIntensity: 0.95,
    });

    const linerMat = new THREE.MeshStandardMaterial({
      color: 0x181b20,
      normalMap: grainTextures.normalMap,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.72,
      metalness: 0.04,
    });

    const headerMat = new THREE.MeshStandardMaterial({
      map: headerTex,
      roughness: 0.38,
      metalness: 0.05,
    });

    const stationStand = createStationStandGroup(headerMat, trimMat);
    stationStand.visible = showStandRef.current;
    scene.add(stationStand);

    const bodyGeo = createHollowBinBodyGeometry();
    const decalGeo = createFrontDecalGeometry();
    const shadowPlaneGeo = new THREE.PlaneGeometry(0.58, 0.58);

    const contactMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });

    const binRuntimes: BinRuntime[] = [];
    const clickableMeshes: THREE.Object3D[] = [];
    const disposableTextures: THREE.Texture[] = [
      floorTextures.map,
      floorTextures.roughnessMap,
      floorTextures.bumpMap,
      wallTextures.map,
      wallTextures.bumpMap,
      wallTextures.roughnessMap,
      grainTextures.normalMap,
      grainTextures.roughnessMap,
      contactTex,
      headerTex,
      envTex,
    ];
    const disposableMaterials: THREE.Material[] = [
      floorMat,
      wallMat,
      baseboardMat,
      plinthMat,
      trimMat,
      linerMat,
      headerMat,
      contactMat,
    ];

    const spacing = RECT_BIN_DIMS.stationSpacing;
    const startX = -((BIN_SPECS.length - 1) * spacing) / 2;

    BIN_SPECS.forEach((spec, index) => {
      const xPos = startX + index * spacing;
      const root = new THREE.Group();
      root.position.set(xPos, 0, 0);

      const frontTexDark = createFrontDecalTexture(spec, "dark", maxAnisotropy);
      const frontTexLight = createFrontDecalTexture(
        spec,
        "light",
        maxAnisotropy,
      );
      const topTex = createLidTopTexture(spec, maxAnisotropy);
      disposableTextures.push(frontTexDark, frontTexLight, topTex);

      const categoryColor = new THREE.Color(spec.colorHex);
      const lidColor = new THREE.Color(spec.lidColorHex);
      const bodyColor = initialFinish.bodyHex
        ? new THREE.Color(initialFinish.bodyHex)
        : categoryColor;

      // High-realism satin polymer with normal micro-grain, subtle grazing sheen & baked AO
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: bodyColor,
        vertexColors: true,
        normalMap: grainTextures.normalMap,
        normalScale: new THREE.Vector2(0.14, 0.14),
        roughnessMap: grainTextures.roughnessMap,
        roughness: 0.4,
        metalness: 0.03,
        clearcoat: 0.3,
        clearcoatRoughness: 0.28,
        sheen: 0.16,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(0xffffff),
      });

      const lidMat = new THREE.MeshPhysicalMaterial({
        color: lidColor,
        normalMap: grainTextures.normalMap,
        normalScale: new THREE.Vector2(0.1, 0.1),
        roughnessMap: grainTextures.roughnessMap,
        roughness: 0.26,
        metalness: 0.03,
        clearcoat: 0.54,
        clearcoatRoughness: 0.18,
        sheen: 0.12,
        sheenRoughness: 0.5,
      });

      const frontDecalMat = new THREE.MeshStandardMaterial({
        map: initialFinish.decalMode === "dark" ? frontTexDark : frontTexLight,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
        roughness: 0.36,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });

      const topDecalMat = new THREE.MeshStandardMaterial({
        map: topTex,
        transparent: true,
        alphaTest: 0.04,
        depthWrite: false,
        roughness: 0.32,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });

      disposableMaterials.push(bodyMat, lidMat, frontDecalMat, topDecalMat);

      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      bodyMesh.userData.binId = spec.id;
      bodyMesh.layers.enable(1);

      const plinthGroup = createBasePlinthGroup(plinthMat, trimMat);
      const linerAssembly = createInnerLinerAssembly(trimMat, linerMat);
      const frontDecalMesh = new THREE.Mesh(decalGeo, frontDecalMat);
      frontDecalMesh.receiveShadow = true;
      frontDecalMesh.userData.binId = spec.id;
      frontDecalMesh.layers.enable(1);

      const hingeAssembly = createRearHingeAssembly(trimMat);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, RECT_BIN_DIMS.hingeY, RECT_BIN_DIMS.hingeZ);
      const lidGroup = createFlipLidGroup(
        lidMat,
        trimMat,
        linerMat,
        topDecalMat,
      );
      lidGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.userData.binId = spec.id;
          child.layers.enable(1);
          clickableMeshes.push(child);
        }
      });
      lidPivot.add(lidGroup);

      const wheelsGroup = createBinWheelsGroup(plinthMat, trimMat);
      wheelsGroup.visible = !showStandRef.current;

      const shadowPlane = new THREE.Mesh(shadowPlaneGeo, contactMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.002;

      root.add(
        shadowPlane,
        plinthGroup,
        bodyMesh,
        linerAssembly,
        frontDecalMesh,
        hingeAssembly,
        lidPivot,
        wheelsGroup,
      );
      scene.add(root);

      clickableMeshes.push(bodyMesh, frontDecalMesh);

      binRuntimes.push({
        id: spec.id,
        colorHex: spec.colorHex,
        xPos,
        root,
        lidPivot,
        wheelsGroup,
        bodyMat,
        lidMat,
        frontDecalMat,
        frontTexDark,
        frontTexLight,
        lidAngle: 0,
        lidVelocity: 0,
        highlightFactor: 0,
      });
    });

    syncStandRef.current = (visible: boolean) => {
      stationStand.visible = visible;
      binRuntimes.forEach((b) => {
        b.wheelsGroup.visible = !visible;
      });
    };

    syncFinishRef.current = (preset: BinFinishPreset) => {
      const cfg = FINISH_PRESETS[preset];
      plinthMat.color.set(cfg.plinthHex);
      trimMat.color.set(cfg.trimHex);

      binRuntimes.forEach((b) => {
        b.bodyMat.color.set(cfg.bodyHex ?? b.colorHex);
        b.frontDecalMat.map =
          cfg.decalMode === "dark" ? b.frontTexDark : b.frontTexLight;
        b.frontDecalMat.needsUpdate = true;
      });
    };

    syncQualityRef.current = (mode: QualityMode) => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setPixelRatio(getTargetPixelRatio(mode));
      renderer.setSize(w, h, false);
    };

    capture4kRef.current = () => {
      if (disposed) return;
      const curW = container.clientWidth || window.innerWidth;
      const curH = container.clientHeight || window.innerHeight;
      const prevAspect = camera.aspect;
      const prevPR = renderer.getPixelRatio();

      try {
        renderer.setPixelRatio(1);
        renderer.setSize(3840, 2160, false);
        camera.aspect = 3840 / 2160;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);

        const dataUrl = renderer.domElement.toDataURL("image/png");
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = "estacion_reciclaje_minimalista_4k.png";
        link.click();
      } finally {
        renderer.setPixelRatio(prevPR);
        renderer.setSize(curW, curH, false);
        camera.aspect = prevAspect;
        camera.updateProjectionMatrix();
        requestRender();
      }
    };

    const activeDrops: ActiveDrop[] = [];
    spawnDropRef.current = (binId: BinId) => {
      const spec = BIN_SPECS.find((b) => b.id === binId);
      const rt = binRuntimes.find((b) => b.id === binId);
      if (!spec || !rt) return;

      const prop = createWastePropGroup(spec.wasteKind);
      prop.position.set(rt.xPos, 1.32, 0.68);
      scene.add(prop);

      if (!openBinsRef.current[binId]) {
        onToggleBinRef.current(binId);
      }

      activeDrops.push({
        mesh: prop,
        binId,
        xPos: rt.xPos,
        elapsed: 0,
        duration: 1.05,
        triggeredClose: false,
      });
      requestRender();
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let hoveredBinId: BinId | null = null;
    let pointerDownPos = { x: 0, y: 0 };
    let lastMoveRaycast = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveRaycast < 45) return;
      lastMoveRaycast = now;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      const hitId =
        hits.length > 0 ? (hits[0].object.userData.binId as BinId) : null;

      if (hitId !== hoveredBinId) {
        hoveredBinId = hitId;
        renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
        requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return;

      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.binId as BinId;
        onSelectBinRef.current(hitId);
        onToggleBinRef.current(hitId);
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTimestamp = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const stepSimulation = (dt: number): boolean => {
      let needsAnotherFrame = false;
      const isVaiven = lidModeRef.current === "vaiven";
      const stiffness = isVaiven ? 120 : 150;
      const damping = isVaiven ? 11 : 16;

      for (const bin of binRuntimes) {
        const isOpen = openBinsRef.current[bin.id];
        const targetAngle = isOpen ? RECT_BIN_DIMS.openAngleRad : 0;

        const force = -stiffness * (bin.lidAngle - targetAngle);
        const dampForce = -damping * bin.lidVelocity;
        bin.lidVelocity += (force + dampForce) * dt;
        bin.lidAngle += bin.lidVelocity * dt;

        if (bin.lidAngle > 0.012) {
          bin.lidAngle = 0.012;
          bin.lidVelocity *= -0.22;
        }

        bin.lidPivot.rotation.x = bin.lidAngle;

        if (
          Math.abs(bin.lidAngle - targetAngle) > 0.0015 ||
          Math.abs(bin.lidVelocity) > 0.003
        ) {
          needsAnotherFrame = true;
        } else {
          bin.lidAngle = targetAngle;
          bin.lidVelocity = 0;
          bin.lidPivot.rotation.x = targetAngle;
        }

        const isHighlighted =
          hoveredBinId === bin.id || selectedBinRef.current === bin.id ? 1 : 0;
        if (Math.abs(bin.highlightFactor - isHighlighted) > 0.01) {
          bin.highlightFactor = THREE.MathUtils.damp(
            bin.highlightFactor,
            isHighlighted,
            12,
            dt,
          );
          needsAnotherFrame = true;
        } else {
          bin.highlightFactor = isHighlighted;
        }

        const emissiveVal =
          bin.highlightFactor * (hoveredBinId === bin.id ? 0.04 : 0.012);
        bin.bodyMat.emissive.setScalar(emissiveVal);
        bin.lidMat.emissive.setScalar(emissiveVal);
      }

      const tr = cameraTransitionRef.current;
      if (tr.active) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          tr.pos.x,
          7.5,
          dt,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          tr.pos.y,
          7.5,
          dt,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          tr.pos.z,
          7.5,
          dt,
        );

        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          tr.target.x,
          7.5,
          dt,
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          tr.target.y,
          7.5,
          dt,
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          tr.target.z,
          7.5,
          dt,
        );

        _vec3A.copy(camera.position).sub(tr.pos);
        _vec3B.copy(controls.target).sub(tr.target);
        if (_vec3A.lengthSq() < 0.0001 && _vec3B.lengthSq() < 0.0001) {
          camera.position.copy(tr.pos);
          controls.target.copy(tr.target);
          tr.active = false;
        } else {
          needsAnotherFrame = true;
        }
      }

      for (let i = activeDrops.length - 1; i >= 0; i--) {
        const drop = activeDrops[i];
        drop.elapsed += dt;
        const p = Math.min(1, drop.elapsed / drop.duration);

        if (p < 0.52) {
          const t = p / 0.52;
          const ease = 1 - Math.pow(1 - t, 2);
          drop.mesh.position.x = drop.xPos;
          drop.mesh.position.z = THREE.MathUtils.lerp(0.68, 0.03, ease);
          drop.mesh.position.y =
            THREE.MathUtils.lerp(1.22, 0.94, ease) +
            Math.sin(t * Math.PI) * 0.22;
          drop.mesh.rotation.x += dt * 4.2;
          drop.mesh.rotation.z += dt * 2.2;
        } else {
          const t = (p - 0.52) / 0.48;
          drop.mesh.position.x = drop.xPos;
          drop.mesh.position.z = THREE.MathUtils.lerp(0.03, 0.0, t);
          drop.mesh.position.y = THREE.MathUtils.lerp(0.94, 0.28, t * t);
          drop.mesh.scale.setScalar(1 - t * 0.35);

          if (!drop.triggeredClose && p > 0.74) {
            drop.triggeredClose = true;
            if (openBinsRef.current[drop.binId]) {
              onToggleBinRef.current(drop.binId);
            }
          }
        }

        if (p >= 1) {
          scene.remove(drop.mesh);
          drop.mesh.traverse((c) => {
            if (c instanceof THREE.Mesh) {
              c.geometry.dispose();
              if (Array.isArray(c.material))
                c.material.forEach((m) => m.dispose());
              else c.material.dispose();
            }
          });
          activeDrops.splice(i, 1);
        } else {
          needsAnotherFrame = true;
        }
      }

      return needsAnotherFrame;
    };

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(
          0.05,
          Math.max(0.001, (now - lastTimestamp) / 1000),
        );
        lastTimestamp = now;

        const keepAnimating = stepSimulation(dt);
        const dampingActive = controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (
            renderDirty ||
            keepAnimating ||
            (controls.enableDamping && dampingActive)
          ) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(done);
        } else {
          done();
        }
      });
    }

    requestRenderRef.current = requestRender;
    requestRender();

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(getTargetPixelRatio(qualityModeRef.current));
      renderer.setSize(w, h, false);
      requestRender();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      renderer.domElement.removeEventListener(
        "webglcontextrestored",
        onRestored,
      );

      controls.dispose();
      floorGeo.dispose();
      wallGeo.dispose();
      baseboardGeo.dispose();
      bodyGeo.dispose();
      decalGeo.dispose();
      shadowPlaneGeo.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material))
            obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });

      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#ece7de]">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#ece7de] text-zinc-900 p-6">
          <div className="max-w-md text-center space-y-2">
            <h2 className="font-display text-xl font-semibold">
              Vista 3D pausada temporalmente
            </h2>
            <p className="text-sm text-zinc-600">
              El navegador liberó temporalmente la memoria gráfica. Recarga la
              página si la escena no se restaura automáticamente.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
