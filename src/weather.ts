import * as T from 'three'

// 真实感天气：分层雨幕（近/远两层视差 + 风偏 + 光散射）+ 高度雾在 render.ts 后期通道。
// 雨滴循环下落全在顶点着色器完成，CPU 每帧只更新时间与相机位置。
export function createWeather(scene: T.Scene, post: T.ShaderMaterial, water: T.Material & { uniforms?: Record<string, { value: number }> }, lowPower: boolean) {
  const layers = lowPower
    ? [{ count: 1400, radius: 190, len: 3.4, sp: 150, alpha: .30 }]
    : [
        { count: 3800, radius: 340, len: 4.6, sp: 205, alpha: .13 },  // 远层：细、慢、淡
        { count: 1200, radius: 150, len: 8.6, sp: 320, alpha: .28 }   // 近层：粗、快、清晰
      ]
  const drops: T.LineSegments[] = []
  const mats: T.ShaderMaterial[] = []
  let seed = 77123
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }

  for (const L of layers) {
    const p = new Float32Array(L.count * 6)
    const spd = new Float32Array(L.count)
    const ph = new Float32Array(L.count)
    for (let i = 0; i < L.count; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * L.radius
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = rnd() * 260
      const s = L.sp * (.78 + rnd() * .44)
      const a6 = i * 6
      p[a6] = x; p[a6 + 1] = y; p[a6 + 2] = z
      p[a6 + 3] = x + L.len * .28; p[a6 + 4] = y + L.len; p[a6 + 5] = z + L.len * .06
      spd[i] = s; ph[i] = rnd()
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(p, 3))
    geo.setAttribute('aSpeed', new T.BufferAttribute(spd, 1))
    geo.setAttribute('aPhase', new T.BufferAttribute(ph, 1))
    const mat = new T.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 }, uOpacity: { value: 0 },
        uTint: { value: new T.Color(0xa9bccb) },
        uLight: { value: new T.Vector3(-.69, .058, -.73) },
        uRadius: { value: L.radius }, uAlpha: { value: L.alpha }, uDensity: { value: 1 }
      },
      transparent: true, depthWrite: false, blending: T.NormalBlending,
      vertexShader: `
        attribute float aSpeed, aPhase;
        uniform float uTime, uRadius, uDensity;
        varying float vFade, vLight;
        uniform vec3 uLight;
        void main() {
          if (aPhase > uDensity) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          vec3 p = position;
          float fall = mod(p.y - uTime * aSpeed, 260.0);
          p.y = fall - 130.0;
          // 风：越靠近地面偏移越小，带轻微湍流
          float wind = sin(uTime * 0.7 + aPhase * 31.4) * 0.35 + 1.5;
          p.x += wind * (130.0 - p.y) * 0.13;
          p.z += wind * (130.0 - p.y) * 0.05;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float d = -mv.z;
          vFade = smoothstep(uRadius * 1.25, uRadius * .25, d) * smoothstep(8.0, 30.0, d);
          vLight = 0.55 + 0.45 * max(dot(normalize(p), uLight), 0.0);
        }`,
      fragmentShader: `
        uniform vec3 uTint;
        uniform float uOpacity, uAlpha;
        varying float vFade, vLight;
        void main() {
          gl_FragColor = vec4(uTint * vLight, uOpacity * uAlpha * vFade);
        }`
    })
    const line = new T.LineSegments(geo, mat)
    line.frustumCulled = false
    line.renderOrder = 850 + layers.indexOf(L)
    line.visible = false
    scene.add(line)
    drops.push(line)
    mats.push(mat)
  }

  // 地面溅射：一圈很淡的小点，制造雨打在地面的层次感
  const splashCount = lowPower ? 0 : 900
  let splash: T.Points | undefined, splashMat: T.ShaderMaterial | undefined
  if (splashCount) {
    const p = new Float32Array(splashCount * 3)
    const ph = new Float32Array(splashCount)
    for (let i = 0; i < splashCount; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 230
      p[i*3] = Math.cos(a) * r; p[i*3+1] = 0; p[i*3+2] = Math.sin(a) * r
      ph[i] = rnd()
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(p, 3))
    geo.setAttribute('aPhase', new T.BufferAttribute(ph, 1))
    splashMat = new T.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uOpacity: { value: 0 }, uDensity: { value: 1 }, uTint: { value: new T.Color(0xcfe0ef) } },
      transparent: true, depthWrite: false,
      vertexShader: `
        attribute float aPhase;
        uniform float uTime, uDensity;
        varying float vFade;
        void main() {
          if (aPhase > uDensity) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
          vec3 p = position;
          float t = fract(uTime * 2.2 + aPhase);
          p.y = t * 4.0 - t * t * 16.0 + 1.0;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          vFade = (1.0 - t) * smoothstep(260.0, 60.0, -mv.z);
          gl_PointSize = (1.0 - t) * 4.0;
        }`,
      fragmentShader: `
        uniform vec3 uTint;
        uniform float uOpacity;
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - .5);
          if (d > .5) discard;
          gl_FragColor = vec4(uTint, uOpacity * vFade * .5 * (1.0 - d * 2.0));
        }`
    })
    splash = new T.Points(geo, splashMat)
    splash.frustumCulled = false
    splash.renderOrder = 860
    splash.visible = false
    scene.add(splash)
  }

  // 档位：0 关 / 1 弱 / 2 中 / 3 强
  let fogLevel = 0, rainLevel = 0
  const fogStrength = [0, .5, 1, 1.55]
  const rainDensity = [0, .35, .72, 1]
  const rainOpacity = [0, .55, 1, 1.35]
  function apply() {
    post.uniforms.storm.value = fogStrength[fogLevel]
    if (water.uniforms && water.uniforms.rain) water.uniforms.rain.value = rainLevel / 3
    mats.forEach(m => {
      m.uniforms.uOpacity.value = rainOpacity[rainLevel]
      m.uniforms.uDensity.value = rainDensity[rainLevel]
    })
    drops.forEach(d => d.visible = rainLevel > 0)
    if (splash) {
      splash.visible = rainLevel > 0
      if (splashMat) {
        splashMat.uniforms.uOpacity.value = rainOpacity[rainLevel]
        splashMat.uniforms.uDensity.value = rainDensity[rainLevel]
      }
    }
  }
  const cycle = (cur: number) => (cur + 1) % 4
  return {
    get fog() { return fogLevel > 0 },
    get rain() { return rainLevel > 0 },
    get fogLevel() { return fogLevel },
    get rainLevel() { return rainLevel },
    cycleFog() { fogLevel = cycle(fogLevel); apply(); return fogLevel },
    cycleRain() { rainLevel = cycle(rainLevel); apply(); return rainLevel },
    update(t: number, camera: T.Camera) {
      if (!rainLevel) return
      mats.forEach(m => m.uniforms.uTime.value = t)
      if (splashMat) splashMat.uniforms.uTime.value = t
      for (const d of drops) d.position.copy(camera.position)
      if (splash) splash.position.set(camera.position.x, 0, camera.position.z)
    }
  }
}
export type Weather = ReturnType<typeof createWeather>