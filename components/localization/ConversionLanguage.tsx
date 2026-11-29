import {useEffect} from 'react';
import {useRouter} from 'next/router';
import {conversionRoutes,languageOf,languagePath,routePath,languages,LANGUAGE_PREFERENCE_KEY,type SiteLanguage} from '../../lib/localization/routes';
/** Follow an explicit saved choice only. A device mismatch is offered, never forced. */
export default function ConversionLanguage(){const router=useRouter();useEffect(()=>{
 if(!router.isReady||languageOf(router.asPath)!=='en'||!(conversionRoutes as readonly string[]).includes(routePath(router.asPath)))return;
 let saved:string|null=null;try{saved=localStorage.getItem(LANGUAGE_PREFERENCE_KEY)}catch{}
 if(saved&&saved!=='en'&&languages.includes(saved as SiteLanguage))void router.replace(languagePath(router.asPath,saved as SiteLanguage));
},[router.isReady,router.asPath]);return null;}
