import Head from 'next/head';
import CareersOpenings from './CareersOpenings';
import Header from './layout/Header';
import Footer from './layout/Footer';
import HomeMotion from './HomeMotion';
import FounderSection from './sections/Testimonial';
import styles from '../styles/Company.module.css';
type Kind='about'|'culture'|'careers';
const content={
 about:{label:'ABOUT US',title:'A clearer view.\nA better starting point.',description:'We’re building Stocks To Buy Now Research to bring market context, company research and investor education into one place.',path:'/company/'},
 culture:{label:'OUR CULTURE',title:'Think clearly.\nBuild thoughtfully.',description:'The principles we want reflected in every screen, every explanation and every improvement.',path:'/company/culture/'},
 careers:{label:'CAREERS',title:'Build what investors\nuse next.',description:'Build investment research, AI and products people can use. Explore careers across Remote, New York, London, Paris and Dubai.',path:'/company/careers/'},
};
const values=[['Clarity over noise','Make complex ideas understandable. Give people useful context, clear language and room to think.'],['Evidence before confidence','Ask where a number comes from. Make dates, assumptions and limitations visible.'],['Care in the details','A readable chart, a useful explanation and a reliable interaction all matter.'],['Keep learning','Listen to questions, challenge assumptions and improve the product through practical feedback.']];
export default function CompanyPage({kind}:{kind:Kind}){
 const page=content[kind];
 return <div className={styles.shell} data-home-motion><HomeMotion/><Head><title>{`${kind==='about'?'About us':kind==='culture'?'Culture':'Careers'} | Stocks To Buy Now Research`}</title><meta name="description" content={page.description}/><link rel="canonical" href={`https://www.stockstobuynow.ai${page.path}`}/><meta property="og:title" content={page.title.replace('\n',' ')}/><meta property="og:description" content={page.description}/><meta property="og:url" content={`https://www.stockstobuynow.ai${page.path}`}/><meta property="og:type" content="website"/><meta name="robots" content="index,follow"/></Head>
 <Header forceDark navBasePath="/"/>
 <main className={styles.main}>
 <nav className={styles.subnav} aria-label="Company pages"><a href="/company/" aria-current={kind==='about'?'page':undefined}>About us</a><a href="/company/culture/" aria-current={kind==='culture'?'page':undefined}>Culture</a><a href="/company/careers/" aria-current={kind==='careers'?'page':undefined}>Careers</a></nav>
 {kind!=='careers'&&<section className={styles.hero}><span className={styles.eyebrow}>{page.label}</span><h1>{page.title.split('\n').map((line,index)=><span key={line}>{line}{index===0&&<br/>}</span>)}</h1><p>{page.description}</p><div className={styles.sculpture} aria-hidden="true"><i/><i/><i/><span>STBN / AI</span></div></section>}
 {kind==='about'&&<>
 <section className={styles.statement} data-motion-reveal><span className={styles.eyebrow}>OUR PURPOSE</span><h2>Research should bring<br/>the picture into focus.</h2><p>Markets move quickly. Understanding a company takes more than watching its share price. Our product brings signals, fundamentals, calendars and learning tools together so investors can explore the context behind a move.</p><a href="/methodology/">Explore our research approach ↗</a></section>
 <section className={styles.grid} aria-label="What we build">{[['01','Market perspective','Heatmaps and calendars put companies in the context of the wider market.','/stock-market-heatmap/','Explore the market'],['02','Company research','Stock ideas and company information help you look beyond the headline.','/stocks/','Browse companies'],['03','Investor education','Courses and explanations make space for continuous learning.','/learn/','Explore the free course']].map(([n,title,text,href,label])=><article key={n} data-motion-reveal><span>{n}</span><h2>{title}</h2><p>{text}</p><a href={href}>{label} ↗</a></article>)}</section>
 <section className={styles.split} data-motion-reveal><div><span className={styles.eyebrow}>BEHIND THE PRODUCT</span><h2>Get to know<br/>the people and principles.</h2></div><div><p>Discover the founder’s background, explore the principles behind the product and read how we approach research and editorial standards.</p><a href="#about-aness">Meet the founder ↗</a><a href="/company/culture/">Explore our culture ↗</a><a href="/editorial-policy/">Read our editorial standards ↗</a></div></section>
 <div id="about-aness"><FounderSection/></div>
 </>}
 {kind==='culture'&&<><section className={styles.statement} data-motion-reveal><span className={styles.eyebrow}>PRINCIPLES, IN PRACTICE</span><h2>Useful work.<br/>Thoughtful decisions.</h2><p>Our ambition is straightforward: build tools that help people understand what they are looking at. These principles set the direction for how we want to build and improve Stocks To Buy Now Research.</p></section><section className={`${styles.grid} ${styles.values}`} aria-label="Our principles">{values.map(([title,text],i)=><article key={title} data-motion-reveal><span>0{i+1}</span><h2>{title}</h2><p>{text}</p></article>)}</section><section className={styles.split} data-motion-reveal><h2>Curiosity has<br/>a place here.</h2><div><p>Have a question, a different perspective or a suggestion for the product? We welcome thoughtful feedback.</p><a href="mailto:support@stockstobuynow.ai?subject=Product%20feedback">Share your perspective ↗</a></div></section></>}
 {kind==='careers'&&<CareersOpenings/>}
 <section className={styles.closing} data-motion-reveal><span className={styles.eyebrow}>Stocks To Buy Now Research</span><h2>A little more context.<br/>A clearer next step.</h2><a href="/stock-market-heatmap/">Explore the market ↗</a></section>
 </main><Footer/></div>;
}
