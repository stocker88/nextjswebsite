import {useRef,useState} from 'react';
import s from '../styles/NotificationThread.module.css';
export default function DiscussionImages({images}:{images:{url:string;filename?:string}[]}){
 const dialog=useRef<HTMLDialogElement>(null),[selected,setSelected]=useState(0);
 const media=images.filter(i=>/^https:\/\//.test(i.url));if(!media.length)return null;
 const open=(i:number)=>{setSelected(i);dialog.current?.showModal();};
 return <><div className={s.gallery} aria-label="Post images">{media.map((image,i)=><button type="button" className={s.galleryTile} key={image.url} onClick={()=>open(i)} aria-label={`Expand image ${i+1} of ${media.length}`}><img src={image.url} alt={`Research image ${i+1}`} loading="lazy"/><span>Image {i+1}<span aria-hidden="true">⤢</span></span></button>)}</div>
 <dialog ref={dialog} className={s.imageDialog} onClick={e=>{if(e.target===e.currentTarget)dialog.current?.close();}} onKeyDown={e=>{if(e.key==='ArrowRight')setSelected(i=>(i+1)%media.length);if(e.key==='ArrowLeft')setSelected(i=>(i+media.length-1)%media.length);}} aria-label="Expanded post image"><div className={s.imageDialogBar}><span>{selected+1} / {media.length}</span><a href={media[selected].url} target="_blank" rel="noopener noreferrer">Open original ↗</a><button type="button" onClick={()=>dialog.current?.close()} aria-label="Close image">✕</button></div><img className={s.expandedImage} src={media[selected].url} alt={`Research image ${selected+1}`}/>{media.length>1&&<div className={s.imageDialogNav}><button type="button" onClick={()=>setSelected(i=>(i+media.length-1)%media.length)}>← Previous</button><button type="button" onClick={()=>setSelected(i=>(i+1)%media.length)}>Next →</button></div>}</dialog></>;
}
