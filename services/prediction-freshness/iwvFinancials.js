const number=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const ratio=(a,b)=>number(a)!==null&&number(b)>0?a/b:null;
function financials(income,balance,cashflow,period="annual"){
 const accepts=p=>period==="quarter"?/^Q[1-4]$/.test(p):p==="FY";
 const balances=new Map(balance.map(r=>[r.date,r])),flows=new Map(cashflow.map(r=>[r.date,r]));
 return income.filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&accepts(r.period)).map(r=>{
  // Join the same fiscal period and reporting currency only.
  const matching=x=>x&&x.period===r.period&&x.reportedCurrency===r.reportedCurrency?x:{};
  const b=matching(balances.get(r.date)),c=matching(flows.get(r.date));
  return {date:r.date,period:r.period,currency:r.reportedCurrency||null,revenue:number(r.revenue),netIncome:number(r.netIncome),grossProfit:number(r.grossProfit),operatingIncome:number(r.operatingIncome),ebitda:number(r.ebitda),operatingCashFlow:number(c.operatingCashFlow),capitalExpenditure:number(c.capitalExpenditure),assets:number(b.totalAssets),liabilities:number(b.totalLiabilities),equity:number(b.totalStockholdersEquity),cash:number(b.cashAndCashEquivalents),debt:number(b.totalDebt),debtToEquity:ratio(b.totalDebt,b.totalStockholdersEquity),currentRatio:ratio(b.totalCurrentAssets,b.totalCurrentLiabilities),quickRatio:number(b.totalCurrentAssets)!==null&&number(b.inventory)!==null?ratio(b.totalCurrentAssets-b.inventory,b.totalCurrentLiabilities):null,netMargin:ratio(r.netIncome,r.revenue),grossMargin:ratio(r.grossProfit,r.revenue)};
 }).sort((a,b)=>a.date.localeCompare(b.date)).slice(period==="quarter"?-12:-5);
}
module.exports={financials};
