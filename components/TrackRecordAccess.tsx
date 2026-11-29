import LocalizedContent from './localization/LocalizedContent';
import {useEffect,useRef,useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {APP_DOWNLOADS} from './AppDownloadOptions';
import {accountLoginUrl} from '../lib/site-auth';
import {isDesktopDevice} from '../lib/device-access';
import {useSiteLanguage} from '../lib/localization/use-site-language';
import {trackAppStoreClick} from '../lib/analytics';
export default function TrackRecordAccess(){
 const {language}=useSiteLanguage();
 const [open,setOpen]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLAnchorElement>(null);
 useEffect(()=>{
  if(!open)return;
  const overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialog.current?.showModal();
  return()=>{document.body.style.overflow=overflow;trigger.current?.focus()};
 },[open]);
 return <LocalizedContent><a ref={trigger} className="track-access" href={accountLoginUrl('/continue/',language)} onClick={event=>{if(!isDesktopDevice(navigator)){event.preventDefault();setOpen(true)}}}>Explore the Stocks to Buy Now <span aria-hidden="true">↗</span></a>
 {open&&<dialog ref={dialog} aria-labelledby="track-download-title" onCancel={()=>setOpen(false)} onClick={e=>{if(e.target===dialog.current){const r=dialog.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)setOpen(false)}}}>
  <button className="close" type="button" aria-label="Close app downloads" onClick={()=>setOpen(false)}>✕</button>
  <h2 id="track-download-title">Explore the Stocks to Buy Now</h2><p>Choose your app store, or scan a QR code with another device.</p>
  <div className="stores">{APP_DOWNLOADS.map(store=><div key={store.store}><QRCodeSVG value={store.url} size={124} includeMargin/><a href={store.url} target="_blank" rel="noopener noreferrer" data-public-store-link="true" onClick={()=>trackAppStoreClick({store:store.store,placement:'track_record',linkUrl:store.url})}>{store.label} ↗</a></div>)}</div>
 </dialog>}
 <style jsx>{`.track-access{display:inline-flex;gap:24px;align-items:center;padding:12px 18px;background:#c9b6ff;border-radius:9px;color:#171127!important;font-size:14px;font-weight:650;text-decoration:none}dialog{box-sizing:border-box;width:min(540px,calc(100vw - 24px));max-height:90dvh;overflow:auto;border:1px solid #625176;border-radius:22px;background:#111c30;color:#eff4ff;padding:42px 22px 24px}dialog::backdrop{background:#000b;backdrop-filter:blur(5px)}dialog h2{font-size:25px;line-height:1.2;margin:12px 0}dialog p{color:#aebed4;font-size:14px;line-height:1.5}.close{position:absolute;right:10px;top:10px;min-width:40px;min-height:40px;background:#29364c;color:white;border:1px solid #52617a;border-radius:9px;cursor:pointer}.stores{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:24px}.stores>div{display:flex;flex-direction:column;align-items:center;gap:14px}.stores a{display:block;text-align:center;border-radius:9px;background:#c9b6ff;color:#171127!important;padding:12px 8px;font-size:13px;font-weight:600;text-decoration:none}.track-access:focus-visible,.close:focus-visible,.stores a:focus-visible{outline:2px solid white;outline-offset:3px}@media(max-width:600px){.track-access{display:flex;justify-content:space-between}}`}</style>
 </LocalizedContent>;
}
