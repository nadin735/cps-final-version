/* Opening animation: spinning cube. Once per visit, click or press a key to skip. */
(function(){
  "use strict";
  var force=/[?&]intro/.test(location.search);
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  if(!force&&navigator.webdriver)return;
  try{if(!force&&sessionStorage.getItem("intro"))return;sessionStorage.setItem("intro","1")}catch(e){}
  var TITLE="Critical Path Scanner",ACC="#c98a1b",root=document.documentElement,cs=getComputedStyle(document.body||root);
  var BG=cs.backgroundColor;if(!BG||BG==="rgba(0, 0, 0, 0)"||BG==="transparent"){BG=getComputedStyle(root).backgroundColor;if(!BG||BG==="rgba(0, 0, 0, 0)")BG="#fff"}
  var INK=cs.color,FONT=cs.fontFamily,SIZE="clamp(34px,8vw,104px)";
  function el(css,parent,text){var e=document.createElement("div");e.style.cssText=css;if(text)e.textContent=text;if(parent)parent.appendChild(e);return e}
  function go(e,frames,opt){opt.fill="both";return e.animate(frames,opt)}
  var box=el("position:fixed;inset:0;z-index:2147483646;overflow:hidden;cursor:pointer;display:flex;align-items:center;justify-content:center;font-weight:800;line-height:1;letter-spacing:-.03em;text-align:center;font-family:"+FONT+";color:"+INK+";background:"+BG,root);
  box.setAttribute("aria-hidden","true");box.className="intro-overlay";
  var done=false;function end(){if(done)return;done=true;box.remove();removeEventListener("keydown",end)}
  box.addEventListener("click",end);addEventListener("keydown",end);
  function fadeOut(at){go(box,[{opacity:1},{opacity:0}],{delay:at,duration:320}).onfinish=end}
  box.style.flexDirection="column";box.style.perspective="700px";
  var cube=el("position:relative;width:96px;height:96px;transform-style:preserve-3d",box);
  ["rotateY(0deg)","rotateY(90deg)","rotateY(180deg)","rotateY(-90deg)","rotateX(90deg)","rotateX(-90deg)"].forEach(function(r,i){
    el("position:absolute;inset:0;border:2px solid "+BG+";background:"+ACC+";opacity:"+[1,.78,.62,.86,.94,.55][i]+";transform:"+r+" translateZ(48px)",cube);
  });
  go(cube,[{transform:"rotateX(-25deg) rotateY(20deg) scale(.5)"},{transform:"rotateX(-25deg) rotateY(200deg) scale(1)",offset:.55},{transform:"rotateX(-25deg) rotateY(380deg) scale(1)"}],{duration:1600,easing:"cubic-bezier(.6,0,.2,1)"});
  var t=el("margin-top:56px;padding:0 24px;font-size:clamp(20px,3vw,32px)",box,TITLE);
  go(t,[{opacity:0},{opacity:1}],{delay:350,duration:450});
  fadeOut(1600);
  setTimeout(end,3200);
})();
