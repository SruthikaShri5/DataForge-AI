export function ExplainIllustration({ className = "w-full h-48" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="320" height="200" rx="16" fill="#fff7ed"/>
      {/* Document */}
      <rect x="40" y="30" width="140" height="155" rx="10" fill="white" stroke="#fed7aa" strokeWidth="2"/>
      <rect x="40" y="30" width="140" height="32" rx="10" fill="#f97316"/>
      <rect x="40" y="50" width="140" height="12" fill="#f97316"/>
      <text x="110" y="51" textAnchor="middle" fill="white" fontSize="9" fontWeight="bold">SHAP Analysis</text>
      {/* Feature bars */}
      {[
        { y: 80,  w: 90, label: "feature_3", color: "#fb923c" },
        { y: 98,  w: 70, label: "feature_1", color: "#fdba74" },
        { y: 116, w: 55, label: "feature_7", color: "#fed7aa" },
        { y: 134, w: 40, label: "feature_0", color: "#ffedd5" },
        { y: 152, w: 25, label: "feature_5", color: "#fff7ed" },
      ].map((b, i) => (
        <g key={i}>
          <text x="55" y={b.y + 8} fill="#78350f" fontSize="7">{b.label}</text>
          <rect x="112" y={b.y} width={b.w} height="12" rx="3" fill={b.color} stroke="#fed7aa" strokeWidth="0.5"/>
        </g>
      ))}
      {/* Lightbulb */}
      <circle cx="245" cy="85" r="38" fill="#fff7ed" stroke="#fed7aa" strokeWidth="2"/>
      <ellipse cx="245" cy="80" rx="18" ry="22" fill="#fbbf24"/>
      <rect x="235" y="100" width="20" height="6" rx="2" fill="#f59e0b"/>
      <rect x="237" y="108" width="16" height="6" rx="2" fill="#f59e0b"/>
      <line x1="245" y1="55" x2="245" y2="48" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="224" y1="62" x2="220" y2="57" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round"/>
      <line x1="266" y1="62" x2="270" y2="57" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round"/>
      <line x1="218" y1="80" x2="210" y2="80" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round"/>
      <line x1="272" y1="80" x2="280" y2="80" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round"/>
      {/* Stars */}
      <circle cx="200" cy="150" r="5" fill="#fbbf24" opacity="0.6"/>
      <circle cx="290" cy="140" r="4" fill="#f97316" opacity="0.5"/>
      <circle cx="275" cy="170" r="3" fill="#fbbf24" opacity="0.6"/>
    </svg>
  )
}
