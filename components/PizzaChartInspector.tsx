import {useState,PointerEvent} from 'react';
type Point={x:number;y:number;label:string;value:string};
// SVG coordinates keep selection accurate at every responsive chart size.
export default function PizzaChartInspector({points,left,right,top,bottom,label}:{points:Point[];left:number;right:number;top:number;bottom:number;label:string}){
 const [selected,setSelected]=useState<number|null>(null);
 if(!points.length)return null;
 const index=Math.min(selected??0,points.length-1),point=points[index];
 function select(event:PointerEvent<SVGGElement>){
  const svg=event.currentTarget.ownerSVGElement,matrix=svg?.getScreenCTM();if(!svg||!matrix)return;
  const cursor=svg.createSVGPoint();cursor.x=event.clientX;cursor.y=event.clientY;
  const x=cursor.matrixTransform(matrix.inverse()).x;
  setSelected(points.reduce((best,p,i)=>Math.abs(p.x-x)<Math.abs(points[best].x-x)?i:best,0));
 }
 const width=Math.min(300,right-left),boxX=Math.max(left,Math.min(point.x-width/2,right-width));
 return <g role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={points.length-1} aria-valuenow={index} aria-valuetext={point.label+' — '+point.value} style={{cursor:'crosshair',outlineOffset:3}} onFocus={()=>setSelected(n=>n??0)} onPointerMove={select} onPointerDown={select} onKeyDown={event=>{
  const next=event.key==='ArrowRight'?Math.min(index+1,points.length-1):event.key==='ArrowLeft'?Math.max(index-1,0):event.key==='Home'?0:event.key==='End'?points.length-1:null;
  if(next!==null){event.preventDefault();setSelected(next);}if(event.key==='Escape')setSelected(null);
 }}>
 <title>Hover or tap for values. Use arrow keys when focused.</title>
 <rect x={left} y={top} width={right-left} height={bottom-top} fill="transparent"/>
 {selected!==null&&<g pointerEvents="none"><line x1={point.x} x2={point.x} y1={top} y2={bottom} stroke="#d1bcff" strokeDasharray="3 3"/><circle cx={point.x} cy={point.y} r="4" fill="#d1bcff" stroke="#101927" strokeWidth="2"/><rect x={boxX} y={top} width={width} height="40" rx="6" fill="#101927" stroke="#bfa6ff"/><text x={boxX+8} y={top+15} fill="#f1f5ff" fontSize="11">{point.label}</text><text x={boxX+8} y={top+30} fill="#d1bcff" fontSize="11" fontWeight="600">{point.value}</text></g>}
 </g>;
}
