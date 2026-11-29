import {suggestedLanguage,languagePromptCopy} from '../../lib/localization/language-suggestion';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/router';
import {availableLanguages,languagePath,languageNames,LANGUAGE_PREFERENCE_KEY,type SiteLanguage} from '../../lib/localization/routes';
import {useSiteLanguage} from '../../lib/localization/use-site-language';
export default function LanguageSelector(){
 const router=useRouter(),{language,t}=useSiteLanguage(),available=availableLanguages(router.asPath);
 const [suggest,setSuggest]=useState<SiteLanguage|null>(null);
 useEffect(()=>{if(!router.isReady)return;let saved:string|null=null;try{saved=localStorage.getItem(LANGUAGE_PREFERENCE_KEY);}catch{}setSuggest(suggestedLanguage(router.asPath,language,navigator.languages?.[0]||navigator.language||'',saved));},[router.isReady,router.asPath,language]);
 function choose(next:SiteLanguage){try{localStorage.setItem(LANGUAGE_PREFERENCE_KEY,next);}catch{}setSuggest(null);const target=languagePath(router.asPath,next);if(target!==router.asPath)void router.push(target);}
 const prompt=suggest?languagePromptCopy[suggest]:null;
 if(available.length<2)return null;
 return <div className="language-selector"><label><span className="sr-language">{t('Language')}</span><select aria-label={t('Website language')} value={language} onChange={e=>choose(e.target.value as SiteLanguage)}>{available.map(l=><option key={l} value={l}>{languageNames[l]}</option>)}</select></label>
 {suggest&&prompt&&<aside className="language-suggestion" lang={suggest} dir={String(suggest)==='ar'?'rtl':'ltr'} role="region" aria-label={prompt.question}><p>{prompt.question}</p><button onClick={()=>choose(suggest)}>{prompt.switchLabel}</button><button onClick={()=>choose(language)}>{prompt.stayLabel} <span lang={language}>{languageNames[language]}</span></button></aside>}
  <style jsx>{`.language-selector{position:relative;flex-shrink:0}.language-selector select{font:inherit;font-size:12px;background:transparent;color:inherit;border:1px solid #ffffff40;border-radius:8px;padding:8px 5px;max-width:94px;cursor:pointer}.language-selector option{background:#111c30;color:#f1f5ff}.language-selector select:focus-visible{outline:2px solid #bca7ff;outline-offset:3px}.sr-language{position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}.language-suggestion{position:fixed;inset-inline-end:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(340px,calc(100vw - 32px));box-sizing:border-box;display:flex;flex-wrap:wrap;gap:10px;padding:16px;background:#14213a;color:white;border:1px solid #4a5a76;border-radius:12px;box-shadow:0 12px 32px #0008;z-index:100}.language-suggestion p{width:100%;font-size:15px;line-height:1.5;margin:0}.language-suggestion button{min-height:44px}.language-suggestion button:focus-visible{outline:2px solid #c9b6ff;outline-offset:3px}.language-suggestion button{font:inherit;font-size:13px;border:1px solid #64748b;background:#263654;color:white;border-radius:7px;padding:7px;cursor:pointer}@media(max-width:420px){.language-selector select{max-width:78px;font-size:11px}}`}</style>
 </div>;
}
