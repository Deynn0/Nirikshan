// GLSL shaders for WebGL Eye Scene (Sclera, Voxel Lids, Iris, and Lens)

export const scleraVertex = /* glsl */ `
varying vec2 vNdc;
varying vec2 vPos;
uniform vec2 uHalf;

void main() {
  vNdc = position.xy;
  vPos = position.xy * uHalf;
  gl_Position = vec4(position.xy, 0.999, 1.0);
}
`;

export const scleraFragment = /* glsl */ `
varying vec2 vNdc;
varying vec2 vPos;

uniform vec4 uShape;
uniform float uOpen;
uniform vec2 uHalf;
uniform float uCamY;
uniform vec3 uPeach;
uniform vec3 uApricot;
uniform vec3 uRose;
uniform vec3 uLilac;
uniform vec3 uGlow;
uniform vec3 uShade;

void main() {
  float s = clamp(vNdc.y * 0.5 + 0.5 + uCamY / (uHalf.y * 2.0), 0.0, 1.0);
  vec3 c = mix(uLilac, uRose, smoothstep(0.0, 0.34, s));
  c = mix(c, uApricot, smoothstep(0.32, 0.68, s));
  c = mix(c, uPeach, smoothstep(0.64, 1.0, s));

  vec2 w = vPos;
  float g = length(w / vec2(max(0.001, uShape.x * 0.75), max(0.001, uShape.y * 1.1)));
  c = mix(c, uGlow, (1.0 - smoothstep(0.0, 1.0, g)) * 0.75);

  float u = min(1.0, abs(w.x) / max(0.001, uShape.x));
  float f = pow(max(0.0, 1.0 - u * u), uShape.w);
  float top = uShape.y * f * uOpen;
  float bot = -uShape.z * f * uOpen;
  float dt = max(top - w.y, 0.0);
  float db = max(w.y - bot, 0.0);
  c = mix(c, uShade, exp(-dt / 0.55) * 0.3 + exp(-db / 0.4) * 0.12);

  gl_FragColor = vec4(c, 1.0);
}
`;

export const lidVertex = /* glsl */ `
attribute vec2 aCell;
attribute float aSeed;

uniform vec4 uShape;
uniform float uOpen;
uniform float uTime;
uniform vec4 uPulse[4];
uniform float uCell;
uniform float uMaxH;
uniform float uRamp;
uniform vec3 uCursor;

varying vec3 vNormal;
varying float vEdge;
varying float vSeed;
varying float vH;
varying vec2 vLocal;
varying float vZ;
varying float vGlow;

void main() {
  vNormal = normal;
  vSeed = aSeed;
  vLocal = position.xy;

  float ax = abs(aCell.x);
  float u = min(1.0, ax / max(0.001, uShape.x));
  float f = pow(max(0.0, 1.0 - u * u), uShape.w);
  float seam = -0.18 * uShape.z;
  float topY = mix(seam, uShape.y * f, uOpen);
  float botY = mix(seam, -uShape.z * f, uOpen);

  float d;
  if (ax <= uShape.x) {
    if (aCell.y > topY) {
      d = aCell.y - topY;
    } else if (aCell.y < botY) {
      d = botY - aCell.y;
    } else {
      d = -min(topY - aCell.y, aCell.y - botY);
    }
  } else {
    float dx = ax - uShape.x;
    float dy = max(0.0, abs(aCell.y - seam * (1.0 - uOpen)));
    d = length(vec2(dx, dy));
  }

  float grow = smoothstep(-0.32 * uCell, 0.04 * uCell, d);
  float dp = max(0.0, d);
  float t = clamp(dp / max(0.001, uRamp), 0.0, 1.0);

  float h = floor((0.16 + uMaxH * pow(t, 1.35) + aSeed * 0.34 * smoothstep(0.0, 0.5, t)) / 0.14 + 0.5) * 0.14;

  vec2 dc = aCell - uCursor.xy;
  float hover = exp(-dot(dc, dc) / 1.1) * uCursor.z;
  h += hover * 0.62;

  float pulse = 0.0;
  for (int i = 0; i < 4; i++) {
    if (uPulse[i].w > 0.5) {
      float dt = uTime - uPulse[i].z;
      if (dt >= 0.0 && dt < 2.4) {
        float pr = dt * 8.0;
        float pDist = length(aCell - uPulse[i].xy);
        float ring = exp(-pow((pDist - pr) / 0.9, 2.0)) * (1.0 - dt / 2.4);
        pulse = max(pulse, ring);
      }
    }
  }
  h += pulse * 0.55;

  vEdge = dp;
  vH = h;
  vGlow = hover + pulse;

  vec3 pos;
  if (grow < 0.002) {
    pos = vec3(aCell.x, aCell.y, -60.0);
    vZ = -60.0;
  } else {
    pos.xy = aCell + position.xy * (uCell * 0.95 * grow);
    pos.z = mix(-2.3, h, position.z);
    vZ = pos.z;
  }

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const lidFragment = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uSide;
uniform vec3 uSideDeep;
uniform vec3 uRim;

varying vec3 vNormal;
varying float vEdge;
varying float vSeed;
varying float vH;
varying vec2 vLocal;
varying float vZ;
varying float vGlow;

void main() {
  vec3 n = normalize(vNormal);
  vec3 col;

  if (n.z > 0.5) {
    col = uTop * (0.95 + 0.07 * vSeed);
    col *= 0.94 + 0.06 * smoothstep(0.0, 2.2, vH);

    float e = max(abs(vLocal.x), abs(vLocal.y));
    float bevel = smoothstep(0.41, 0.5, e);
    float lit = step(vLocal.x, vLocal.y);
    col = mix(col, col * mix(0.86, 1.1, lit), bevel * 0.75);

    float rim = 1.0 - smoothstep(0.0, 1.5, vEdge);
    col = mix(col, uRim, rim * 0.3);
  } else {
    float l = clamp(0.62 + 0.38 * n.y - 0.1 * n.x, 0.0, 1.0);
    col = mix(uSideDeep, uSide, l);
    float ao = smoothstep(-2.0, max(vH, 0.2), vZ);
    col *= mix(0.42, 1.0, ao);

    float rim = 1.0 - smoothstep(0.0, 1.2, vEdge);
    col = mix(col, uRim * 0.9, rim * 0.18 * ao);
  }

  col += vec3(1.0, 0.86, 0.95) * min(vGlow, 1.2) * 0.32;

  gl_FragColor = vec4(col, 1.0);
}
`;

export const irisVertex = /* glsl */ `
attribute vec4 aPolar;
attribute vec2 aRnd;

uniform float uTime;
uniform vec4 uPulse[4];
uniform vec4 uRead[4];
uniform float uPupilR;
uniform float uIrisR;

varying float vT;
varying float vTheta;
varying vec3 vNormal;
varying float vSpoke;
varying float vRnd;
varying vec2 vQ;
varying float vZ;
varying float vGlow;

void main() {
  float r = aPolar.x;
  float th = aPolar.y;
  float dr = aPolar.z;
  float dth = aPolar.w;

  float span = max(0.001, uIrisR - uPupilR);
  float tt = clamp((r - uPupilR) / span, 0.0, 1.0);
  vec2 center = vec2(cos(th), sin(th)) * r;

  float pulse = 0.0;
  for (int i = 0; i < 4; i++) {
    if (uPulse[i].w > 0.5) {
      float dt = uTime - uPulse[i].z;
      if (dt >= 0.0 && dt < 2.4) {
        float pr = dt * 8.0;
        float pDist = length(center - uPulse[i].xy);
        float wave = exp(-pow((pDist - pr) / 0.9, 2.0)) * (1.0 - dt / 2.4);
        pulse = max(pulse, wave);
      }
    }
  }

  float readVal = 0.0;
  for (int i = 0; i < 4; i++) {
    if (uRead[i].w > 0.5) {
      float dt = uTime - uRead[i].y;
      if (dt >= 0.0 && dt < 1.2) {
        float dAngle = abs(mod(th - uRead[i].x + 3.14159265, 6.2831853) - 3.14159265);
        float scan = smoothstep(0.32, 0.0, dAngle) * (1.0 - dt / 1.2);
        readVal = max(readVal, scan);
      }
    }
  }

  float w = r * dth * 0.9;
  float L = dr * 0.9;
  float h = 0.05 + aRnd.x * 0.2 + aRnd.y * 0.03 + 0.05 * smoothstep(0.5, 0.0, tt) + pulse * 0.45 + readVal * 0.35;

  float cs = cos(th);
  float sn = sin(th);
  vec2 localXY = vec2(position.x * L, position.y * w);
  vec3 pos;
  pos.x = center.x + cs * localXY.x - sn * localXY.y;
  pos.y = center.y + sn * localXY.x + cs * localXY.y;
  pos.z = position.z * h;

  vT = clamp((r + position.x * L - uPupilR) / span, 0.0, 1.0);
  vTheta = th;
  vNormal = vec3(cs * normal.x - sn * normal.y, sn * normal.x + cs * normal.y, normal.z);
  vSpoke = aRnd.x;
  vRnd = aRnd.y;
  vQ = position.xy;
  vZ = position.z;
  vGlow = pulse;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const irisFragment = /* glsl */ `
uniform float uTime;
uniform vec4 uRead[4];
uniform vec3 uInner;
uniform vec3 uMid;
uniform vec3 uOuter;
uniform vec3 uLimbal;
uniform vec3 uFadeTo;
uniform float uFade;
uniform vec3 uToneOk;
uniform vec3 uToneWarn;
uniform vec3 uToneBad;

varying float vT;
varying float vTheta;
varying vec3 vNormal;
varying float vSpoke;
varying float vRnd;
varying vec2 vQ;
varying float vZ;
varying float vGlow;

void main() {
  vec3 n = normalize(vNormal);
  vec3 c = mix(uInner, uMid, smoothstep(0.0, 0.55, vT));
  c = mix(c, uOuter, smoothstep(0.4, 0.85, vT));
  c *= 0.94 + 0.26 * vSpoke + 0.05 * vRnd;

  c = mix(c, uLimbal, smoothstep(0.8, 1.0, vT) * 0.25);
  c = mix(c, uLimbal, smoothstep(0.1, 0.0, vT) * 0.55);

  for (int i = 0; i < 4; i++) {
    if (uRead[i].w > 0.5) {
      float dt = uTime - uRead[i].y;
      if (dt >= 0.0 && dt < 1.2) {
        float dAngle = abs(mod(vTheta - uRead[i].x + 3.14159265, 6.2831853) - 3.14159265);
        float scan = smoothstep(0.32, 0.0, dAngle) * max(0.0, 1.0 - dt / 1.2);
        vec3 toneCol = uRead[i].z > 0.5 ? uToneOk : (uRead[i].z < -0.5 ? uToneBad : uToneWarn);
        c = mix(c, toneCol, scan * 0.7);
      }
    }
  }

  if (n.z > 0.5) {
    c = mix(c, c * 1.12, smoothstep(0.38, 0.5, max(abs(vQ.x), abs(vQ.y))) * step(0.0, vQ.y) * 0.6);
  } else {
    c *= 0.7 + 0.15 * n.y + 0.15 * vZ;
  }

  c += vec3(1.0, 0.9, 0.97) * min(vGlow, 1.2) * 0.3;

  vec3 finalCol = mix(c, uFadeTo, uFade);
  gl_FragColor = vec4(finalCol, 1.0);
}
`;

export const lensVertex = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const lensFragment = /* glsl */ `
uniform vec3 uLens;
uniform vec3 uEdge;
uniform vec3 uRuff;
uniform float uScale;

varying vec2 vUv;

void main() {
  float r = length(vUv * 2.0 - 1.0) * uScale;
  float body = 1.0 - smoothstep(0.9, 1.0, r);
  vec3 col = mix(uLens, uEdge, smoothstep(0.35, 1.0, r) * 0.55);
  float ruff = exp(-pow((r - 0.985) / 0.022, 2.0));
  col = mix(col, uRuff, ruff * 0.65);
  float a = max(body * 0.95, ruff * 0.85);
  if (a < 0.003) discard;

  gl_FragColor = vec4(col, a);
}
`;
