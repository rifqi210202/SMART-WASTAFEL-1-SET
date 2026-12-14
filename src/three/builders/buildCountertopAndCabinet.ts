import * as THREE from 'three';
import { VANITY_DIMENSIONS } from '../vanitySpec';
import type { VanityMaterialLibrary } from '../vanityMaterials';

/**
 * Creates a plan shape with a straight rear edge (+Y in 2D shape => -Z in 3D after rotateX(-PI/2))
 * and smoothly rounded front-left and front-right corners (-Y in 2D shape => +Z in 3D).
 */
function createFrontRoundedRectShape(width: number, depth: number, frontRadius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(frontRadius, hw, hd);
  const backR = 0.004;

  // Start bottom-left after front-left radius (shape -Y = world +Z front)
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.absarc(hw - r, -hd + r, r, -Math.PI / 2, 0, false);
  s.lineTo(hw, hd - backR);
  s.quadraticCurveTo(hw, hd, hw - backR, hd);
  s.lineTo(-hw + backR, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - backR);
  s.lineTo(-hw, -hd + r);
  s.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/**
 * Creates the horizontal cross-section shape for the left or right curved outer pier leg.
 * In 2D XY (before rotateX(-PI/2)): -Y is world +Z (front), +Y is world -Z (rear).
 */
function createOuterPierFootprint(
  side: -1 | 1,
  pierWidth: number,
  pierDepth: number,
  frontRadius: number,
): THREE.Shape {
  const s = new THREE.Shape();
  const hd = pierDepth / 2;
  const r = Math.min(frontRadius, pierWidth - 0.01, hd);

  if (side === -1) {
    // Left pier: outer edge at x = 0, inner cheek at x = +pierWidth
    // Front-outer corner at (0, -hd) is rounded with radius r
    s.moveTo(r, -hd);
    s.lineTo(pierWidth, -hd);
    s.lineTo(pierWidth, hd);
    s.lineTo(0, hd);
    s.lineTo(0, -hd + r);
    s.absarc(r, -hd + r, r, Math.PI, Math.PI * 1.5, false);
  } else {
    // Right pier: inner cheek at x = -pierWidth, outer edge at x = 0
    // Front-outer corner at (0, -hd) is rounded with radius r
    s.moveTo(-pierWidth, -hd);
    s.lineTo(-r, -hd);
    s.absarc(-r, -hd + r, r, -Math.PI / 2, 0, false);
    s.lineTo(0, hd);
    s.lineTo(-pierWidth, hd);
    s.lineTo(-pierWidth, -hd);
  }
  return s;
}

export interface CounterAndCabinetResult {
  countertopGroup: THREE.Group;
  cabinetGroup: THREE.Group;
}

export function buildCountertopAndCabinet(mats: VanityMaterialLibrary): CounterAndCabinetResult {
  const dim = VANITY_DIMENSIONS;

  // =========================================================================
  // 1. DARK MARBLE COUNTERTOP SLAB (ROUNDED FRONT CORNERS) + BACKSPLASH
  // =========================================================================
  const countertopGroup = new THREE.Group();
  countertopGroup.name = 'Countertop_Assembly';

  const slabShape = createFrontRoundedRectShape(dim.tableWidth, dim.tableDepth, dim.frontCornerRadius);

  // Punch drain & faucet mounting holes cleanly through the stone slab
  for (const bx of dim.basinPositionsX) {
    const drainHole = new THREE.Path();
    drainHole.absarc(bx, -dim.basinCenterZ, 0.025, 0, Math.PI * 2, true);
    slabShape.holes.push(drainHole);

    const faucetHole = new THREE.Path();
    faucetHole.absarc(bx, -dim.faucetCenterZ, 0.018, 0, Math.PI * 2, true);
    slabShape.holes.push(faucetHole);
  }

  const bevelSize = 0.005;
  const slabExtrudeDepth = dim.slabThickness - bevelSize * 2;
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: slabExtrudeDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 4,
    curveSegments: 28,
  });

  // World-scaled UVs so marble veining flows continuously across the full 2.44m slab
  const posAttr = slabGeo.attributes.position;
  const uvAttr = slabGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    uvAttr.setXY(i, (x + dim.tableWidth / 2) / dim.tableWidth, (y + dim.tableDepth / 2) / dim.tableDepth);
  }
  uvAttr.needsUpdate = true;

  slabGeo.rotateX(-Math.PI / 2);
  const slabMesh = new THREE.Mesh(slabGeo, mats.countertop);
  slabMesh.name = 'Countertop_Stone_Slab';
  slabMesh.position.y = dim.counterTopY - dim.slabThickness + bevelSize;
  slabMesh.castShadow = true;
  slabMesh.receiveShadow = true;
  countertopGroup.add(slabMesh);

  // Matching dark marble rear backsplash (width 2.24m aligned with mirror above)
  const bsShape = new THREE.Shape();
  const bhw = dim.backsplashWidth / 2;
  const bhh = dim.backsplashHeight / 2;
  bsShape.moveTo(-bhw, -bhh);
  bsShape.lineTo(bhw, -bhh);
  bsShape.lineTo(bhw, bhh);
  bsShape.lineTo(-bhw, bhh);
  bsShape.closePath();

  const bsGeo = new THREE.ExtrudeGeometry(bsShape, {
    depth: dim.backsplashDepth - 0.004,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  bsGeo.center();

  // Normalize backsplash UVs so dark marble veining matches slab cleanly
  const bsPos = bsGeo.attributes.position;
  const bsUv = bsGeo.attributes.uv;
  for (let i = 0; i < bsPos.count; i++) {
    bsUv.setXY(
      i,
      (bsPos.getX(i) + bhw) / dim.tableWidth,
      (bsPos.getY(i) + bhh) / dim.tableDepth,
    );
  }
  bsUv.needsUpdate = true;

  const backsplashMesh = new THREE.Mesh(bsGeo, mats.countertop);
  backsplashMesh.name = 'Countertop_Backsplash';
  backsplashMesh.position.set(
    0,
    dim.counterTopY + dim.backsplashHeight / 2,
    -dim.tableDepth / 2 + dim.backsplashDepth / 2 + 0.002,
  );
  backsplashMesh.castShadow = true;
  backsplashMesh.receiveShadow = true;
  countertopGroup.add(backsplashMesh);

  // Subtle dark silicone joint fillet along backsplash base
  const caulkGeo = new THREE.CylinderGeometry(0.0025, 0.0025, dim.backsplashWidth - 0.01, 10);
  caulkGeo.rotateZ(Math.PI / 2);
  const caulkMesh = new THREE.Mesh(caulkGeo, mats.ceramicSeal);
  caulkMesh.name = 'Backsplash_Silicone_Fillet';
  caulkMesh.position.set(0, dim.counterTopY + 0.001, -dim.tableDepth / 2 + dim.backsplashDepth + 0.003);
  countertopGroup.add(caulkMesh);

  // =========================================================================
  // 2. CURVED MATTE CHARCOAL VANITY CABINET, BRASS TRIM & SLANTED WALNUT BAYS
  // =========================================================================
  const cabinetGroup = new THREE.Group();
  cabinetGroup.name = 'Vanity_Cabinet_Frame_Assembly';

  const bodyW = dim.tableWidth - 0.044; // 2.396m (subtle 2.2cm stone overhang)
  const bodyD = dim.tableDepth - 0.036; // 0.524m
  const bodyRadius = dim.frontCornerRadius - 0.012; // 0.066m matching rounded corners
  const slabBottomY = dim.counterTopY - dim.slabThickness; // 0.734m
  const brassBandH = 0.018;
  const cabinetTopY = slabBottomY - brassBandH; // 0.716m
  const shoeH = 0.036; // 3.6cm brushed brass plinth shoes on all 4 legs
  const legBodyH = cabinetTopY - shoeH; // 0.680m

  // A. Continuous Curved Brushed Brass Accent Band directly under the marble slab
  const brassBandShape = createFrontRoundedRectShape(bodyW + 0.004, bodyD + 0.004, bodyRadius + 0.002);
  const brassBandGeo = new THREE.ExtrudeGeometry(brassBandShape, {
    depth: brassBandH,
    bevelEnabled: true,
    bevelThickness: 0.0015,
    bevelSize: 0.0015,
    bevelSegments: 2,
    curveSegments: 28,
  });
  brassBandGeo.rotateX(-Math.PI / 2);
  const brassBandMesh = new THREE.Mesh(brassBandGeo, mats.brassTrim);
  brassBandMesh.name = 'UnderSlab_Brushed_Brass_Trim';
  brassBandMesh.position.set(0, cabinetTopY, -0.006);
  brassBandMesh.castShadow = true;
  brassBandMesh.receiveShadow = true;
  cabinetGroup.add(brassBandMesh);

  // B. Two Thick Curved Outer End Piers (Left & Right) + Matching Curved Brass Plinth Shoes
  const outerPierW = 0.118;
  const pierOffsetZ = -0.006;

  for (const side of [-1, 1] as const) {
    const pierFootprint = createOuterPierFootprint(side, outerPierW, bodyD, bodyRadius);

    // Main matte charcoal-slate curved vertical pier body
    const pierGeo = new THREE.ExtrudeGeometry(pierFootprint, {
      depth: legBodyH,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 3,
      curveSegments: 28,
    });
    pierGeo.rotateX(-Math.PI / 2);
    const pierMesh = new THREE.Mesh(pierGeo, mats.cabinetCharcoal);
    pierMesh.name = side === -1 ? 'Outer_Curved_Pier_Left' : 'Outer_Curved_Pier_Right';
    pierMesh.position.set(side * (bodyW / 2), shoeH, pierOffsetZ);
    pierMesh.castShadow = true;
    pierMesh.receiveShadow = true;
    cabinetGroup.add(pierMesh);

    // Matching Curved Brushed Brass Plinth Shoe resting flush at Y = 0
    const shoeGeo = new THREE.ExtrudeGeometry(pierFootprint, {
      depth: shoeH - 0.002,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 2,
      curveSegments: 28,
    });
    shoeGeo.rotateX(-Math.PI / 2);
    const shoeMesh = new THREE.Mesh(shoeGeo, mats.brassTrim);
    shoeMesh.name = side === -1 ? 'Brass_Plinth_Shoe_Left' : 'Brass_Plinth_Shoe_Right';
    shoeMesh.position.set(side * (bodyW / 2), 0.0015, pierOffsetZ);
    shoeMesh.castShadow = true;
    shoeMesh.receiveShadow = true;
    cabinetGroup.add(shoeMesh);
  }

  // C. Two Slim Center Vertical Divider Legs + Brushed Brass Plinth Shoes
  const dividerW = 0.044;
  const dividerD = bodyD - 0.012;
  const dividerXPositions = [-0.38, 0.38] as const;

  const dividerBodyGeo = new THREE.BoxGeometry(dividerW, legBodyH, dividerD);
  const dividerShoeGeo = new THREE.BoxGeometry(dividerW + 0.002, shoeH, dividerD + 0.002);

  dividerXPositions.forEach((dx, idx) => {
    const leg = new THREE.Mesh(dividerBodyGeo, mats.cabinetCharcoal);
    leg.name = `Center_Divider_Leg_${idx + 1}`;
    leg.position.set(dx, shoeH + legBodyH / 2, pierOffsetZ - 0.004);
    leg.castShadow = true;
    leg.receiveShadow = true;
    cabinetGroup.add(leg);

    const shoe = new THREE.Mesh(dividerShoeGeo, mats.brassTrim);
    shoe.name = `Brass_Plinth_Shoe_Center_${idx + 1}`;
    shoe.position.set(dx, shoeH / 2, pierOffsetZ - 0.004);
    shoe.castShadow = true;
    shoe.receiveShadow = true;
    cabinetGroup.add(shoe);
  });

  // D. Three Flush Matte Charcoal Top Fascia Aprons + Three Angled Dark Walnut Modesty Panels
  const fasciaH = 0.092;
  const fasciaTopY = cabinetTopY - 0.002;
  const fasciaBottomY = fasciaTopY - fasciaH; // ~0.622m
  const frontFaceZ = pierOffsetZ + bodyD / 2; // ~+0.256m

  // Exact X intervals of the 3 bays between the 4 legs:
  const leftInnerEdge = -bodyW / 2 + outerPierW; // -1.080m
  const rightInnerEdge = bodyW / 2 - outerPierW; // +1.080m
  const baySpans: ReadonlyArray<readonly [number, number]> = [
    [leftInnerEdge, dividerXPositions[0] - dividerW / 2],
    [dividerXPositions[0] + dividerW / 2, dividerXPositions[1] - dividerW / 2],
    [dividerXPositions[1] + dividerW / 2, rightInnerEdge],
  ];

  // Slanted walnut modesty panel geometry parameters:
  // Starts recessed slightly under top charcoal fascia and slants smoothly back toward rear down to y = 0.215m
  const walnutTopY = fasciaBottomY + 0.006;
  const walnutBotY = 0.215;
  const walnutTopZ = frontFaceZ - 0.036; // ~+0.220m
  const walnutBotZ = frontFaceZ - 0.155; // ~+0.101m
  const dy = walnutTopY - walnutBotY;
  const dz = walnutTopZ - walnutBotZ;
  const walnutSlopeLen = Math.hypot(dy, dz);
  const walnutTiltAngle = Math.atan2(dz, dy); // Positive rotation around X tilts top forward (+Z), bottom back (-Z)
  const walnutMidY = (walnutTopY + walnutBotY) / 2;
  const walnutMidZ = (walnutTopZ + walnutBotZ) / 2;

  baySpans.forEach(([x0, x1], bayIdx) => {
    const bayW = x1 - x0;
    const bayCx = (x0 + x1) / 2;
    const bayGroup = new THREE.Group();
    bayGroup.name = `Vanity_Bay_${bayIdx + 1}`;

    // Top flush matte charcoal horizontal apron beam (with crisp 3mm vertical reveal seams)
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(bayW - 0.006, fasciaH, 0.038),
      mats.cabinetCharcoal,
    );
    fascia.name = `Top_Charcoal_Fascia_${bayIdx + 1}`;
    fascia.position.set(bayCx, fasciaBottomY + fasciaH / 2, frontFaceZ - 0.02);
    fascia.castShadow = true;
    fascia.receiveShadow = true;
    bayGroup.add(fascia);

    // Dark recessed reveal strip behind vertical seam lines
    const seamBacking = new THREE.Mesh(
      new THREE.BoxGeometry(bayW, fasciaH + 0.004, 0.01),
      mats.seamDark,
    );
    seamBacking.position.set(bayCx, fasciaBottomY + fasciaH / 2, frontFaceZ - 0.042);
    bayGroup.add(seamBacking);

    // Smooth Angled / Slanted Vertical-Grain Dark Walnut Modesty Panel
    const walnutGeo = new THREE.BoxGeometry(bayW - 0.002, walnutSlopeLen, 0.022);
    const walnutPanel = new THREE.Mesh(walnutGeo, mats.woodCabinet);
    walnutPanel.name = `Walnut_Slanted_Modesty_Panel_${bayIdx + 1}`;
    walnutPanel.position.set(bayCx, walnutMidY, walnutMidZ);
    walnutPanel.rotation.x = walnutTiltAngle;
    walnutPanel.castShadow = true;
    walnutPanel.receiveShadow = true;
    bayGroup.add(walnutPanel);

    // Subtle dark structural underside soffit behind bottom edge of slanted panel (closes view cleanly from front low angles)
    const soffitDepth = walnutBotZ - (pierOffsetZ - bodyD / 2) - 0.02;
    const soffit = new THREE.Mesh(
      new THREE.BoxGeometry(bayW - 0.004, 0.018, Math.max(0.12, soffitDepth)),
      mats.seamDark,
    );
    soffit.position.set(bayCx, walnutBotY + 0.006, walnutBotZ - soffitDepth / 2);
    bayGroup.add(soffit);

    cabinetGroup.add(bayGroup);
  });

  // Rear structural mounting rail & wall anchor brackets (visible in Rear / Exploded views)
  const rearRail = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW - outerPierW * 1.4, 0.075, 0.024),
    mats.cabinetCharcoal,
  );
  rearRail.name = 'Rear_Structural_Wall_Rail';
  rearRail.position.set(0, cabinetTopY - 0.055, pierOffsetZ - bodyD / 2 + 0.018);
  cabinetGroup.add(rearRail);

  return { countertopGroup, cabinetGroup };
}
