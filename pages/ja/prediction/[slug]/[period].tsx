export {default} from '../../../prediction/[slug]/[period]';
import {getStaticPaths as englishPaths,getStaticProps as englishProps} from '../../../prediction/[slug]/[period]';
export function getStaticPaths(){const result=englishPaths();return {...result,paths:result.paths.filter(p=>p.params.period!=='2035')};}
export async function getStaticProps(context:Parameters<typeof englishProps>[0]){return context.params.period==='2035'?{notFound:true}:englishProps(context);}
