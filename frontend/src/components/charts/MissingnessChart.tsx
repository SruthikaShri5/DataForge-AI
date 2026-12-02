import Plot from 'react-plotly.js'
import type { FeatureStat } from '../../types'
export function MissingnessChart({features}:{features:Record<string,FeatureStat>}) {
  const missing=Object.values(features).filter(f=>f.null_pct>0).sort((a,b)=>b.null_pct-a.null_pct).slice(0,20)
  if (!missing.length) return <div className="flex items-center justify-center h-20 text-sm font-semibold gap-2" style={{color:'var(--teal)'}}>✓ No missing values</div>
  return (
    <Plot data={[{type:'bar',orientation:'h',y:missing.map(f=>f.name),x:missing.map(f=>f.null_pct),
      marker:{color:missing.map(f=>f.null_pct>30?'#F87171':f.null_pct>10?'#F59E0B':'#14B8A6'),opacity:0.85},
      text:missing.map(f=>`${f.null_pct.toFixed(1)}%`),textposition:'outside',textfont:{color:'#8B9FBE',size:10},
    }]}
    layout={{height:Math.max(140,missing.length*28),margin:{t:4,b:30,l:115,r:52},
      xaxis:{title:{text:'Missing %',font:{color:'#4D6080',size:10}},color:'#4D6080',gridcolor:'rgba(255,255,255,0.05)',range:[0,110]},
      yaxis:{color:'#8B9FBE',tickfont:{size:10}},
      paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Inter',color:'#8B9FBE'}}}
    config={{displayModeBar:false,responsive:true}} style={{width:'100%'}}/>
  )
}
