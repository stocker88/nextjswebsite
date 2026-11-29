import React from 'react';
import {useSiteLanguage} from '../../../lib/localization/use-site-language';

const profiles = [
  {name:'LinkedIn', url:'https://www.linkedin.com/company/stockstobuynowai/', path:'M5 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM3 9h4v12H3V9Zm6 0h4v1.6c.8-1.2 2-1.9 3.7-1.9 3.2 0 4.3 2.1 4.3 5.3v7h-4v-6.2c0-1.6-.3-2.8-1.8-2.8-1.6 0-2.2 1.1-2.2 2.8V21H9V9Z'},
  {name:'Instagram', url:'https://www.instagram.com/stockstobuynow.ai/', instagram:true},
  {name:'X', url:'https://x.com/AnessHusseinAli', path:'M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l8.2-9.4L.8 2h6.5l5.4 7.1L18.9 2ZM17.8 20h1.7L6.3 3.9H4.5L17.8 20Z'},
  {name:'Facebook', url:'https://www.facebook.com/profile.php?id=61587235573285', path:'M14 22v-9h3l.5-4H14V7c0-1.2.4-2 2-2h2V1.4C17.6 1.3 16.3 1 14.8 1 11.6 1 10 3 10 6.5V9H7v4h3v9h4Z'},
  {name:'YouTube', url:'https://www.youtube.com/@stockstobuynowai', youtube:true},
];
const labels = {en:'Follow our research',es:'Sigue nuestra investigación',fr:'Suivez nos analyses',de:'Folgen Sie unseren Analysen',ja:'最新の分析をフォロー',ko:'리서치 소식 팔로우'};
export default function SocialLinks(){
  const {language}=useSiteLanguage();
  return <nav className="footer-social" aria-label={labels[language] || labels.en}>
    <p className="footer-social-label">{labels[language] || labels.en}</p>
    <div className="footer-social-links">{profiles.map(profile => <a key={profile.name} href={profile.url} target="_blank" rel="noopener noreferrer" aria-label={profile.name} title={profile.name}>
      <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true">
        {profile.instagram ? <><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="17.5" cy="6.5" r="1.1"/></> : profile.youtube ? <><rect x="1" y="4" width="22" height="16" rx="5"/><path d="m10 8 6 4-6 4Z" fill="#0c1424"/></> : <path d={profile.path}/>}
      </svg>
    </a>)}</div>
  </nav>;
}
