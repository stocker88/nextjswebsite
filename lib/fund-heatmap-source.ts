import {publicInvestors,loadPublicInvestor} from './public-investors';
import type {TrackerDetail,TrackerProfile} from './investor-tracker';
import {heatmapFundCatalog,mergeHeatmapCatalog} from './heatmap-fund-catalog';
import situational from '../data/editorial/aschenbrenner-holdings.json';
import {fundHeatmap,FundPositionType} from './fund-heatmap';
const snapshotUrl='https://us-central1-stocker-fcda2.cloudfunctions.net/publicInvestorSnapshot';
export async function loadHeatmapCatalog():Promise<TrackerProfile[]>{
 const response=await fetch(snapshotUrl+'?catalog=1',{signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Portfolio catalog unavailable');
 const value=await response.json();
 if(!Array.isArray(value.profiles))throw Error('Invalid portfolio catalog');
 return mergeHeatmapCatalog(value.profiles);
}
export const publicHeatmapFunds:TrackerProfile[]=heatmapFundCatalog;
export async function loadHeatmapFund(id:string,positionType:FundPositionType='stocks'){
 // Reuse already-public filing evidence, never publish private tracker records.
 if(id===situational.id)return fundHeatmap(situational as unknown as TrackerDetail,positionType);
 if(publicInvestors.some(p=>p.id===id))return fundHeatmap(await loadPublicInvestor(id),positionType);
 // Public filing fields only: this endpoint excludes account/follower state.
 const response=await fetch(snapshotUrl+'?id='+encodeURIComponent(id));
 if(!response.ok)throw Error('These filings are still being prepared. Please try again shortly.');
 const value=await response.json(),detail=value.profiles?.find((p:TrackerDetail)=>p.id===id);
 if(!detail)throw Error('Portfolio unavailable');
 return fundHeatmap(detail,positionType);
}
