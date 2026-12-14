import './style.css'
import { crestURL } from './assets'
import { createRenderer, type Phase } from './render'
import { navigation } from './navigation'
import { byId, type Place } from './places'
import { labels } from './labels'
import { shell, catalogue, article, el, switchIcon, AudioLines, VolumeX, Castle, MapIcon, Eye, EyeOff, Maximize, Minimize, CloudFog, CloudRain } from './interface'
import { soundscape } from './audio'

const levelMark=(level:number)=>level>0?'<em data-level>'+level+'</em>':''

async function start() {
  shell()
  if('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('sw.js',document.baseURI)).catch(()=>{})
  const engine=await createRenderer(el('map'))
  let current:Place|undefined
  let showLabels=true, top=false, music=false
  const sound=soundscape()
  const help=el('instructions') as HTMLDialogElement
  const drawer=catalogue(select)
  const drawPins=labels(engine.camera,select)
  const nav=navigation(engine,p=>{
    if(!el('drawer').hidden){drawer.close();return}
    if(p)select(p)
    else closePlace()
  },(plan,angle,distance)=>{
    if(top!==plan) {
      top=plan
      switchIcon('plan',top?Castle:MapIcon,top?'返回三维全景':'俯视地图',top)
    }
    el('rose').style.transform='rotate('+angle+'rad)'
    if(showLabels)drawPins(top,angle,distance,current)
  })
  function changeAddress(){
    const url=location.pathname+location.search+(current?'#'+current.id:'')
    history.replaceState(null,'',url)
  }
  function closePlace(){
    current=undefined
    el('detail').hidden=true
    document.body.classList.remove('reading')
    nav.clear()
    nav.update()
    changeAddress()
  }
  function select(p:Place){
    drawer.close()
    current=p
    changeAddress()
    nav.select(p)
    article(p,select,closePlace)
  }
  function browse(focus:boolean){
    if(!el('drawer').hidden){drawer.close();return}
    closePlace()
    drawer.open(focus)
  }
  el('search').onclick=()=>browse(true)
  el('index').onclick=()=>browse(false)
  el('compass').onclick=()=>nav.north()
  el('help').onclick=()=>{drawer.close();help.showModal()}
  help.querySelector('.close')!.addEventListener('click',()=>help.close())
  help.onclick=e=>{if(e.target===help&&!(e.clientX>=help.offsetLeft&&e.clientX<=help.offsetLeft+help.offsetWidth&&e.clientY>=help.offsetTop&&e.clientY<=help.offsetTop+help.offsetHeight))help.close()}
  el('home').onclick=el('brand').onclick=()=>{drawer.close();closePlace();nav.reset()}
  el('plan').onclick=()=>{drawer.close();closePlace();if(top)nav.reset();else nav.top()}
  el('plus').onclick=()=>nav.zoom(.73)
  el('minus').onclick=()=>nav.zoom(1.37)
  el('pins').onclick=()=>{
    showLabels=!showLabels
    document.querySelector<HTMLElement>('.labels')!.hidden=!showLabels
    switchIcon('pins',showLabels?Eye:EyeOff,showLabels?'隐藏地名':'显示地名',!showLabels)
    nav.update()
  }
  function setFog(){
    const level=engine.weather.cycleFog()
    const btn=el('fog')
    switchIcon('fog',level?CloudFog:EyeOff,level?'大雾 '+level+'/3（点击加强）':'开启大雾',!!level)
    btn.insertAdjacentHTML('beforeend',levelMark(level))
    document.body.classList.toggle('foggy',!!level)
  }
  function setRain(){
    const level=engine.weather.cycleRain()
    const btn=el('storm')
    switchIcon('storm',level?CloudRain:EyeOff,level?'暴雨 '+level+'/3（点击加强）':'开启暴雨',!!level)
    btn.insertAdjacentHTML('beforeend',levelMark(level))
    document.body.classList.toggle('stormy',!!level)
  }
  el('fog').onclick=setFog
  el('storm').onclick=setRain
  el('music').onclick=async()=>{
    music=!music
    await sound(music)
    switchIcon('music',music?AudioLines:VolumeX,music?'关闭环境音乐':'开启环境音乐',music)
  }
  if(!document.fullscreenEnabled)el('full').hidden=true
  el('full').onclick=async()=>{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }
  document.onfullscreenchange=()=>switchIcon('full',document.fullscreenElement?Minimize:Maximize,document.fullscreenElement?'退出全屏':'全屏浏览',!!document.fullscreenElement)
  const lights=document.querySelectorAll<HTMLButtonElement>('[data-light]')
  lights.forEach(btn=>btn.onclick=()=>{
    const phase=btn.dataset.light as Phase
    lights.forEach(a=>a.setAttribute('aria-pressed',String(btn===a)))
    engine.phase(phase)
    document.body.dataset.phase=phase
    nav.update()
  })
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||help.open||e.isComposing)return
    if(e.key==='Escape'){
      if(!el('drawer').hidden)drawer.close()
      else if(current)closePlace()
      return
    }
    if(e.target instanceof HTMLInputElement)return
    const action:Record<string,string>={'/':'search','?':'help','m':'plan','h':'home','f':'full','n':'compass','l':'pins','g':'fog','r':'storm','+':'plus','=':'plus','-':'minus'}
    const key=action[e.key.toLowerCase()]
    if(key){e.preventDefault();el(key).click();return}
    if(!el('drawer').hidden)return
    if(e.code==='Space'&&e.target===document.body){e.preventDefault();el('home').click()}
    if(e.key==='ArrowDown')nav.nudge(0,-9)
    if(e.key==='ArrowUp')nav.nudge(0,9)
    if(e.key==='ArrowLeft')nav.nudge(-12,0)
    if(e.key==='ArrowRight')nav.nudge(12,0)
  })
  const loadPlace=()=>{
    const p=byId.get(location.hash.slice(1))
    if(p)select(p)
    else if(current)el('home').click()
  }
  window.addEventListener('hashchange',loadPlace)
  loadPlace()
  engine.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();recovery('图形上下文已丢失')})
  engine.canvas.addEventListener('webglcontextrestored',()=>location.reload())
  requestAnimationFrame(()=>{
    document.body.dataset.ready='yes'
    el('loading').classList.add('done')
    window.setTimeout(()=>el('loading')?.remove(),650)
  })
}

function recovery(reason:string) {
  const box=document.createElement('div')
  box.id='loading'
  box.innerHTML='<img src="'+crestURL+'" width="84" alt=""><b>霍格沃茨</b><small></small><p style="padding:0 20px;text-align:center">请启用浏览器的硬件加速并使用支持 WebGL 2 的浏览器。</p><button style="border:1px solid;padding:10px 22px;border-radius:6px">重新加载</button>'
  box.querySelector('small')!.textContent=reason
  box.querySelector('button')!.onclick=()=>location.reload()
  el('loading')?.remove()
  document.body.append(box)
}
start().catch(error=>{
  console.error(error)
  recovery('三维地图加载失败')
})