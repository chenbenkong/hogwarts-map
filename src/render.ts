import * as T from 'three'
import { Water } from 'three/addons/objects/Water.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import { materials, type Materials } from './materials'
import { castle } from './castle'
import { landscape } from './land'
import { random } from './geometry'
import { createWeather } from './weather'

export type Phase = 'day'|'dusk'|'night'
const lighting = {
  day:   {sky:0xc5deff, earth:0xdbcab1, ambient:2.03, sun:0xfff0d2, power:3.74, haze:0xb2c9dd, lit:0x567092, lamp:0xffdd9e, skyTint:[.83,1.24,1.8], glow:.04, mist:.17},
  dusk:  {sky:0xadd1ff, earth:0xafa1ad, ambient:1.26, sun:0xffc084, power:5.4, haze:0x8b9ab3, lit:0xffd994, lamp:0xffb24b, skyTint:[1.78,1.18,.99], glow:.52, mist:.26},
  night: {sky:0x9db7ed, earth:0x737b99, ambient:.47, sun:0x83bfff, power:1.34, haze:0x394e74, lit:0xffce79, lamp:0xffae43, skyTint:[.032,.061,.145], glow:.89, mist:.32}
}

const vertex=`
varying vec2 vUv;
void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }
`

function skyDome(tex:T.Texture) {
  const material=new T.ShaderMaterial({
    uniforms:{panorama:{value:tex},tint:{value:new T.Vector3()},night:{value:0},day:{value:0}},
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 v;
      void main(){
        v=position;
        vec4 c=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=c.xyww;
      }`,
    fragmentShader:`
      varying vec3 v;
      uniform vec3 tint;
      uniform sampler2D panorama;
      uniform float night, day;
      float rnd(vec2 p){return fract(sin(dot(p,vec2(12.98,78.233)))*43758.5453);}
      void main(){
        vec3 d=normalize(v);
        float u=atan(d.z,d.x)*0.159154943+.957;
        float a=asin(clamp(d.y,-1.,1.))*.318309886;
        vec2 uv=vec2(u,.502+max(0.,a)*1.6);
        vec3 col=texture2D(panorama,uv).rgb;
        col=mix(col,vec3(.33,.51,.73)*(.65+.5*col.b),day*.68)*tint;
        col*=1.-.65*smoothstep(.0,.32,a);
        if(night>.0) {
          vec2 p=vec2(u,a)*vec2(1080.,520.);
          float size=rnd(floor(p));
          float star=(1.-smoothstep(.0,.135,length(fract(p)-.46)))*step(.89,size);
          float m=length(d-normalize(vec3(-.647,.107,-.762)));
          col+=night*(star*1.4*min(1.,a*25.)+(1.-smoothstep(.017,.018,m))*vec3(1.8,2.,2.4)+vec3(.1,.14,.21)*exp(-m*23.));
        }
        gl_FragColor=vec4(col,1.);
      }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(10,28,16),material)
  dome.frustumCulled=false
  dome.renderOrder=900
  return dome
}

function lake() {
  const rand=random(45),data=new Uint8Array(256*256*4)
  for(let i=0;i<data.length;i+=4){
    data[i]=255*rand();data[i+1]=255*rand();data[i+2]=255;data[i+3]=255
  }
  const tex=new T.DataTexture(data,256,256)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  const water=new Water(new T.PlaneGeometry(6800,6800),{textureWidth:1024,textureHeight:640,waterNormals:tex,fog:true})
  water.rotation.x=-Math.PI/2
  const mat=water.material
  mat.uniforms.deep={value:new T.Color(0x203949)}
  mat.uniforms.rain={value:0}
  mat.fragmentShader=`uniform vec3 deep;
    uniform sampler2D mirrorSampler,normalSampler;
    uniform float time, rain;
    varying vec4 mirrorCoord, worldPosition;
    #include <common>
    #include <fog_pars_fragment>
    void main() {
      vec3 view=normalize(cameraPosition-worldPosition.xyz);
      vec2 st=worldPosition.xz;
      vec2 wave=texture2D(normalSampler,st*.008+time*.0017).rg-.5;
      wave+=texture2D(normalSampler,st*.0026-time*.0014).rg-.5;
      wave+=texture2D(normalSampler,st*.022+time*.0031).rg*.58-.29;
      if(rain>0.0){
        vec2 gv=st*.045, id=floor(gv), f=fract(gv)-.5;
        float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
        float ph=fract(time*1.7+h), r=length(f);
        float ring=sin((r-ph*.55)*46.)*exp(-r*7.)*(1.-ph);
        wave+=normalize(f+1e-4)*ring*.075*rain;
      }
      vec2 q=mirrorCoord.xy/mirrorCoord.w;
      q+=wave*vec2(.007,.028)*(.9+.5*abs(view.y));
      vec3 refl=texture2D(mirrorSampler,q).rgb;
      float f=.19+.68*pow(1.-abs(view.y),2.);
      f*=1.-.42*rain;
      refl=mix(refl,deep*1.35,rain*.38);
      gl_FragColor=vec4(mix(deep*(.93+.46*wave.y),refl*vec3(.78,.88,.98),f),1.);
      #include <fog_fragment>
    }`
  const renderMirror=water.onBeforeRender
  let last=''
  water.onBeforeRender=function(...args){
    const cam=args[2]
    const key=cam.matrixWorld.elements.join()+cam.projectionMatrix.elements.join()+mat.uniforms.deep.value.getHexString()
    if(key===last)return
    last=key
    renderMirror.apply(this,args)
  }
  return water
}

// One depth pass for small scale contact shadows, aerial perspective and photographic bloom.
const grade=`
uniform sampler2D frame, depths, halo;
uniform mat4 invView, invProj;
uniform vec2 pixel;
uniform float mist, glow, focusDepth, sunset, storm, time;
uniform vec3 air;
varying vec2 vUv;
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n3(p);p=p*2.07+11.3;a*=.5;}return v;}
vec3 viewPoint(vec2 uv) {
  vec4 p=invProj*vec4(uv*2.-1.,texture2D(depths,uv).x*2.-1.,1.);
  return p.xyz/p.w;
}
float ao(vec3 p) {
  vec3 x=viewPoint(vUv+vec2(pixel.x,0.))-p, x2=p-viewPoint(vUv-vec2(pixel.x,0.));
  vec3 y=viewPoint(vUv+vec2(0.,pixel.y))-p, y2=p-viewPoint(vUv-vec2(0.,pixel.y));
  vec3 n=normalize(cross(abs(x.z)<abs(x2.z)?x:x2,abs(y.z)<abs(y2.z)?y:y2));
  float r=clamp(10700./(-p.z),4.,46.);
  float sum=0.;
  vec2 d=vec2(.707,.707);
  for(int i=1;i<=12;i++){
    d=mat2(-.737,.676,-.676,-.737)*d;
    vec3 delta=viewPoint(vUv+pixel*d*(1.+float(i)*r/12.))-p;
    float l=max(.01,length(delta));
    sum+=max(dot(delta,n)/l-.14,.0)/(1.+l*.25);
  }
  return max(.37,1.-sum*.196);
}
void main() {
  vec3 p=viewPoint(vUv);
  vec3 world=(invView*vec4(p,1.)).xyz;
  vec3 col=texture2D(frame,vUv).rgb;
  if(-p.z<3200.) {
    if(-p.z<820.) col*=ao(p);
    float valley=1.-smoothstep(5.,150.,world.y);
    float dist=-p.z-max(0.,focusDepth-572.);
    float fog=1.-exp(-max(dist-135.,0.)*(.00012+.00019*valley)*mist*2.25);
    fog+=smoothstep(515.,1120.,dist)*.31;
    fog*=1.-smoothstep(245.,840.,invView[3].y)*.94;
    col=mix(col,air,clamp(fog,.0,.82));
  }
  if(storm>.0){
    float dist=max(-p.z,0.);
    float n=fbm3(vec3(world.xz*.0022+vec2(time*.011,-time*.007),time*.016));
    float ground=exp(-max(world.y-6.,0.)*.0038);
    float dens=storm*(.22+.78*n)*(.42+.58*ground);
    float nf=1.-exp(-max(dist-45.,0.)*dens*.0026);
    float ff=smoothstep(1400.,4200.,dist)*storm*.58;
    float f=mix(nf,max(nf,ff),smoothstep(1200.,3000.,dist));
    vec3 sdir=normalize(vec3(-.69,.058,-.73));
    float sd=max(dot(normalize(mat3(invView)*p),sdir),0.);
    vec3 fc=mix(air*.8,air*1.25+vec3(.2,.14,.07)*sd,pow(sd,1.6)*.7);
    fc*=.88+.24*n;
    col=mix(col,fc,clamp(f,.0,.97));
  }
  vec3 dir=normalize(mat3(invView)*p);
  float light=length(dir-normalize(vec3(-.69,.058,-.73)));
  float back=smoothstep(focusDepth*.91,focusDepth+750.,-p.z);
  col+=sunset*vec3(1.,.53,.21)*back*(.25*exp(-light*4.5)+.74*exp(-light*15.));
  col+=texture2D(halo,vUv).rgb*glow;
  // Soft shoulder and restrained colour split between warm lights and blue shadows.
  col*=1.12;
  col=col*(1.+.34*col)/(1.+col);
  col=pow(max(col,vec3(.0)),vec3(1.12,1.075,1.025));
  vec2 t=(vUv-.5)*1.47;
  col*=1.04-.43*dot(t,t);
  col+=vec3(.002,.0035,.0055);
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/168.;
}`

export async function createRenderer(host:HTMLElement) {
  const renderer=new T.WebGLRenderer({alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(34,1,.85,4600)
  const mats=await materials()
  const sky=skyDome(mats.sky),water=lake()
  const locations=castle(mats.palette)
  const terrain=landscape(mats)
  scene.add(terrain,locations,sky,water)
  scene.fog=new T.Fog(0xa8b5c7,740,2650)
  const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight()
  sun.castShadow=true
  sun.target.position.set(-43,74,-24)
  sun.position.set(-193,290,375)
  const gl=renderer.getContext()
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!info&&/SwiftShader|llvmpipe|Microsoft Basic Render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const mobile=software||matchMedia('(max-width: 760px)').matches
  const res=software?1024:mobile?2048:4096
  sun.shadow.mapSize.set(res,res)
  Object.assign(sun.shadow.camera,{near:1,far:1100,left:-345,right:345,bottom:-286,top:286})
  sun.shadow.normalBias=.135
  sun.shadow.bias=-.00013
  sun.shadow.radius=1.64
  scene.add(hemi,sun,sun.target)
  renderer.shadowMap.needsUpdate=true

  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const rt=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    samples:mobile?0:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
  })
  const lights=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const blurred=lights.clone()
  const blur=new FullScreenQuad(new T.ShaderMaterial({
    uniforms:{image:{value:rt.texture},delta:{value:new T.Vector2()},extract:{value:1}},
    vertexShader:vertex,fragmentShader:`
    varying vec2 vUv;
    uniform sampler2D image;
    uniform float extract;
    uniform vec2 delta;
    void main(){
      vec3 sum=vec3(0.);
      for(int i=-6;i<=6;i++) {
        float t=float(i);
        vec3 s=texture2D(image,vUv+t*delta).rgb;
        if(extract>.5)s=smoothstep(.34,1.5,s.r)*s*.82;
        sum+=s*exp(-t*t*.098);
      }
      gl_FragColor=vec4(sum*.179,1.);
    }`
  }))
  const post=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:grade,
    uniforms:{frame:{value:rt.texture},depths:{value:rt.depthTexture},halo:{value:blurred.texture},
      invProj:{value:camera.projectionMatrixInverse},invView:{value:camera.matrixWorld},
      pixel:{value:new T.Vector2()},mist:{value:.2},glow:{value:.4},focusDepth:{value:575},sunset:{value:1},air:{value:new T.Color()},storm:{value:0},time:{value:0}}
  })
  const quad=new FullScreenQuad(post)
  const tint=(palette:Materials['palette'],mode:Phase)=>{
    const preset=lighting[mode]
    hemi.color.setHex(preset.sky);hemi.groundColor.setHex(preset.earth);hemi.intensity=preset.ambient
    sun.color.setHex(preset.sun);sun.intensity=preset.power
    sky.material.uniforms.tint.value.fromArray(preset.skyTint)
    sky.material.uniforms.night.value=Number(mode==='night')
    sky.material.uniforms.day.value=Number(mode==='day')
    ;(scene.fog as T.Fog).color.setHex(preset.haze)
    post.uniforms.air.value.setHex(preset.haze)
    post.uniforms.sunset.value=Number(mode==='dusk')
    post.uniforms.mist.value=preset.mist
    post.uniforms.glow.value=preset.glow
    ;(palette.windows as T.MeshBasicMaterial).color.setHex(preset.lit).multiplyScalar(mode==='day'?.52:2.76)
    ;(palette.lamp as T.MeshBasicMaterial).color.setHex(preset.lamp).multiplyScalar(mode==='day'?1:5)
    water.material.uniforms.deep.value.setHex(mode==='night'?0x0d1b2b:mode==='dusk'?0x20384a:0x315767)
  }
  tint(mats.palette,'dusk')
  const weather=createWeather(scene,post,water as any,mobile)
  host.prepend(renderer.domElement)
  function resize(w:number,h:number) {
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const scale=Math.min(devicePixelRatio,1.8,Math.sqrt((software?950000:2450000)/(w*h)))
    renderer.setPixelRatio(scale)
    renderer.setSize(w,h,false)
    const {width,height}=renderer.domElement
    rt.setSize(width,height)
    post.uniforms.pixel.value.set(1/width,1/height)
    lights.setSize(Math.ceil(width/3),Math.ceil(height/3))
    blurred.setSize(lights.width,lights.height)
  }
  function draw(t:number,distance:number){
    post.uniforms.focusDepth.value=distance
    post.uniforms.time.value=t
    weather.update(t,camera)
    water.material.uniforms.time.value=t
    const fog=scene.fog as T.Fog
    fog.near=Math.max(675,camera.position.y+100,distance+115)
    fog.far=fog.near+2990
    renderer.setRenderTarget(rt)
    renderer.render(scene,camera)
    const uniforms=(blur.material as T.ShaderMaterial).uniforms
    uniforms.image.value=rt.texture
    uniforms.delta.value.set(.72/lights.width,0)
    uniforms.extract.value=1
    renderer.setRenderTarget(lights)
    blur.render(renderer)
    uniforms.image.value=lights.texture
    uniforms.delta.value.set(0,.72/lights.height)
    uniforms.extract.value=0
    renderer.setRenderTarget(blurred)
    blur.render(renderer)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
  return {canvas:renderer.domElement,draw,resize,camera,locations,terrain,weather,phase:(p:Phase)=>tint(mats.palette,p)}
}