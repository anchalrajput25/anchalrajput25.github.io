/* Meadow hero: a looping painted-meadow video behind the hero, with pins that ride on it.
   Same API the page already calls (it used to drive the Berlin scene):
   window.BerlinLive = {layout, start, play, pause, theme, setLite, focus, hover, paint2D} */
(function(){
const SRC='img/meadow.mp4',POSTER='img/meadow-poster.webp',IW=1920,IH=1080;
// cover-fit the 16:9 frame; on tall phones keep the girl (about 45% across) in view
function layout(W,H){
  const s=Math.max(W/IW,H/IH),dw=IW*s,dh=IH*s;
  if(W/H<.8){const x=Math.min(0,Math.max(W-dw,W*.5-dw*.45));return {x,y:(H-dh)/2,w:dw,h:dh,wide:false};}
  return {x:(W-dw)/2,y:(H-dh)*.55,w:dw,h:dh,wide:false};
}
let vid=null,host=null,onFrame=null,anchors={},night=false,reduced=false,running=false,raf=0,started=false;
let zoom=1,zoomTo=1,zu=.5,zv=.5,zuTo=.5,zvTo=.5,mx=0,my=0,tmx=0,tmy=0;
// the scene leans toward the pointer (or the tilt of a phone) for a little depth
addEventListener('pointermove',e=>{tmx=e.clientX/innerWidth*2-1;tmy=e.clientY/innerHeight*2-1;},{passive:true});
addEventListener('deviceorientation',e=>{if(e.gamma==null)return;tmx=Math.max(-1,Math.min(1,e.gamma/30));tmy=Math.max(-1,Math.min(1,(e.beta-45)/40));});
function ensureVideo(canvas){
  if(vid)return vid;host=canvas.parentNode;
  vid=document.createElement('video');vid.className='bgv';vid.muted=true;vid.defaultMuted=true;vid.loop=true;vid.playsInline=true;
  vid.setAttribute('muted','');vid.setAttribute('playsinline','');vid.setAttribute('aria-hidden','true');vid.preload='auto';vid.poster=POSTER;
  vid.style.cssText='position:absolute;z-index:0;left:0;top:0;transform-origin:0 0;pointer-events:none;will-change:transform;transition:filter .6s ease';
  host.insertBefore(vid,canvas);canvas.style.display='none';
  applyTheme();return vid;
}
function applyTheme(){if(vid)vid.style.filter=night?'brightness(.42) saturate(.7) hue-rotate(18deg)':'none';}
function frame(){
  const W=host.clientWidth,H=host.clientHeight,L=Object.assign({},layout(W,H));
  zoom+=(zoomTo-zoom)*.08;zu+=(zuTo-zu)*.08;zv+=(zvTo-zv)*.08;mx+=(tmx-mx)*.05;my+=(tmy-my)*.05;
  const S=1.02,PX=-mx*L.w*.007,PY=-my*L.h*.007;   // slight overscan so the lean never shows an edge
  L.x=L.x-(S-1)*L.w/2+PX;L.y=L.y-(S-1)*L.h/2+PY;L.w*=S;L.h*=S;
  // zoom about the focused pin: image point (zu,zv) stays put on screen
  const ox=L.x+zu*L.w,oy=L.y+zv*L.h,x=ox+(L.x-ox)*zoom,y=oy+(L.y-oy)*zoom;
  vid.style.width=L.w+'px';vid.style.height=L.h+'px';
  vid.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${zoom.toFixed(4)})`;
  if(onFrame){const out={};for(const id in anchors){const a=anchors[id];out[id]={x:x+a[0]*L.w*zoom,y:y+a[1]*L.h*zoom,on:true};}onFrame(out);}
}
function loop(){if(!running)return;raf=requestAnimationFrame(loop);frame();}
window.BerlinLive={
  layout,
  start(canvas,opts){
    opts=opts||{};night=!!opts.night;const lite0=!!opts.lite;reduced=!!opts.reduced;onFrame=opts.onFrame||null;anchors=opts.anchors||{};
    return new Promise(res=>{
      const v=ensureVideo(canvas);let done=false;const ok=()=>{if(done)return;done=true;started=true;this.play();if(lite0)vid.pause();res(true);};
      v.addEventListener('loadeddata',ok,{once:true});
      // the poster alone is enough to place the pins, so a slow connection still gets a page
      const p=new Image();p.onload=()=>setTimeout(ok,1200);p.src=POSTER;
      // H.264 for Safari/Chrome/Edge, VP9 for browsers built without H.264
      [[SRC,'video/mp4'],['img/meadow.webm','video/webm']].forEach(([u,t])=>{const so=document.createElement('source');so.src=u;so.type=t;v.appendChild(so);});
      v.load();
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause();else if(started)this.play();});
      addEventListener('resize',()=>{if(!running&&vid)frame();});
    });
  },
  play(){if(!vid)return;started=true;if(!reduced){const pr=vid.play();if(pr&&pr.catch)pr.catch(()=>{});}
    if(running)return;running=true;loop();},
  pause(){running=false;cancelAnimationFrame(raf);if(vid)vid.pause();},
  theme(isNight){night=!!isNight;applyTheme();},
  hover(){},panTo(){},
  setLite(v){if(!vid)return;if(v){vid.pause();}else if(running&&!reduced){vid.play().catch(()=>{});}},
  focus(id){if(id&&anchors[id]){zoomTo=1.18;zuTo=anchors[id][0];zvTo=anchors[id][1];}else{zoomTo=1;zuTo=.5;zvTo=.5;}
    if(!running&&vid){zoom=zoomTo;zu=zuTo;zv=zvTo;frame();}},
  paint2D(cv,isNight,cb){night=!!isNight;const v=ensureVideo(cv);applyTheme();
    const W=cv.parentNode.clientWidth,H=cv.parentNode.clientHeight,L=layout(W,H);
    v.style.width=L.w+'px';v.style.height=L.h+'px';v.style.transform=`translate3d(${L.x}px,${L.y}px,0)`;cb&&cb(L);}
};
})();
