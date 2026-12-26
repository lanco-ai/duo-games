export function Carnival({round}:{round:number}){
 const sky=["#36a7cb","#c87985","#353875"][Math.floor(round/2)];
 return <svg class="mail-scene" viewBox="0 0 340 95" role="img" aria-label="双人气球旅行">
 <path fill={sky} d="M0 0h340v95H0z"/>
 <circle cx={284-round*42} cy="28" r="19" fill="#ffdf86"/>
 {[12,114,191,287].map((x,i)=><g transform={"translate("+x+" "+(i%2?11:23)+")"} opacity=".86" fill="#fff7dd">
 <path d="M0 12q2-8 9-6 10-16 21 0 13-1 14 6Z"/></g>)}
 <path fill={round<4?"#527b89":"#555582"} d="M0 27L53 58 102 28 148 59 183 46 246 59 312 19 340 37V95H0Z"/>
 <path fill="#235867" d="M0 62Q65 31 136 67T286 54L340 47V95H0Z"/>
 <path fill="#173c54" d="M0 72Q47 61 140 71T340 66V95H0Z"/>
 <path d="M30 79H310" stroke="#ffdfa4" stroke-width="2" stroke-dasharray="4 3"/>
 {[0,1,2,3,4,5].map(i=><g transform={"translate("+(30+56*i)+" 79)"}>
  <circle r={round===i?12:9} fill={round===i?"#ffe699":round>i?"#54ac96":"#193348"} stroke="#f8e2a0" stroke-width="1.5"/>
  <text fill={round===i?"#56301e":"#fff6d5"} font-size="12" font-weight="bold" text-anchor="middle" y="4">{round>i?"✓":i+1}</text>
 </g>)}
 <g transform={"translate("+(30+56*round)+" 25)"}>
 <path stroke="#4a3430" stroke-width="1.8" d="M-10 10L-5 26M10 10L5 26"/>
 <path fill="#f3a356" stroke="#482d30" stroke-width="2" d="M-8 25H8L6 34H-6Z"/>
 <path fill="#ef5748" stroke="#592b3b" stroke-width="2" d="M-6 17C-37-9-14-21 0-21S37-9 6 17Z"/>
 <path fill="#ffe695" d="M-6 17C-18-6-12-21 0-21S18-6 6 17Z"/>
 <path fill="#f45d4e" d="M-3 17Q-9-5 0-21Q9-5 3 17Z"/>
 </g>
 </svg>
}
export function Cup({flip}:{flip:boolean}){
 return <svg class="saloon-cup" viewBox="0 0 70 70" aria-hidden="true">
 <ellipse cx="35" cy="61" rx="31" ry="7" fill="#090e2099"/>
 <path d="M7 58L15 10Q35-1 55 10L63 58Q35 70 7 58Z" fill={flip?"#853752":"#14647a"} stroke="#101637" stroke-width="2"/>
 <path d="M11 49Q35 56 59 49M15 17Q35 24 55 17" stroke="#f4bd64" stroke-width="3" fill="none"/>
 <ellipse cx="35" cy="10" rx="20" ry="5" fill="#ffcf7a"/>
 <ellipse cx="35" cy="10" rx="16" ry="3" fill="#2f2e50"/>
 <path fill="#ffeaac" d="M35 25l4 7 8 2-6 5 1 8-7-4-7 4 1-8-6-5 8-2Z"/>
 <path d="M19 21L15 47" stroke="#fff" opacity=".26" stroke-width="5"/>
 </svg>
}
export function Port({moves}:{moves:number}){
 const phase=moves<6?0:moves<20?1:2;
 return <svg class="c4-bay" viewBox="0 0 336 69" aria-hidden="true">
 <path fill={["#69c7e5","#ffa471","#464482"][phase]} d="M0 0H336V69H0Z"/>
 <circle cx="248" cy="31" r="22" fill="#ffe289"/>
 <path fill={["#49999c","#b46570","#514274"][phase]} d="M0 47L58 30 98 39 147 26 182 48 240 39 269 45 321 22 336 30V69H0Z"/>
 <path d="M0 50H336V69H0Z" fill="#1c7b92"/>
 <path d="M0 56q17-9 35 0t35 0t35 0t35 0t35 0t35 0t35 0t35 0t35 0t35 0V69H0Z" fill="#114c67"/>
 <path d="M20 59L27 17H43L50 59Z" fill="#fff3cd"/>
 <path d="M26 23L44 24 46 33 24 32ZM23 43H47L49 51H21Z" fill="#df5343"/>
 <path d="M20 18H50L35 5Z" fill="#743b43"/>
 <rect fill="#1c3d55" x="30" y="14" width="10" height="7"/>
 <path fill="#fff7ad" d="M39 17L165 4V33Z" opacity=".32"/>
 <g transform={"translate("+ (72 + Math.min(moves,45)*5) +" 42)"}>
  <path d="M-17 2H19L9 11H-9Z" fill="#ffc54d"/>
  <path d="M-14 0L0-26V0Z" fill="#ff6a56"/><path d="M3 0V-20L18 0Z" fill="#fffbdf"/>
 </g>
 <path fill="none" stroke="#353c55" stroke-width="2" d="M285 18q4-4 8 0q3-4 8 0M188 11q4-4 8 0q3-4 8 0"/>
 </svg>
}