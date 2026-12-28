import type { CSSProperties } from "react";
import { N_DOT, N_NODES } from "./brand";

const [a, b, c, d] = N_NODES;
const N_PATH = `M${a.x} ${a.y}L${b.x} ${b.y}L${c.x} ${c.y}L${d.x} ${d.y}`;

/**
 * The loading state: the Neuronaut "N" as a tiny network. An orange signal runs
 * along it, each node lights as the signal reaches it, then the goal-dot pops.
 * CSS only, so it works before any script has loaded.
 */
export function Loader({ label = "Loading", full = false }: { label?: string; full?: boolean }) {
  return (
    <div className={full ? "loader loader-full" : "loader"} role="status" aria-live="polite">
      <svg className="loader-mark" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <path className="loader-track" d={N_PATH} />
        <path className="loader-trace" d={N_PATH} pathLength={100} />
        {N_NODES.map((n, i) => (
          <circle key={i} className="loader-node" style={{ "--i": i } as React.CSSProperties} cx={n.x} cy={n.y} r="5.5" />
        ))}
        <circle className="loader-goal" cx={N_DOT.x} cy={N_DOT.y} r="6.5" />
        <circle className="loader-signal" r="4" style={{ offsetPath: `path("${N_PATH}")` }} />
      </svg>
      <span className="loader-label">
        {label}
        <span className="loader-dots" aria-hidden="true">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </span>
    </div>
  );
}

/* ---------- The first-load screen ---------- */

/** The same N on a 64-unit grid, drawn with boxes so every moving part is a transform or an opacity. */
const EDGES = [
  [a, b],
  [b, c],
  [c, d],
].map(([p, q]) => ({ "--x": p.x, "--y": p.y, "--len": +Math.hypot(q.x - p.x, q.y - p.y).toFixed(2), "--a": `${+((Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI).toFixed(2)}deg` }) as CSSProperties);
const at = (p: { x: number; y: number }) => ({ "--x": p.x, "--y": p.y }) as CSSProperties;

function BootMark({ tone }: { tone: string }) {
  return (
    <div className={`boot-mark boot-mark-${tone}`}>
      {EDGES.map((e, i) => (
        <i key={`t${i}`} className="boot-edge boot-track" style={e} />
      ))}
      {N_NODES.map((n, i) => (
        <i key={`g${i}`} className="boot-node boot-track" style={at(n)} />
      ))}
      <i className="boot-goal boot-track" style={at(N_DOT)} />
      {EDGES.map((e, i) => (
        <i key={`e${i}`} className={`boot-edge boot-draw boot-draw-${i}`} style={e} />
      ))}
      {N_NODES.map((n, i) => (
        <i key={`n${i}`} className={`boot-node boot-lit boot-lit-${i}`} style={at(n)} />
      ))}
      <i className="boot-ring" style={at(N_DOT)} />
      <i className="boot-goal boot-pop" style={at(N_DOT)} />
      <i className="boot-signal" />
    </div>
  );
}

/**
 * Runs while the page is still being parsed. Sets data-boot="on" (see lib/boot.ts), holds the scroll,
 * and when the CSS pass is over (boot-hold ends) flies the N into the header logo while a hole in the
 * midnight opens onto the page. It only adds Web Animations, never attributes, so hydration is untouched.
 */
const BOOT_SCRIPT = `(function(){try{
var d=document.documentElement,w=window,el=document.querySelector(".boot");
if(!el||!el.animate||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
d.setAttribute("data-boot","on");d.setAttribute("data-boot-js","");
var keys=/^( |ArrowUp|ArrowDown|PageUp|PageDown|Home|End)$/,o={passive:false,capture:true},done=false,flown=false;
function hold(e){if(e.type!=="keydown"||keys.test(e.key))e.preventDefault()}
["wheel","touchmove","keydown"].forEach(function(t){w.addEventListener(t,hold,o)});
function ready(){if(done)return;done=true;d.removeAttribute("data-boot");
["wheel","touchmove","keydown"].forEach(function(t){w.removeEventListener(t,hold,o)});
w.dispatchEvent(new Event("nn:ready"))}
function fly(){if(flown)return;flown=true;
if(done||+getComputedStyle(el).opacity<1){ready();return}
var T=560,E="cubic-bezier(.62,0,.16,1)",f={duration:T,easing:E,fill:"forwards"};
var n=el.querySelector(".boot-n"),bg=el.querySelector(".boot-bg"),name=el.querySelector(".boot-name");
var logo=document.querySelector("#nav-logo .pip-sticker, header .brand-link .pip-sticker");
var a=n.getBoundingClientRect(),cx=a.left+a.width/2,cy=a.top+a.height/2;
var b=logo&&logo.getBoundingClientRect();
function hole(r){var p="0 0,100% 0,100% 100%,0 100%,0 0",i,t;for(i=0;i<=48;i++){t=-i/48*2*Math.PI;p+=","+(cx+r*Math.cos(t)).toFixed(1)+"px "+(cy+r*Math.sin(t)).toFixed(1)+"px"}return"polygon(evenodd,"+p+")"}
var R=Math.hypot(Math.max(cx,innerWidth-cx),Math.max(cy,innerHeight-cy))*1.02;
bg.animate([{clipPath:hole(0)},{clipPath:hole(R)}],f);
name.animate([{opacity:1},{opacity:0}],{duration:160,fill:"forwards"});
if(b&&b.width){
var word=logo.parentNode.querySelector(".wordmark-text"),ink=el.querySelector(".boot-mark-ink"),white=el.querySelector(".boot-mark-white");
if(word)ink.style.setProperty("--boot-ink",getComputedStyle(word).color);
var x=b.left+b.width/2-cx,y=b.top+b.height/2-cy,s=b.width*1.12/a.width;
n.animate([{transform:"none"},{transform:"translate("+x+"px,"+y+"px) scale("+s+")"}],f);
ink.animate([{opacity:0},{opacity:1,offset:.6},{opacity:1}],{duration:T,fill:"forwards"});
white.animate([{opacity:1},{opacity:1,offset:.25},{opacity:0,offset:.65},{opacity:0}],{duration:T,fill:"forwards"});
logo.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:T+160});
n.animate([{opacity:1},{opacity:0}],{duration:160,delay:T,fill:"forwards"});
}else{n.animate([{transform:"none",opacity:1},{transform:"scale(1.6)",opacity:0}],f)}
el.animate([{opacity:1,visibility:"visible"},{opacity:1,visibility:"visible",offset:.99},{opacity:0,visibility:"hidden"}],{duration:T+180,fill:"forwards"});
ready()}
el.addEventListener("animationstart",function(e){if(e.animationName==="boot-hold")setTimeout(ready,4000)});
el.addEventListener("animationend",function(e){if(e.animationName==="boot-hold")fly()});
(function safety(){if(d.hidden){document.addEventListener("visibilitychange",safety,{once:true});return}setTimeout(ready,9000)})();
}catch(e){document.documentElement.removeAttribute("data-boot")}})()`;

/**
 * The N on midnight, once per full page load (DESIGN.md v10). Server HTML and CSS timed, so it plays
 * before any script and ends by itself; the script only adds the flight into the header.
 */
export function BootScreen() {
  return (
    <>
      <div className="boot" aria-hidden="true">
        <div className="boot-bg" />
        <div className="boot-centre">
          <div className="boot-n">
            <BootMark tone="white" />
            <BootMark tone="ink" />
          </div>
          <span className="boot-name">neuronaut</span>
        </div>
      </div>
      <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
    </>
  );
}
