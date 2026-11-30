import type {TrackerProfile} from './investor-tracker';

// Existing app catalog, verified against publicInvestorSnapshot on November 30,
// 2026. Availability is refreshed when the picker opens; no holdings are invented.
const funds: [string,string,boolean,boolean][] = [
 ['situational','Leopold Aschenbrenner · Situational Awareness',true,false],
 ['berkshire','Warren Buffett · Berkshire Hathaway',false,false],
 ['pershing','Bill Ackman · Pershing Square',false,false],
 ['appaloosa','David Tepper · Appaloosa',false,false],
 ['duquesne','Stanley Druckenmiller · Duquesne',false,false],
 ['bridgewater','Ray Dalio · Bridgewater Associates',false,false],
 ['renaissance','Jim Simons · Renaissance Technologies',false,false],
 ['citadel','Ken Griffin · Citadel Advisors',true,true],
 ['ark','Cathie Wood · ARK Investment Management',false,false],
 ['scion','Michael Burry · Scion Asset Management',true,true],
 ['fisher','Ken Fisher · Fisher Asset Management',false,true],
 ['daily-journal','Charlie Munger · Daily Journal',false,false],
 ['baillie-gifford','Baillie Gifford & Co',false,false],
 ['bamco','Ron Baron · BAMCO',false,false],
 ['point72','Steven Cohen · Point72',true,true],
 ['viking','Andreas Halvorsen · Viking Global',false,false],
 ['tci','Chris Hohn · TCI Fund Management',false,false],
];
export const heatmapFundCatalog:TrackerProfile[]=funds.map(([id,name,calls,puts])=>({
 id,name,kind:'funds',positions:{stocks:id!=='duquesne',options:calls||puts,calls,puts},
}));

export function mergeHeatmapCatalog(profiles:TrackerProfile[]):TrackerProfile[]{
 const merged=new Map(heatmapFundCatalog.map(p=>[p.id,p]));
 for(const p of profiles)if(p?.kind==='funds'&&typeof p.id==='string'&&p.id.trim()&&typeof p.name==='string'&&p.name.trim())merged.set(p.id,p);
 return Array.from(merged.values());
}
