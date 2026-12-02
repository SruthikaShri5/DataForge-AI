import Plot from 'react-plotly.js'
import type { CorrelationPair } from '../../types'
export function CorrelationHeatmap({pairs}:{pairs:CorrelationPair[]}) {
  if (!pairs?.length) return <div className="text-sm py-8 text-center" style={{color:'var(--text-muted)'}}>Not enough numerical features</div>
  const featureSet=new Set<string>()
  pairs.slice(0,15).forEach(p=>{featureSet.add(p.feature_a);featureSet.add(p.feature_b)})
  const features=Array.from(featureSet).slice(0,12)
  const n=features.length
  const matrix:number[][]=Array.from({length:n},()=>new Array(n).fill(0))
  for(let i=0;i<n;i++) matrix[i][i]=1
  pairs.forEach(p=>{const i=features.indexOf(p.feature_a),j=features.indexOf(p.feature_b);if(i>=0&&j>=0){matrix[i][j]=p.correlation;matrix[j][i]=p.correlation}})
  return (
    <Plot data={[{type:'heatmap',z:matrix,x:features,y:features,
      colorscale:[['0','#F87171'],['0.5','#1E2A3D'],['1','#14B8A6']],
      zmin:-1,zmax:1,showscale:true,
      text:matrix.map(row=>row.map(v=>v.toFixed(2))),texttemplate:'%{text}',textfont:{size:9,color:'#F0F4FF'},
      colorbar:{tickfont:{color:'#4D6080'},outlinewidth:0,bgcolor:'transparent'},
    }]}
    layout={{height:340,margin:{t:6,b:85,l:100,r:16},
      xaxis:{tickangle:-45,color:'#4D6080',tickfont:{size:10,color:'#8B9FBE'}},
      yaxis:{color:'#4D6080',tickfont:{size:10,color:'#8B9FBE'}},
      paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Inter',color:'#8B9FBE'}}}
    config={{displayModeBar:false,responsive:true}} style={{width:'100%'}}/>
  )
}
