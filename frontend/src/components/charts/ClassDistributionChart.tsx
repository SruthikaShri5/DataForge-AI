import Plot from 'react-plotly.js'
const COLORS=['#14B8A6','#38BDF8','#F59E0B','#F87171','#8B5CF6','#10B981','#FB923C','#818CF8']
export function ClassDistributionChart({distribution}:{distribution:Record<string,number>}) {
  const labels=Object.keys(distribution),values=Object.values(distribution)
  const total=values.reduce((a,b)=>a+b,0)
  return (
    <Plot data={[{type:'bar',x:labels,y:values,
      text:values.map(v=>`${((v/total)*100).toFixed(1)}%`),textposition:'outside',textfont:{color:'#8B9FBE',size:10},
      marker:{color:COLORS.slice(0,labels.length),opacity:0.85},
    }]}
    layout={{height:210,margin:{t:6,b:40,l:38,r:16},
      xaxis:{color:'#4D6080',tickfont:{color:'#8B9FBE'},gridcolor:'rgba(255,255,255,0.04)'},
      yaxis:{color:'#4D6080',gridcolor:'rgba(255,255,255,0.04)'},
      paper_bgcolor:'rgba(0,0,0,0)',plot_bgcolor:'rgba(0,0,0,0)',font:{family:'Inter',color:'#8B9FBE'}}}
    config={{displayModeBar:false,responsive:true}} style={{width:'100%'}}/>
  )
}
