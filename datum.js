// Single source of truth for B-type living-room datum coordinates (metres).
// Axis span 8.620..12.505 = 3,885 (100 + 3,600 structural + 185);
// structural faces 8.720..12.320 = 3,600 (2023 plan p.132/176, option A),
// superseding the 3,650 interior-elevation width. Finish faces are the
// structural faces inset by the wall finishes (left +15, right -12).
// rearZ varies by variant (B1 6.465 / B2 6.310) and is added by callers.
export const LIVING_DATUM_B = Object.freeze({
  axisLeft: 8.62,
  axisRight: 12.505,
  leftStruct: 8.72,
  rightStruct: 12.32,
  wallThickness: .18,
  finishLeft: 8.735,
  finishRight: 12.308,
  openingLeft: 9.17,
  openingRight: 11.87,
  trayRearTargetZ: 3.465
});

// B-type AD/PD shaft footprint (metres), shared by the 3D shell and the
// 2D plan void projection.
export const SHAFT_B = Object.freeze({x0: 13.59, x1: 14.45, z0: 1.72, z1: 2.48});
