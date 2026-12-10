import {useEffect,useState} from 'react';
import {useSiteLanguage} from '../lib/localization/use-site-language';
import {message} from '../lib/localization/translate';
import Link from 'next/link';
import {briefings} from '../lib/market-briefings';
import {moverArticles} from '../lib/mover-research';
import {catalystLinks,selectCatalysts,loadCatalysts,type CatalystLink} from '../lib/stock-catalyst-feed';
import {readableResearchDate} from '../lib/research-freshness';
const initial=[...catalystLinks(briefings,'briefing'),...catalystLinks(moverArticles,'mover')];
export default function StockCatalystLinks({symbol}:{symbol:string}){
 const {language,locale,t}=useSiteLanguage();const [live,setLive]=useState<CatalystLink[]>([]);
 useEffect(()=>{let active=true;loadCatalysts().then(items=>{if(active)setLive(items);}).catch(()=>{});return ()=>{active=false;};},[symbol]);
 const items=selectCatalysts([...initial,...live],symbol);if(!items.length)return null;
 return <section className="public-copy"><h2>{message('{symbol} earnings previews and market catalysts',language,{symbol})}</h2>{items.map(a=><p key={a.id}><Link href={a.href}>{a.title}</Link><br/><small>{readableResearchDate(a.date,locale)} · {a.summary}</small></p>)}<p><Link href="/catalysts/">{t('All upcoming earnings catalysts →')}</Link></p></section>;
}
