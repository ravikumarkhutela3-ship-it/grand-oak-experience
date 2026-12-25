/** Static elevation drawing shown when WebGL is not available. */
export function Fallback() {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(#b4c9d4,#ece7da_72%,#8d9a6e_72%,#77845a)]">
      <svg viewBox="0 0 640 520" preserveAspectRatio="xMidYMax meet" className="absolute bottom-[10%] left-0 h-[54%] w-full" role="img" aria-label="Illustrative drawing of a residential building">
        {[70, 118, 522, 574].map((x, i) => (
          <g key={x}>
            <rect x={x - 4} y={450} width="8" height="42" fill="#6d5844" />
            <circle cx={x} cy={430 - (i % 2) * 14} r={34} fill={i % 2 ? '#6a8049' : '#586f41'} />
          </g>
        ))}
        <rect x="156" y="82" width="328" height="354" fill="#e2d9c7" />
        {[156, 361].map((x) => <rect key={x} x={x} y="82" width="61" height="354" fill="#a3947c" />)}
        {[217, 423].map((x) => <rect key={x} x={x} y="82" width={x === 217 ? 54 : 61} height="354" fill="#94664f" />)}
        <rect x="271" y="54" width="34" height="382" fill="#4b5f50" />
        <rect x="279" y="84" width="19" height="352" fill="#d8d2c4" />
        {Array.from({ length: 8 }, (_, i) => {
          const y = 84 + i * 44
          return (
            <g key={i}>
              {[164, 369].map((x) => (
                <g key={x}>
                  <rect x={x} y={y + 9} width="34" height="33" fill="#3f5256" />
                  <rect x={x + 39} y={y + 14} width="9" height="15" fill="#3f5256" />
                  {Array.from({ length: 16 }, (_, k) => <rect key={k} x={x - 8 + k * 4} y={y + 28} width="1" height="13" fill="#2c2f32" />)}
                  <rect x={x - 9} y={y + 26} width="62" height="2" fill="#84694b" />
                </g>
              ))}
              {[[231, 26], [317, 32], [434, 29], [472, 8]].map(([x, w]) => (
                <g key={x}>
                  <rect x={x} y={y + 13} width={w} height={w < 10 ? 11 : 20} fill="#3f5256" />
                  <rect x={x - 3} y={y + 9} width={w + 6} height="2" fill="#f1ece0" />
                  {w > 10 && <rect x={x + w / 2} y={y + 13} width="1.5" height="20" fill="#2c2f32" />}
                </g>
              ))}
              <rect x="152" y={y + 41} width="336" height="4" fill="#ece6d9" />
            </g>
          )
        })}
        <rect x="150" y="72" width="340" height="12" fill="#ece6d9" />
        <rect x="277" y="36" width="24" height="18" fill="#e2d9c7" />
        <rect x="156" y="436" width="328" height="54" fill="#4a4a45" />
        {[158, 194, 340, 382, 424, 476].map((x) => <rect key={x} x={x} y="436" width="6" height="54" fill="#e2d9c7" />)}
        <rect x="234" y="444" width="114" height="8" fill="#84694b" />
        <rect x="256" y="452" width="70" height="38" fill="#8fa09c" />
        {[238, 336].map((x) => <rect key={x} x={x} y="452" width="8" height="38" fill="#c2b093" />)}
        <rect x="130" y="490" width="380" height="8" fill="#b3a58d" />
      </svg>
    </div>
  )
}
