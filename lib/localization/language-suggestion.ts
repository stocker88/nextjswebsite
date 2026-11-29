import {hasTranslation,languages,type SiteLanguage} from './routes';
/** Only the primary device language is offered; unsupported languages are not English. */
export function suggestedLanguage(path:string,current:SiteLanguage,primary:string,saved:string|null):SiteLanguage|null {
 if(saved&&languages.includes(saved as SiteLanguage))return null;
 const preferred=primary.toLowerCase().split(/[-_]/)[0] as SiteLanguage;
 return preferred!==current&&languages.includes(preferred)&&hasTranslation(path,preferred)?preferred:null;
}
export const languagePromptCopy:Record<string,{question:string;switchLabel:string;stayLabel:string}>={
 en:{question:'Prefer to view this page in English?',switchLabel:'Switch to English',stayLabel:'Stay in'},
 es:{question:'¿Prefieres ver esta página en español?',switchLabel:'Cambiar a español',stayLabel:'Continuar en'},
 fr:{question:'Vous préférez consulter cette page en français ?',switchLabel:'Passer au français',stayLabel:'Rester en'},
 de:{question:'Möchten Sie diese Seite auf Deutsch lesen?',switchLabel:'Zu Deutsch wechseln',stayLabel:'Beibehalten:'},
 ja:{question:'このページを日本語で表示しますか？',switchLabel:'日本語に切り替える',stayLabel:'現在の言語を維持：'},
 ko:{question:'이 페이지를 한국어로 보시겠어요?',switchLabel:'한국어로 전환',stayLabel:'현재 언어 유지:'},
 it:{question:'Preferisci leggere questa pagina in italiano?',switchLabel:'Passa all’italiano',stayLabel:'Continua in'},
 pt:{question:'Prefere ver esta página em português?',switchLabel:'Mudar para português',stayLabel:'Continuar em'},
 ar:{question:'هل تفضّل عرض هذه الصفحة باللغة العربية؟',switchLabel:'التبديل إلى العربية',stayLabel:'البقاء على'},
 hi:{question:'क्या आप यह पेज हिंदी में देखना चाहेंगे?',switchLabel:'हिंदी में बदलें',stayLabel:'इसी भाषा में रहें:'},
};
