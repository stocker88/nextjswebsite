/** Languages are advertised only for routes with saved translated content. */
export const languages=['en','es','fr','de','ja','ko','it','pt','ar','hi'] as const;
export type SiteLanguage=typeof languages[number];
export const languageNames:Record<SiteLanguage,string>={en:'English',es:'Español',de:'Deutsch',fr:'Français',ja:'日本語',ko:'한국어',it:'Italiano',pt:'Português',ar:'العربية',hi:'हिन्दी'};
export const conversionRoutes=['/login/','/membership/','/ultra/','/account/','/continue/'] as const;
export const researchRoutes=['/prediction/','/fear-and-greed-index/','/pentagon-pizza-index/'] as const;
export const spanishRoutes=['/','/trading-tools/',...researchRoutes] as const;
export function routePath(value:string){const path=value.split(/[?#]/)[0]||'/';return path==='/'?'/':path.replace(/\/+$/,'')+'/';}
export function languageOf(path:string):SiteLanguage{return (path.match(/^\/(es|de|fr|ja|ko|it|pt|ar|hi)(?:\/|[?#]|$)/)?.[1] as SiteLanguage)||'en';}
export function englishPath(path:string){const value=path.replace(/^\/(es|de|fr|ja|ko|it|pt|ar|hi)(?=\/|[?#]|$)/,'');return !value||/^[?#]/.test(value)?'/'+value:value;}
export function hasTranslation(path:string,language:SiteLanguage){
 if(language==='en')return true;
 const plain=routePath(englishPath(path)).replace(/(\/prediction\/[^/]+-stock-price-prediction)-(20\d\d)\//,'$1/$2/');
 if(['it','pt','ar','hi'].includes(language))return plain==='/'||(conversionRoutes as readonly string[]).includes(plain);
 return plain==='/'||(conversionRoutes as readonly string[]).includes(plain)||(language==='es'?(spanishRoutes as readonly string[]):(researchRoutes as readonly string[])).includes(plain)||/^\/prediction\/[^/]+\/(?:today|tomorrow|next-week|next-month|2026|2027|2028|2029|2030)?\/?$/.test(plain);
}
export function hasSpanish(path:string){return hasTranslation(path,'es');}
export function availableLanguages(path:string){return languages.filter(l=>hasTranslation(path,l));}
export function languagePath(path:string,language:SiteLanguage){
 if(!path.startsWith('/')||path.startsWith('//'))return path;
 const plain=englishPath(path);
 const english=plain.replace(/(\/prediction\/[^/]+-stock-price-prediction)\/(20\d\d)(?=\/|[?#]|$)/,'$1-$2');
 const localized=english.replace(/(\/prediction\/[^/]+-stock-price-prediction)-(20\d\d)(?=\/|[?#]|$)/,'$1/$2');
 return language==='en'||!hasTranslation(english,language)?english:'/'+language+localized;
}
export const LANGUAGE_PREFERENCE_KEY='site-language-v1';
