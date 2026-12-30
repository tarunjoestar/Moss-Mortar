// Moss & Mortar — Real WebGL 2 Multi-Pass PBR, HDRI Sky, Planar Reflections,
// Two-Cascade Soft Shadows, SSS, Volumetric Shafts, DoF/Motion Blur & ACES Filmic Bloom Pipeline
window.MM = window.MM || {};

(function () {
  const VERT = `#version 300 es
  in vec2 aPos;
  out vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }`;

  const PBR_FRAG = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;

  uniform sampler2D uAlbedo, uNormal, uRough, uAO, uShadowNear, uShadowFar, uSSS, uWater, uEmissive, uReflect;
  uniform vec2 uRes;
  uniform float uTime;
  uniform int uStage;
  uniform int uLowPower;
  uniform int uSeason; // 0 spring, 1 summer, 2 autumn, 3 winter
  uniform float uHorizon; // normalized height of sky/hills top band (0..1 from top)
  uniform vec3 uSunDir; // normalized toward sun
  uniform float uSunElev; // 0..1
  uniform float uDayT;
  uniform float uIsConservatory;
  uniform float uIsMine;
  uniform float uMorningMist;
  uniform vec2 uCam;
  uniform vec4 uRipples[12]; // xy = screen UV, z = age, w = strength

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) {
      s += a * vnoise(p);
      p = p * 2.04 + vec2(7.3, 3.1);
      a *= 0.5;
    }
    return s;
  }

  // Physical HDRI sky dome with 2 parallax layers of lit fBM clouds (Stage 5)
  vec3 evalHDRISky(vec2 uv, float elev) {
    vec3 nightTop = vec3(0.03, 0.05, 0.14);
    vec3 nightHor = vec3(0.08, 0.11, 0.22);
    vec3 dawnTop  = vec3(0.18, 0.28, 0.56);
    vec3 dawnHor  = vec3(1.18, 0.58, 0.34);
    vec3 dayTop   = vec3(0.16, 0.44, 0.88);
    vec3 dayHor   = vec3(0.76, 0.88, 0.96);

    float dayF = smoothstep(0.02, 0.42, elev);
    float golden = smoothstep(0.0, 0.16, elev) * (1.0 - smoothstep(0.22, 0.58, elev));
    vec3 skyTop = mix(nightTop, dayTop, dayF);
    vec3 skyHor = mix(nightHor, dayHor, dayF);
    skyTop = mix(skyTop, dawnTop, golden * 0.82);
    skyHor = mix(skyHor, dawnHor, golden * 0.95);

    float y = clamp((1.0 - uv.y) * 1.45, 0.0, 1.0);
    vec3 col = mix(skyHor, skyTop, pow(y, 0.75));

    // Sun disc + Mie scattering halo
    vec2 sunUV = vec2(0.5 + uSunDir.x * 0.44, 0.22 - elev * 0.19);
    float dSun = length((uv - sunUV) * vec2(uRes.x / uRes.y, 1.0));
    float mie = exp(-dSun * 4.5) * (0.55 + golden * 1.1) * smoothstep(-0.04, 0.12, elev);
    float disc = smoothstep(0.036, 0.018, dSun) * smoothstep(0.0, 0.08, elev);
    vec3 sunTint = mix(vec3(1.0, 0.55, 0.25), vec3(1.0, 0.96, 0.82), dayF);
    col += sunTint * (mie * 0.9 + disc * 3.2);

    // Subtle twilight stars
    if (elev < 0.18) {
      float star = step(0.9965, hash(floor(uv * vec2(260.0, 160.0))));
      col += vec3(0.9, 0.94, 1.0) * star * (1.0 - smoothstep(0.02, 0.18, elev)) * (1.0 - y * 0.4);
    }

    // Two parallax layers of sunlit fBM clouds
    vec2 cuv1 = vec2(uv.x * 3.6 + uTime * 0.012 + uCam.x * 0.0001, (1.0 - uv.y) * 6.5);
    vec2 cuv2 = vec2(uv.x * 6.2 + uTime * 0.022 + uCam.x * 0.0002, (1.0 - uv.y) * 9.0 + 3.0);
    float c1 = smoothstep(0.47, 0.78, fbm(cuv1)) * smoothstep(0.02, 0.35, 1.0 - uv.y);
    float c2 = smoothstep(0.52, 0.82, fbm(cuv2)) * smoothstep(0.05, 0.45, 1.0 - uv.y);
    vec3 cColLit = mix(vec3(0.18, 0.22, 0.34), mix(vec3(1.25, 0.72, 0.46), vec3(1.05, 1.04, 0.98), dayF), max(dayF, golden * 0.9));
    vec3 cColShd = mix(vec3(0.08, 0.10, 0.18), vec3(0.56, 0.64, 0.76), dayF);
    col = mix(col, mix(cColShd, cColLit, smoothstep(0.05, 0.5, fbm(cuv1 + uSunDir.xy * 0.14))), c1 * 0.62);
    col = mix(col, mix(cColShd, cColLit, 0.75), c2 * 0.34);
    return col;
  }

  // Three-scale animated water ripples + interactive footstep/bobber rings (Stage 2)
  vec3 evalWaterNormal(vec2 uv) {
    vec2 p = uv * vec2(uRes.x / 32.0, uRes.y / 32.0) + uCam / 32.0;
    float w1 = sin(p.x * 2.6 + uTime * 1.45 + cos(p.y * 1.9 + uTime * 0.9));
    float w2 = cos(p.y * 4.8 - uTime * 2.1 + sin(p.x * 3.5));
    float w3 = (fbm(p * 3.2 + vec2(uTime * 0.35, -uTime * 0.25)) - 0.5) * 2.4;
    vec2 grad = vec2(w1 * 0.12 + w3 * 0.22, w2 * 0.14 - w3 * 0.18);

    // Interactive player footstep / fishing bobber concentric ripple rings
    for (int i = 0; i < 12; i++) {
      vec4 rp = uRipples[i];
      if (rp.w <= 0.001) continue;
      vec2 d = (uv - rp.xy) * vec2(uRes.x / uRes.y, 1.0);
      float dist = length(d);
      float ring = rp.z * 0.085;
      float band = exp(-pow((dist - ring) * 38.0, 2.0));
      float wave = sin((dist - ring) * 140.0) * band * max(0.0, 1.0 - rp.z / 2.2) * rp.w;
      if (dist > 0.001) grad += normalize(d) * wave * 0.9;
    }
    return normalize(vec3(-grad.x, -grad.y, 1.0));
  }

  // GGX Cook-Torrance microfacet specular highlight (Stage 3)
  float D_GGX(float NdotH, float r) {
    float a = r * r;
    float a2 = a * a;
    float d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
    return a2 / max(3.14159 * d * d, 0.0001);
  }
  float G_Smith(float NdotV, float NdotL, float r) {
    float k = (r + 1.0);
    k = (k * k) / 8.0;
    return (NdotV / (NdotV * (1.0 - k) + k)) * (NdotL / (NdotL * (1.0 - k) + k));
  }

  // Soft PCF shadow sampling across near (sharp) + far (wide) cascades (Stage 6)
  float sampleShadow(vec2 uv) {
    vec2 px = 1.0 / uRes;
    float s = 0.0;
    if (uLowPower == 1) {
      s = texture(uShadowFar, uv).a * 0.7 + texture(uShadowNear, uv).a * 0.85;
      return clamp(s, 0.0, 0.65);
    }
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y)) * px * 2.2;
        float n = texture(uShadowNear, uv + o * 0.7).a;
        float f = texture(uShadowFar, uv + o * 1.65).a;
        s += max(n, f * 0.82);
      }
    }
    return clamp(s / 9.0, 0.0, 0.68);
  }

  void main() {
    // Flip Y for canvas-uploaded textures (screen top = 1.0 in GL)
    vec2 tuv = vec2(vUv.x, 1.0 - vUv.y);
    vec4 albTex = texture(uAlbedo, tuv);
    vec4 emTex = texture(uEmissive, tuv);
    vec3 em = emTex.rgb * emTex.a;
    vec4 wat = texture(uWater, tuv);
    vec4 sssTex = texture(uSSS, tuv);
    float sssMask = sssTex.r * sssTex.a;
    float aoRaw = texture(uAO, tuv).a;
    float rough = clamp(texture(uRough, tuv).r, 0.05, 0.98);

    // Stage 5: HDRI sky behind valley horizon
    vec3 skyCol = uIsMine > 0.5
      ? vec3(0.06, 0.05, 0.07)
      : (uStage >= 5 ? evalHDRISky(vUv, uSunElev) : mix(vec3(0.75, 0.86, 0.92), vec3(0.38, 0.62, 0.84), vUv.y));

    if (albTex.a < 0.05 && uIsMine < 0.5) {
      fragColor = vec4(skyCol + em * 0.9, 1.0);
      return;
    }

    vec3 baseAlb = albTex.rgb;
    // Note: hills already carry subtle aerial perspective from world_draw.js so foreground tree crowns never clip!

    // Light & Sun colors calibrated across misty dawn -> midday -> golden hour -> moody cozy twilight!
    float dayF = smoothstep(0.04, 0.42, uSunElev);
    float golden = smoothstep(0.01, 0.16, uSunElev) * (1.0 - smoothstep(0.22, 0.56, uSunElev));
    vec3 sunCol = uIsMine > 0.5
      ? vec3(0.45, 0.38, 0.34)
      : mix(vec3(0.08, 0.12, 0.28), mix(vec3(1.08, 0.62, 0.36), vec3(0.84, 0.80, 0.72), dayF), max(dayF, golden * 0.88));
    vec3 ambCol = uIsMine > 0.5
      ? vec3(0.20, 0.17, 0.19)
      : mix(vec3(0.09, 0.12, 0.24), mix(vec3(0.40, 0.34, 0.34), vec3(0.38, 0.44, 0.49), dayF), max(dayF, golden * 0.78));

    // Stage 2: Normal maps + 3-scale moving water ripples + footsteps
    vec3 N = vec3(0.0, 0.0, 1.0);
    bool isWater = (wat.r * wat.a) > 0.4;
    if (uStage >= 2) {
      vec3 texN = normalize(texture(uNormal, tuv).xyz * 2.0 - 1.0);
      if (isWater) {
        vec3 wN = evalWaterNormal(tuv);
        N = normalize(mix(texN, wN, 0.92));
      } else {
        N = texN;
      }
    }

    vec3 L = normalize(vec3(uSunDir.x, -uSunDir.y * 0.65, max(0.28, uSunDir.z)));
    vec3 V = normalize(vec3(0.0, 0.18, 0.98));
    vec3 H = normalize(L + V);
    float NdotL = max(dot(N, L), 0.0);
    float NdotV = max(dot(N, V), 0.001);
    float NdotH = max(dot(N, H), 0.0);

    // Stage 6: Two-cascade soft PCF sun shadows
    float sh = 0.0;
    if (uStage >= 6) sh = sampleShadow(tuv);

    // Stage 4: Ambient occlusion
    float ao = (uStage >= 4) ? (1.0 - aoRaw * 0.52) : 1.0;

    // Diffuse PBR lighting
    vec3 lit = baseAlb * (ambCol * ao + sunCol * NdotL * (1.0 - sh) * 0.88);
    if (uStage < 2) lit = baseAlb * mix(0.52, 0.98, max(dayF, 0.6));

    // Stage 3: Cook-Torrance specular BRDF + Fresnel sky reflection
    if (uStage >= 3) {
      float F0 = isWater ? 0.04 : mix(0.03, 0.06, 1.0 - rough);
      float F = F0 + (1.0 - F0) * pow(1.0 - NdotV, 5.0);
      float D = D_GGX(NdotH, rough);
      float G = G_Smith(NdotV, max(NdotL, 0.05), rough);
      vec3 spec = sunCol * ((D * G * F) / max(4.0 * NdotV * max(NdotL, 0.05), 0.001)) * (1.0 - sh);
      vec3 envRef = evalHDRISky(vec2(tuv.x + N.x * 0.12, clamp(0.18 + (1.0 - tuv.y) * 0.5 - N.y * 0.18, 0.0, 1.0)), uSunElev);
      lit += spec * (isWater ? 1.45 : 0.65);
      lit = mix(lit, envRef * 0.95, F * (1.0 - rough) * (isWater ? 0.55 : 0.35));
    }

    // Stage 7: Planar reflection on pond, stream & puddles distorted by ripples!
    if (uStage >= 7 && isWater) {
      // Sample planar reflection from mirrored scene + live HDRI sky/clouds distorted by ripples!
      vec2 refUv = clamp(vec2(tuv.x + N.x * 0.055, clamp(1.0 - tuv.y * 0.88 + N.y * 0.075, 0.04, 0.96)), 0.02, 0.98);
      vec3 refScene = texture(uReflect, refUv).rgb;
      vec3 refSky = evalHDRISky(vec2(refUv.x, 1.0 - refUv.y * 0.65), uSunElev);
      vec3 refl = mix(refSky, refScene, clamp(length(refScene) * 1.4, 0.0, 0.68));
      float fresnel = 0.24 + 0.62 * pow(1.0 - max(dot(N, V), 0.0), 2.8);
      lit = mix(lit, refl, fresnel * wat.r * 0.72);
      // Soft shoreline foam glint
      if (wat.b > 0.65) lit += vec3(0.75, 0.90, 0.92) * (wat.b - 0.65) * 0.45;
    }

    // Stage 8: Warm backlit Subsurface Scattering on canopies, crops & water edges
    if (uStage >= 8 && sssMask > 0.05) {
      float back = pow(clamp(dot(-L, V) * 0.5 + 0.5, 0.0, 1.0), 2.0);
      vec3 sssTint = isWater ? vec3(0.28, 0.95, 0.82)
        : (uSeason == 2 ? vec3(1.25, 0.62, 0.22) : vec3(0.78, 1.18, 0.34));
      lit += sssTint * sunCol * sssMask * (0.28 + back * 0.38) * (1.0 - sh * 0.5);
    }

    // Emissive lamps, glowing windows, Memory Crops & delicate fireflies
    lit += em * (uIsMine > 0.5 ? 1.3 : (0.38 + (1.0 - dayF) * 0.85));

    // Soft organic glow for the cave interior + pond edge
    if (uStage >= 10 && uIsMine < 0.5 && (uMorningMist > 0.01 || uIsConservatory > 0.5 || golden > 0.15)) {
      float rays = 0.0;
      vec2 stepDir = normalize(vec2(uSunDir.x, -0.75)) * 0.015;
      vec2 p = tuv;
      int steps = uLowPower == 1 ? 6 : 12;
      for (int i = 0; i < 12; i++) {
        if (i >= steps) break;
        p += stepDir;
        float occ = max(texture(uShadowNear, clamp(p, 0.0, 1.0)).a, texture(uShadowFar, clamp(p, 0.0, 1.0)).a);
        rays += (1.0 - occ);
      }
      rays /= float(steps);
      float mistBand = smoothstep(0.06, 0.45, tuv.y) * smoothstep(1.0, 0.25, tuv.y);
      float beamPattern = 0.4 + 0.6 * pow(0.5 + 0.5 * sin((tuv.x * 14.0 - tuv.y * 8.0) + uTime * 0.16), 2.0);
      float strength = (uMorningMist * 0.22 + golden * 0.2 + uIsConservatory * 0.28) * mistBand * beamPattern;
      lit += sunCol * rays * strength;
    }

    // Preserve top horizon sky blend smoothly
    if (albTex.a < 1.0 && uIsMine < 0.5) {
      lit = mix(skyCol, lit, albTex.a);
    }

    fragColor = vec4(lit, 1.0);
  }`;

  const BLOOM_FRAG = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uTex;
  uniform vec2 uDir;
  void main() {
    vec3 sum = vec3(0.0);
    float w[5] = float[5](0.227, 0.195, 0.122, 0.054, 0.016);
    vec3 c0 = texture(uTex, vUv).rgb;
    float lum0 = max(max(c0.r, c0.g), c0.b);
    sum += c0 * max(0.0, lum0 - 0.85) * w[0];
    for (int i = 1; i < 5; i++) {
      vec3 cp = texture(uTex, vUv + uDir * float(i) * 2.4).rgb;
      vec3 cm = texture(uTex, vUv - uDir * float(i) * 2.4).rgb;
      sum += cp * max(0.0, max(max(cp.r, cp.g), cp.b) - 0.85) * w[i];
      sum += cm * max(0.0, max(max(cm.r, cm.g), cm.b) - 0.85) * w[i];
    }
    fragColor = vec4(sum, 1.0);
  }`;

  const FINAL_FRAG = `#version 300 es
  precision highp float;
  in vec2 vUv;
  out vec4 fragColor;
  uniform sampler2D uHDR, uBloom;
  uniform vec2 uRes;
  uniform vec2 uMotion; // camera + action velocity
  uniform float uTime;
  uniform int uStage;
  uniform int uSeason;

  vec3 aces(vec3 x) {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
  }
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    vec3 col = texture(uHDR, vUv).rgb;

    // Stage 11: Tilt-shift depth-of-field at far valley edges + soft action/pan motion blur
    if (uStage >= 11) {
      float edgeDist = abs(vUv.y - 0.44);
      float dof = smoothstep(0.32, 0.56, edgeDist) * 0.0022;
      vec2 vel = clamp(uMotion * 0.0025, vec2(-0.009), vec2(0.009));
      if (dof > 0.0001 || length(vel) > 0.0004) {
        vec3 acc = col * 0.4;
        acc += texture(uHDR, clamp(vUv + vel + vec2(dof, 0.0), 0.0, 1.0)).rgb * 0.15;
        acc += texture(uHDR, clamp(vUv - vel - vec2(dof, 0.0), 0.0, 1.0)).rgb * 0.15;
        acc += texture(uHDR, clamp(vUv + vel * 0.5 + vec2(0.0, dof), 0.0, 1.0)).rgb * 0.15;
        acc += texture(uHDR, clamp(vUv - vel * 0.5 - vec2(0.0, dof), 0.0, 1.0)).rgb * 0.15;
        col = acc;
      }
    }

    // Stage 12: Soft bloom + ACES filmic tone curve + split-tone grade + seasonal LUT + vignette + film grain
    if (uStage >= 12) {
      vec3 bloom = texture(uBloom, vUv).rgb;
      col += bloom * 0.62;
      col = aces(col * 1.08);
      // Warm golden highlights & cool mossy shadows
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 shdTint = vec3(0.92, 1.0, 0.98);
      vec3 hiTint = vec3(1.06, 1.01, 0.91);
      if (uSeason == 1) hiTint = vec3(1.08, 1.02, 0.88);
      else if (uSeason == 2) { hiTint = vec3(1.12, 0.95, 0.84); shdTint = vec3(0.94, 0.93, 0.98); }
      else if (uSeason == 3) { hiTint = vec3(0.96, 1.02, 1.12); shdTint = vec3(0.86, 0.95, 1.06); }
      col *= mix(shdTint, hiTint, smoothstep(0.18, 0.82, luma));
      // Soft vignette
      float vig = 1.0 - smoothstep(0.55, 0.98, length((vUv - 0.5) * vec2(1.15, 1.25)));
      col *= mix(0.76, 1.0, vig);
      // Fine paper-like film grain
      col += (hash(vUv * uRes + fract(uTime) * 41.0) - 0.5) * 0.022;
    } else {
      col = clamp(col, 0.0, 1.0);
    }

    fragColor = vec4(col, 1.0);
  }`;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  function link(gl, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(p));
    }
    return p;
  }

  function makeTex(gl, w, h, internal = gl.RGBA, type = gl.UNSIGNED_BYTE) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, gl.RGBA, type, null);
    return t;
  }

  function makeFBO(gl, tex) {
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return fb;
  }

  function createPostGL(canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
    if (!gl) return null;

    const pbrProg = link(gl, PBR_FRAG);
    const bloomProg = link(gl, BLOOM_FRAG);
    const finalProg = link(gl, FINAL_FRAG);

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

    const texNames = ['albedo','normal','rough','ao','shadowNear','shadowFar','sss','water','emissive','reflect'];
    const gTex = {};
    texNames.forEach(n => { gTex[n] = makeTex(gl, 4, 4); });

    const hdrTex = makeTex(gl, canvas.width, canvas.height);
    const hdrFbo = makeFBO(gl, hdrTex);
    const bloomTexA = makeTex(gl, Math.floor(canvas.width / 2), Math.floor(canvas.height / 2));
    const bloomFboA = makeFBO(gl, bloomTexA);
    const bloomTexB = makeTex(gl, Math.floor(canvas.width / 2), Math.floor(canvas.height / 2));
    const bloomFboB = makeFBO(gl, bloomTexB);

    let lastW = canvas.width, lastH = canvas.height;
    function ensureSize(w, h) {
      if (w === lastW && h === lastH) return;
      lastW = w; lastH = h;
      gl.bindTexture(gl.TEXTURE_2D, hdrTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      const bw = Math.max(16, Math.floor(w / 2)), bh = Math.max(16, Math.floor(h / 2));
      gl.bindTexture(gl.TEXTURE_2D, bloomTexA);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindTexture(gl.TEXTURE_2D, bloomTexB);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }

    function bindQuad(prog) {
      gl.useProgram(prog);
      const loc = gl.getAttribLocation(prog, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    }

    return {
      gl,
      renderFrame(bufs, params) {
        const w = canvas.width, h = canvas.height;
        ensureSize(w, h);

        // Upload G-buffers
        texNames.forEach((n, i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, gTex[n]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bufs[n].c);
        });

        // Pass 1: PBR + HDRI Sky + Normals + Roughness + AO + Shadows + Planar Refl + SSS + Volumetric
        gl.bindFramebuffer(gl.FRAMEBUFFER, hdrFbo);
        gl.viewport(0, 0, w, h);
        bindQuad(pbrProg);
        const uMap = ['uAlbedo','uNormal','uRough','uAO','uShadowNear','uShadowFar','uSSS','uWater','uEmissive','uReflect'];
        uMap.forEach((nm, i) => gl.uniform1i(gl.getUniformLocation(pbrProg, nm), i));
        gl.uniform2f(gl.getUniformLocation(pbrProg, 'uRes'), w, h);
        gl.uniform1f(gl.getUniformLocation(pbrProg, 'uTime'), params.timeSec);
        gl.uniform1i(gl.getUniformLocation(pbrProg, 'uStage'), params.stage);
        gl.uniform1i(gl.getUniformLocation(pbrProg, 'uLowPower'), params.lowPower ? 1 : 0);
        gl.uniform1i(gl.getUniformLocation(pbrProg, 'uSeason'), params.seasonIndex);
        gl.uniform1f(gl.getUniformLocation(pbrProg, 'uHorizon'), params.horizonH / bufs.h);
        gl.uniform3f(gl.getUniformLocation(pbrProg, 'uSunDir'), params.sun.sx, params.sun.sy, params.sun.sz);
        gl.uniform1f(gl.getUniformLocation(pbrProg, 'uSunElev'), params.sun.elev);
        gl.uniform1f(gl.getUniformLocation(pbrProg, 'uDayT'), params.sun.dayT);
        gl.uniform1f(gl.getUniformLocation(pbrProg, 'uIsConservatory'), params.isConservatory ? 1 : 0);
        gl.uniform1f(gl.getUniformLocation(pbrProg, 'uIsMine'), params.isMine ? 1 : 0);
        gl.uniform1f(gl.getUniformLocation(pbrProg, 'uMorningMist'), params.sun.isMorningMist ? 1.0 : 0.0);
        gl.uniform2f(gl.getUniformLocation(pbrProg, 'uCam'), params.camX, params.camY);

        const rippleData = new Float32Array(48);
        params.ripples.slice(0, 12).forEach((rp, idx) => {
          rippleData[idx * 4 + 0] = (rp.wx - params.camX) / bufs.w;
          rippleData[idx * 4 + 1] = (rp.wy - params.camY + params.horizonH) / bufs.h;
          rippleData[idx * 4 + 2] = rp.age;
          rippleData[idx * 4 + 3] = rp.strength;
        });
        gl.uniform4fv(gl.getUniformLocation(pbrProg, 'uRipples'), rippleData);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        // Pass 2: Separable Gaussian Bloom (Stage 12)
        const bw = Math.max(16, Math.floor(w / 2)), bh = Math.max(16, Math.floor(h / 2));
        if (params.stage >= 12) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboA);
          gl.viewport(0, 0, bw, bh);
          bindQuad(bloomProg);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, hdrTex);
          gl.uniform1i(gl.getUniformLocation(bloomProg, 'uTex'), 0);
          gl.uniform2f(gl.getUniformLocation(bloomProg, 'uDir'), 1.0 / bw, 0.0);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

          gl.bindFramebuffer(gl.FRAMEBUFFER, bloomFboB);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, bloomTexA);
          gl.uniform2f(gl.getUniformLocation(bloomProg, 'uDir'), 0.0, 1.0 / bh);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        // Pass 3: Tilt-Shift DoF, Action Motion Blur, ACES Filmic Grade, Vignette & Grain
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, w, h);
        bindQuad(finalProg);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hdrTex);
        gl.uniform1i(gl.getUniformLocation(finalProg, 'uHDR'), 0);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomTexB);
        gl.uniform1i(gl.getUniformLocation(finalProg, 'uBloom'), 1);
        gl.uniform2f(gl.getUniformLocation(finalProg, 'uRes'), w, h);
        gl.uniform2f(gl.getUniformLocation(finalProg, 'uMotion'), params.motionX, params.motionY);
        gl.uniform1f(gl.getUniformLocation(finalProg, 'uTime'), params.timeSec);
        gl.uniform1i(gl.getUniformLocation(finalProg, 'uStage'), params.stage);
        gl.uniform1i(gl.getUniformLocation(finalProg, 'uSeason'), params.seasonIndex);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  window.MM.PostGL = { createPostGL };
})();
