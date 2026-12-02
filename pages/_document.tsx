import { Html, Head, Main, NextScript } from 'next/document'
import {languageOf} from '../lib/localization/routes'
import {SITE_ACCOUNT_HINT_KEY,SITE_ACCOUNT_HINT_TTL} from '../lib/site-account-hint'

const accountFirstPaint=`(function(){try{var h=JSON.parse(localStorage.getItem(${JSON.stringify(SITE_ACCOUNT_HINT_KEY)})||'null'),n=Date.now();if(h&&h.signedIn===true&&Number.isFinite(h.updatedAt)&&n>=h.updatedAt&&n-h.updatedAt<=${SITE_ACCOUNT_HINT_TTL}){var r=document.documentElement,m=String(h.name||'My account').replace(/[\\u0000-\\u001f\\u007f]/g,' ').trim().slice(0,60)||'My account',i=m.split(/\\s+/).filter(Boolean).slice(0,2).map(function(p){return p.charAt(0)}).join('').toUpperCase().slice(0,2)||'A';r.setAttribute('data-site-account','signed-in');r.style.setProperty('--site-account-name',JSON.stringify(m));r.style.setProperty('--site-account-initials',JSON.stringify(i));}}catch(e){}})();`;


const freeIntroFirstPaint=`(function(){try{var r=document.documentElement;if(r.dataset.siteAccount!=='signed-in')return;var h=JSON.parse(localStorage.getItem('stbn.siteAccountHint.v1')||'null'),key='stbn.membershipStatus.v1:'+h.uid,m=null;try{m=JSON.parse(sessionStorage.getItem(key)||'null')}catch(e){}if(!m)m=JSON.parse(localStorage.getItem(key)||'null');var v=m&&m.value;r.dataset.freeResearchIntro=v&&v.status==='inactive'&&v.isActive===false&&!v.needsPaymentUpdate?'show':'hide';}catch(e){document.documentElement.dataset.freeResearchIntro='hide';}})();`;

// Device presentation is decided before body paint; React still hydrates identical markup.
const deviceFirstPaint=`(function(){var n=navigator,m=n.userAgentData&&n.userAgentData.mobile||/Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(n.userAgent)||n.platform==='MacIntel'&&n.maxTouchPoints>1;document.documentElement.dataset.desktopDevice=String(!m);})();`;
const devicePresentation=`.device-only-desktop{display:none!important}.device-only-mobile{display:contents}html[data-desktop-device="true"] .device-only-desktop{display:contents!important}html[data-desktop-device="true"] .device-only-mobile{display:none!important}html[data-site-account="signed-in"] .device-only-desktop.desktop-signup{display:none!important}html[data-site-account="signed-in"] .mobile-download-hero{display:none!important}@media(min-width:1024px),(hover:hover) and (pointer:fine){html:not([data-desktop-device="false"]) .device-only-desktop{display:contents!important}html:not([data-desktop-device="false"]) .device-only-mobile{display:none!important}.mobile-download-hero,.download-section{display:none!important}}`;

export default function Document(props) {
  return (
    <Html lang={languageOf(props.__NEXT_DATA__?.page || '')} dir={languageOf(props.__NEXT_DATA__?.page || '')==='ar'?'rtl':'ltr'} >
      <Head><script dangerouslySetInnerHTML={{__html:deviceFirstPaint}} /><style dangerouslySetInnerHTML={{__html:devicePresentation}} /><script dangerouslySetInnerHTML={{__html:accountFirstPaint}} /><script dangerouslySetInnerHTML={{__html:freeIntroFirstPaint}} /><style>{'html[data-free-research-intro="hide"] .free-research-intro{display:none!important}'}</style><script dangerouslySetInnerHTML={{__html:`(function(){try{var h=JSON.parse(localStorage.getItem(${JSON.stringify(SITE_ACCOUNT_HINT_KEY)})||'null'),r=document.documentElement;if(r.dataset.siteAccount==='signed-in'&&h&&typeof h.photo==='string'&&h.photo.toLowerCase().startsWith('https://')){r.style.setProperty('--site-account-photo','url('+JSON.stringify(h.photo)+')');r.style.setProperty('--site-account-initials-opacity','0');}}catch(e){}})();`}} /></Head>
         <body style={{ background: "#00a3f5" }}>
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
