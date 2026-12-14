import * as T from 'three'
import { textureURL } from './assets'
import { random, tau, type Palette } from './geometry'

function paint(w:number,h:number,fn:(c:CanvasRenderingContext2D)=>void,wrap=false) {
  const canvas=document.createElement('canvas')
  canvas.width=w; canvas.height=h
  fn(canvas.getContext('2d')!)
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.SRGBColorSpace
  if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  return t
}

function slate() {
  const rnd=random(427)
  return paint(512,512,c=>{
    c.fillStyle='#1c2734'
    c.fillRect(0,0,512,512)
    for(let j=0;j<32;j++)for(let i=-1;i<32;i++) {
      const x=16*i+j%2*8, y=j*16
      const a=88+rnd()*26|0
      c.fillStyle='rgb('+a+','+(a+15)+','+(a+27)+')'
      c.fillRect(x,y,15,15)
      c.fillStyle='#04080e55'
      c.fillRect(x,y,16,2)
      c.fillStyle='#dce1df40'
      c.fillRect(x+1,y+14,14,1)
    }
  },true)
}

// Four Gothic window profiles, each with three candlelit variations and a dark one.
function lancets() {
  const rnd=random(86)
  return paint(1024,2048,c=>{
    for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
      c.save()
      c.translate(i*256,(3-j)*512)
      const arch=(x:number,y:number,w:number,h:number)=>{
        c.beginPath()
        c.moveTo(x,y+h)
        c.lineTo(x,y+h*.32)
        c.quadraticCurveTo(x,y+h*.13,x+w/2,y)
        c.quadraticCurveTo(x+w,y+h*.13,x+w,y+h*.32)
        c.lineTo(x+w,y+h)
        c.closePath()
      }
      arch(17,20,222,469)
      c.lineWidth=26
      c.strokeStyle='#3c3532'
      c.stroke()
      c.lineWidth=14
      c.strokeStyle='#a69474'
      c.stroke()
      c.fillStyle='#241f20'
      c.fill()
      const n=[1,2,4,1][i]
      for(let k=0;k<n;k++) {
        const x=37+182/n*k, w=182/n-5, y=i===0?53:i===3?46:143+Math.abs(k-(n-1)/2)*27
        c.save()
        arch(x,y,w,465-y)
        c.clip()
        const fill=c.createLinearGradient(0,y,0,465)
        const light=j&&!(j===3&&rnd()<.15)
        fill.addColorStop(0,light?['','#b04e17','#ec943b','#cd6a25'][j]:'#49617a')
        fill.addColorStop(.64,light?['','#ffca68','#fff3b5','#ffb54d'][j]:'#202e3b')
        fill.addColorStop(1,light?'#b7521c':'#0d151d')
        c.fillStyle=fill
        c.fillRect(x,y,w,470-y)
        for(let yy=y;yy<465;yy+=22)for(let xx=x;xx<x+w;xx+=18){
          c.fillStyle=rnd()<.7?'rgba(50,18,4,'+rnd()*.24+')':'#fff5be33'
          c.fillRect(xx,yy,17,21)
        }
        c.fillStyle='#211910ab'
        for(let q=1;q<4;q++)c.fillRect(x,y+(465-y)*q/4,w,i===2?5:9)
        if(i===0)c.fillRect(124,y,8,470-y)
        c.restore()
      }
      if(i===1||i===2){
        for(let k=0;k<6;k++){
          c.beginPath(); c.arc(128+Math.cos(k*tau/6)*27,106+Math.sin(k*tau/6)*27,11,0,tau)
          c.fillStyle=j?'#ffe392':'#63747e';c.fill()
        }
      }
      c.fillStyle='#89755f'; c.fillRect(6,486,244,17)
      c.restore()
    }
  })
}

function dial() {
  return paint(512,512,c=>{
    c.translate(256,256)
    const ring=(r:number,stroke:string,w:number,fill?:string)=>{
      c.beginPath(); c.arc(0,0,r,0,tau)
      if(fill){c.fillStyle=fill;c.fill()}
      c.lineWidth=w; c.strokeStyle=stroke;c.stroke()
    }
    ring(241,'#5a3822',13,'#1e2830')
    ring(229,'#d39c50',8)
    ring(170,'#b49363',6,'#465055')
    ring(151,'#a8844a',3)
    for(let i=0;i<60;i++){
      c.rotate(tau/60);c.fillStyle='#ffdc83'
      c.fillRect(-2,215,4,i%5?6:14)
      if(i%5===0) {
        c.font='bold 34px Georgia'; c.textAlign='center'
        c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][(i/5+1)%12],0,-186)
        c.fillRect(-2,48,4,102)
      }
    }
    c.fillStyle='#ffefaa'; c.rotate(.68); c.fillRect(-7,-176,14,202); c.rotate(-1.76); c.fillRect(-9,-126,18,149)
    ring(18,'#edc473',6,'#ad6a1d')
  })
}

export async function materials() {
  const loader=new T.TextureLoader()
  const low=matchMedia('(max-width: 760px)').matches||
    (navigator.hardwareConcurrency??8)<=4||((navigator as Navigator&{deviceMemory?:number}).deviceMemory??8)<=4
  const [wall,rock,grass,sky]:T.Texture[]=await Promise.all(['ashlar','cliff','meadow','sky'].map(async file=>{
    let t=await loader.loadAsync(textureURL(file))
    if(low&&t.image&&t.image.width>512){
      const img=t.image as HTMLImageElement
      const w=Math.min(512,img.width),h=Math.round(img.height*w/img.width)
      const cv=document.createElement('canvas');cv.width=w;cv.height=h
      cv.getContext('2d')!.drawImage(img,0,0,w,h)
      t=new T.CanvasTexture(cv) as unknown as typeof t
    }
    t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=low?1:file==='sky'?1:4
    t.generateMipmaps=true
    return t
  }))
  const roof=slate()
  const diffuse=(color:string,map?:T.Texture)=>new T.MeshLambertMaterial({vertexColors:true,color,map:map??null})
  const basic=(color:string,map?:T.Texture)=>new T.MeshBasicMaterial({vertexColors:true,color,map:map??null,alphaTest:.35})
  const palette:Palette={
    stone:diffuse('#ffede0',wall),base:diffuse('#bfb5a9',wall),trim:diffuse('#c0ab8f'),
    roof:diffuse('#9baabe',roof), wood:diffuse('#604435'),gold:diffuse('#eaba68'),iron:diffuse('#33383d'),
    scarlet:diffuse('#a62e26'),azure:diffuse('#284f91'),emerald:diffuse('#1b624c'),ochre:diffuse('#deb14a'),pumpkin:diffuse('#e67620'),
    floor:diffuse('#c8c4bd',rock),green:diffuse('#a6c5ae',grass),flags:diffuse('#ffedd6'),
    windows:basic('#ffffff',lancets()),lamp:basic('#ffbd56'),clock:basic('#ffffff',dial()),
    glass:new T.MeshPhongMaterial({color:'#68979c',specular:'#f4efe0',shininess:22,vertexColors:true})
  }
  return {palette,rock,grass,sky}
}
export type Materials=Awaited<ReturnType<typeof materials>>