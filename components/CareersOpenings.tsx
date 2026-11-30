import {useState} from 'react';
import {careerLocations,careerRoles} from '../data/careers';
import s from '../styles/Careers.module.css';
export default function CareersOpenings(){
 const [team,setTeam]=useState('All teams');
 const [location,setLocation]=useState('Remote');
 const [query,setQuery]=useState('');
 const roles=careerRoles.filter(r=>(team==='All teams'||r.team===team)&&`${r.title} ${r.summary}`.toLowerCase().includes(query.toLowerCase()));
 return <section id="openings" className={s.openings}>
 <div className={s.intro}><p className={s.eyebrow}>FIND YOUR TEAM</p><h1>Build what investors<br/>use next.</h1><p>Research, technology and thoughtful service belong together. Explore roles building Stocks to Buy Now Research for individual investors and institutional teams.</p></div>
 <div className={s.locations} aria-label="Working locations">{careerLocations.map(l=><span key={l}>{l}</span>)}</div>
 <div className={s.filters}><label>Find a role<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search roles" type="search"/></label><label>Team<select value={team} onChange={e=>setTeam(e.target.value)}>{['All teams',...Array.from(new Set(careerRoles.map(r=>r.team)))].map(t=><option key={t}>{t}</option>)}</select></label><label>Preferred location<select value={location} onChange={e=>setLocation(e.target.value)}>{careerLocations.map(l=><option key={l}>{l}</option>)}</select></label></div>
 <p className={s.count} role="status">{roles.length} roles · {team} · Select a role to learn more</p>
 <div className={s.roles}>{roles.map(r=><details key={r.slug} id={r.slug} className={s.role}><summary><span><small>{r.team}</small><h3>{r.title}</h3><span className={s.meta}>Remote · New York · London · Paris · Dubai</span></span><span className={s.plus} aria-hidden="true">+</span></summary><div className={s.detail}><p className={s.summary}>{r.summary}</p><div className={s.columns}><div><h4>What you’ll work on</h4><ul>{r.responsibilities.map(v=><li key={v}>{v}</li>)}</ul></div><div><h4>What you’ll bring</h4><ul>{r.requirements.map(v=><li key={v}>{v}</li>)}</ul></div></div>{r.slug==='private-client'&&<p className={s.note}>This role focuses on research and client relationships. Any regulated advice or discretionary portfolio management would require a separately defined and authorised scope.</p>}<div className={s.apply}><div><h4>Introduce yourself for this role.</h4><p>Share your PDF résumé, relevant experience and preferred location through our application form.</p></div><a href={`/company/careers/apply/?role=${encodeURIComponent(r.slug)}&location=${encodeURIComponent(location)}`}>Apply for this role ↗</a></div></div></details>)}</div>
 {!roles.length&&<p>No roles match that search. Try another title or team.</p>}
 <div className={s.process}><p className={s.eyebrow}>YOUR APPLICATION</p><h2>Show us how you think.</h2><div className={s.columns}><div><h3>Choose your work.</h3><p>Tell us which role interests you, your preferred location and why the work fits your experience.</p></div><div><h3>Bring something concrete.</h3><p>A research note, product case study, code sample or customer problem you solved helps us understand your approach.</p></div></div><p className={s.note}>Location arrangements, employment type and compensation will be discussed for each role. Please do not send identity documents, account credentials or confidential client information with your application.</p></div>
 </section>;
}
