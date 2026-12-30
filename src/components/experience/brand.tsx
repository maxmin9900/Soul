export function SoulMark() {
  return <span className="soul-mark" dir="ltr">
    <svg viewBox="0 0 36 36" aria-hidden="true" width="1.15em" height="1.15em">
      {Array.from({length:12},(_,i)=><ellipse key={i} cx="18" cy="8" rx="2.1" ry="7.4" transform={`rotate(${i*30} 18 18)`} fill={i%3===0?"#bfbaff":"#8572ff"}/>)}
    </svg>Soul</span>;
}

export function Ribbon() {
  return <svg aria-hidden="true" className="soul-ribbon" viewBox="0 0 760 240" preserveAspectRatio="xMidYMid slice" fill="none">
    {Array.from({length:42},(_,i)=><path key={i}
      d={`M-20 ${54+i*6} C230 ${-160+i*8} 340 ${445-i*4} 535 ${132-i*3} S810 ${174+i*9} 880 40`}
      stroke={i%5===0?"#80efe8":"#c6beff"} opacity={.16+i*.009} strokeWidth="1.15"/>)}
  </svg>;
}
