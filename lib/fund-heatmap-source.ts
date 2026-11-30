import {publicInvestors,loadPublicInvestor} from './public-investors';
import {TrackerDetail,TrackerProfile,trackerRequest} from './investor-tracker';
import situational from '../data/editorial/aschenbrenner-holdings.json';
import {fundHeatmap} from './fund-heatmap';
export const publicHeatmapFunds:TrackerProfile[]=[
 {id:situational.id,name:situational.name,kind:'funds'},
 ...publicInvestors.filter(p=>p.kind==='funds'),
];
export async function loadHeatmapFund(id:string){
 // Reuse already-public filing evidence, never publish private tracker records.
 if(id===situational.id)return fundHeatmap(situational as unknown as TrackerDetail);
 if(publicInvestors.some(p=>p.id===id))return fundHeatmap(await loadPublicInvestor(id));
 return fundHeatmap(await trackerRequest<TrackerDetail>('detail',id));
}
