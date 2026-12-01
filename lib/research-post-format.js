// Presentation only: keep every line of the published research.
export function isResearchPost(post){if(typeof post.isAIAdvisor==='boolean')return post.isAIAdvisor;if(typeof post.isResearch==='boolean')return post.isResearch;return /^(?:AI|StocksToBuyNow\.ai|Stocks to Buy Now Research)$/i.test((post.author||'').trim());}
export function researchCopy(text){
 const lines=String(text||'').trim().split(/\r?\n/);const title=(lines.shift()||'').replace(/^#{1,6}\s+/,'').replace(/\*\*/g,'');
 const markdown=lines.map(line=>{
  const t=line.trim();
  if(/^[•●▪]\s+/.test(t))return t.replace(/^[•●▪]\s+/,'- ');
  if(!/^[#*>\-]/.test(t)&&t.length<120&&(/\?$/.test(t)||/^(?:Quick take|Key takeaways|What to watch|Risks|Sources|Bottom line|The setup|Valuation|Financials|Technicals):?$/i.test(t)))return '### '+t.replace(/:$/,'');
  return line;
 }).join('\n').replace(/(^|\n)(- [^\n]+)\n\n(?=- )/g,'$1$2\n');
 return {title,markdown};
}
