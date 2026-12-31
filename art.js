// The sky, clock ticks and sand are drawn at viewport resolution.
export const mark=`<svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="23" fill="#084c3d"/><path d="M27 5L30 22 41 14 33 25 49 27 33 30 40 40 30 33 27 49 24 33 13 41 21 30 5 27 21 24 14 14 24 21Z" fill="#ffbd52"/><circle cx="27" cy="27" r="4" fill="#fff8d5"/></svg>`
export const logo=`<div class="brand">${mark}<div><strong dir="ltr">ON TIME</strong><small>في ملء الزمان</small></div></div>`
export function sky(){
 let seed=455
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const stars=Array.from({length:170},(_,i)=>{
  const x=Math.round(rand()*900-150),y=Math.round(rand()*322)
  return i%13?`<circle cx="${x}" cy="${y}" r="${(rand()*1.35).toFixed(2)}" opacity="${rand().toFixed(2)}"/>`:`<use href="#spark" x="${x}" y="${y}" class="flash" style="animation-delay:-${i%5}s"/>`
 }).join('')
 return `<svg class="sky" preserveAspectRatio="xMidYMid meet" viewBox="0 0 600 400" aria-hidden="true">
 <defs>
 <path id="spark" d="M0-10L1.5-1.5 8 0 1.5 1.5 0 10-1.5 1.5-8 0-1.5-1.5Z"/>
 <linearGradient id="metal"><stop stop-color="#a25c21"/><stop offset=".12" stop-color="#fbb74a"/><stop offset=".27" stop-color="#fff6c6"/><stop offset=".47" stop-color="#ef9d32"/><stop offset=".73" stop-color="#b76b1f"/><stop offset=".9" stop-color="#ffe9a1"/><stop offset="1" stop-color="#bf7924"/></linearGradient>
 <linearGradient id="glass"><stop stop-color="#f8ffff" stop-opacity=".5"/><stop offset=".22" stop-color="#9bdacc" stop-opacity=".18"/><stop offset=".6" stop-color="#07382d" stop-opacity=".2"/><stop offset=".86" stop-color="#ffffff" stop-opacity=".25"/><stop offset="1" stop-color="#d7efc3" stop-opacity=".6"/></linearGradient>
 <linearGradient id="sand" x2="0" y2="1"><stop stop-color="#fff6a4"/><stop offset=".45" stop-color="#ffbc3b"/><stop offset="1" stop-color="#cc6821"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="#ffcf5c" stop-opacity=".6"/><stop offset=".37" stop-color="#aecc73" stop-opacity=".19"/><stop offset="1" stop-color="#43be91" stop-opacity="0"/></radialGradient>
 <g id="cap"><rect x="-82" y="-119" width="164" height="13" rx="6" fill="url(#metal)" stroke="#ffe5a1"/><rect x="-73" y="-105" width="146" height="6" rx="3" fill="url(#metal)"/><ellipse cy="-119" rx="77" ry="4" fill="#ffda80"/></g>
 <g id="pole"><rect x="-4" y="-102" width="8" height="204" rx="4" fill="url(#metal)"/>${[-79,-73,73,79].map(y=>`<rect x="-7" y="${y}" width="14" height="5" rx="2" fill="url(#metal)"/>`).join('')}</g>
 </defs>
 <g fill="#ffeab0">${stars}</g>
 <g transform="translate(300 196)">
 <circle r="285" fill="url(#halo)"/>
 <g stroke="#ffd17d" fill="none" opacity=".58">
 <circle r="174" stroke-width=".65"/><circle r="153" stroke-dasharray="1 7"/><circle r="137" opacity=".35"/>
 ${Array.from({length:60},(_,i)=>`<path transform="rotate(${i*6})" d="M0 -168v${i%5?5:13}" stroke-width="${i%5?1:2}"/>`).join('')}
 <ellipse rx="256" ry="92" transform="rotate(-23)" stroke-width=".85"/>
 </g>
 <g fill="#ffdc89"><use href="#spark" transform="translate(0 -174) scale(1.9)"/><use href="#spark" transform="translate(-174 0) scale(1.4)"/><use href="#spark" transform="translate(174 0) scale(1.4)"/><circle cx="214" cy="-119" r="4"/><circle cx="-226" cy="111" r="5"/></g>
 <g transform="rotate(9)"><g class="float">
 <use href="#pole" x="-72"/><use href="#pole" x="72"/>
 <path d="M-59-100Q-66-45-10-6Q-3 0-10 6Q-66 45-59 100H59Q66 45 10 6Q3 0 10-6Q66-45 59-100Z" fill="url(#glass)" stroke="#fff7ce" stroke-width="2"/>
 <path d="M-49-64Q-40-36 0-4Q38-35 49-64Q0-57-49-64M-57 97Q-45 84 0 67Q46 83 57 97Z" fill="url(#sand)"/>
 <ellipse cy="-63" rx="49" ry="4.5" fill="#ffe88e"/>
 <path d="M-49-89Q-51-56-26-34M-49 81Q-47 53-29 38" fill="none" stroke="#fff" opacity=".65" stroke-width="5" stroke-linecap="round"/>
 <path d="M0-4L10 69" stroke="#ffe88e" stroke-width="3" stroke-dasharray="2 3" class="sand"/>
 <use href="#cap"/><use href="#cap" transform="scale(1 -1)"/>
 <circle r="49" fill="url(#halo)"/><use href="#spark" fill="#fffbd1" transform="scale(2)" class="flash"/>
 </g></g></g>
 <path d="M-300 220Q-55 221 100 305T490 324T1000 285V520H-300Z" fill="#0f604c" opacity=".7"/>
 <path d="M-300 230Q-50 253 105 325T520 336T1000 295V520H-300Z" fill="#063e34" stroke="#caaa66" stroke-width=".75"/>
 <path d="M-300 310Q-40 280 170 365T580 335T1000 320V520H-300Z" fill="#052e28"/>
 </svg>`
}
