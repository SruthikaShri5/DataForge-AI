export function ModelIllustration({ className = "w-full h-48" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" rx="16" fill="#eff6ff"/>
      {/* Neural network nodes */}
      {/* Layer 1 */}
      {[50,90,130].map((y,i) => (
        <circle key={`l1-${i}`} cx="70" cy={y} r="14" fill="white" stroke="#93c5fd" strokeWidth="2"/>
      ))}
      {/* Layer 2 */}
      {[40,80,120,160].map((y,i) => (
        <circle key={`l2-${i}`} cx="160" cy={y} r="14" fill="white" stroke="#3b82f6" strokeWidth="2"/>
      ))}
      {/* Layer 3 */}
      {[70,110,150].map((y,i) => (
        <circle key={`l3-${i}`} cx="250" cy={y} r="14" fill="white" stroke="#93c5fd" strokeWidth="2"/>
      ))}
      {/* Connections L1->L2 */}
      {[50,90,130].map(y1 => [40,80,120,160].map(y2 => (
        <line key={`${y1}-${y2}`} x1="84" y1={y1} x2="146" y2={y2} stroke="#bfdbfe" strokeWidth="1" opacity="0.8"/>
      )))}
      {/* Connections L2->L3 */}
      {[40,80,120,160].map(y1 => [70,110,150].map(y2 => (
        <line key={`${y1}x${y2}`} x1="174" y1={y1} x2="236" y2={y2} stroke="#bfdbfe" strokeWidth="1" opacity="0.8"/>
      )))}
      {/* Active nodes highlight */}
      <circle cx="70" cy="90" r="14" fill="#3b82f6" stroke="#2563eb" strokeWidth="2"/>
      <circle cx="160" cy="80" r="14" fill="#3b82f6" stroke="#2563eb" strokeWidth="2"/>
      <circle cx="250" cy="110" r="14" fill="#3b82f6" stroke="#2563eb" strokeWidth="2"/>
      {/* Output label */}
      <rect x="268" y="98" width="44" height="24" rx="8" fill="#3b82f6"/>
      <text x="290" y="114" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">0.94</text>
      {/* Trophy */}
      <path d="M152 168 h16 l-4 12 h-8 z" fill="#fbbf24"/>
      <path d="M148 160 q0-10 12-10 q12 0 12 10 l-2 8 h-20 z" fill="#f59e0b"/>
      <rect x="155" y="180" width="10" height="4" rx="1" fill="#f59e0b"/>
      <text x="160" y="196" textAnchor="middle" fill="#d97706" fontSize="7" fontWeight="bold">BEST</text>
    </svg>
  )
}
