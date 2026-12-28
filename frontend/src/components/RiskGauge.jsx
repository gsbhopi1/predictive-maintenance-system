// The semicircle spans 0–100%. The small white line marks the decision threshold.
export default function RiskGauge({ result }) {
  const score = result?.model_probability
  const alert = result?.prediction === 1
  const arc = 'M 31 156 A 137 137 0 0 1 305 156'
  const color = alert ? '#fb7185' : '#34d399'

  return (
    <svg className="mx-auto w-full max-w-[clamp(21.25rem,23vw,25rem)]" viewBox="0 0 336 184" aria-hidden="true">
      {Array.from({ length: 41 }, (_, i) => (
        <line key={i} x1="11" x2={i % 5 === 0 ? 19 : 15} y1="156" y2="156"
          stroke={i % 5 === 0 ? '#94a3b8' : '#475569'} strokeWidth="1.5"
          transform={`rotate(${i * 4.5} 168 156)`} />
      ))}
      <path d={arc} fill="none" stroke="#263447" strokeWidth="14" />
      {result && (
        <>
          <path d={arc} fill="none" stroke={color} strokeWidth="14"
            pathLength="100" strokeDasharray={`${score * 100} 100`} />
          <line x1="20" x2="42" y1="156" y2="156" stroke="white" strokeWidth="2"
            transform={`rotate(${result.threshold * 180} 168 156)`} />
        </>
      )}
      <g textAnchor="middle" fill="#94a3b8" fontSize="12">
        <text x="31" y="177">0%</text>
        <text x="305" y="177">100%</text>
        <text x="168" y="145" fontSize="10" letterSpacing="1.6">FAILURE PROBABILITY</text>
        <text x="168" y="121" fill={result ? color : '#64748b'}
          fontSize="40" fontWeight="650" letterSpacing="-1.5">
          {result ? (score * 100).toFixed(2) + '%' : '—'}
        </text>
      </g>
    </svg>
  )
}
