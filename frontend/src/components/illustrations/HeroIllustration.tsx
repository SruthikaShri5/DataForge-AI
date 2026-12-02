export function HeroIllustration({ className = "w-full" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 560 380" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Background card */}
      <rect x="20" y="20" width="520" height="340" rx="24" fill="white" stroke="#e0e7ff" strokeWidth="2"/>

      {/* Top header bar */}
      <rect x="20" y="20" width="520" height="52" rx="24" fill="#4f46e5"/>
      <rect x="20" y="52" width="520" height="20" fill="#4f46e5"/>
      <circle cx="52" cy="46" r="8" fill="white" opacity="0.3"/>
      <circle cx="76" cy="46" r="8" fill="white" opacity="0.3"/>
      <circle cx="100" cy="46" r="8" fill="white" opacity="0.3"/>
      <text x="280" y="51" textAnchor="middle" fill="white" fontSize="11" fontWeight="bold">DataForge AI — Dataset Analysis</text>

      {/* Left panel — fingerprint stats */}
      <rect x="36" y="88" width="155" height="255" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
      <text x="113" y="108" textAnchor="middle" fill="#4f46e5" fontSize="9" fontWeight="bold">FINGERPRINT</text>
      {[
        ["Rows",        "3,000"],
        ["Features",    "19"],
        ["Missing",     "8.2%"],
        ["Imbalance",   "High"],
        ["Outliers",    "Moderate"],
        ["Redundancy",  "Low"],
        ["Health",      "86/100"],
      ].map(([k, v], i) => (
        <g key={k}>
          <rect x="44" y={120 + i * 30} width="139" height="22" rx="6" fill="white" stroke="#e2e8f0" strokeWidth="1"/>
          <text x="54" y={135 + i * 30} fill="#64748b" fontSize="8">{k}</text>
          <text x="174" y={135 + i * 30} textAnchor="end" fill="#1e293b" fontSize="8" fontWeight="bold">{v}</text>
        </g>
      ))}

      {/* Center — bar chart */}
      <rect x="207" y="88" width="175" height="140" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
      <text x="295" y="108" textAnchor="middle" fill="#4f46e5" fontSize="9" fontWeight="bold">CLASS DISTRIBUTION</text>
      <rect x="230" y="195" width="28" height="22" rx="3" fill="#6366f1"/>
      <rect x="270" y="175" width="28" height="42" rx="3" fill="#4f46e5"/>
      <rect x="310" y="185" width="28" height="32" rx="3" fill="#818cf8"/>
      <rect x="350" y="192" width="28" height="25" rx="3" fill="#a5b4fc"/>
      <line x1="220" y1="218" x2="390" y2="218" stroke="#e2e8f0" strokeWidth="1.5"/>
      <text x="244" y="228" fill="#94a3b8" fontSize="7">A</text>
      <text x="284" y="228" fill="#94a3b8" fontSize="7">B</text>
      <text x="324" y="228" fill="#94a3b8" fontSize="7">C</text>
      <text x="364" y="228" fill="#94a3b8" fontSize="7">D</text>

      {/* Pipeline leaderboard */}
      <rect x="207" y="242" width="175" height="88" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
      <text x="295" y="260" textAnchor="middle" fill="#4f46e5" fontSize="9" fontWeight="bold">PIPELINE LEADERBOARD</text>
      {[
        ["🏆 RandomForest+SMOTE", "0.891", "#059669"],
        ["   XGBoost+Weights",    "0.874", "#0891b2"],
        ["   LogisticReg",        "0.842", "#6366f1"],
      ].map(([name, score, color], i) => (
        <g key={i}>
          <rect x="216" y={267 + i * 20} width={Number(score) * 145} height="13" rx="3" fill={color} opacity="0.2"/>
          <rect x="216" y={267 + i * 20} width={Number(score) * 145} height="13" rx="3" fill={color} opacity="0.4"/>
          <text x="221" y={277 + i * 20} fill="#1e293b" fontSize="7">{name}</text>
          <text x="377" y={277 + i * 20} textAnchor="end" fill={color} fontSize="7" fontWeight="bold">{score}</text>
        </g>
      ))}

      {/* Right panel — health gauge */}
      <rect x="398" y="88" width="126" height="255" rx="12" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1.5"/>
      <text x="461" y="108" textAnchor="middle" fill="#4f46e5" fontSize="9" fontWeight="bold">HEALTH SCORE</text>
      {/* Donut */}
      <circle cx="461" cy="155" r="38" fill="none" stroke="#e2e8f0" strokeWidth="10"/>
      <circle cx="461" cy="155" r="38" fill="none" stroke="#10b981" strokeWidth="10"
        strokeDasharray="213" strokeDashoffset="30" strokeLinecap="round"
        transform="rotate(-90 461 155)"/>
      <text x="461" y="151" textAnchor="middle" fill="#1e293b" fontSize="14" fontWeight="bold">86</text>
      <text x="461" y="163" textAnchor="middle" fill="#64748b" fontSize="8">/100</text>
      <text x="461" y="175" textAnchor="middle" fill="#10b981" fontSize="9" fontWeight="bold">Grade A</text>
      {/* Risk badges */}
      {[
        ["Missing Data", "#f59e0b"],
        ["Imbalance",    "#ef4444"],
        ["Redundancy",   "#22c55e"],
        ["Leakage",      "#22c55e"],
      ].map(([label, color], i) => (
        <g key={label as string}>
          <circle cx="412" cy={205 + i * 26} r="4" fill={color as string}/>
          <text x="422" y={209 + i * 26} fill="#475569" fontSize="8">{label as string}</text>
        </g>
      ))}

      {/* Bottom action button */}
      <rect x="140" y="348" width="280" height="0" rx="8" fill="#4f46e5" opacity="0"/>
    </svg>
  )
}
