import s from '../styles/InstitutionalApi.module.css';

type Language='http'|'curl'|'python'|'javascript'|'json'|'query';
// Small, text-only lexer for the documented examples. React escapes every token.
export function codeTokens(code:string,language:Language){
 const pattern=language==='http'||language==='query'
  ? /(\b(?:GET|POST|HTTP\/1\.1)\b|^[\w-]+(?=:)|[?&=]|\b\d+\b|YOUR_API_KEY|Bearer|\b(?:categories|limit|after|symbols|group)\b)/gm
  : /(#[^\n]*|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|--[\w-]+|\$[A-Z_]+|\b\d+(?:[._]\d+)*\b|\b[A-Za-z_]\w*\b|[{}[\]():,;=+!])/g;
 const keywords=/^(?:import|from|as|with|for|in|const|let|if|throw|new|await|return|of|GET|POST|HTTP\/1\.1)$/;
 const builtins=/^(?:print|fetch|Error|URL|Request|urlopen|urlencode|JSON|json|console|process|os|AbortSignal|curl)$/;
 const tokens:{text:string;kind:string}[]=[];let end=0;
 for(const match of Array.from(code.matchAll(pattern))){
  const index=match.index!;if(index>end)tokens.push({text:code.slice(end,index),kind:''});
  const text=match[0],tail=code.slice(index+text.length);
  let kind='';
  if(language==='http'||language==='query')kind=keywords.test(text)?'keyword':/^\d/.test(text)?'number':/^[?&=]$/.test(text)?'punctuation':text==='YOUR_API_KEY'?'string':'property';
  else if(text.startsWith('#')||text.startsWith('//'))kind='comment';
  else if(/^["'`]/.test(text))kind=language==='json'&&/^\s*:/.test(tail)?'property':'string';
  else if(keywords.test(text))kind='keyword';
  else if(/^(true|false|null|None|True|False)$/.test(text)||/^\d/.test(text))kind='number';
  else if(text.startsWith('--')||text.startsWith('$'))kind='property';
  else if(builtins.test(text)||/^\s*\(/.test(tail))kind='function';
  else if(/^\s*:/.test(tail))kind='property';
  else if(/^[{}[\]():,;=+!]$/.test(text))kind='punctuation';
  tokens.push({text,kind});end=index+text.length;
 }
 if(end<code.length)tokens.push({text:code.slice(end),kind:''});
 return tokens;
}
export default function InstitutionalSyntax({code,language,lineNumbers=false}:{code:string;language:Language;lineNumbers?:boolean}){
 const lines=code.split('\n');
 return <code className={s.syntax}>{lines.map((line,i)=><span className={s.codeLine} key={i}>{lineNumbers&&<span aria-hidden="true" className={s.lineNumber}>{i+1}</span>}<span>{codeTokens(line,language).map((token,j)=><span key={j} className={token.kind?s[`token_${token.kind}`]:undefined}>{token.text}</span>)}{i<lines.length-1?'\n':''}</span></span>)}</code>;
}
