import {useSiteLanguage} from '../lib/localization/use-site-language';
import SpanishContent from './localization/SpanishContent';
import Link from 'next/link';
import {useRouter} from 'next/router';
import {periods,periodPath} from '../lib/prediction-periods';
import {predictionPath,predictionStocks} from '../lib/stock-predictions';
import styles from '../styles/PredictionPeriods.module.css';
export default function PredictionPeriodSelector({stock,selected='overview',compact=false,onSelect}:{stock:typeof predictionStocks[number];selected?:string;compact?:boolean;onSelect?:(period:string)=>void}){
 const router=useRouter();const {href,language}=useSiteLanguage();
 const visiblePeriods=periods.filter(p=>language==='en'||p.id!=='2035');
 if(compact)return <SpanishContent><label className={styles.pageSelector}><strong>Prediction period / page</strong><select aria-label="Prediction period / page" value={selected} onChange={e=>onSelect&&e.target.value!=='overview'?onSelect(e.target.value):router.push(href(e.target.value==='overview'?predictionPath(stock)+'/':periodPath(stock,e.target.value)))}><option value="overview">Overview</option>{visiblePeriods.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select><small>{onSelect?'Updates the forecast instantly. History stays selected.':'Opens the selected prediction page.'}</small></label></SpanishContent>;
 return <SpanishContent><nav className={styles.selector} aria-label={`${stock.ticker} prediction period`}><Link prefetch={false} href={href(predictionPath(stock)+'/')} aria-current={selected==='overview'?'page':undefined}>Overview</Link>{visiblePeriods.map(p=><Link prefetch={false} key={p.id} href={href(periodPath(stock,p.id))} aria-current={selected===p.id?'page':undefined}>{p.label}</Link>)}</nav></SpanishContent>;
}
