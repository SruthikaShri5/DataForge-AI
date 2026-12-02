export function AnalysisIllustration({ className = "w-full h-48" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" rx="16" fill="#f0fdf4"/>
      {/* Bar chart */}
      <rect x="40" y="140" width="20" height="40" rx="4" fill="#34d399"/>
      <rect x="68" y="110" width="20" height="70" rx="4" fill="#10b981"/>
      <rect x="96" y="90" width="20" height="90" rx="4" fill="#059669"/>
      <rect x="124" y="120" width="20" height="60" rx="4" fill="#34d399"/>
      <rect x="152" y="75" width="20" height="105" rx="4" fill="#10b981"/>
      {/* Axis */}
      <line x1="35" y1="180" x2="185" y2="180" stroke="#a7f3d0" strokeWidth="2"/>
      <line x1="35" y1="60" x2="35" y2="180" stroke="#a7f3d0" strokeWidth="2"/>
      {/* Magnifier */}
      <circle cx="240" cy="100" r="45" fill="white" stroke="#a7f3d0" strokeWidth="2.5"/>
      <circle cx="240" cy="100" r="35" fill="#f0fdf4" stroke="#6ee7b7" strokeWidth="1.5"/>
      {/* Mini chart inside magnifier */}
      <rect x="220" y="115" width="8" height="15" rx="2" fill="#34d399"/>
      <rect x="232" y="105" width="8" height="25" rx="2" fill="#10b981"/>
      <rect x="244" y="95" width="8" height="35" rx="2" fill="#059669"/>
      <rect x="256" y="108" width="8" height="22" rx="2" fill="#34d399"/>
      {/* Magnifier handle */}
      <line x1="276" y1="136" x2="295" y2="155" stroke="#059669" strokeWidth="3.5" strokeLinecap="round"/>
      {/* Tick marks */}
      <text x="49" y="195" fill="#6ee7b7" fontSize="7">Q1</text>
      <text x="77" y="195" fill="#6ee7b7" fontSize="7">Q2</text>
      <text x="105" y="195" fill="#6ee7b7" fontSize="7">Q3</text>
      <text x="133" y="195" fill="#6ee7b7" fontSize="7">Q4</text>
    </svg>
  )
}
