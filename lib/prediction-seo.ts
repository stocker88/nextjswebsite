import {roundedPrice} from './prediction-periods';
import type {SiteLanguage} from './localization/routes';
/** Daily snapshot data, never advertised as streaming prices. */
function basePredictionSeo(name:string,symbol:string,period?:string,language:SiteLanguage='en'){
 const horizon=period?` for ${period}`:'';
 if(language==='es')return {title:`${name} (${symbol}): predicción del precio${period?` para ${period}`:''}`,description:`Consulta la predicción del precio de ${name} (${symbol})${period?` para ${period}`:''}, gráficos interactivos, resultados y datos financieros. Compara escenarios de crecimiento y valoración.`};
 if(language==='de')return {title:`${name} (${symbol}): Aktienkursprognose${period?` ${period}`:''}`,description:`Entdecken Sie die Aktienkursprognose für ${name} (${symbol})${period?` – ${period}`:''}, interaktive Charts, Ergebnisse und Finanzdaten. Vergleichen Sie Wachstums- und Bewertungsszenarien.`};
 if(language==='fr')return {title:`${name} (${symbol}) : prévision du cours${period?` pour ${period}`:''}`,description:`Explorez les prévisions de ${name} (${symbol})${period?` pour ${period}`:''}, graphiques interactifs, résultats et données financières. Comparez croissance et valorisation.`};
 if(language==='ja')return {title:`${name}（${symbol}）の株価予測${period?`：${period}`:''}`,description:`${name}（${symbol}）の${period?period+'の':''}株価予測、チャート、決算、財務データを確認。成長率と評価倍率のシナリオを比較できます。`};
 if(language==='ko')return {title:`${name}(${symbol}) 주가 예측${period?` · ${period}`:''}`,description:`${name}(${symbol})의 ${period?period+' ':''}주가 예측, 차트, 실적, 재무 데이터를 살펴보고 성장 및 밸류에이션 시나리오를 비교하세요.`};
 return {title:`${name} (${symbol}) Stock Price Prediction${period?` ${period}`:''}`,description:`Explore ${name} (${symbol}) stock price predictions${horizon}, interactive charts, earnings, financials and company news. Compare growth and valuation scenarios.`};
}

/** Use the default chart scenario, not an interactive slider or a promised return. */
export function predictionSeo(name:string,symbol:string,period?:string,language:SiteLanguage='en',scenarioPrice?:number){
 const seo=basePredictionSeo(name,symbol,period,language);
 if(scenarioPrice!==undefined&&Number.isFinite(scenarioPrice)&&scenarioPrice>0){
  const price=roundedPrice(scenarioPrice);
  const target={
   en:`Explore ${name} (${symbol}) stock price predictions${period?` for ${period}`:''}, including a ${price} final price scenario, interactive charts, earnings, financials and company news.`,
   es:`Explora las predicciones de ${name} (${symbol})${period?` para ${period}`:''} con un escenario de precio final de ${price}, gráficos interactivos, resultados, datos financieros y noticias de la empresa. Compara supuestos de crecimiento y valoración.`,
   de:`Entdecken Sie die Kursprognose für ${name} (${symbol})${period?` ${period}`:''} mit einem Szenario-Endwert von ${price}, interaktive Charts, Ergebnisse, Finanzdaten und Unternehmensnachrichten. Vergleichen Sie Wachstums- und Bewertungsannahmen.`,
   fr:`Explorez les prévisions de ${name} (${symbol})${period?` pour ${period}`:''} avec un scénario de cours final à ${price}, les graphiques interactifs, les résultats, les données financières et les actualités. Comparez les hypothèses de croissance et de valorisation.`,
   ja:`${name}（${symbol}）の${period?period+'の':''}最終株価${price}のシナリオ、インタラクティブチャート、決算、財務データ、企業ニュースを確認。成長率と評価倍率の前提を比較できます。`,
   ko:`${name}(${symbol})의 ${period?period+' ':''}최종 주가 ${price} 시나리오와 인터랙티브 차트, 실적, 재무 데이터, 기업 뉴스를 확인하세요. 성장률과 밸류에이션 가정을 비교할 수 있습니다.`,
  }[language];
  seo.description=target;
 }
 return seo;
}
