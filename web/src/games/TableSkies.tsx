export function NightView({theme,stage}:{theme:"ocean"|"festival"|"pond"|"bastion",stage:number}){
 const scene=theme==="festival",sea=theme==="ocean",pond=theme==="pond",castle=theme==="bastion";
 const water=sea?"#168eae":pond?"#327670":scene?"#4c4167":"#567455";
 return <svg viewBox="0 0 320 47" class="t42-sky" aria-hidden="true">
 <rect width="320" height="47" fill={scene?"#22224d":stage===0?sea?"#80d5ee":pond?"#f5c48e":"#9fcaaf":stage===1?"#d59598":"#383468"}/>
 <circle cx={212+stage*36} cy="25" r="17" fill="#fff2af"/>
 <path d="M0 31Q39 8 71 25L103 11L140 26L168 16L199 31L246 27L283 11L320 28V46H0Z" fill={scene?"#54375e":sea?"#4997a3":"#4c7966"}/>
 <path d="M0 33Q83 25 154 32T320 29V48H0Z" fill={water}/>
 {Array.from({length:12},(_,i)=><path d={"M"+(i*69%320)+" "+(35+i*7%11)+"h"+(i%2?13:6)} stroke="#ffe49c" stroke-width="1.3" opacity=".6"/>)}
 {scene&&<>
 <path d="M0 1Q80 22 160 4Q240 22 320 1" stroke="#ffd26f" fill="none" stroke-width="2"/>
 {Array.from({length:9},(_,i)=><g transform={"translate("+(19+i*35)+" "+(18+5*Math.sin(i*0.8)**2)+")"}>
 <path d="M0-13V18" stroke="#f5c161" stroke-width="2"/><rect x="-5" y="-12" width="10" height="24" fill="#ffcc65"/>
 <ellipse rx="11" ry="9.5" fill={i%3===stage?"#ff9e49":"#df403b"} stroke="#ffb460" stroke-width="1.3"/>
 <ellipse rx="5" ry="9" fill="#ffce63" opacity=".5"/>
 </g>)}</>}
 {castle && Array.from({length:4},(_,i)=><g transform={"translate("+(i*80+15)+" 5)"}>
 <path d="M0 0H8V6H16V0H24V6H32V0H40V11L35 15V33H5V15L0 11Z" fill={i%2?"#31527a":"#b44a47"} stroke="#3f3344" stroke-width="1.8"/>
 <path d="M14 34V25a6 6 0 0 1 12 0V34ZM5 12H35" fill="#fff1b1" stroke="#f5ca7d" stroke-width="2"/>
 </g>)}
 {pond&&<>
 <path d="M27 30C75 8 122 6 167 30M27 22C75 0 122 -2 167 22M29 32V16M64 20V5M99 17V2M134 21V5M166 32V18" stroke="#9a343a" stroke-width="4" fill="none"/>
 {[14,192,284,307].map(x=><g transform={"translate("+x+" 23)"}><path d="M0 10V-8" stroke="#44312d" stroke-width="4"/><path d="M-10 5L0-23L10 5Z" fill="#17463c"/></g>)}
 </>}
 {sea&&<>
 <g transform={"translate("+(30+stage*64)+" 22)"}>
 <rect x="24" y="-16" width="10" height="7" rx="1" fill="#334869"/>
 <path d="M3-3L-8-9V8L3 4Z" fill="#ff6d38"/>
 <rect width="60" x="0" y="-11" height="24" rx="12" fill="#ffc753" stroke="#514451" stroke-width="1.8"/>
 {[14,30,46].map(x=><circle cx={x} cy="1" r="5" fill="#316c87" stroke="#fff3cb" stroke-width="1.7"/>)}
 </g>
 {[89,106,234,251,289].map((x,i)=><path transform={"translate("+x+" "+(11+9*(i%2))+")"} d="M-7-3L-3 0Q1-7 9 0Q2 6 -3 1L-7 4Z" fill="#176483"/>)}
 </>}
 </svg>
}