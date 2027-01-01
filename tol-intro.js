/* TOL Season 02: original pre-rendered 3D cinematic. No data or bot changes. */
(()=>{
'use strict';
const key='tol-intro-season-02-real-mountain-v4';
if(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
try{if(sessionStorage.getItem(key))return;}catch{}
const dialog=document.createElement('dialog');
if(typeof dialog.showModal!=='function')return;
dialog.id='tol-cinematic-intro';
dialog.setAttribute('aria-label','Top One League Season 2 cinematic introduction');
const portrait=window.matchMedia?.('(orientation: portrait)')?.matches;
const asset=portrait?'tol-real-mobile':'tol-real-desktop';
dialog.innerHTML='<div class="tol-intro-scene"><img class="tol-intro-poster" alt="" aria-hidden="true"><video class="tol-intro-film" muted playsinline webkit-playsinline preload="auto" aria-hidden="true" disablepictureinpicture></video></div><div class="tol-intro-vignette" aria-hidden="true"></div><div class="tol-intro-header" aria-hidden="true">TOP ONE LEAGUE<span>SEASON 02</span></div><button class="tol-intro-skip" type="button" autofocus>Skip intro <span aria-hidden="true">»</span></button><button class="tol-intro-play" type="button" hidden>▶ Play cinematic</button><div class="tol-intro-title" aria-hidden="true">EVERY LEVEL <span>MATTERS.</span></div><div class="tol-intro-progress" aria-hidden="true"></div>';
const film=dialog.querySelector('video'),poster=dialog.querySelector('img'),play=dialog.querySelector('.tol-intro-play');
const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let closed=false,started=false,timer,deadline,removeTimer;
function finish(immediate=false){
 if(closed)return;closed=true;clearTimeout(timer);clearTimeout(deadline);film.pause();
 try{sessionStorage.setItem(key,'1');}catch{}
 motion?.removeEventListener?.('change',onMotion);window.removeEventListener('hashchange',onNav);
 const dispose=()=>{clearTimeout(removeTimer);film.removeAttribute('src');film.load();if(dialog.open)dialog.close();dialog.remove();document.documentElement.classList.remove('tol-intro-scrolllock');};
 if(immediate)dispose();else{dialog.classList.add('tol-intro-leaving');removeTimer=setTimeout(dispose,260);}
}
function onMotion(e){if(e.matches)finish(true);}
function onNav(){finish(true);}
function begin(){
 if(closed||started)return;started=true;clearTimeout(timer);clearTimeout(deadline);play.hidden=true;
 dialog.classList.add('tol-intro-playing');const duration=Number.isFinite(film.duration)?film.duration:6.4;dialog.style.setProperty('--tol-duration',duration+'s');
 deadline=setTimeout(()=>finish(),Math.min(9000,(duration+.6)*1000));
}
function usePoster(){
 if(closed||started)return;clearTimeout(timer);clearTimeout(deadline);dialog.classList.add('tol-intro-fallback');play.hidden=false;
 // Fallback is the actual rendered frame, with a manual playback option; never block site.
 deadline=setTimeout(()=>finish(),4200);
}
function tryPlay(){if(closed)return;clearTimeout(deadline);clearTimeout(timer);let result;try{result=film.play();}catch{usePoster();return;}if(result?.catch)result.catch(usePoster);timer=setTimeout(usePoster,3000);}
dialog.querySelector('.tol-intro-skip').onclick=()=>finish(true);
play.onclick=()=>{if(closed)return;play.hidden=true;film.load();tryPlay();};
dialog.addEventListener('cancel',e=>{e.preventDefault();finish(true);});
film.addEventListener('playing',begin);film.addEventListener('ended',()=>finish());film.addEventListener('error',()=>{if(started)finish();else usePoster();});
window.addEventListener('hashchange',onNav);motion?.addEventListener?.('change',onMotion);
document.body.append(dialog);try{dialog.showModal();}catch{dialog.remove();window.removeEventListener('hashchange',onNav);motion?.removeEventListener?.('change',onMotion);return;}
document.documentElement.classList.add('tol-intro-scrolllock');try{sessionStorage.setItem(key,'1');}catch{}
poster.src='assets/'+asset+'.webp';
film.defaultMuted=true;film.muted=true;film.playsInline=true;film.poster=poster.src;film.src='assets/'+asset+'.mp4';
tryPlay();
})();
