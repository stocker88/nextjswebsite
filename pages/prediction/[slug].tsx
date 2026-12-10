import {predictionCatalog,cachedPredictionDetail} from '../../lib/prediction-cache-server';
import Stock from '../stocks/[ticker]/index';
import {predictionSlug} from '../../lib/stock-predictions';
import {loadStockResearch,loadStockEarnings} from '../../lib/stock-research-server';
import {recentStockNews} from '../../lib/stock-related-research';
import {fetchResearch} from '../../lib/research-server';
import PredictionPeriodPage, {type PeriodProps} from '../../components/PredictionPeriodPage';
import {getStaticProps as getPeriodProps} from './[slug]/[period]';
import {periods} from '../../lib/prediction-periods';
export default function PredictionRoute(props:any){return props.period?<PredictionPeriodPage key={props.stock.ticker+props.period+props.detail?.priceDate} {...props as PeriodProps}/>:<Stock {...props}/>;}
export function getStaticPaths() {
  return {paths: predictionCatalog().flatMap(stock => [{params: {slug: predictionSlug(stock)}}, ...((!process.env.PREDICTION_LANGUAGE||process.env.PREDICTION_LANGUAGE==='en')&&cachedPredictionDetail(stock.ticker)?periods.filter(p=>/^20\d\d$/.test(p.id)).map(p=>({params:{slug:predictionSlug(stock)+'-'+p.id}})):[])]), fallback: false};
}
export async function getStaticProps({params}: {params: {slug: string}}) {
  const year=params.slug.match(/^(.*-stock-price-prediction)-(20\d\d)$/);
  if(year)return getPeriodProps({params:{slug:year[1],period:year[2]}});
  const stock = predictionCatalog().find(stock => predictionSlug(stock) === params.slug);
  if (!stock) return {notFound: true};
  const bundle=loadStockResearch(stock.ticker),detail=cachedPredictionDetail(stock.ticker);
  if(detail)bundle.snapshot=bundle.snapshot?{...bundle.snapshot,detail}:{symbol:stock.ticker,updatedAt:detail.updatedAt,detail,financials:[],shortInterest:null,technicals:{},peers:[]};
  return {props:{stock,predictionPage:true,predictionPeriodsAvailable:!!detail,bundle,calendar:loadStockEarnings(stock.ticker),items:recentStockNews(await fetchResearch(),stock.ticker)},revalidate:60};
}
