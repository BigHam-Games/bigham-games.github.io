// Aegis Titan 3D - Upgraded Zero-Dependency WebGL 1.0 Hardware-Accelerated 3D Engine
// Features: Accurate Normal Matrix, ACES Filmic Tone Mapping, Procedural Micro-Texture & Rock Strata,
// Fresnel Rim Lighting, Dynamic Point Light, Shimmering Animated 3D Water, Procedural Sky Dome & Rich Primitives
(function (global) {
  'use strict';

  // ---- Compact 4x4 Column-Major Matrix Library ----
  const Mat4 = {
    create() {
      const m = new Float32Array(16);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    identity(m) {
      m.fill(0);
      m[0] = m[5] = m[10] = m[15] = 1;
      return m;
    },
    perspective(out, fovy, aspect, near, far) {
      const f = 1.0 / Math.tan(fovy / 2);
      const nf = 1 / (near - far);
      out.fill(0);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (far + near) * nf;
      out[11] = -1;
      out[14] = 2 * far * near * nf;
      return out;
    },
    lookAt(out, eye, center, up) {
      let zx = eye[0] - center[0];
      let zy = eye[1] - center[1];
      let zz = eye[2] - center[2];
      let len = Math.hypot(zx, zy, zz) || 1;
      zx /= len;
      zy /= len;
      zz /= len;

      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      len = Math.hypot(xx, xy, xz) || 1;
      xx /= len;
      xy /= len;
      xz /= len;

      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;

      out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
      out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
      out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
      out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
      out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
      out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
      out[15] = 1;
      return out;
    },
    multiply(out, a, b) {
      const r = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let row = 0; row < 4; row++) {
          r[c * 4 + row] =
            a[0 * 4 + row] * b[c * 4 + 0] +
            a[1 * 4 + row] * b[c * 4 + 1] +
            a[2 * 4 + row] * b[c * 4 + 2] +
            a[3 * 4 + row] * b[c * 4 + 3];
        }
      }
      out.set(r);
      return out;
    },
    invert(out, a) {
      const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
      const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
      const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
      const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
      const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10;
      const b02 = a00 * a13 - a03 * a10, b03 = a01 * a12 - a02 * a11;
      const b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
      const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30;
      const b08 = a20 * a33 - a23 * a30, b09 = a21 * a32 - a22 * a31;
      const b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
      let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
      if (!det) return null;
      det = 1.0 / det;
      out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
      out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
      out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
      out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
      out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
      out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
      out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
      out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
      out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
      out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
      out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
      out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
      out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
      out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
      out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
      out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
      return out;
    },
    // Writes both 4x4 model matrix AND exact 3x3 inverse-transpose normal matrix (no distorted lighting on stretched armor!)
    fromTRS(out, tx, ty, tz, rx, ry, rz, sx, sy, sz, outNorm3) {
      const cx = Math.cos(rx), sinx = Math.sin(rx);
      const cy = Math.cos(ry), siny = Math.sin(ry);
      const cz = Math.cos(rz), sinz = Math.sin(rz);
      // Y * X * Z rotation order
      const r00 = cy * cz + siny * sinx * sinz;
      const r01 = cz * siny * sinx - cy * sinz;
      const r02 = cx * siny;
      const r10 = cx * sinz;
      const r11 = cx * cz;
      const r12 = -sinx;
      const r20 = -cz * siny + cy * sinx * sinz;
      const r21 = cy * cz * sinx + siny * sinz;
      const r22 = cy * cx;

      out[0] = r00 * sx; out[1] = r10 * sx; out[2] = r20 * sx; out[3] = 0;
      out[4] = r01 * sy; out[5] = r11 * sy; out[6] = r21 * sy; out[7] = 0;
      out[8] = r02 * sz; out[9] = r12 * sz; out[10] = r22 * sz; out[11] = 0;
      out[12] = tx;      out[13] = ty;      out[14] = tz;      out[15] = 1;

      if (outNorm3) {
        const isx = Math.abs(sx) > 1e-5 ? 1 / sx : 1;
        const isy = Math.abs(sy) > 1e-5 ? 1 / sy : 1;
        const isz = Math.abs(sz) > 1e-5 ? 1 / sz : 1;
        outNorm3[0] = r00 * isx; outNorm3[1] = r10 * isx; outNorm3[2] = r20 * isx;
        outNorm3[3] = r01 * isy; outNorm3[4] = r11 * isy; outNorm3[5] = r21 * isy;
        outNorm3[6] = r02 * isz; outNorm3[7] = r12 * isz; outNorm3[8] = r22 * isz;
      }
      return out;
    },
  };

  // ---- Main Lit 3D Shader (Procedural Micro-Detail + Fresnel Rim + Dynamic Point Light + Water Ripples + ACES) ----
  const VERT_SRC = `
    attribute vec3 aPos;
    attribute vec3 aNormal;
    attribute vec3 aColor;

    uniform mat4 uViewProj;
    uniform mat4 uModel;
    uniform mat3 uNormalMat;
    uniform vec3 uColorTint;
    uniform float uUseVertColor;

    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vLocalPos;
    varying vec3 vColor;

    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vLocalPos = aPos;
      vNormal = normalize(uNormalMat * aNormal);
      vColor = mix(uColorTint, aColor * uColorTint, uUseVertColor);
      gl_Position = uViewProj * wp;
    }
  `;

  const FRAG_SRC = `
    precision mediump float;

    varying vec3 vNormal;
    varying vec3 vWorldPos;
    varying vec3 vLocalPos;
    varying vec3 vColor;

    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform vec3 uFogColor;
    uniform float uFogNear;
    uniform float uFogFar;
    uniform float uEmissive;
    uniform float uAlpha;
    uniform float uSpecPower;
    uniform float uTime;
    uniform float uMaterialMode; // 0 = metal/armor, 1 = terrain, 2 = water, 3 = soft shadow disc, 4 = matte foliage/stone
    uniform vec3 uPointLightPos;
    uniform vec3 uPointLightColor;
    uniform float uPointLightRadius;

    // Fast GPU 2D value noise + 2-octave FBM for realistic natural terrain, cliff crevices & weathered metal
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    float fbm2(vec2 p) {
      return noise2(p) * 0.65 + noise2(p * 2.13 + vec2(7.3, -4.1)) * 0.35;
    }

    vec3 acesToneMap(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      // Soft radial ground contact shadow disc mode
      if (uMaterialMode > 2.5 && uMaterialMode < 3.5) {
        float r = length(vLocalPos.xz) * 2.0;
        float a = smoothstep(1.0, 0.12, r) * uAlpha;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vColor, a);
        return;
      }

      vec3 N = normalize(vNormal);
      vec3 L = normalize(uSunDir);
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 baseCol = vColor;
      float alpha = uAlpha;
      float specStrength = 0.24;
      float specPow = uSpecPower;

      // Mode 1: Realistic 3D Terrain (multi-scale organic FBM + cliff strata crevices + wet riverbank sheen!)
      if (uMaterialMode > 0.5 && uMaterialMode < 1.5) {
        float gMacro = fbm2(vWorldPos.xz * 0.09);
        float gFine = fbm2(vWorldPos.xz * 0.55);
        float gMicro = noise2(vWorldPos.xz * 2.1);
        float slope = 1.0 - clamp(N.y, 0.0, 1.0);
        // Layered sedimentary rock strata & dark weathering cracks on steep cliffs
        float strata = sin(vWorldPos.y * 1.65 + gMacro * 4.2) * 0.5 + 0.5;
        float crack = smoothstep(0.38, 0.52, abs(gFine - 0.5) * 2.0);
        baseCol *= (0.86 + gMacro * 0.24 + (gMicro - 0.5) * 0.14);
        baseCol *= mix(1.0, (0.76 + strata * 0.34) * (0.88 + crack * 0.18), smoothstep(0.09, 0.28, slope));

        // Wet darkened shoreline & riverbed sheen near WATER_LEVEL (-3.2)
        float wet = 1.0 - smoothstep(-3.4, -2.0, vWorldPos.y);
        baseCol *= mix(1.0, 0.62, wet);

        // Micro-normal bump perturbation so hillsides & rocks catch natural dappled sunlight
        N = normalize(N + vec3((gFine - 0.5) * 0.22, 0.0, (gMicro - 0.5) * 0.20));
        float snowSpec = smoothstep(22.0, 34.0, vWorldPos.y) * 0.16;
        specStrength = max(0.04 + snowSpec, wet * 0.42);
        specPow = mix(14.0, 48.0, wet);
      }
      // Mode 2: Realistic Animated 3D River Water (layered currents, depth tint, Fresnel reflection & sun glint!)
      else if (uMaterialMode > 1.5 && uMaterialMode < 2.5) {
        vec2 uv1 = vWorldPos.xz * 0.14 + vec2(uTime * 0.48, uTime * 0.18);
        vec2 uv2 = vWorldPos.xz * 0.36 - vec2(uTime * 0.34, -uTime * 0.42);
        float w1 = fbm2(uv1);
        float w2 = noise2(uv2);
        vec3 wn = normalize(vec3((w1 - 0.5) * 0.28 + (w2 - 0.5) * 0.18, 1.0, (w2 - 0.5) * 0.28 - (w1 - 0.5) * 0.18));
        N = wn;
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 skyRefl = mix(uFogColor, vec3(0.42, 0.62, 0.80), 0.45);
        // Foam flecks along faster ripples
        float foam = smoothstep(0.76, 0.88, w1 * 0.6 + w2 * 0.4) * 0.24;
        baseCol = mix(baseCol * (0.85 + w1 * 0.24), skyRefl, clamp(fresnel * 0.78 + 0.10, 0.0, 0.88)) + vec3(foam);
        specStrength = 1.25;
        specPow = 110.0;
        alpha = clamp(uAlpha + fresnel * 0.26, 0.56, 0.94);
      }
      // Mode 4: Matte Natural Foliage / Wood / Stone (organic bark & leaf mottling, zero plastic shine!)
      else if (uMaterialMode > 3.5) {
        float leaf = fbm2(vWorldPos.xz * 0.65 + vWorldPos.y * 0.55);
        baseCol *= (0.82 + leaf * 0.36);
        specStrength = 0.05;
        specPow = 10.0;
      }
      // Mode 0: Realistic Weathered Military Armor & Brushed Metal (micro-wear + subtle panel edge grit)
      else if (uEmissive < 0.4) {
        float wear = fbm2(vWorldPos.xz * 1.15 + vWorldPos.y * 0.9) - 0.5;
        float grit = noise2(vWorldPos.xz * 3.8 - vWorldPos.y * 2.4) - 0.5;
        baseCol *= (1.0 + wear * 0.16 + grit * 0.08);
        specStrength = 0.38;
      }

      vec3 H = normalize(L + V);
      float NdotL = max(dot(N, L), 0.0);
      float backBounce = max(dot(N, normalize(vec3(-L.x, 0.22, -L.z))), 0.0) * 0.16;

      // Grounded sky-to-earth ambient occlusion approximation (undersides darker, top-facing catches sky light)
      float ao = clamp(0.68 + N.y * 0.32, 0.45, 1.0);
      vec3 skyAmb = vec3(0.42, 0.54, 0.68);
      vec3 gndAmb = vec3(0.20, 0.18, 0.15);
      vec3 hemi = mix(gndAmb, skyAmb, N.y * 0.5 + 0.5) * ao;

      // Subtle Fresnel rim highlight (stronger on metallic armor, gentle on stone/foliage)
      float rimWeight = uMaterialMode < 0.5 ? 0.28 : (uMaterialMode > 3.5 ? 0.06 : 0.10);
      float rim = pow(1.0 - max(dot(N, V), 0.0), 3.4) * rimWeight;
      vec3 rimCol = mix(vec3(0.55, 0.72, 0.90), vec3(1.0, 0.90, 0.76), max(dot(V, -L), 0.0));

      float spec = pow(max(dot(N, H), 0.0), specPow) * specStrength;
      vec3 sunCol = vec3(1.16, 1.06, 0.92);
      vec3 lit = baseCol * (hemi * 0.64 + sunCol * (NdotL * 0.94 + backBounce)) + sunCol * spec + rimCol * rim * (1.0 - uEmissive);

      // Dynamic Real-Time Point Light (Explosions, Railgun Blasts, Reactor Glow!)
      if (uPointLightRadius > 0.1) {
        vec3 toPL = uPointLightPos - vWorldPos;
        float plDist = length(toPL);
        float atten = clamp(1.0 - plDist / uPointLightRadius, 0.0, 1.0);
        atten = atten * atten;
        float plDiff = max(dot(N, normalize(toPL)), 0.18);
        lit += baseCol * uPointLightColor * (atten * plDiff * 1.4) + uPointLightColor * (atten * 0.2);
      }

      // Emissive override (reactors, plasma, lasers, optics)
      vec3 col = mix(lit, baseCol * 1.48, uEmissive);

      // Atmospheric Horizon Fog + Subtle Low-Valley Aerial Haze!
      float dist = length(uCamPos - vWorldPos);
      float fogF = clamp((dist - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
      fogF = fogF * fogF;
      float valleyHaze = clamp((1.0 - smoothstep(-6.0, 18.0, vWorldPos.y)) * smoothstep(45.0, 260.0, dist) * 0.24, 0.0, 0.28);
      fogF = clamp(fogF + valleyHaze, 0.0, 1.0);
      float sunAmt = pow(max(dot(-V, L), 0.0), 5.0);
      vec3 horizonCol = mix(uFogColor, vec3(1.0, 0.86, 0.70), sunAmt * 0.38);
      col = mix(col, horizonCol, fogF);

      // Cinematic ACES Filmic Tone Mapping
      col = acesToneMap(col * 1.06);
      gl_FragColor = vec4(col, alpha);
    }
  `;

  // ---- Procedural 3D Sky Dome Shader (Alpine Sky Gradient + Sun Disc + Halo + Drifting Clouds) ----
  const SKY_VERT_SRC = `
    attribute vec3 aPos;
    uniform mat4 uViewProj;
    uniform vec3 uCamPos;
    varying vec3 vDir;

    void main() {
      vDir = normalize(aPos);
      vec3 worldPos = uCamPos + aPos * 680.0;
      gl_Position = uViewProj * vec4(worldPos, 1.0);
    }
  `;

  const SKY_FRAG_SRC = `
    precision mediump float;
    varying vec3 vDir;
    uniform vec3 uSunDir;
    uniform vec3 uFogColor;
    uniform float uTime;

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float noise2(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
        f.y
      );
    }
    float cloudFbm(vec2 p) {
      float v = 0.0;
      v += noise2(p) * 0.55;
      v += noise2(p * 2.07 + 4.3) * 0.30;
      v += noise2(p * 4.15 - 2.1) * 0.15;
      return v;
    }

    void main() {
      vec3 d = normalize(vDir);
      vec3 L = normalize(uSunDir);
      float h = clamp(d.y, 0.0, 1.0);

      // Rich sky zenith -> mid azure -> sunlit horizon haze
      vec3 zenithCol = vec3(0.11, 0.24, 0.44);
      vec3 midCol = vec3(0.28, 0.48, 0.70);
      vec3 sky = mix(uFogColor, midCol, smoothstep(0.0, 0.28, h));
      sky = mix(sky, zenithCol, smoothstep(0.22, 0.82, h));

      // Warm solar halo & crisp sun disc
      float sunDot = max(dot(d, L), 0.0);
      sky += vec3(1.0, 0.82, 0.56) * pow(sunDot, 10.0) * 0.45;
      sky += vec3(1.0, 0.96, 0.85) * smoothstep(0.9965, 0.9992, sunDot) * 1.4;

      // High-altitude drifting sunlit clouds
      if (d.y > 0.03) {
        vec2 cuv = (d.xz / (d.y + 0.22)) * 1.65 + vec2(uTime * 0.014, uTime * 0.006);
        float c = cloudFbm(cuv);
        float mask = smoothstep(0.50, 0.78, c) * smoothstep(0.03, 0.20, d.y) * (1.0 - smoothstep(0.65, 0.95, d.y) * 0.35);
        vec3 cloudCol = mix(vec3(0.76, 0.82, 0.90), vec3(1.0, 0.95, 0.88), pow(sunDot, 2.0) * 0.65 + 0.25);
        sky = mix(sky, cloudCol, mask * 0.68);
      }

      // Ground hemisphere blends smoothly into horizon fog
      if (d.y < 0.0) {
        sky = mix(uFogColor, uFogColor * 0.75, clamp(-d.y * 3.0, 0.0, 1.0));
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  // ---- High-Detail 3D Primitive Mesh Builders ----
  function makeBoxData() {
    const p = [], n = [];
    const face = (nx, ny, nz, verts) => {
      const idx = [0, 1, 2, 0, 2, 3];
      for (const i of idx) {
        p.push(verts[i][0], verts[i][1], verts[i][2]);
        n.push(nx, ny, nz);
      }
    };
    const s = 0.5;
    face(0, 0, 1, [[-s, -s, s], [s, -s, s], [s, s, s], [-s, s, s]]);
    face(0, 0, -1, [[s, -s, -s], [-s, -s, -s], [-s, s, -s], [s, s, -s]]);
    face(0, 1, 0, [[-s, s, s], [s, s, s], [s, s, -s], [-s, s, -s]]);
    face(0, -1, 0, [[-s, -s, -s], [s, -s, -s], [s, -s, s], [-s, -s, s]]);
    face(1, 0, 0, [[s, -s, s], [s, -s, -s], [s, s, -s], [s, s, s]]);
    face(-1, 0, 0, [[-s, -s, -s], [-s, -s, s], [-s, s, s], [-s, s, -s]]);
    return { positions: new Float32Array(p), normals: new Float32Array(n) };
  }

  // Sloped military armor wedge (front +Z slopes down smoothly from top-back to bottom-front!)
  function makeWedgeData() {
    const p = [], n = [];
    const addTri = (a, b, c) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      p.push(...a, ...b, ...c);
      n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    };
    const addQuad = (a, b, c, d) => { addTri(a, b, c); addTri(a, c, d); };
    const s = 0.5;
    const flb = [-s, -s, s], frb = [s, -s, s];
    const blb = [-s, -s, -s], brb = [s, -s, -s];
    const blt = [-s, s, -s], brt = [s, s, -s];
    const flt = [-s, -0.05, s], frt = [s, -0.05, s]; // thick sloped front armor nose!
    // Sloped top glacis
    addQuad(flt, frt, brt, blt);
    // Front nose lip
    addQuad(flb, frb, frt, flt);
    // Back face
    addQuad(brb, blb, blt, brt);
    // Bottom face
    addQuad(blb, brb, frb, flb);
    // Right (+X)
    addQuad(frb, brb, brt, frt);
    // Left (-X)
    addQuad(blb, flb, flt, blt);
    return { positions: new Float32Array(p), normals: new Float32Array(n) };
  }

  function makeCylinderData(segs = 16, topR = 0.5, botR = 0.5) {
    const p = [], n = [];
    const h = 0.5;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const slopeY = botR - topR;
      const nLen = Math.hypot(1, slopeY) || 1;
      const ny = slopeY / nLen;
      const nr = 1 / nLen;

      // Outer side quad (CCW outward facing!)
      p.push(c1 * botR, -h, s1 * botR, c0 * botR, -h, s0 * botR, c0 * topR, h, s0 * topR);
      n.push(c1 * nr, ny, s1 * nr, c0 * nr, ny, s0 * nr, c0 * nr, ny, s0 * nr);
      p.push(c1 * botR, -h, s1 * botR, c0 * topR, h, s0 * topR, c1 * topR, h, s1 * topR);
      n.push(c1 * nr, ny, s1 * nr, c0 * nr, ny, s0 * nr, c1 * nr, ny, s1 * nr);

      if (topR > 0.001) {
        p.push(0, h, 0, c1 * topR, h, s1 * topR, c0 * topR, h, s0 * topR);
        n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      }
      if (botR > 0.001) {
        p.push(0, -h, 0, c0 * botR, -h, s0 * botR, c1 * botR, -h, s1 * botR);
        n.push(0, -1, 0, 0, -1, 0, 0, -1, 0);
      }
    }
    return { positions: new Float32Array(p), normals: new Float32Array(n) };
  }

  // Smooth UV Sphere (great for helmets, mech joints, optics, glowing cores, explosion fireballs!)
  function makeSphereData(latSegs = 10, lonSegs = 14) {
    const p = [], n = [], idx = [];
    for (let y = 0; y <= latSegs; y++) {
      const phi = (y / latSegs) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let x = 0; x <= lonSegs; x++) {
        const theta = (x / lonSegs) * Math.PI * 2;
        const nx = Math.cos(theta) * sp;
        const ny = cp;
        const nz = Math.sin(theta) * sp;
        p.push(nx * 0.5, ny * 0.5, nz * 0.5);
        n.push(nx, ny, nz);
      }
    }
    const row = lonSegs + 1;
    for (let y = 0; y < latSegs; y++) {
      for (let x = 0; x < lonSegs; x++) {
        const a = y * row + x;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    return { positions: new Float32Array(p), normals: new Float32Array(n), indices: new Uint16Array(idx) };
  }

  // Hollow 3D Ring / Torus-Band (great for drone rotor shrouds, targeting rings, shockwaves, reactor rings!)
  function makeRingData(segs = 20, outerR = 0.5, innerR = 0.38, height = 0.14) {
    const p = [], n = [];
    const h = height * 0.5;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Outer side (CCW outward!)
      p.push(c1 * outerR, -h, s1 * outerR, c0 * outerR, -h, s0 * outerR, c0 * outerR, h, s0 * outerR);
      n.push(c1, 0, s1, c0, 0, s0, c0, 0, s0);
      p.push(c1 * outerR, -h, s1 * outerR, c0 * outerR, h, s0 * outerR, c1 * outerR, h, s1 * outerR);
      n.push(c1, 0, s1, c0, 0, s0, c1, 0, s1);
      // Inner side (CCW facing hole center!)
      p.push(c0 * innerR, -h, s0 * innerR, c1 * innerR, -h, s1 * innerR, c1 * innerR, h, s1 * innerR);
      n.push(-c0, 0, -s0, -c1, 0, -s1, -c1, 0, -s1);
      p.push(c0 * innerR, -h, s0 * innerR, c1 * innerR, h, s1 * innerR, c0 * innerR, h, s0 * innerR);
      n.push(-c0, 0, -s0, -c1, 0, -s1, -c0, 0, -s0);
      // Top cap (CCW facing +Y!)
      p.push(c1 * innerR, h, s1 * innerR, c1 * outerR, h, s1 * outerR, c0 * outerR, h, s0 * outerR);
      n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      p.push(c1 * innerR, h, s1 * innerR, c0 * outerR, h, s0 * outerR, c0 * innerR, h, s0 * innerR);
      n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      // Bottom cap (CCW facing -Y!)
      p.push(c0 * innerR, -h, s0 * innerR, c0 * outerR, -h, s0 * outerR, c1 * outerR, -h, s1 * outerR);
      n.push(0, -1, 0, 0, -1, 0, 0, -1, 0);
      p.push(c0 * innerR, -h, s0 * innerR, c1 * outerR, -h, s1 * outerR, c1 * innerR, -h, s1 * innerR);
      n.push(0, -1, 0, 0, -1, 0, 0, -1, 0);
    }
    return { positions: new Float32Array(p), normals: new Float32Array(n) };
  }

  // Flat Quad for soft radial Contact Shadows underneath every unit, mech, tree & structure
  function makeShadowQuadData() {
    const s = 0.5;
    return {
      positions: new Float32Array([
        -s, 0, -s,  -s, 0, s,   s, 0, -s,
         s, 0, -s,  -s, 0, s,   s, 0,  s,
      ]),
      normals: new Float32Array([
        0, 1, 0,  0, 1, 0,  0, 1, 0,
        0, 1, 0,  0, 1, 0,  0, 1, 0,
      ]),
    };
  }

  function makeOctahedronData() {
    const p = [], n = [];
    const verts = [
      [0, 0.5, 0], [0.5, 0, 0], [0, 0, 0.5],
      [-0.5, 0, 0], [0, 0, -0.5], [0, -0.5, 0],
    ];
    const tris = [
      [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
      [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1],
    ];
    for (const [i0, i1, i2] of tris) {
      const a = verts[i0], b = verts[i1], c = verts[i2];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      p.push(...a, ...b, ...c);
      n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    }
    return { positions: new Float32Array(p), normals: new Float32Array(n) };
  }

  // Inward-facing Sky Dome sphere
  function makeSkyDomeData() {
    const lat = 12, lon = 20;
    const p = [], idx = [];
    for (let y = 0; y <= lat; y++) {
      const phi = (y / lat) * Math.PI;
      const sp = Math.sin(phi), cp = Math.cos(phi);
      for (let x = 0; x <= lon; x++) {
        const theta = (x / lon) * Math.PI * 2;
        p.push(Math.cos(theta) * sp, cp, Math.sin(theta) * sp);
      }
    }
    const row = lon + 1;
    for (let y = 0; y < lat; y++) {
      for (let x = 0; x < lon; x++) {
        const a = y * row + x, b = a + 1, c = a + row, d = c + 1;
        // Reversed winding so inside of sphere is visible!
        idx.push(a, c, b, b, c, d);
      }
    }
    return { positions: new Float32Array(p), indices: new Uint16Array(idx) };
  }

  class Engine3D {
    constructor(canvas) {
      this.canvas = canvas;
      const gl =
        canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'default' }) ||
        canvas.getContext('experimental-webgl');
      if (!gl) {
        throw new Error('WebGL is not available in this browser.');
      }
      this.gl = gl;

      // Main 3D lit shader program
      this.program = this.compileProgram(VERT_SRC, FRAG_SRC);
      this.loc = {
        aPos: gl.getAttribLocation(this.program, 'aPos'),
        aNormal: gl.getAttribLocation(this.program, 'aNormal'),
        aColor: gl.getAttribLocation(this.program, 'aColor'),
        uViewProj: gl.getUniformLocation(this.program, 'uViewProj'),
        uModel: gl.getUniformLocation(this.program, 'uModel'),
        uNormalMat: gl.getUniformLocation(this.program, 'uNormalMat'),
        uColorTint: gl.getUniformLocation(this.program, 'uColorTint'),
        uUseVertColor: gl.getUniformLocation(this.program, 'uUseVertColor'),
        uSunDir: gl.getUniformLocation(this.program, 'uSunDir'),
        uCamPos: gl.getUniformLocation(this.program, 'uCamPos'),
        uFogColor: gl.getUniformLocation(this.program, 'uFogColor'),
        uFogNear: gl.getUniformLocation(this.program, 'uFogNear'),
        uFogFar: gl.getUniformLocation(this.program, 'uFogFar'),
        uEmissive: gl.getUniformLocation(this.program, 'uEmissive'),
        uAlpha: gl.getUniformLocation(this.program, 'uAlpha'),
        uSpecPower: gl.getUniformLocation(this.program, 'uSpecPower'),
        uTime: gl.getUniformLocation(this.program, 'uTime'),
        uMaterialMode: gl.getUniformLocation(this.program, 'uMaterialMode'),
        uPointLightPos: gl.getUniformLocation(this.program, 'uPointLightPos'),
        uPointLightColor: gl.getUniformLocation(this.program, 'uPointLightColor'),
        uPointLightRadius: gl.getUniformLocation(this.program, 'uPointLightRadius'),
      };

      // Procedural Sky Dome shader program
      this.skyProgram = this.compileProgram(SKY_VERT_SRC, SKY_FRAG_SRC);
      this.skyLoc = {
        aPos: gl.getAttribLocation(this.skyProgram, 'aPos'),
        uViewProj: gl.getUniformLocation(this.skyProgram, 'uViewProj'),
        uCamPos: gl.getUniformLocation(this.skyProgram, 'uCamPos'),
        uSunDir: gl.getUniformLocation(this.skyProgram, 'uSunDir'),
        uFogColor: gl.getUniformLocation(this.skyProgram, 'uFogColor'),
        uTime: gl.getUniformLocation(this.skyProgram, 'uTime'),
      };
      this.skyMesh = this.uploadSkyDome(makeSkyDomeData());

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      // Richer 3D Primitive Library
      this.meshes = {
        box: this.uploadMesh(makeBoxData()),
        wedge: this.uploadMesh(makeWedgeData()),
        cyl: this.uploadMesh(makeCylinderData(16, 0.5, 0.5)),
        cone: this.uploadMesh(makeCylinderData(14, 0.0, 0.5)),
        sphere: this.uploadMesh(makeSphereData(10, 14)),
        ring: this.uploadMesh(makeRingData(20, 0.5, 0.37, 0.14)),
        oct: this.uploadMesh(makeOctahedronData()),
        disc: this.uploadMesh(makeShadowQuadData()),
      };

      this.proj = Mat4.create();
      this.view = Mat4.create();
      this.viewProj = Mat4.create();
      this.invViewProj = Mat4.create();
      this.modelMat = Mat4.create();
      this.normMat3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
      this.identityNorm3 = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

      this.camPos = [0, 50, 80];
      this.fogColor = [0.64, 0.76, 0.86];
      this.sunDir = [-0.58, 0.62, -0.52];
      this.pointLight = { pos: [0, 0, 0], color: [1, 0.6, 0.2], radius: 0 };
      this.boundMesh = null;
      this.time = 0;
    }

    compileShader(type, src) {
      const gl = this.gl;
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        throw new Error(gl.getShaderInfoLog(sh) || 'Shader compile failed');
      }
      return sh;
    }

    compileProgram(vs, fs) {
      const gl = this.gl;
      const prog = gl.createProgram();
      gl.attachShader(prog, this.compileShader(gl.VERTEX_SHADER, vs));
      gl.attachShader(prog, this.compileShader(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
      }
      return prog;
    }

    uploadSkyDome({ positions, indices }) {
      const gl = this.gl;
      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
      const idxBuf = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      return { posBuf, idxBuf, idxCount: indices.length };
    }

    uploadMesh({ positions, normals, colors, indices }) {
      const gl = this.gl;
      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

      const normBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, normals, gl.STATIC_DRAW);

      let colBuf = null;
      if (colors) {
        colBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
        gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);
      }

      let idxBuf = null;
      let idxCount = 0;
      if (indices) {
        idxBuf = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
        idxCount = indices.length;
      }

      return {
        posBuf,
        normBuf,
        colBuf,
        idxBuf,
        idxCount,
        vertCount: positions.length / 3,
      };
    }

    bindMesh(mesh) {
      if (this.boundMesh === mesh) return;
      this.boundMesh = mesh;
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
      gl.enableVertexAttribArray(this.loc.aPos);
      gl.vertexAttribPointer(this.loc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normBuf);
      gl.enableVertexAttribArray(this.loc.aNormal);
      gl.vertexAttribPointer(this.loc.aNormal, 3, gl.FLOAT, false, 0, 0);

      if (mesh.colBuf) {
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.colBuf);
        gl.enableVertexAttribArray(this.loc.aColor);
        gl.vertexAttribPointer(this.loc.aColor, 3, gl.FLOAT, false, 0, 0);
        gl.uniform1f(this.loc.uUseVertColor, 1.0);
      } else {
        gl.disableVertexAttribArray(this.loc.aColor);
        gl.vertexAttrib3f(this.loc.aColor, 1, 1, 1);
        gl.uniform1f(this.loc.uUseVertColor, 0.0);
      }

      if (mesh.idxBuf) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
      }
    }

    setPointLight(x, y, z, color, radius) {
      this.pointLight.pos[0] = x;
      this.pointLight.pos[1] = y;
      this.pointLight.pos[2] = z;
      this.pointLight.color = color;
      this.pointLight.radius = radius;
    }

    beginFrame(eye, target, fovDeg = 50, elapsed = 0) {
      const gl = this.gl;
      this.time = elapsed;
      const w = this.canvas.width;
      const h = this.canvas.height;
      gl.viewport(0, 0, w, h);
      gl.clearColor(this.fogColor[0], this.fogColor[1], this.fogColor[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      this.camPos = eye;
      Mat4.perspective(this.proj, (fovDeg * Math.PI) / 180, w / Math.max(1, h), 1.0, 1050.0);
      Mat4.lookAt(this.view, eye, target, [0, 1, 0]);
      Mat4.multiply(this.viewProj, this.proj, this.view);
      Mat4.invert(this.invViewProj, this.viewProj);

      // 1. Render Procedural 3D Sky Dome with Sun Disc, Halo & Drifting Clouds!
      gl.depthMask(false);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(this.skyProgram);
      gl.uniformMatrix4fv(this.skyLoc.uViewProj, false, this.viewProj);
      gl.uniform3fv(this.skyLoc.uCamPos, eye);
      gl.uniform3fv(this.skyLoc.uSunDir, this.sunDir);
      gl.uniform3fv(this.skyLoc.uFogColor, this.fogColor);
      gl.uniform1f(this.skyLoc.uTime, elapsed);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.skyMesh.posBuf);
      gl.enableVertexAttribArray(this.skyLoc.aPos);
      gl.vertexAttribPointer(this.skyLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.skyMesh.idxBuf);
      gl.drawElements(gl.TRIANGLES, this.skyMesh.idxCount, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);

      // 2. Bind Main Lit 3D Program
      gl.useProgram(this.program);
      gl.uniformMatrix4fv(this.loc.uViewProj, false, this.viewProj);
      gl.uniform3fv(this.loc.uSunDir, this.sunDir);
      gl.uniform3fv(this.loc.uCamPos, eye);
      gl.uniform3fv(this.loc.uFogColor, this.fogColor);
      gl.uniform1f(this.loc.uFogNear, 155.0);
      gl.uniform1f(this.loc.uFogFar, 540.0);
      gl.uniform1f(this.loc.uTime, elapsed);
      gl.uniform3fv(this.loc.uPointLightPos, this.pointLight.pos);
      gl.uniform3fv(this.loc.uPointLightColor, this.pointLight.color);
      gl.uniform1f(this.loc.uPointLightRadius, this.pointLight.radius);
      this.boundMesh = null;
    }

    drawMesh(mesh, modelMat, color = [1, 1, 1], emissive = 0.0, alpha = 1.0, specPower = 28.0, materialMode = 0.0, normMat3 = null) {
      const gl = this.gl;
      this.bindMesh(mesh);
      gl.uniformMatrix4fv(this.loc.uModel, false, modelMat);
      gl.uniformMatrix3fv(this.loc.uNormalMat, false, normMat3 || this.identityNorm3);
      gl.uniform3fv(this.loc.uColorTint, color);
      gl.uniform1f(this.loc.uEmissive, emissive);
      gl.uniform1f(this.loc.uAlpha, alpha);
      gl.uniform1f(this.loc.uSpecPower, specPower);
      gl.uniform1f(this.loc.uMaterialMode, materialMode);
      if (mesh.idxBuf) {
        gl.drawElements(gl.TRIANGLES, mesh.idxCount, gl.UNSIGNED_SHORT, 0);
      } else {
        gl.drawArrays(gl.TRIANGLES, 0, mesh.vertCount);
      }
    }

    // Convenience helper to draw any primitive (materialMode 0.0 = metallic armor, 4.0 = matte foliage/wood/stone)
    drawPart(kind, tx, ty, tz, rx, ry, rz, sx, sy, sz, color, emissive = 0.0, alpha = 1.0, specPower = 32.0, materialMode = 0.0) {
      Mat4.fromTRS(this.modelMat, tx, ty, tz, rx, ry, rz, sx, sy, sz, this.normMat3);
      this.drawMesh(this.meshes[kind], this.modelMat, color, emissive, alpha, specPower, materialMode, this.normMat3);
    }

    // Soft grounded radial contact shadow disc directly on terrain!
    drawShadow(x, y, z, radius, alpha = 0.42) {
      const gl = this.gl;
      gl.depthMask(false);
      Mat4.fromTRS(this.modelMat, x, y + 0.24, z, 0, 0, 0, radius * 2.2, 1, radius * 2.2, this.normMat3);
      this.drawMesh(this.meshes.disc, this.modelMat, [0.03, 0.05, 0.08], 0.0, alpha, 1.0, 3.0, this.identityNorm3);
      gl.depthMask(true);
    }

    // Draw a glowing 3D beam segment between two 3D points
    drawBeam(x1, y1, z1, x2, y2, z2, thickness, color) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dy, dz);
      if (len < 0.01) return;
      const mx = (x1 + x2) * 0.5;
      const my = (y1 + y2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const yaw = Math.atan2(dx, dz);
      const horiz = Math.hypot(dx, dz);
      const pitch = -Math.atan2(dy, horiz);
      this.drawPart('box', mx, my, mz, pitch, yaw, 0, thickness, thickness, len, color, 1.0, 0.94);
    }

    screenToRay(clientX, clientY, rect) {
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = 1 - ((clientY - rect.top) / rect.height) * 2;
      const unproject = (nz) => {
        const m = this.invViewProj;
        const x = m[0] * nx + m[4] * ny + m[8] * nz + m[12];
        const y = m[1] * nx + m[5] * ny + m[9] * nz + m[13];
        const z = m[2] * nx + m[6] * ny + m[10] * nz + m[14];
        const w = m[3] * nx + m[7] * ny + m[11] * nz + m[15] || 1;
        return [x / w, y / w, z / w];
      };
      const nearPt = unproject(-1);
      const farPt = unproject(1);
      let dx = farPt[0] - nearPt[0];
      let dy = farPt[1] - nearPt[1];
      let dz = farPt[2] - nearPt[2];
      const len = Math.hypot(dx, dy, dz) || 1;
      return {
        ox: nearPt[0],
        oy: nearPt[1],
        oz: nearPt[2],
        dx: dx / len,
        dy: dy / len,
        dz: dz / len,
      };
    }
  }

  global.Titan3DEngine = { Mat4, Engine3D };
})(window);
