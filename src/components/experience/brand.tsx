export function SoulMark() {
  return <span className="soul-mark" dir="ltr"><b>S</b>oul</span>;
}

export function Ribbon() {
  return <svg aria-hidden="true" className="soul-ribbon" viewBox="0 0 760 240" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="warm" x1="0%" y1="70%" x2="95%" y2="15%">
        <stop stopColor="#ff3d19"/><stop offset=".37" stopColor="#ffae16"/><stop offset=".72" stopColor="#ff4d1f"/><stop offset="1" stopColor="#ed1761"/>
      </linearGradient>
      <linearGradient id="rose"><stop stopColor="#ff6516"/><stop offset=".44" stopColor="#ff2857"/><stop offset="1" stopColor="#e90082"/></linearGradient>
      <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".75" fill="#680625" opacity=".35"/></pattern>
      <path id="loop" d="M56-10C-55 94 99 102 172 149S337 274 378 146C417 31 306-60 262-116Z"/>
      <path id="bloom" d="M518 289C352 202 496 84 594 42C716-9 788 52 856 159L843 299Z"/>
      <clipPath id="petals"><use href="#bloom"/></clipPath>
    </defs>
    <use href="#loop" fill="url(#warm)"/><use href="#loop" fill="url(#dots)"/>
    {Array.from({length:28},(_,i)=><path key={i} d={`M${40+8*i} -20 Q${65+6*i} ${136-i*3} 255 ${198-i*3} T350 -50`} fill="none" stroke="#fd4c34" opacity=".23" strokeWidth="1.1"/>)}
    <use href="#bloom" fill="url(#rose)"/>
    <g clipPath="url(#petals)" opacity=".32" stroke="#83143d" fill="none">
      {Array.from({length:19},(_,i)=><g key={i} transform={`rotate(${i*20} 670 229)`}><path d="M670 211Q665 60 634 15M670 130L641 94M660 75L674 39" strokeWidth="1.8"/></g>)}
    </g>
  </svg>;
}
