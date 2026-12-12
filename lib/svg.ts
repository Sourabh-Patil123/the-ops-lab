// SVG helper functions. Scenes are drawn on a 720x390 canvas.
/* eslint-disable */
// @ts-nocheck
export const d=(n:number)=>`style="animation-delay:${n}s"`;
export const node=(x,y,w,h,t,s,del=0,fill='var(--card)',stroke='var(--c)')=>`<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="2"/><text class="h" x="${x+w/2}" y="${y+(s?h/2-2:h/2+5)}" text-anchor="middle">${t}</text>${s?`<text class="s" x="${x+w/2}" y="${y+h/2+16}" text-anchor="middle">${s}</text>`:''}</g>`;
export const zone=(x,y,w,h,t,del=0)=>`<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="var(--zone)" stroke="var(--line)"/><text class="s" x="${x+12}" y="${y+20}" style="font-weight:600">${t}</text></g>`;
export const wire=(p,del=0,c='var(--c)')=>`<path class="pop flow" ${d(del)} d="${p}" fill="none" stroke="${c}" stroke-width="2.2"/>`;
export const dot=(p,dur=2,c='var(--c)',begin=0,r=7)=>`<circle r="${r}" fill="${c}" stroke="#fff" stroke-width="2"><animateMotion path="${p}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/></circle>`;
export const txt=(x,y,t,cls='s',del=0,anchor='middle')=>`<text class="${cls} pop" ${d(del)} x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
export const term=(x,y,w,lines,del=0)=>`<g class="pop" ${d(del)}><rect x="${x}" y="${y}" width="${w}" height="${30+lines.length*22}" rx="10" fill="#0d1222"/><circle cx="${x+14}" cy="${y+14}" r="4" fill="#ff5f57"/><circle cx="${x+28}" cy="${y+14}" r="4" fill="#febc2e"/><circle cx="${x+42}" cy="${y+14}" r="4" fill="#28c840"/>${lines.map((l,i)=>`<text class="m" xml:space="preserve" x="${x+14}" y="${y+40+i*22}" style="white-space:pre;fill:${l.startsWith('$')?'#7ee2a8':'#d6e2ff'}">${l}</text>`).join('')}</g>`;
export const cross=(x,y,del)=>`<g class="pop" ${d(del)}><path d="M${x-14} ${y-14}L${x+14} ${y+14}M${x+14} ${y-14}L${x-14} ${y+14}" stroke="#e5383b" stroke-width="5" stroke-linecap="round"/></g>`;
export const meter=(x,y,w,label,val,pct,del,col='var(--c)')=>`<g class="pop" ${d(del)}><text class="h" x="${x}" y="${y}">${label}</text><text class="s" x="${x+w}" y="${y}" text-anchor="end">${val}</text><rect x="${x}" y="${y+10}" width="${w}" height="18" rx="9" fill="var(--zone)"/><rect class="grow" style="animation-delay:${del+.3}s" x="${x}" y="${y+10}" width="${w*pct}" height="18" rx="9" fill="${col}"/></g>`;

