// GLSL-Bausteine für Glas, Wasser, Blasen und Boden.

export const CAUSTIC = /* glsl */ `
float caustic(vec2 p, float t) {
  vec2 q = mod(p * 6.2831, 6.2831) - 250.0;
  vec2 i = q;
  float c = 1.0;
  for (int n = 0; n < 4; n++) {
    float s = t * (1.0 - 3.5 / float(n + 1));
    i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
    c += 1.0 / length(vec2(q.x / (sin(i.x + s) / 0.005), q.y / (cos(i.y + s) / 0.005)));
  }
  c = 1.17 - pow(c / 4.0, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}`;

// Wasseroberfläche im lokalen Raum des Glases: Neigung (Schwappen), Wellen, Ringe von platzenden Blasen
export const SURFACE = /* glsl */ `
uniform float uTime, uLevel, uChop;
uniform vec2 uSlosh;
uniform vec3 uRipples[4];
float surfaceY(vec2 p) {
  float y = uLevel + dot(p, uSlosh);
  y += (sin(p.x * 4.2 + uTime * 1.7) + sin(p.y * 5.1 - uTime * 1.3) * 0.7
      + sin((p.x + p.y) * 7.3 + uTime * 2.3) * 0.35) * uChop;
  for (int i = 0; i < 4; i++) {
    float a = uRipples[i].z, d = distance(p, uRipples[i].xy);
    y += sin(d * 38.0 - a * 13.0) * 0.012 * exp(-a * 2.6) * exp(-pow((d - a * 0.34) * 7.0, 2.0));
  }
  return y;
}
float innerR(float y) { return mix(1.0, 1.175, clamp((y - 0.2) / 2.55, 0.0, 1.0)); }`;

const OUT = /* glsl */ `
  #include <colorspace_fragment>`;

export const waterSide = {
  vertex: /* glsl */ `
${SURFACE}
varying vec3 vN, vV, vP; varying float vDepth;
void main() {
  float a = position.x, k = position.y;
  vec2 dir = vec2(sin(a), cos(a));
  float y = mix(0.105, surfaceY(dir * 1.13), k);
  float r = innerR(y) * mix(0.93, 1.0, smoothstep(0.1, 0.19, y));
  vec3 p = vec3(dir.x * r, y, dir.y * r);
  vP = p; vDepth = (uLevel - y) / uLevel;
  vN = normalMatrix * vec3(dir.x, -0.07, dir.y);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
  fragment: /* glsl */ `
uniform float uTime, uBack, uGlow;
uniform vec3 uShallow, uDeep;
varying vec3 vN, vV, vP; varying float vDepth;
${CAUSTIC}
void main() {
  float f = 1.0 - abs(dot(normalize(vN), normalize(vV)));
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 1.0, vDepth));
  // Lichtstrahlen von oben
  float ang = atan(vP.x, vP.z);
  float ray = sin(ang * 9.0 + uTime * 0.35) * sin(ang * 5.0 - uTime * 0.22) * 0.5 + 0.5;
  float c = caustic(vec2(ang * 0.55, vP.y * 0.45 - uTime * 0.02), uTime * 0.6);
  float light = ray * (1.0 - vDepth) * 0.35 + c * 0.45 * (1.0 - vDepth * 0.6);
  // heller Kern hinter dem Gehirn, damit die Silhouette leuchtet
  float core = exp(-pow(vP.x * 1.1, 2.0) - pow((vP.y - 1.35) * 0.9, 2.0));
  float line = smoothstep(0.022, 0.0, vDepth);
  float a;
  if (uBack > 0.5) {
    col += uShallow * (light * 0.55 + core * (0.25 + uGlow * 0.45));
    a = 0.9;
  } else {
    a = 0.04 + 0.66 * pow(f, 2.4) + 0.05 * vDepth;
    col += uShallow * light * 0.4;
    a += light * 0.07;
  }
  col = mix(col, vec3(1.0), line * 0.55); a = max(a, line * 0.6);
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));${OUT}
}`,
};

export const waterBottom = {
  vertex: /* glsl */ `
varying vec2 vP;
void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragment: /* glsl */ `
uniform float uTime, uGlow;
uniform vec3 uShallow, uDeep;
varying vec2 vP;
${CAUSTIC}
void main() {
  float c = caustic(vP * 0.5, uTime * 0.6);
  float shade = smoothstep(0.95, 0.1, length(vP - vec2(0.12, -0.1)));
  vec3 col = uDeep * (1.0 - shade * 0.45) + uShallow * c * 0.55 * (1.0 - shade * 0.6);
  gl_FragColor = vec4(col, 0.92);${OUT}
}`,
};

export const waterTop = {
  vertex: /* glsl */ `
${SURFACE}
varying vec3 vN, vV; varying vec2 vP;
void main() {
  vec2 p = position.xz * innerR(uLevel);
  float y = surfaceY(p), e = 0.02;
  vec3 n = normalize(vec3(y - surfaceY(p + vec2(e, 0.0)), e, y - surfaceY(p + vec2(0.0, e))));
  vN = normalMatrix * n; vP = p;
  vec4 mv = modelViewMatrix * vec4(p.x, y, p.y, 1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
  fragment: /* glsl */ `
uniform vec3 uShallow;
varying vec3 vN, vV; varying vec2 vP;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  n *= sign(dot(n, v));
  float f = pow(1.0 - dot(n, v), 3.0);
  vec3 h = normalize(normalize(vec3(-0.5, 0.75, 0.25)) + v);
  float s = pow(max(dot(n, h), 0.0), 60.0);
  float rim = smoothstep(0.93, 1.0, length(vP) / 1.15);
  vec3 col = mix(uShallow, vec3(1.0), 0.25 + 0.4 * f + s + rim * 0.3);
  gl_FragColor = vec4(col, clamp(0.38 + 0.3 * f + s + rim * 0.25, 0.0, 1.0));${OUT}
}`,
};

export const glass = {
  vertex: /* glsl */ `
varying vec3 vN, vV, vW;
void main() {
  vN = normalMatrix * normal;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vV = -mv.xyz; vW = position;
  gl_Position = projectionMatrix * mv;
}`,
  fragment: /* glsl */ `
uniform vec3 uRim, uEdge, uSpec;
uniform float uStrength;
varying vec3 vN, vV, vW;
float strip(float x, float c, float w) { return smoothstep(w, w * 0.55, abs(x - c)); }
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  n *= sign(dot(n, v));
  float f = 1.0 - max(dot(n, v), 0.0);
  vec3 r = reflect(-v, n);
  float az = atan(r.x, r.z);
  float up = smoothstep(-0.75, -0.2, r.y) * smoothstep(0.98, 0.7, r.y);
  // Softboxen: breites Fenster links, schmale Streifen daneben und rechts
  float w = strip(az, -1.72, 0.15) * 0.7 + strip(az, -1.42, 0.03) * 0.4 + strip(az, 1.95, 0.05) * 0.35;
  w *= up;
  vec3 h = normalize(normalize(vec3(-0.55, 0.7, 0.55)) + v);
  float s = pow(max(dot(n, h), 0.0), 220.0);
  float rim = pow(f, 2.6), edge = pow(f, 9.0);
  vec3 col = mix(uRim, uEdge, edge);
  float a = 0.012 + rim * 0.5 + edge * 0.45;
  float spec = clamp(w + s, 0.0, 1.0);
  col = mix(col, uSpec, spec / max(spec + a * 0.6, 0.001));
  gl_FragColor = vec4(col, clamp((a + spec) * uStrength, 0.0, 1.0));${OUT}
}`,
};

export const bubble = {
  vertex: /* glsl */ `
varying vec3 vN, vV;
void main() {
  mat4 m = modelViewMatrix * instanceMatrix;
  vN = normalize(mat3(m) * normal);
  vec4 mv = m * vec4(position, 1.0);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
  fragment: /* glsl */ `
uniform vec3 uShallow;
varying vec3 vN, vV;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float f = pow(1.0 - max(dot(n, v), 0.0), 2.2);
  float s = smoothstep(0.90, 0.96, dot(n, normalize(vec3(-0.45, 0.6, 0.7))));
  float b = smoothstep(0.75, 1.0, dot(n, normalize(vec3(0.5, -0.65, 0.5)))) * 0.4;
  gl_FragColor = vec4(mix(uShallow, vec3(1.0), 0.65), clamp(0.08 + f * 0.8 + s + b, 0.0, 1.0));${OUT}
}`,
};

// Boden: weicher Kontaktschatten plus farbiges Licht, das durchs Wasser fällt
export const floor = {
  vertex: /* glsl */ `
varying vec2 vP;
void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragment: /* glsl */ `
uniform float uTime, uGlow, uLift;
uniform vec2 uLean;
uniform vec3 uShallow, uShadow;
varying vec2 vP;
${CAUSTIC}
void main() {
  vec2 p = vP;
  float contact = smoothstep(1.32, 0.80, length(p - uLean * 0.25)) * (0.55 - uLift * 1.2);
  // Schatten fällt vom Hauptlicht weg (nach rechts hinten)
  vec2 q = (p - vec2(0.62, 0.30) - uLean) * mat2(0.90, -0.43, 0.43, 0.90) * vec2(0.62, 1.0);
  float d = length(q);
  float soft = smoothstep(1.35, 0.35, d) * 0.30;
  float c = caustic(p * 0.42 + uLean * 0.2, uTime * 0.55);
  float pool = smoothstep(1.5, 0.1, d);
  float halo = smoothstep(2.5, 0.2, length(p)) ;
  float light = pool * (0.18 + c * 0.75) + halo * halo * uGlow * (0.30 + c * 0.25);
  float sh = max(contact, soft) * mix(1.0, 0.75, uGlow);
  float a = clamp(sh + light * (1.0 - contact), 0.0, 1.0);
  vec3 col = mix(uShadow, uShallow, clamp(light / max(light + sh, 0.001), 0.0, 1.0));
  gl_FragColor = vec4(col, a * smoothstep(2.5, 1.5, length(p)));${OUT}
}`,
};
