const fs=require('fs'),vm=require('vm');
const nav=fs.readFileSync('lib/site-navigation.ts','utf8').replace('export const siteNavigation','const siteNavigation');
const menu=fs.readFileSync('components/SiteMenu.tsx','utf8');
const groups=menu.slice(menu.indexOf('const groups ='),menu.indexOf('export default function'));
const context={};vm.createContext(context);vm.runInContext(nav+';const find=(href)=>siteNavigation.find(item=>item.href===href);'+groups+';this.groups=groups;',context);
fs.writeFileSync('leadership/header-navigation.json',JSON.stringify(context.groups,null,2));
let css=fs.readFileSync('styles/SiteMenu.module.css','utf8').replace(/:global\(([^)]+)\)/g,'$1').replace(/\.([a-zA-Z][\w-]*)/g,(m,n)=>n.startsWith('site-')?m:'.site-'+n);
fs.writeFileSync('leadership/production/public/_leadership-assets/header.css',css+'\n.site-header{position:sticky;top:0;z-index:100;background:#080d1bf5;border-bottom:1px solid #30364e;backdrop-filter:blur(16px)}.site-header a{text-decoration:none}.site-brand span{color:inherit}.site-header button{font-family:inherit}.section-nav{display:flex;gap:8px;flex-wrap:wrap;padding:16px max(20px,calc((100% - 1068px)/2));border-bottom:1px solid #30364e;background:#10172a}.section-nav a{padding:7px 13px;border-radius:8px;text-decoration:none;font-size:14px}.section-nav a[aria-current=page]{background:#30264d;color:#e0d3ff}.site-mobile-app{display:none}.site-header .site-brandResearch{color:#ddd4f1}@media(max-width:999px){.site-mobile-app{display:inline-flex}.site-signup{display:none}}');
