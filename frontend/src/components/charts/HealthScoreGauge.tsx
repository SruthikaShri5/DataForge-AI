import Plot from 'react-plotly.js'
import type { HealthScore } from '../../types'
export function HealthScoreGauge({healthScore}:{healthScore:HealthScore}) {
  const s=healthScore.overall
  const color=s>=85?'#14B8A6':s>=70?'#38BDF8':s>=55?'#F59E0B':s>=40?'#FB923C':'#F87171'
  return (
    <div className="flex flex-col items-center">
      <Plot data={[{type:'indicator',mode:'gauge+number',value:s,
        gauge:{
          axis:{range:[0,100],tickwidth:1,tickcolor:'rgba(255,255,255,0.1)',tickfont:{color:'#4D6080',size:9}},
          bar:{color,thickness:0.2},bgcolor:'transparent',borderwidth:0,
          steps:[
            {range:[0,40],  color:'rgba(248,113,113,0.06)'},
            {range:[40,55], color:'rgba(245,158,11,0.06)'},
            {range:[55,70], color:'rgba(56,189,248,0.06)'},
            {range:[70,85], color:'rgba(20,184,166,0.06)'},
            {range:[85,100],color:'rgba(20,184,166,0.1)'},
          ],
        },
        number:{font:{size:32,color,family:'Inter'}},
      }]}
      layout={{width:240,height:175,margin:{t:8,b:5,l:12,r:12},
        paper_bgcolor:'rgba(0,0,0,0)',font:{family:'Inter',color:'#8B9FBE'}}}
      config={{displayModeBar:false,responsive:true}} style={{width:'100%'}}/>
      <div className="text-center -mt-2">
        <span className="text-4xl font-black" style={{color}}>{healthScore.grade}</span>
        <p className="text-xs mt-1.5 max-w-[200px] leading-relaxed px-2" style={{color:'var(--text-secondary)'}}>{healthScore.interpretation}</p>
      </div>
    </div>
  )
}
