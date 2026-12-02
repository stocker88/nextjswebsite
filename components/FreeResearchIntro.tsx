import {useEffect, type HTMLAttributes} from 'react';
import {useSiteAccount} from './SiteAccount';
import {lastKnownMembershipStatus,refreshMembershipStatus,canOfferMembership} from '../lib/membership-status';

// Presentation only: membership authorization remains on the server.
export default function FreeResearchIntro({inline=false,...props}:HTMLAttributes<HTMLElement>&{inline?:boolean}){
 const {user,ready,error}=useSiteAccount();
 useEffect(()=>{
  if(!ready||error)return;
  let active=true;
  const paint=(show:boolean)=>{document.documentElement.dataset.freeResearchIntro=show?'show':'hide'};
  if(!user){paint(true);return;}
  paint(canOfferMembership(lastKnownMembershipStatus(user.uid)));
  void refreshMembershipStatus(user.uid).then(value=>{if(active)paint(canOfferMembership(value))}).catch(()=>{/* Keep the cached presentation on network failure. */});
  return()=>{active=false};
 },[user?.uid,ready,error]);
 const Tag=inline?'span':'p';
 return <Tag {...props} className={['free-research-intro',props.className].filter(Boolean).join(' ')}>{inline?' ':null}Start with free stock heatmaps, prediction tools, market insights and investing education.</Tag>;
}
