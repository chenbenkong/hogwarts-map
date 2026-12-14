import * as T from 'three'

// 独立天气效果：屏幕空间浓雾（复用后期 pass）+ 跟随相机的 GPU 雨幕。
// 雨滴的循环下落完全在顶点着色器完成，CPU 每帧只更新时间与相机位置。
export function createWeather(scene: T.Scene, post: T.ShaderMaterial, lowPower: boolean) {
  const count = lowPower ? 1900 : 5400
  const positions = new Float32Array(count * 6)
  const speeds = new Float32Array(count * 2)
  let seed = 20261214
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let i = 0; i < count; i++) {
    const x = (rnd() - .5) * 300, z = (rnd() - .5) * 300, y = rnd() * 240
    const len = 2.6 + rnd() * 3.6, sp = 118 + rnd() * 86, drift = .16 + rnd() * .24
    const a = i * 6
    positions[a] = x; positions[a + 1] = y; positions[a + 2] = z
    positions[a + 3] = x + drift; positions[a + 4] = y + len; positions[a + 5] = z
    speeds[i * 2] = sp; speeds[i * 2 + 1] = sp
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('aSpeed', new T.BufferAttribute(speeds, 1))
  const mat = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uTint: { value: new T.Color(0xcbdcf0) }, uOpacity: { value: 0 } },
    transparent: true, depthWrite: false, blending: T.NormalBlending,
    vertexShader: `
      attribute float aSpeed;
      uniform float uTime;
      varying float vFade;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTime * aSpeed, 240.0) - 120.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        vFade = clamp(1.0 - (-mv.z) / 380.0, 0.0, 1.0) * clamp((-mv.z) / 10.0, 0.0, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uTint;
      uniform float uOpacity;
      varying float vFade;
      void main() { gl_FragColor = vec4(uTint, uOpacity * vFade * 0.5); }`
  })
  const rain = new T.LineSegments(geo, mat)
  rain.frustumCulled = false
  rain.renderOrder = 850
  rain.visible = false
  scene.add(rain)

  let fog = false, rainOn = false
  function apply() {
    post.uniforms.storm.value = fog ? 1 : 0
    mat.uniforms.uOpacity.value = rainOn ? 1 : 0
    rain.visible = rainOn
  }
  return {
    get fog() { return fog },
    get rain() { return rainOn },
    toggleFog() { fog = !fog; apply(); return fog },
    toggleRain() { rainOn = !rainOn; apply(); return rainOn },
    update(t: number, camera: T.Camera) {
      if (!rainOn) return
      mat.uniforms.uTime.value = t
      rain.position.copy(camera.position)
    }
  }
}
export type Weather = ReturnType<typeof createWeather>
