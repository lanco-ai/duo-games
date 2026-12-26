export function RopeField({ seat,drift,a,b,phase }: {seat:number;drift:number;a?:boolean;b?:boolean;phase:number}){
 const suit=(r:boolean)=>r===!!seat?"#fa776a":"#44aceb";
 return <svg viewBox="0 0 340 210" width="100%" aria-hidden="true">
 <defs>
 <linearGradient id="valleyr" x2="0" y2="1"><stop stop-color={['#72ceed','#e9816b','#363a80'][phase]}/><stop offset="1" stop-color="#f9edbc"/></linearGradient>
 <pattern id="braid42" width="9" height="12" patternUnits="userSpaceOnUse"><path fill="#f5d299" d="M0 0h9v12H0Z"/><path stroke="#b67541" stroke-width="3" d="M-3 0l6 12M6 0l6 12"/></pattern>
 </defs>
 <rect width="340" height="210" fill="url(#valleyr)"/>
 <circle cx={245-60*phase} cy="46" r="25" fill="#ffefbf"/>
 <path fill="#71a9af" d="M0 88L35 36L75 84L135 20L202 95L260 64L282 76L340 20V135H0"/>
 <path d="M102 55L135 20L172 61L143 48L133 53L121 42Z" fill="#fff3cc"/>
 <path d="M0 86Q75 59 170 111Q252 59 340 89V210H0Z" fill="#497c74"/>
 {Array.from({length:13},(_,i)=><path d="M-18 0L-8 -17H-13L0 -40L13 -17H8L18 0Z" transform={"translate("+i*29+" "+(110+(i%3)*9)+") scale("+(.58+i%4*.14)+")"} fill={i%2?"#396453":"#2b5758"}/>)}
 <path d="M0 133L340 127V210H0Z" fill="#52bbc4"/>
 <path d="M164 159h19m-43 16h26m10 13h44m-112 7h40" stroke="#c6ffff" stroke-linecap="round" stroke-width="3"/>
 {[false,true].map(r=><g transform={r?"translate(340 0) scale(-1 1)":""}>
 <path fill="#965439" d="M0 153H130L115 182L66 189L57 210H0Z"/>
 <path fill="#78ae58" stroke="#43644d" stroke-width="3" d="M0 150Q38 136 126 142Q145 145 125 161L0 174"/>
 <path d="M7 133H130" stroke="#ffdc7a" stroke-width="9" stroke-dasharray="8 6"/>
 <g style={{transform:"translateX("+(r?1:-1)*drift*32+"px)",transition:"transform .2s"}}>
 <ellipse cx="65" cy="151" rx="42" ry="7" fill="#23373366"/>
 <g stroke="#502d24" stroke-width="3.3" fill={r? suit(true):suit(false)}>
 <path d="M42 120L33 146H54L59 127M65 122L76 146H96L82 121" stroke-width="10" stroke-linecap="round" fill="none"/>
 <path d="M35 111Q28 130 57 136Q101 137 80 100L58 80Z"/>
 <g fill={r!==!!seat?"#f6ddac":"#f29667"}>
 {r===!!seat?<path d="M19 73L16 40L45 56L70 38L69 76Z"/>:<><circle cx="22" cy="60" r="14"/><circle cx="61" cy="51" r="14"/></>}
 <path d="M18 94C1 57 57 34 74 72Q91 107 52 111Q28 112 18 94"/>
 <ellipse cx="60" cy="89" rx="19" ry="14" fill="#fff2ce"/>
 <path d="M36 78l8 3-6 5m23-16 7 3-5 4m-9 7 8-2-2 5Z" stroke-linejoin="round" stroke-linecap="round"/>
 </g>
 <path d="M42 103Q49 122 91 117" stroke-linecap="round" stroke-width="15"/>
 </g></g></g>)}
 <rect x={71-drift*32} width="198" y="113" rx="4" height="9" stroke="#743d20" stroke-width="2" fill="url(#braid42)"/>
 {[a,b].map((guard,i)=><g transform={"translate("+(i?245:95)+" 117)"}><ellipse cx={-drift*32} cy="0" rx="9" ry="10" fill="#fbcb89" stroke="#492f22" stroke-width="3"/>{guard&&<path d="M-22 -6Q-22 32 0 38Q22 32 22 -6L0 -14Z" fill="#91deffb3" stroke="#fff" stroke-width="3"/>}</g>)}
 <path d="M170 82V164" stroke="#fff8c7" stroke-dasharray="4 4" stroke-width="2"/>
 <g style={{transform:"translateX("+(-drift*72)+"px)",transition:"transform .2s"}}><path d="M160 113L158 149L170 142L182 149L180 113Z" fill="#ee3547" stroke="#792532" stroke-width="2"/><circle cx="170" cy="116" r="8" fill="#ff5761" stroke="#fff1ca" stroke-width="3"/></g>
 </svg>
}