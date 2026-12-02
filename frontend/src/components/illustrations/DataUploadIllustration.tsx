export function DataUploadIllustration({ className = "w-full h-48" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 320 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Background */}
      <rect width="320" height="200" rx="16" fill="#eef2ff"/>
      {/* Cloud */}
      <ellipse cx="160" cy="80" rx="55" ry="32" fill="white" stroke="#c7d2fe" strokeWidth="2"/>
      <ellipse cx="130" cy="88" rx="32" ry="22" fill="white" stroke="#c7d2fe" strokeWidth="2"/>
      <ellipse cx="190" cy="88" rx="30" ry="20" fill="white" stroke="#c7d2fe" strokeWidth="2"/>
      {/* Arrow up */}
      <line x1="160" y1="130" x2="160" y2="95" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round"/>
      <polyline points="148,108 160,95 172,108" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      {/* CSV file */}
      <rect x="120" y="140" width="80" height="52" rx="8" fill="white" stroke="#c7d2fe" strokeWidth="2"/>
      <rect x="120" y="140" width="80" height="18" rx="8" fill="#4f46e5"/>
      <rect x="120" y="150" width="80" height="8" fill="#4f46e5"/>
      <text x="160" y="153" textAnchor="middle" fill="white" fontSize="8" fontWeight="bold">.CSV</text>
      {/* Rows */}
      {[165,175,183].map((y,i) => (
        <g key={i}>
          <rect x="128" y={y} width="28" height="4" rx="2" fill="#e0e7ff"/>
          <rect x="162" y={y} width="30" height="4" rx="2" fill="#e0e7ff"/>
        </g>
      ))}
      {/* Sparkles */}
      <circle cx="80" cy="60" r="4" fill="#a5b4fc" opacity="0.7"/>
      <circle cx="240" cy="55" r="3" fill="#c4b5fd" opacity="0.7"/>
      <circle cx="265" cy="130" r="5" fill="#a5b4fc" opacity="0.5"/>
      <circle cx="55" cy="140" r="3" fill="#c4b5fd" opacity="0.5"/>
    </svg>
  )
}
