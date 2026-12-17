import * as THREE from "three";
import type { WasteItemKind } from "../data/bins";

export const RECT_BIN_DIMS = {
  hingeY: 0.742,
  hingeZ: -0.206,
  lidWidth: 0.416,
  lidLength: 0.416,
  openAngleRad: -THREE.MathUtils.degToRad(92),
  stationSpacing: 0.475,
};

interface ProfileStation {
  y: number;
  hw: number;
  hd: number;
  r: number;
  ao: number;
}

function sampleRoundedRectPerimeter(
  hw: number,
  hd: number,
  r: number,
  cornerSegs: number,
): Array<[number, number]> {
  const rad = Math.min(r, hw * 0.9, hd * 0.9);
  const cx = Math.max(0.0001, hw - rad);
  const cz = Math.max(0.0001, hd - rad);
  const pts: Array<[number, number]> = [];

  const corners: Array<{ ox: number; oz: number; a0: number }> = [
    { ox: cx, oz: cz, a0: 0 },
    { ox: cx, oz: -cz, a0: Math.PI * 0.5 },
    { ox: -cx, oz: -cz, a0: Math.PI },
    { ox: -cx, oz: cz, a0: Math.PI * 1.5 },
  ];

  for (const c of corners) {
    for (let i = 0; i <= cornerSegs; i++) {
      const a = c.a0 + (i / cornerSegs) * (Math.PI * 0.5);
      const x = c.ox + rad * Math.sin(a);
      const z = c.oz + rad * Math.cos(a);
      pts.push([x, z]);
    }
  }
  return pts;
}

/**
 * Friendly, softly-curved pebble-squircle monolith body (r = 0.082m)
 * with smooth rolled collar shoulder and baked Ambient Occlusion.
 */
export function createHollowBinBodyGeometry(): THREE.BufferGeometry {
  const stations: ProfileStation[] = [
    // Inner floor & hollow interior wall (going up)
    { y: 0.055, hw: 0.002, hd: 0.002, r: 0.001, ao: 0.48 },
    { y: 0.055, hw: 0.16, hd: 0.16, r: 0.058, ao: 0.52 },
    { y: 0.3, hw: 0.17, hd: 0.17, r: 0.064, ao: 0.68 },
    { y: 0.58, hw: 0.179, hd: 0.179, r: 0.07, ao: 0.84 },
    { y: 0.715, hw: 0.183, hd: 0.183, r: 0.072, ao: 0.92 },
    // Smooth rolled inner lip
    { y: 0.736, hw: 0.185, hd: 0.185, r: 0.073, ao: 0.96 },
    { y: 0.742, hw: 0.191, hd: 0.191, r: 0.075, ao: 1.0 },
    { y: 0.742, hw: 0.199, hd: 0.199, r: 0.078, ao: 0.98 },
    // Subtle soft shadow-reveal neck under the lid
    { y: 0.734, hw: 0.199, hd: 0.199, r: 0.078, ao: 0.84 },
    { y: 0.728, hw: 0.207, hd: 0.207, r: 0.082, ao: 0.96 },
    { y: 0.714, hw: 0.208, hd: 0.208, r: 0.082, ao: 1.0 },
    // Graceful organic taper down the outer wall
    { y: 0.56, hw: 0.204, hd: 0.204, r: 0.08, ao: 1.0 },
    { y: 0.34, hw: 0.197, hd: 0.197, r: 0.077, ao: 0.99 },
    { y: 0.12, hw: 0.19, hd: 0.19, r: 0.074, ao: 0.96 },
    // Soft rounded lower curve into shadow-gap plinth
    { y: 0.044, hw: 0.185, hd: 0.185, r: 0.071, ao: 0.9 },
    { y: 0.032, hw: 0.177, hd: 0.177, r: 0.066, ao: 0.76 },
    { y: 0.032, hw: 0.002, hd: 0.002, r: 0.001, ao: 0.68 },
  ];

  const cornerSegs = 20;
  const ringLen = 4 * (cornerSegs + 1);
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s];
    const ring = sampleRoundedRectPerimeter(st.hw, st.hd, st.r, cornerSegs);

    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i];
      positions.push(x, st.y, z);
      uvs.push(i / ringLen, s / (stations.length - 1));
      colors.push(st.ao, st.ao, st.ao);
    }
  }

  for (let s = 0; s < stations.length - 1; s++) {
    for (let i = 0; i < ringLen; i++) {
      const nextI = (i + 1) % ringLen;
      const a = s * ringLen + i;
      const b = s * ringLen + nextI;
      const c = (s + 1) * ringLen + nextI;
      const d = (s + 1) * ringLen + i;

      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function makeRoundedRectShape(hw: number, hl: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hl);
  s.lineTo(hw - r, -hl);
  s.quadraticCurveTo(hw, -hl, hw, -hl + r);
  s.lineTo(hw, hl - r);
  s.quadraticCurveTo(hw, hl, hw - r, hl);
  s.lineTo(-hw + r, hl);
  s.quadraticCurveTo(-hw, hl, -hw, hl - r);
  s.lineTo(-hw, -hl + r);
  s.quadraticCurveTo(-hw, -hl, -hw + r, -hl);
  return s;
}

/**
 * Recessed dark anodized base plinth with brushed metal reveal collar and soft rubber glides.
 */
export function createBasePlinthGroup(
  plinthMat: THREE.Material,
  trimMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  const plinthGeo = new THREE.ExtrudeGeometry(
    makeRoundedRectShape(0.168, 0.168, 0.06),
    {
      depth: 0.029,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 3,
      curveSegments: 20,
    },
  );
  plinthGeo.rotateX(Math.PI / 2);
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.set(0, 0.034, 0);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  g.add(plinthMesh);

  const trimGeo = new THREE.ExtrudeGeometry(
    makeRoundedRectShape(0.173, 0.173, 0.062),
    {
      depth: 0.0035,
      bevelEnabled: false,
      curveSegments: 20,
    },
  );
  trimGeo.rotateX(Math.PI / 2);
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.set(0, 0.034, 0);
  g.add(trimMesh);

  const footGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.004, 16);
  [
    [-0.115, -0.115],
    [0.115, -0.115],
    [-0.115, 0.115],
    [0.115, 0.115],
  ].forEach(([x, z]) => {
    const foot = new THREE.Mesh(footGeo, plinthMat);
    foot.position.set(x, 0.002, z);
    g.add(foot);
  });

  return g;
}

/**
 * Brushed metal inner bag-retainer collar + realistic dark inner liner sleeve.
 */
export function createInnerLinerAssembly(
  trimMat: THREE.Material,
  linerMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();

  const outer = makeRoundedRectShape(0.193, 0.193, 0.074);
  const inner = new THREE.Path();
  const ihw = 0.178;
  const ir = 0.068;
  inner.moveTo(-ihw + ir, -ihw);
  inner.lineTo(-ihw, -ihw + ir);
  inner.lineTo(-ihw, ihw - ir);
  inner.quadraticCurveTo(-ihw, ihw, -ihw + ir, ihw);
  inner.lineTo(ihw - ir, ihw);
  inner.quadraticCurveTo(ihw, ihw, ihw, ihw - ir);
  inner.lineTo(ihw, -ihw + ir);
  inner.quadraticCurveTo(ihw, -ihw, ihw - ir, -ihw);
  inner.closePath();
  outer.holes.push(inner);

  const ringGeo = new THREE.ExtrudeGeometry(outer, {
    depth: 0.007,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 3,
    curveSegments: 20,
  });
  ringGeo.rotateX(Math.PI / 2);
  const ringMesh = new THREE.Mesh(ringGeo, trimMat);
  ringMesh.position.set(0, 0.744, 0);
  ringMesh.receiveShadow = true;
  g.add(ringMesh);

  // Subtle metallic collar band visible just below the closed lid seam
  const collarOuter = makeRoundedRectShape(0.2, 0.2, 0.078);
  const collarHole = new THREE.Path();
  const chw = 0.191;
  const cr = 0.074;
  collarHole.moveTo(-chw + cr, -chw);
  collarHole.lineTo(-chw, -chw + cr);
  collarHole.lineTo(-chw, chw - cr);
  collarHole.quadraticCurveTo(-chw, chw, -chw + cr, chw);
  collarHole.lineTo(chw - cr, chw);
  collarHole.quadraticCurveTo(chw, chw, chw, chw - cr);
  collarHole.lineTo(chw, -chw + cr);
  collarHole.quadraticCurveTo(chw, -chw, chw - cr, -chw);
  collarHole.closePath();
  collarOuter.holes.push(collarHole);

  const collarGeo = new THREE.ExtrudeGeometry(collarOuter, {
    depth: 0.005,
    bevelEnabled: false,
    curveSegments: 20,
  });
  collarGeo.rotateX(Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, trimMat);
  collarMesh.position.set(0, 0.737, 0);
  g.add(collarMesh);

  // Dark matte interior liner sleeve
  const bagOuter = makeRoundedRectShape(0.175, 0.175, 0.066);
  const bagHole = new THREE.Path();
  const bhw = 0.169;
  const bir = 0.063;
  bagHole.moveTo(-bhw + bir, -bhw);
  bagHole.lineTo(-bhw, -bhw + bir);
  bagHole.lineTo(-bhw, bhw - bir);
  bagHole.quadraticCurveTo(-bhw, bhw, -bhw + bir, bhw);
  bagHole.lineTo(bhw - bir, bhw);
  bagHole.quadraticCurveTo(bhw, bhw, bhw, bhw - bir);
  bagHole.lineTo(bhw, -bhw + bir);
  bagHole.quadraticCurveTo(bhw, -bhw, bhw - bir, -bhw);
  bagHole.closePath();
  bagOuter.holes.push(bagHole);

  const bagWallGeo = new THREE.ExtrudeGeometry(bagOuter, {
    depth: 0.6,
    bevelEnabled: false,
    curveSegments: 16,
  });
  bagWallGeo.rotateX(Math.PI / 2);
  const bagWall = new THREE.Mesh(bagWallGeo, linerMat);
  bagWall.position.set(0, 0.736, 0);
  bagWall.receiveShadow = true;
  g.add(bagWall);

  return g;
}

/**
 * Curved front identity decal conforming cleanly inside the flat center span of the pebble-squircle face.
 */
export function createFrontDecalGeometry(): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(0.24, 0.42, 12, 18);
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const localY = pos.getY(i);
    const worldY = 0.43 + localY;
    const zSurface = THREE.MathUtils.mapLinear(
      worldY,
      0.12,
      0.714,
      0.19,
      0.208,
    );
    pos.setY(i, worldY);
    pos.setZ(i, zSurface + 0.0014);
  }
  pos.needsUpdate = true;
  geom.computeVertexNormals();
  return geom;
}

/**
 * Softly domed pillow-squircle lid with sculpted front touch-lift lip & brushed metal accent bar.
 */
export function createFlipLidGroup(
  lidMat: THREE.Material,
  trimMat: THREE.Material,
  linerMat: THREE.Material,
  topDecalMat: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const w = RECT_BIN_DIMS.lidWidth;
  const len = RECT_BIN_DIMS.lidLength;
  const centerZ = len * 0.5;
  const hw = w * 0.5;
  const hl = len * 0.5;

  // 1. Pillowy rounded main lid base
  const lidGeo = new THREE.ExtrudeGeometry(
    makeRoundedRectShape(hw, hl, 0.082),
    {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 8,
      curveSegments: 24,
    },
  );
  lidGeo.rotateX(Math.PI / 2);
  const lidMesh = new THREE.Mesh(lidGeo, lidMat);
  lidMesh.position.set(0, 0.018, centerZ);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidMesh.layers.enable(1);
  group.add(lidMesh);

  // 2. Softly domed upper pillow cap
  const crownGeo = new THREE.ExtrudeGeometry(
    makeRoundedRectShape(hw - 0.022, hl - 0.022, 0.068),
    {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.008,
      bevelSegments: 6,
      curveSegments: 20,
    },
  );
  crownGeo.rotateX(Math.PI / 2);
  const crownMesh = new THREE.Mesh(crownGeo, lidMat);
  crownMesh.position.set(0, 0.028, centerZ);
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  crownMesh.layers.enable(1);
  group.add(crownMesh);

  // 3. Flush acoustic underside seal ring
  const sealOuter = makeRoundedRectShape(hw - 0.014, hl - 0.014, 0.07);
  const ihw = hw - 0.026;
  const ihl = hl - 0.026;
  const ir = 0.064;
  const hole = new THREE.Path();
  hole.moveTo(-ihw + ir, -ihl);
  hole.lineTo(-ihw, -ihl + ir);
  hole.lineTo(-ihw, ihl - ir);
  hole.quadraticCurveTo(-ihw, ihl, -ihw + ir, ihl);
  hole.lineTo(ihw - ir, ihl);
  hole.quadraticCurveTo(ihw, ihl, ihw, ihl - ir);
  hole.lineTo(ihw, -ihl + ir);
  hole.quadraticCurveTo(ihw, -ihl, ihw - ir, -ihl);
  hole.closePath();
  sealOuter.holes.push(hole);

  const sealGeo = new THREE.ExtrudeGeometry(sealOuter, {
    depth: 0.008,
    bevelEnabled: false,
    curveSegments: 18,
  });
  sealGeo.rotateX(Math.PI / 2);
  const sealMesh = new THREE.Mesh(sealGeo, linerMat);
  sealMesh.position.set(0, 0.001, centerZ);
  sealMesh.layers.enable(1);
  group.add(sealMesh);

  // 4. Tactile pill-shaped brushed aluminum front finger-lift tab
  const pullGeo = new THREE.ExtrudeGeometry(
    makeRoundedRectShape(0.062, 0.008, 0.005),
    {
      depth: 0.005,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 3,
      curveSegments: 12,
    },
  );
  pullGeo.rotateX(Math.PI / 2);
  const pullMesh = new THREE.Mesh(pullGeo, trimMat);
  pullMesh.position.set(0, 0.004, len + 0.003);
  pullMesh.castShadow = true;
  pullMesh.layers.enable(1);
  group.add(pullMesh);

  // 5. Crisp top friendly graphic badge
  const decalGeo = new THREE.PlaneGeometry(0.24, 0.24);
  decalGeo.rotateX(-Math.PI / 2);
  const decalMesh = new THREE.Mesh(decalGeo, topDecalMat);
  decalMesh.position.set(0, 0.034, centerZ);
  decalMesh.layers.enable(1);
  group.add(decalMesh);

  return group;
}

export function createRearHingeAssembly(trimMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const barrelGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 0.2, 20);
  barrelGeo.rotateZ(Math.PI / 2);
  const barrel = new THREE.Mesh(barrelGeo, trimMat);
  barrel.position.set(0, RECT_BIN_DIMS.hingeY, RECT_BIN_DIMS.hingeZ);
  barrel.castShadow = true;
  g.add(barrel);
  return g;
}

export function createBinWheelsGroup(
  plinthMat: THREE.Material,
  trimMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const wheelGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.016, 24);
  wheelGeo.rotateZ(Math.PI / 2);
  const capGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.019, 16);
  capGeo.rotateZ(Math.PI / 2);

  [-0.12, 0.12].forEach((x) => {
    const wheel = new THREE.Mesh(wheelGeo, plinthMat);
    wheel.position.set(x, 0.024, -0.145);
    wheel.castShadow = true;

    const cap = new THREE.Mesh(capGeo, trimMat);
    cap.position.set(x, 0.024, -0.145);
    g.add(wheel, cap);
  });

  return g;
}

export function createStationStandGroup(
  headerMat: THREE.Material,
  trimMat: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x242830,
    roughness: 0.36,
    metalness: 0.72,
  });

  const totalWidth = 3.38;
  const sideX = totalWidth * 0.5;

  const sideRunnerGeo = new THREE.BoxGeometry(0.028, 0.014, 0.42);
  [-sideX, sideX].forEach((x) => {
    const runner = new THREE.Mesh(sideRunnerGeo, frameMat);
    runner.position.set(x, 0.007, -0.06);
    runner.castShadow = true;
    runner.receiveShadow = true;
    g.add(runner);
  });

  const rearFloorRail = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.028, 0.014, 0.032),
    frameMat,
  );
  rearFloorRail.position.set(0, 0.007, -0.262);
  rearFloorRail.receiveShadow = true;
  g.add(rearFloorRail);

  // Slim rounded architectural uprights behind outer bins
  const postGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.32, 20);
  [-sideX, sideX].forEach((x) => {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(x, 0.665, -0.262);
    post.castShadow = true;
    g.add(post);
  });

  const rearAlignmentRail = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth, 0.024, 0.02),
    frameMat,
  );
  rearAlignmentRail.position.set(0, 0.58, -0.262);
  g.add(rearAlignmentRail);

  // Softly framed floating signage board
  const boardBacking = new THREE.Mesh(
    new THREE.BoxGeometry(totalWidth + 0.028, 0.22, 0.024),
    frameMat,
  );
  boardBacking.position.set(0, 1.24, -0.262);
  boardBacking.castShadow = true;
  g.add(boardBacking);

  const bezelGeo = new THREE.BoxGeometry(totalWidth + 0.032, 0.006, 0.028);
  const topBezel = new THREE.Mesh(bezelGeo, trimMat);
  topBezel.position.set(0, 1.352, -0.262);
  const bottomBezel = new THREE.Mesh(bezelGeo, trimMat);
  bottomBezel.position.set(0, 1.128, -0.262);
  g.add(topBezel, bottomBezel);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(totalWidth - 0.02, 0.204),
    headerMat,
  );
  signFace.position.set(0, 1.24, -0.249);
  g.add(signFace);

  return g;
}

export function createWastePropGroup(kind: WasteItemKind): THREE.Group {
  const group = new THREE.Group();

  if (kind === "plastic_bottle") {
    const pts = [
      new THREE.Vector2(0, -0.085),
      new THREE.Vector2(0.03, -0.085),
      new THREE.Vector2(0.032, 0.02),
      new THREE.Vector2(0.015, 0.055),
      new THREE.Vector2(0.014, 0.08),
      new THREE.Vector2(0, 0.08),
    ];
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(pts, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        roughness: 0.1,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.018, 24),
      new THREE.MeshStandardMaterial({ color: 0x2063c4, roughness: 0.35 }),
    );
    cap.position.y = 0.088;
    group.add(body, cap);
  } else if (kind === "apple") {
    const appleBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.044, 24, 20),
      new THREE.MeshPhysicalMaterial({
        color: 0xd93838,
        roughness: 0.32,
        clearcoat: 0.4,
      }),
    );
    appleBody.scale.set(1, 0.92, 1);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.005, 0.022, 10),
      new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.85 }),
    );
    stem.position.y = 0.046;
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.015, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.65 }),
    );
    leaf.scale.set(1.4, 0.3, 0.7);
    leaf.position.set(0.015, 0.048, 0);
    leaf.rotation.z = 0.35;
    group.add(appleBody, stem, leaf);
  } else if (kind === "cardboard") {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.115, 0.072, 0.085),
      new THREE.MeshStandardMaterial({ color: 0xc29562, roughness: 0.86 }),
    );
    const tape = new THREE.Mesh(
      new THREE.BoxGeometry(0.117, 0.012, 0.022),
      new THREE.MeshStandardMaterial({ color: 0xdcc29e, roughness: 0.5 }),
    );
    tape.position.y = 0.032;
    group.add(box, tape);
  } else if (kind === "paper") {
    const wrapper = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.046, 1),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.92 }),
    );
    wrapper.scale.set(1.15, 0.85, 0.95);
    group.add(wrapper);
  } else if (kind === "glass") {
    const jar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.038, 0.11, 28),
      new THREE.MeshPhysicalMaterial({
        color: 0x5eead4,
        roughness: 0.1,
        clearcoat: 1,
        transparent: true,
        opacity: 0.82,
      }),
    );
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.037, 0.037, 0.016, 28),
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        roughness: 0.25,
        metalness: 0.85,
      }),
    );
    lid.position.y = 0.06;
    group.add(jar, lid);
  } else if (kind === "metal") {
    const can = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.115, 32),
      new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        roughness: 0.22,
        metalness: 0.9,
      }),
    );
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0385, 0.0385, 0.045, 32),
      new THREE.MeshStandardMaterial({
        color: 0xc47418,
        roughness: 0.3,
        metalness: 0.5,
      }),
    );
    group.add(can, band);
  } else if (kind === "battery") {
    const cell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.092, 24),
      new THREE.MeshStandardMaterial({
        color: 0x1e2229,
        roughness: 0.35,
        metalness: 0.45,
      }),
    );
    const topBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0224, 0.0224, 0.026, 24),
      new THREE.MeshStandardMaterial({
        color: 0xcc2b34,
        roughness: 0.38,
        metalness: 0.2,
      }),
    );
    topBand.position.y = 0.028;
    const terminal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.008, 16),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.2,
        metalness: 0.9,
      }),
    );
    terminal.position.y = 0.05;
    group.add(cell, topBand, terminal);
  }

  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
    }
  });
  return group;
}
  