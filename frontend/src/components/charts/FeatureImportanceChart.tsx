import Plot from 'react-plotly.js'
export function FeatureImportanceChart({importance,title='Feature Importance'}:{importance:Record<string,number>;title?:string}) {
  const entries=Object.entries(importance).sort((a,b)=>b[1]-a[1]).slice(0,15)
  if (!entries.length) return <div className="text-sm py-8 text-center" style={{color:'var(--text-muted)'}}>Feature importance not available</div>
  const maxVal=entries[0][1]
  const colors=entries.map(([,v])=>{const r=v/maxVal;return r>0.7?'#14B8A6':r>0.4?'#38BDF8':r>0.2?'#8B5CF6':'#4D6080'})
  return (
    <Plot data={[{type:'bar',orientation:'h',y:entries.map(([k])=>k),x:entries.map(([,v])=>v),
      marker:{color:colors,opacity:0.85},
      text:entries.map(([,v])=>v.toFixed(4)),textposition:'outside',textfont:{color:'#8B9FBE',size:10},
    }]}
    layout={{title:{text:title,font:{size:13,color:'#F0F4FF',family:'Inter'},x:0},
      height:Math.max(180,entries.length*27+65),margin:{t:38,b:26,l:115,r:56},
      xaxis:{title:{text:'Score',font:{color:'#4D6080',size:10}},color:'#4D6080',gridcolor:'rgba(255,255,255,0.05)'},
      yaxis:{color:'#8B9FBE',tickfont:{size:11}},
      paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Inter',color:'#8B9FBE'}}}
    config={{displayModeBar:false,responsive:true}} style={{width:'100%'}}/>
  )
}
