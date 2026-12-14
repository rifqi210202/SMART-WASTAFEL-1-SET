import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VANITY_DIMENSIONS,
  computeTemperatureState,
  computeExplodedOffsets,
  validateGlbBuffer,
  formatBytes,
} from './vanitySpec';

test('3 basins fit cleanly inside the 2.40m vanity table without overlap', () => {
  const { tableWidth, basinPositionsX, basinWidth, tableDepth, basinDepth, basinCenterZ, faucetCenterZ } =
    VANITY_DIMENSIONS;

  assert.equal(basinPositionsX.length, 3);
  // Symmetric left/center/right layout
  assert.equal(basinPositionsX[1], 0);
  assert.equal(basinPositionsX[0], -basinPositionsX[2]);

  // No overlap between adjacent basins (at least 20cm clearance)
  const gapLeftCenter = basinPositionsX[1] - basinPositionsX[0] - basinWidth;
  const gapCenterRight = basinPositionsX[2] - basinPositionsX[1] - basinWidth;
  assert.ok(gapLeftCenter >= 0.2, `Expected >= 0.20m gap, got ${gapLeftCenter}`);
  assert.ok(gapCenterRight >= 0.2, `Expected >= 0.20m gap, got ${gapCenterRight}`);

  // Basins sit inside countertop width with edge margin
  const outerExtentX = Math.abs(basinPositionsX[2]) + basinWidth / 2;
  assert.ok(outerExtentX < tableWidth / 2 - 0.1, 'Basins must stay within countertop width');

  // Faucets sit cleanly behind basins inside countertop depth
  const basinRearZ = basinCenterZ - basinDepth / 2;
  assert.ok(faucetCenterZ < basinRearZ, 'Faucets must be behind basins');
  assert.ok(faucetCenterZ > -tableDepth / 2 + 0.04, 'Faucets must stay in front of backsplash');
});

test('temperature state maps cold, warm, and hot accurately with clamping', () => {
  const cold = computeTemperatureState(10); // below min -> clamped to 15
  assert.equal(cold.clampedCelsius, 15);
  assert.equal(cold.modeLabel, 'Air Dingin');
  assert.equal(cold.steamIntensity, 0);
  assert.ok(cold.leverAngleRad < 0);

  const warm = computeTemperatureState(36);
  assert.equal(warm.modeLabel, 'Air Hangat');
  assert.equal(warm.steamIntensity, 0);

  const hot = computeTemperatureState(75); // above max -> clamped to 60
  assert.equal(hot.clampedCelsius, 60);
  assert.equal(hot.modeLabel, 'Air Panas');
  assert.ok(hot.steamIntensity > 0.5);
  assert.ok(hot.leverAngleRad > 0);
});

test('exploded offsets are zero when assembled and vertically ordered when exploded', () => {
  const assembled = computeExplodedOffsets(0);
  assert.deepEqual(assembled.mirror, [0, 0, 0]);
  assert.deepEqual(assembled.faucets, [0, 0, 0]);
  assert.deepEqual(assembled.basins, [0, 0, 0]);
  assert.deepEqual(assembled.plumbing, [0, 0, 0]);

  const exploded = computeExplodedOffsets(1);
  assert.ok(exploded.faucets[1] > exploded.basins[1], 'Faucets lift above basins');
  assert.ok(exploded.basins[1] > exploded.countertop[1], 'Basins lift above countertop');
  assert.ok(exploded.countertop[1] > exploded.cabinet[1], 'Countertop lifts above cabinet');
  assert.ok(exploded.cabinet[1] > exploded.plumbing[1], 'Plumbing drops below cabinet');
});

test('validateGlbBuffer checks GLB v2 binary header and formatBytes formats sizes', () => {
  const validBuf = new ArrayBuffer(24);
  const view = new DataView(validBuf);
  view.setUint32(0, 0x46546c67, true); // 'glTF'
  view.setUint32(4, 2, true); // version 2
  view.setUint32(8, 24, true); // total length

  const ok = validateGlbBuffer(validBuf);
  assert.equal(ok.valid, true);
  assert.equal(ok.version, 2);
  assert.equal(ok.byteLength, 24);

  const badBuf = new ArrayBuffer(24);
  assert.equal(validateGlbBuffer(badBuf).valid, false);
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
  assert.equal(formatBytes(1024 * 1024 * 1.5), '1.50 MB');
});
