import {
  AudioLines, BookOpen, ChevronLeft, ChevronRight, CircleHelp, createElement, Eye, EyeOff,
  Maximize, Minimize, Minus, MoonStar, Plus, Search, Sun, Sunset, Map as MapIcon, Castle, X, VolumeX,
  Crosshair, Mouse, MousePointerClick, Rotate3d, Move, CloudFog, CloudRain, type IconNode
} from 'lucide'
import { crestURL } from './assets'
import { places, regions, symbols, type Place } from './places'

export function icon(i:IconNode,size=20){
  return createElement(i,{width:size,height:size,'stroke-width':1.64,'aria-hidden':'true'}).outerHTML
}
const button=(id:string,label:string,i:IconNode,shortcut='')=>`<button id="${id}" class="round" aria-label="${label}" title="${label}${shortcut?' ('+shortcut+')':''}">${icon(i)}</button>`

function compass(){
  return `<svg viewBox="-52 -52 104 104" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle r="40" fill="#0b1922" fill-opacity=".62" stroke="#dfc28b" stroke-width=".85" />
    <circle r="36" stroke="#eed394" stroke-width="2.1" stroke-dasharray=".65 2.49" />
    <circle r="31" stroke="#dfc28b" stroke-width=".5" />
    <g id="rose">
    ${Array.from('NESW').map((letter,i)=>`<g transform="rotate(${i*90})">
      <text y="-41" font-size="${i===0?13:10}" fill="#ffeabd" text-anchor="middle">${letter}</text>
      <path d="M0 -29 5 -5 0 -1 -5 -5Z" fill="${i===0?'#bd5745':'#997344'}" stroke="#f8d390" stroke-width=".72"/>
      <path d="M0 -29V0L-5 -5Z" fill="${i===0?'#ff9570':'#f7d592'}"/>
      <path d="M0 -21 3.7 -4 0 -1 -3.7 -4Z" transform="rotate(45)" fill="#b69261" stroke="#eac88b" stroke-width=".67"/>
      <path d="M0 -21V0L-3.7 -4Z" transform="rotate(45)" fill="#f3d7a5"/>
    </g>`).join('')}
    <circle r="5.5" fill="#111c26" stroke="#efc888"/><circle r="2.4" fill="#f8d798"/></g>
  </svg>`
}

export function shell(){
  document.getElementById('hud')!.innerHTML=`
    <div class="shade"></div>
    <header>
      <button class="brand" id="brand" title="返回城堡全景" aria-label="霍格沃茨，返回城堡全景">
        <img src="${crestURL}" width="62" height="70" alt="">
        <span><b>霍格沃茨</b><small>Hogwarts</small></span>
      </button>
      <nav>
        <button id="search" title="搜索地点 (/)" aria-label="搜索地点">${icon(Search,19)}<span>搜索地点</span><kbd>/</kbd></button>
        ${button('music','开启环境音乐',VolumeX)}
        ${button('full','全屏浏览',Maximize,'F')}
        ${button('help','操作说明',CircleHelp,'?')}
      </nav>
    </header>
    <div class="labels" aria-label="地图标注"></div>
    <div class="leftFoot">
      <button id="compass" title="正北朝上 (N)" aria-label="正北朝上">${compass()}</button>
      <button id="index" aria-label="地点索引" class="frame">${icon(BookOpen)}<span>地点索引</span>${icon(ChevronRight,16)}</button>
    </div>
    <div class="phases frame" aria-label="时段" role="group">
      <button data-light="day" aria-pressed="false">${icon(Sun)}白昼</button>
      <button data-light="dusk" aria-pressed="true">${icon(Sunset)}黄昏</button>
      <button data-light="night" aria-pressed="false">${icon(MoonStar,18)}星夜</button>
    </div>
    <div class="tools">
      ${button('pins','隐藏地名',Eye,'L')}
      ${button('fog','开启大雾',CloudFog,'G')}
      ${button('storm','开启暴雨',CloudRain,'R')}
      ${button('plan','俯视地图',MapIcon,'M')}
      ${button('home','返回全景',Crosshair,'H')}
      <div class="zoom">${button('plus','放大',Plus,'+')}${button('minus','缩小',Minus,'−')}</div>
    </div>
    <aside class="panel catalogue" id="drawer" aria-label="地点索引" hidden>
      <div class="row"><h2>${icon(BookOpen,23)}地点索引</h2><button aria-label="关闭地点索引" class="close">${icon(X)}</button></div>
      <label class="query">${icon(Search,19)}<input type="search" id="query" placeholder="搜索中文、英文名或别称" autocomplete="off" aria-label="搜索中文、英文名或别称"></label>
      <div id="regions">${regions.map((r,i)=>`<button data-region="${i}" aria-pressed="${i===0}">${r}</button>`).join('')}</div>
      <div class="results" id="results"></div>
      <div id="count" role="status"></div>
    </aside>
    <aside id="detail" class="panel detail" hidden aria-label="地点详情"></aside>
    <dialog id="instructions" class="panel">
      <div class="row"><h2>探索霍格沃茨</h2><button class="close" aria-label="关闭说明">${icon(X)}</button></div>
      <div class="key">${icon(Rotate3d)}拖动旋转，右键拖动平移</div>
      <div class="key">${icon(Mouse)}滚轮缩放，按 H 键回到全景</div>
      <div class="key">${icon(Move)}触屏上单指旋转，双指平移或缩放</div>
      <div class="key">${icon(MousePointerClick)}点建筑或地名，查看地点故事</div>
      <div class="key">${icon(MapIcon)}按 M 俯视地图，按 L 隐藏或显示地名</div>
      <div class="key">${icon(CloudFog)}按 G 切换大雾，按 R 切换暴雨；每次点击循环 关→弱→中→强，两者可叠加</div>
      <div class="rule"></div>
      <p>这是一幅非官方的霍格沃茨三维地图。城堡参考电影后期的微缩模型，场地、尺度和部分建筑位置为艺术推演。</p>
      <p class="references"><a target="_blank" rel="noopener" href="https://hogwarts4d.home.blog/tag/plan-view/">布局参考</a> · <a target="_blank" rel="noopener" href="https://polyhaven.com/">Poly Haven 贴图</a> · Three.js</p>
    </dialog>`
}

export const el=(id:string)=>document.getElementById(id)!
export function switchIcon(id:string,symbol:IconNode,title:string,state:boolean) {
  const node=el(id)
  node.title=title;node.setAttribute('aria-label',title);node.setAttribute('aria-pressed',String(state))
  node.innerHTML=icon(symbol)
}
export { AudioLines, Minimize, Maximize, Eye, EyeOff, Castle, MapIcon, VolumeX, CloudFog, CloudRain }

export function catalogue(onSelect:(p:Place)=>void) {
  const box=el('drawer'),input=el('query') as HTMLInputElement
  let region=0, shown:Place[]=[],previous:HTMLElement|null
  const draw=()=>{
    const text=input.value.toLowerCase().replace(/\s/g,'')
    shown=places.filter(p=>(region===0||p.region===region)&&[p.title,p.en,p.alias].some(s=>s.toLowerCase().replace(/\s/g,'').includes(text)))
    el('regions').querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(region===i)))
    el('results').innerHTML=shown.map((p,i)=>`<button data-item="${i}">
      <i>${icon(symbols[p.id])}</i><span>${p.title}<small>${p.en}</small></span>${icon(ChevronRight,16)}</button>`).join('')||
      '<div class="empty">没有找到这个地点<button id="clear">清空搜索条件</button></div>'
    el('results').scrollTop=0
    el('count').textContent='共 '+shown.length+' 个地点'
  }
  function reset(){region=0;input.value='';draw()}
  function close(){if(box.hidden)return;box.hidden=true;document.body.classList.remove('browsing');previous?.focus({preventScroll:true})}
  function choose(p:Place){close();onSelect(p)}
  box.querySelector('.close')!.addEventListener('click',close)
  input.oninput=draw
  input.onkeydown=e=>{
    if(e.key==='Enter'&&!e.isComposing&&shown[0]){e.preventDefault();choose(shown[0])}
    if(e.key==='ArrowDown')el('results').querySelector('button')?.focus()
  }
  el('regions').onclick=e=>{
    const btn=(e.target as Element).closest<HTMLButtonElement>('[data-region]')
    if(btn){region=Number(btn.dataset.region);draw()}
  }
  el('results').onclick=e=>{
    const btn=(e.target as Element).closest<HTMLButtonElement>('button')
    if(btn?.id==='clear')reset()
    else if(btn)choose(shown[Number(btn.dataset.item)])
  }
  el('results').onkeydown=e=>{
    const target=e.target as HTMLElement
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      const next=e.key==='ArrowDown'?target.nextElementSibling:target.previousElementSibling??input
      ;(next as HTMLElement|null)?.focus()
    }
  }
  return {close, open(focus:boolean){
    if(box.hidden)previous=document.activeElement as HTMLElement
    reset()
    box.hidden=false;document.body.classList.add('browsing')
    if(focus)input.focus()
    else box.querySelector('button')?.focus()
  }}
}
export function article(p:Place,onSelect:(p:Place)=>void,onClose:()=>void) {
  const i=places.indexOf(p),box=el('detail')
  const next=places[(i+1)%places.length],prev=places[(i-1+places.length)%places.length]
  box.innerHTML=`<div class="row"><div class="category">${icon(symbols[p.id],19)} ${regions[p.region]} <i></i> ${String(i+1).padStart(2,'0')} / ${places.length}</div>
    <button class="close" aria-label="关闭地点详情">${icon(X)}</button></div>
    <h2>${p.title}</h2><small lang="en">${p.en}</small>
    <p>${p.desc}</p><p class="more">${p.more}</p>
    <div class="links"><button id="previous" title="上一站 · ${prev.title}">${icon(ChevronLeft,16)} ${prev.title}</button><button id="next" title="下一站 · ${next.title}">${next.title} ${icon(ChevronRight,16)}</button></div>`
  box.hidden=false
  document.body.classList.add('reading')
  box.querySelector('.close')!.addEventListener('click',onClose)
  el('previous').onclick=()=>onSelect(prev)
  el('next').onclick=()=>onSelect(next)
}