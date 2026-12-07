// Custom GLSL shaders for the 3D Hero: Sky, Voxel Ground, Hand Quads, and Analytical Eyes

export const skyVertex = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.9999, 1.0);
}
`;

export const skyFragment = /* glsl */ `
precision highp float;

varying vec2 vUv;

uniform float uHorizon;
uniform float uAspect;
uniform vec2 uSpotCenter;
uniform float uSpotStrength;
uniform vec3 uPeach;
uniform vec3 uApricot;
uniform vec3 uRose;
uniform vec3 uLilac;
uniform vec3 uHazeTop;
uniform vec3 uHazeBot;

void main() {
  // CSS-equivalent top-to-bottom coordinate (0 at top, 1 at bottom)
  float t = 1.0 - vUv.y;
  float hz = clamp(uHorizon, 0.2, 0.9);
  float s1 = hz * 0.32;
  float s2 = hz * 0.66;
  float s3 = hz;
  float s4 = min(0.99, hz + 0.02);

  vec3 col;
  if (t < s1) {
    col = mix(uPeach, uApricot, clamp(t / max(s1, 0.001), 0.0, 1.0));
  } else if (t < s2) {
    col = mix(uApricot, uRose, clamp((t - s1) / max(s2 - s1, 0.001), 0.0, 1.0));
  } else if (t < s3) {
    col = mix(uRose, uLilac, clamp((t - s2) / max(s3 - s2, 0.001), 0.0, 1.0));
  } else if (t < s4) {
    col = mix(uLilac, uHazeTop, clamp((t - s3) / max(s4 - s3, 0.001), 0.0, 1.0));
  } else {
    col = mix(uHazeTop, uHazeBot, clamp((t - s4) / max(1.0 - s4, 0.001), 0.0, 1.0));
  }

  // Soft radial spotlight behind the hero copy
  vec2 d = (vUv - uSpotCenter) * vec2(uAspect, 1.0);
  float spot = exp(-dot(d, d) * 4.2) * 0.44 * uSpotStrength;
  col = mix(col, vec3(1.0, 0.988, 0.978), clamp(spot, 0.0, 0.6));

  gl_FragColor = vec4(col, 1.0);
}
`;

export const groundVertex = /* glsl */ `
attribute vec2 aCell;
attribute float aSeed;

uniform vec2 uSpan;
uniform float uFlow;
uniform float uHalfW;
uniform float uCell;
uniform vec3 uCursor;
uniform vec4 uHolePos[3];
uniform vec4 uHoleKin[3];

varying vec3 vNormal;
varying vec2 vLocal;
varying float vH;
varying float vY;
varying float vD;
varying float vRim;
varying float vGlow;
varying float vSeed;

void main() {
  float d = uSpan.x + mod(-aCell.y - uSpan.x - uFlow, uSpan.y);
  vec2 c = vec2(aCell.x, -d);

  // Frustum cull off-screen columns
  if (abs(c.x) > d * uHalfW + 1.2) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  // Quantized base terrain relief from world cell coordinates (never shimmers as blocks flow)
  float relief = 0.5 + 0.5 * sin(aCell.x * 0.41 + aCell.y * 0.29) * cos(aCell.y * 0.33 - aCell.x * 0.17);
  float h = floor((0.04 + aSeed * 0.05 + relief * 0.15) / 0.05 + 0.5) * 0.05;

  // Cursor Gaussian lift and glow
  vec2 dc = c - uCursor.xy;
  float att = exp(-dot(dc, dc) / (uCell * uCell * 7.0)) * uCursor.z;
  h += att * 0.2;
  vGlow = att * 0.22;

  // Dynamic elliptical holes (0: left hand, 1: right hand, 2: certificate slot)
  float gone = 0.0;
  float slide = 0.0;
  vec2 push = vec2(0.0);
  float rim = 0.0;

  for (int i = 0; i < 3; i++) {
    vec4 H = uHolePos[i];
    vec4 K = uHoleKin[i];
    vec2 q = (c - H.xy) / max(H.zw, vec2(0.001));
    float r = length(q);
    float ring = exp(-pow((r - 1.15) / 0.5, 2.0));
    float open = K.y * K.w;

    gone = max(gone, (1.0 - smoothstep(0.62, 1.0, r)) * open);
    slide += sign(q.x) * exp(-r * r * 0.7) * open * H.z * 0.38;
    h += K.x * ring * (0.28 + 0.12 * aSeed) - (1.0 - smoothstep(0.55, 1.0, r)) * K.y * 0.03 * (1.0 - K.w);
    push += (q / max(r, 0.001)) * K.x * ring;
    rim += K.z * exp(-r * r * 0.32);
  }

  h = mix(h, -0.12, gone);
  float w = uCell * 0.95 * (1.0 - 0.9 * gone);
  float y = mix(-0.7, h, position.z);
  vec2 tilt = push * 0.42 * (y - (-0.7)) / (h - (-0.7) + 0.001) * position.z;

  vec3 worldPos = vec3(
    c.x + slide + position.x * w + tilt.x,
    y,
    c.y - position.y * w + tilt.y
  );

  vNormal = vec3(normal.x, -normal.y, normal.z);
  vLocal = position.xy;
  vH = h;
  vY = y;
  vD = -worldPos.z;
  vRim = rim;
  vSeed = aSeed;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
}
`;

export const groundFragment = /* glsl */ `
precision highp float;

uniform vec3 uTop;
uniform vec3 uSide;
uniform vec3 uSideDeep;
uniform vec3 uRim;
uniform vec3 uFogColor;
uniform vec2 uFogRange;

varying vec3 vNormal;
varying vec2 vLocal;
varying float vH;
varying float vY;
varying float vD;
varying float vRim;
varying float vGlow;
varying float vSeed;

void main() {
  vec3 col;
  float rimAmt = clamp(vRim, 0.0, 1.0) * 0.34;

  if (vNormal.z > 0.5) {
    // Top face: quantized height brightness + directional bevel + rim tint
    float heightLight = clamp(0.92 + (vH - 0.13) * 0.55 + (vSeed - 0.5) * 0.04, 0.85, 1.14);
    float edge = smoothstep(0.41, 0.5, max(abs(vLocal.x), abs(vLocal.y)));
    float bevel = mix(0.86, 1.1, step(vLocal.x, vLocal.y));
    col = uTop * heightLight * mix(1.0, bevel, edge * 0.75);
    col = mix(col, uRim, rimAmt);
  } else {
    // Side faces: directional gradient + vertical ambient occlusion + rim tint
    vec2 n = vNormal.xy;
    float l = clamp(0.62 + 0.38 * n.y - 0.1 * n.x, 0.0, 1.0);
    float ao = mix(0.42, 1.0, smoothstep(-0.62, max(vH, 0.12), vY));
    col = mix(uSideDeep, uSide, l) * (0.96 + 0.06 * vSeed) * ao;
    col = mix(col, uRim, rimAmt);
  }

  // Cursor glow highlight
  col += vec3(1.0, 0.86, 0.95) * min(vGlow, 1.2) * 0.32;

  // Lilac-white horizon fog
  float fog = smoothstep(uFogRange.x, uFogRange.y, vD);
  col = mix(col, uFogColor, fog);

  gl_FragColor = vec4(col, 1.0);
}
`;

export const texVertex = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const texFragment = /* glsl */ `
precision highp float;

uniform sampler2D uMap;
uniform float uAlpha;

varying vec2 vUv;

void main() {
  vec4 tex = texture2D(uMap, vUv);
  float a = tex.a * uAlpha;
  if (a < 0.02) discard;
  gl_FragColor = vec4(tex.rgb, a);
}
`;

export const eyeVertex = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const eyeFragment = /* glsl */ `
precision highp float;

uniform vec2 uPupil;
uniform float uOpen;
uniform vec3 uInk;

varying vec2 vUv;

void main() {
  // Hand-unit coordinates on 100 x 84 plane (Y-down to match 2D canvas coordinates)
  vec2 p = vec2((vUv.x - 0.5) * 100.0, (0.5 - vUv.y) * 84.0);
  float aa = 1.0;

  // Almond contour
  float ux = p.x / 40.0;
  float f = 24.75 * pow(max(1.0 - ux * ux, 0.0), 0.74) * max(uOpen, 0.05);
  float inX = step(abs(p.x), 40.5);
  float almondDist = abs(p.y) - f;
  float scleraMask = inX * (1.0 - smoothstep(-aa, aa, almondDist));

  // Squircle pupil: half-extent 6.0, corner radius 8.0 (total 14 hand units)
  vec2 q = p - uPupil;
  vec2 d = abs(q) - vec2(6.0);
  float pupilDist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 8.0;
  float pupilMask = 1.0 - smoothstep(-aa * 0.75, aa * 0.75, pupilDist);

  // Catchlight circle at (-4.8, -5.5), radius 4.4
  float catchDist = length(q - vec2(-4.8, -5.5)) - 4.4;
  float catchMask = 1.0 - smoothstep(-aa * 0.6, aa * 0.6, catchDist);

  vec3 eyeCol = mix(vec3(1.0), uInk, pupilMask);
  eyeCol = mix(eyeCol, vec3(1.0), catchMask);

  // Closed-eye lash curve when uOpen < 0.32
  float lashBlend = smoothstep(0.32, 0.12, uOpen);
  float t = clamp((p.x + 36.0) / 72.0, 0.0, 1.0);
  float ly = 1.0 + 28.0 * t * (1.0 - t);
  float xEdge = max(abs(p.x) - 36.0, 0.0);
  float lashDist = length(vec2(xEdge, p.y - ly)) - 2.3;
  float lashMask = 1.0 - smoothstep(-aa * 0.8, aa * 0.8, lashDist);

  float alpha = mix(scleraMask, max(scleraMask * (1.0 - lashBlend), lashMask), lashBlend);
  if (alpha < 0.01) discard;

  vec3 col = mix(eyeCol, uInk, lashMask * lashBlend);
  gl_FragColor = vec4(col, alpha);
}
`;
