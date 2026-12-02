import Plot from 'react-plotly.js'
export function BeforeAfterChart({before,after,taskType}:{before:Record<string,number|null>;after:Record<string,number|null>;taskType:string}) {
  const isClass=taskType==='classification'
  const metrics=isClass?['f1','accuracy','precision','recall']:['r2','rmse','mae']
  const labels=metrics.filter(m=>before[m]!=null&&after[m]!=null)
  if (!labels.length) return <div className="text-sm py-6 text-center" style={{color:'var(--text-muted)'}}>No metrics available</div>
  const allVals=[...labels.map(m=>before[m] as number),...labels.map(m=>after[m] as number)].filter(v=>v!=null&&isFinite(v))
  const maxVal=allVals.length?Math.max(...allVals)*1.15:1.1
  return (
    <Plot data={[
      {type:'bar',name:'Before (Baseline)',x:labels.map(l=>l.toUpperCase()),y:labels.map(m=>before[m] as number),
        marker:{color:'rgba(255,255,255,0.12)'},text:labels.map(m=>(before[m] as number).toFixed(4)),
        textposition:'outside',textfont:{color:'#4D6080',size:10}},
      {type:'bar',name:'After (Optimized)',x:labels.map(l=>l.toUpperCase()),y:labels.map(m=>after[m] as number),
        marker:{color:'#14B8A6',opacity:0.85},text:labels.map(m=>(after[m] as number).toFixed(4)),
        textposition:'outside',textfont:{color:'#5EEAD4',size:10}},
    ]}
    layout={{barmode:'group',height:255,margin:{t:6,b:46,l:38,r:16},
      xaxis:{color:'#4D6080',tickfont:{color:'#8B9FBE'},gridcolor:'rgba(255,255,255,0.04)'},
      yaxis:{color:'#4D6080',gridcolor:'rgba(255,255,255,0.04)',range:[0,maxVal]},
      legend:{orientation:'h',y:-0.28,font:{color:'#8B9FBE',size:11},bgcolor:'transparent'},
      paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Inter',color:'#8B9FBE'}}}
    config={{displayModeBar:false,responsive:true}} style={{width:'100%'}}/>
  )
}
