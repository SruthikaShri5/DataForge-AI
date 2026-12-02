import Plot from 'react-plotly.js'
import type { PipelineResult } from '../../types'
export function PipelineLeaderboard({results,taskType}:{results:PipelineResult[];taskType:string}) {
  const valid=results.filter(r=>r.status==='success').slice(0,10)
  const isClass=taskType==='classification'
  const metric=isClass?'f1':'r2',label=isClass?'F1 Score':'R²'
  const labels=valid.map(r=>`P${r.pipeline_id}: ${r.config.model}`)
  const values=valid.map(r=>(r.metrics as Record<string,number>)[metric]??0)
  const best=Math.max(...values)
  const minVal=Math.min(...values)
  const rangeMin=isClass?0:Math.min(0,minVal-0.05)
  const rangeMax=best*1.06
  const colors=values.map(v=>v===best?'#14B8A6':v>=best*0.97?'#38BDF8':v>=best*0.93?'#8B5CF6':'#4D6080')
  return (
    <Plot data={[{type:'bar',x:values,y:labels,orientation:'h',marker:{color:colors,opacity:0.85},
      text:values.map(v=>v.toFixed(4)),textposition:'outside',textfont:{color:'#8B9FBE',size:11}}]}
    layout={{height:Math.max(180,valid.length*36+52),margin:{t:6,b:36,l:150,r:60},
      xaxis:{title:{text:label,font:{color:'#4D6080',size:11}},color:'#4D6080',gridcolor:'rgba(255,255,255,0.05)',range:[rangeMin,rangeMax]},
      yaxis:{color:'#8B9FBE',tickfont:{size:11}},
      paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Inter',color:'#8B9FBE'}}}
    config={{displayModeBar:false,responsive:true}} style={{width:'100%'}}/>
  )
}
