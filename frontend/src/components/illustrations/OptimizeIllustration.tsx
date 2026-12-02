export function OptimizeIllustration({ className = "w-full h-48" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" rx="16" fill="#faf5ff"/>
      {/* Gear large */}
      <circle cx="130" cy="100" r="38" fill="white" stroke="#d8b4fe" strokeWidth="2"/>
      <circle cx="130" cy="100" r="20" fill="#f5f3ff" stroke="#c4b5fd" strokeWidth="2"/>
      <circle cx="130" cy="100" r="8" fill="#7c3aed"/>
      {/* Gear teeth */}
      {[0,45,90,135,180,225,270,315].map((deg,i) => {
        const r = deg * Math.PI / 180
        const x1 = 130 + 38 * Math.cos(r)
        const y1 = 100 + 38 * Math.sin(r)
        const x2 = 130 + 46 * Math.cos(r)
        const y2 = 100 + 46 * Math.sin(r)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c4b5fd" strokeWidth="6" strokeLinecap="round"/>
      })}
      {/* Gear small */}
      <circle cx="210" cy="70" r="24" fill="white" stroke="#d8b4fe" strokeWidth="2"/>
      <circle cx="210" cy="70" r="12" fill="#f5f3ff" stroke="#c4b5fd" strokeWidth="1.5"/>
      <circle cx="210" cy="70" r="5" fill="#a78bfa"/>
      {[0,60,120,180,240,300].map((deg,i) => {
        const r = deg * Math.PI / 180
        const x1 = 210 + 24 * Math.cos(r)
        const y1 = 70 + 24 * Math.sin(r)
        const x2 = 210 + 30 * Math.cos(r)
        const y2 = 70 + 30 * Math.sin(r)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#c4b5fd" strokeWidth="5" strokeLinecap="round"/>
      })}
      {/* Arrow trend */}
      <polyline points="220,155 240,135 255,145 280,118" stroke="#7c3aed" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <polygon points="280,118 272,122 276,130" fill="#7c3aed"/>
      {/* Sparkles */}
      <circle cx="60" cy="50" r="4" fill="#c4b5fd" opacity="0.6"/>
      <circle cx="285" cy="75" r="3" fill="#a78bfa" opacity="0.6"/>
      <circle cx="290" cy="165" r="5" fill="#c4b5fd" opacity="0.4"/>
    </svg>
  )
}
