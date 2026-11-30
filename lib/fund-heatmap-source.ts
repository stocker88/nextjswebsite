import {publicInvestors,loadPublicInvestor} from './public-investors';
import {TrackerDetail,TrackerProfile,trackerRequest} from './investor-tracker';
import situational from '../data/editorial/aschenbrenner-holdings.json';
import {fundHeatmap,FundPositionType} from './fund-heatmap';
const snapshotUrl='https://us-central1-stocker-fcda2.cloudfunctions.net/publicInvestorSnapshot';
export async function loadHeatmapCatalog():Promise<TrackerProfile[]>{
 const response=await fetch(snapshotUrl+'?catalog=1');
 if(!response.ok)throw Error('Portfolio catalog unavailable');
 const value=await response.json();
 return value.profiles.filter((p:TrackerProfile)=>p.kind==='funds');
}
export const publicHeatmapFunds:TrackerProfile[]=[
 {id:situational.id,name:situational.name,kind:'funds'},
 ...publicInvestors.filter(p=>p.kind==='funds'),
];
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
