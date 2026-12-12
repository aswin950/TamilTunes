import fs from 'node:fs/promises';
const root=new URL('./',import.meta.url);
const key=process.env.TMDB_API_KEY;
if(!key) throw new Error('Set the TMDB_API_KEY repository Actions secret');
const sorts={year_desc:'date',year_asc:'date',rating_desc:'rating',rating_asc:'rating',popularity_desc:'popularity',popularity_asc:'popularity'};
async function write(p,data){const u=new URL(p,root);await fs.mkdir(new URL('./',u),{recursive:true});await fs.writeFile(u,JSON.stringify(data));}
for(const type of ['movie','series']){
 const kind=type==='movie'?'movie':'tv', id=type==='movie'?'tamil_movies':'tamil_series';
 const date=type==='movie'?'primary_release_date':'first_air_date';
 const rows=new Map();
 for(const sort of [date+'.desc',date+'.asc','vote_average.desc','popularity.desc']){
 for(let page=1;page<=5;page++){
 const u=new URL('https://api.themoviedb.org/3/discover/'+kind);
 for(const [k,v] of Object.entries({api_key:key,with_original_language:'ta',include_adult:'false',sort_by:sort,page,'vote_count.gte':5}))u.searchParams.set(k,v);
 const r=await fetch(u);if(!r.ok)throw new Error('TMDB HTTP '+r.status);
 const d=await r.json();for(const x of d.results||[])rows.set(x.id,x);if(page>=d.total_pages)break;
 }}
 const metas=[...rows.values()].map(x=>({id:'tmdb:'+x.id,type,name:x.title||x.name,poster:x.poster_path?'https://image.tmdb.org/t/p/w500'+x.poster_path:undefined,background:x.backdrop_path?'https://image.tmdb.org/t/p/w1280'+x.backdrop_path:undefined,description:x.overview,releaseInfo:(x.release_date||x.first_air_date||'').slice(0,4),released:(x.release_date||x.first_air_date)?(x.release_date||x.first_air_date)+'T00:00:00.000Z':undefined,rating:x.vote_average,popularity:x.popularity,date:x.release_date||x.first_air_date||''}));
 const clean=({rating,popularity,date,...m})=>m;
 for(const m of metas)await write('meta/'+type+'/'+m.id+'.json',{meta:clean(m)});
 for(const [s,k] of Object.entries(sorts)){
 const ordered=[...metas].sort((a,b)=>(typeof a[k]==='string'?a[k].localeCompare(b[k]):a[k]-b[k])*(s.endsWith('desc')?-1:1)).map(clean);
 await write('catalog/'+type+'/'+id+'/sort='+s+'.json',{metas:ordered});
 if(s==='popularity_desc')await write('catalog/'+type+'/'+id+'.json',{metas:ordered});
 }
}
