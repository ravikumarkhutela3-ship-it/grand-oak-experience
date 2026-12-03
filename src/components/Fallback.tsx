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
        <rect x="156" y="82" width="328" height="410" fill="#e8dfcc" />
        <rect x="281" y="54" width="40" height="438" fill="#2b4a38" />
        {Array.from({ length: 8 }, (_, i) => {
          const y = 92 + i * 43
          return (
            <g key={i}>
              <rect x="152" y={y + 38} width="336" height="5" fill="#f7f2e6" />
              {[168, 364].map((x) => (
                <g key={x}>
                  <rect x={x} y={y + 3} width="46" height="35" fill="#4a6668" />
                  <rect x={x - 5} y={y + 25} width="56" height="15" fill="#cfe3de" opacity=".55" />
                  <rect x={x - 5} y={y + 23} width="56" height="3" fill="#9a7448" />
                </g>
              ))}
              {[232, 334, 430].map((x) => <rect key={x} x={x} y={y + 7} width="30" height="27" fill="#4a6668" />)}
            </g>
          )
        })}
        <rect x="150" y="74" width="340" height="10" fill="#f7f2e6" />
        <rect x="186" y="436" width="130" height="8" fill="#9a7448" />
        <rect x="212" y="446" width="78" height="46" fill="#4a6668" />
        <rect x="130" y="490" width="380" height="8" fill="#b3a58d" />
      </svg>
    </div>
  )
}
