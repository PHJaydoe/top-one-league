/* Season 2 team scouting, verified game stats, no writes. */
const TOLTeamScout=(()=>{
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nums=['points','rebounds','assists','steals','blocks','turnovers','fgm','fga','three_pm','three_pa'];
const valid=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const fresh=()=>Object.fromEntries(nums.map(k=>[k,0]));
const val=(x,k)=>valid(x[k])?Number(x[k]):0;
const pct=(m,a)=>a>0?100*m/a:null;
const avg=(n,g)=>g>0?n/g:null;
const fmt=(n,d=1)=>n==null?'—':Number(n).toFixed(d);
const fmtPct=n=>n==null?'—':fmt(n)+'%';
const cutoff=Date.parse('2026-11-29T05:00:00Z');
function compute(data,raw){
 const teams=(data.teams||[]).filter(t=>t.conference==='East'||t.conference==='West');
 const allowed=new Set(teams.map(t=>String(t.id)));
 const games=(data.games||[]).filter(g=>Date.parse(g.game_date)>=cutoff&&g.verified!==false&&allowed.has(String(g.winner_id))&&allowed.has(String(g.loser_id))&&valid(g.winner_score)&&valid(g.loser_score));
 const gameMap=new Map(games.map(g=>[String(g.id),g])), rowMap=new Map(), played=new Set(), playedPlayers=new Set(), unique=new Set();
 for(const r of raw){const g=gameMap.get(String(r.game_id));if(!g||(!nums.some(k=>valid(r[k])))||![String(g.winner_id),String(g.loser_id)].includes(String(r.team_id))||!r.player_id)continue;
   const key=[r.game_id,r.team_id,r.player_id].join('|');if(unique.has(key))continue;unique.add(key);
   const id=String(r.team_id);if(!rowMap.has(id))rowMap.set(id,[]);rowMap.get(id).push(r);played.add(String(r.game_id));playedPlayers.add(String(r.player_id));
 }
 const all=teams.map(t=>{
   const id=String(t.id), official=games.filter(g=>String(g.winner_id)===id||String(g.loser_id)===id), onCourt=official.filter(g=>played.has(String(g.id)));
   const rows=rowMap.get(id)||[], perGame=new Map(), grouped=new Map(), total=fresh();
   const roster=(data.players||[]).filter(p=>String(p.team_id)===id);
   const rosterIds=new Set(roster.map(p=>String(p.id)));
   const people=new Map((data.players||[]).map(p=>[String(p.id),p]));
   const avgs=new Map((data.averages||[]).map(p=>[String(p.player_id),p]));
   const shooting={fgm:0,fga:0,three_pm:0,three_pa:0};
   function accumulate(dest,r){for(const k of nums.slice(0,6))dest[k]+=val(r,k);
     for(const [m,a] of [['fgm','fga'],['three_pm','three_pa']])if(valid(r[m])&&valid(r[a])&&Number(r[m])>=0&&Number(r[a])>=Number(r[m])){dest[m]+=Number(r[m]);dest[a]+=Number(r[a]);}}
   for(const r of rows){const pid=String(r.player_id),gid=String(r.game_id);if(!grouped.has(pid))grouped.set(pid,{s:fresh(),games:new Set(),screenName:r.gamertag||r.screenshot_gamertag});const p=grouped.get(pid);p.games.add(gid);accumulate(p.s,r);if(!perGame.has(gid))perGame.set(gid,[]);perGame.get(gid).push(r);}
   // Team shooting and counting stats require five unique contributors and complete box-score fields.
   // Published scoreboard scores remain usable when either team has a real player-stat row.
   let complete=0,fgGames=0,threeGames=0;
   for(const rs of perGame.values()){
     if(rs.length!==5)continue;
     if(rs.every(r=>nums.slice(0,6).every(k=>valid(r[k])))){complete++;rs.forEach(r=>nums.slice(0,6).forEach(k=>total[k]+=Number(r[k])));}
     if(rs.every(r=>valid(r.fgm)&&valid(r.fga)&&Number(r.fgm)>=0&&Number(r.fga)>=Number(r.fgm))){fgGames++;rs.forEach(r=>{shooting.fgm+=Number(r.fgm);shooting.fga+=Number(r.fga);});}
     if(rs.every(r=>valid(r.three_pm)&&valid(r.three_pa)&&Number(r.three_pm)>=0&&Number(r.three_pa)>=Number(r.three_pm))){threeGames++;rs.forEach(r=>{shooting.three_pm+=Number(r.three_pm);shooting.three_pa+=Number(r.three_pa);});}
   }
   let scored=0,allowedPoints=0;for(const g of onCourt){const w=String(g.winner_id)===id;scored+=Number(w?g.winner_score:g.loser_score);allowedPoints+=Number(w?g.loser_score:g.winner_score);}
   const players=Array.from(new Set([...rosterIds,...grouped.keys()])).map(pid=>{
     const info=people.get(pid)||avgs.get(pid)||{},p=grouped.get(pid),s=p?.s||fresh(),gp=p?.games.size||0;
     return {id:pid,name:info.gamertag||info.player_name||info.name||p?.screenName||'Unlisted player',position:info.position||'—',tier:info.tier||'—',overall:playedPlayers.has(pid)&&valid(info.overall)?Number(info.overall):null,gp,ppg:avg(s.points,gp),rpg:avg(s.rebounds,gp),apg:avg(s.assists,gp),spg:avg(s.steals,gp),bpg:avg(s.blocks,gp),topg:avg(s.turnovers,gp),fg:pct(s.fgm,s.fga),three:pct(s.three_pm,s.three_pa),past:!rosterIds.has(pid),link:people.has(pid)};
   });
   return {id,name:t.name,gp:onCourt.length,official:official.length,unplayed:official.length-onCourt.length,complete,fgGames,threeGames,ppg:avg(scored,onCourt.length),papg:avg(allowedPoints,onCourt.length),diff:avg(scored-allowedPoints,onCourt.length),fg:pct(shooting.fgm,shooting.fga),three:pct(shooting.three_pm,shooting.three_pa),shooting,reb:avg(total.rebounds,complete),ast:avg(total.assists,complete),stl:avg(total.steals,complete),blk:avg(total.blocks,complete),to:avg(total.turnovers,complete),players};
 });
 const ranked=all.filter(t=>t.gp>0);for(const t of all){t.rankCount=ranked.length;t.offRank=t.gp?1+ranked.filter(o=>o.ppg>t.ppg).length:null;t.defRank=t.gp?1+ranked.filter(o=>o.papg<t.papg).length:null;}
 return all;
}
let cache=null;
async function load(data){
 const cfg=window.TOL_CONFIG;if(!cfg?.url||!cfg?.key)throw Error('Missing public data configuration');
 const games=(data.games||[]).filter(g=>Date.parse(g.game_date)>=cutoff&&g.verified!==false);
 const ids=[...new Set(games.map(g=>String(g.id)))].sort();
 const signature=JSON.stringify(games.map(g=>[g.id,g.winner_score,g.loser_score,g.winner_id,g.loser_id]).sort());
 if(cache&&cache.signature===signature&&Date.now()-cache.time<30000){return cache.promise;}
 const promise=(async()=>{
   const response=await fetch(cfg.url+'/rest/v1/rpc/tol_scout_box_scores',{method:'POST',headers:{apikey:cfg.key,'Content-Type':'application/json'},body:'{}'});
   if(!response.ok){let error={};try{error=await response.json();}catch{};const code=error?.code||'';const message=response.status===404||code==='PGRST202'?'Scouting endpoint not installed. Run TOL-Scouting-Read-Access.sql in Supabase.':(response.status===401||response.status===403?'Scouting endpoint access denied. Run TOL-Scouting-Read-Access.sql in Supabase.':'Scouting endpoint returned HTTP '+response.status+'. Try again.');throw Error(message);}
   const result=await response.json();if(!Array.isArray(result))throw Error('Unexpected scouting endpoint response');const relevant=new Set(ids);
   return result.filter(row=>relevant.has(String(row.game_id)));
 })();
 cache={signature,time:Date.now(),promise};try{return await promise;}catch(e){if(cache?.promise===promise)cache=null;throw e;}
}
function showPartial(root,t,data,reason,retry){
 const id=String(t.id),roster=(data.players||[]).filter(p=>String(p.team_id)===id),averages=(data.averages||[]).filter(p=>String(p.team_id)===id),lookup=new Map(averages.map(p=>[String(p.player_id),p]));
 const pool=new Map(roster.map(p=>[String(p.id),p]));for(const p of averages)if(!pool.has(String(p.player_id)))pool.set(String(p.player_id),{id:p.player_id,gamertag:p.gamertag,tier:p.tier,position:p.position});
 const part={players:Array.from(pool.values()).map(p=>{const a=lookup.get(String(p.id))||{};const n=k=>valid(a[k])?Number(a[k]):null;return {id:p.id,name:p.gamertag||a.gamertag||'Unlisted player',position:p.position||a.position||'—',tier:p.tier||a.tier||'—',overall:Number(a.games_played)>0&&valid(p.overall)?Number(p.overall):null,gp:n('games_played'),ppg:n('ppg'),rpg:n('rpg'),apg:n('apg'),spg:n('spg'),bpg:n('bpg'),topg:n('topg'),fg:n('fg_percentage'),three:n('three_percentage'),past:false,link:true};})};
 root.innerHTML='<div class="sc-alert" role="alert"><b>Team box scores unavailable</b><span>'+esc(reason)+'</span><button type="button" class="sc-retry">Retry team stats</button></div><div class="sc-rank-grid">'+[['OFFENSE','PPG · RANK'],['DEFENSE','POINTS ALLOWED · RANK'],['FIELD GOAL','TEAM FG%'],['THREE POINT','TEAM 3P%']].map(([a,b])=>'<div class="sc-tile"><span>'+a+'</span><strong>—</strong><small>'+b+'</small></div>').join('')+'</div><div class="sc-roster-title"><h3>PUBLISHED PLAYER AVERAGES</h3><span>Existing league data</span></div><p class="sc-method">Player averages shown from the public league view. Team-specific box-score totals and rankings will appear when the read-only endpoint is available.</p><div class="sc-player-table"></div>';
 const table=root.querySelector('.sc-player-table');let sort='ppg',dir=-1;const redraw=()=>drawTable(table,part,sort,dir,false);redraw();table.onclick=e=>{const b=e.target.closest('[data-sc-sort]');if(b){const k=b.dataset.scSort;dir=k===sort?-dir:(k==='name'||k==='position'||k==='tier'?1:-1);sort=k;redraw();}else if(e.target.closest('a'))close();};root.querySelector('.sc-retry').onclick=retry;
}
let active=null,stopAnimation=()=>{},seq=0;
const columns=[['name','PLAYER'],['position','POS'],['tier','TIER'],['overall','OVR'],['gp','GP'],['ppg','PTS'],['rpg','REB'],['apg','AST'],['spg','STL'],['bpg','BLK'],['topg','TO'],['fg','FG%'],['three','3P%']];
function drawTable(el,stats,sort,dir,preview){
 const rows=stats.players.slice().sort((a,b)=>{const x=a[sort],y=b[sort];if(x==null)return y==null?a.name.localeCompare(b.name):1;if(y==null)return -1;return (typeof x==='number'&&typeof y==='number'?(x-y):String(x).localeCompare(String(y)))*dir||a.name.localeCompare(b.name);});
 el.innerHTML='<div class="sc-table-scroll"><table class="sc-table"><thead><tr>'+columns.map(([key,label])=>'<th scope="col" aria-sort="'+(sort===key?(dir===-1?'descending':'ascending'):'none')+'"><button type="button" data-sc-sort="'+key+'">'+label+(sort===key?(dir===-1?' ↓':' ↑'):'')+'</button></th>').join('')+'</tr></thead><tbody>'+rows.map(p=>'<tr>'+columns.map(([k])=>{
   if(k==='name')return '<td>'+(p.link&&!preview?'<a href="#player/'+esc(encodeURIComponent(p.id))+'">'+esc(p.name)+'</a>':'<span>'+esc(p.name)+'</span>')+(p.past?'<small>Former roster</small>':'')+'</td>';
   if(k==='tier')return '<td><span class="sc-tier sc-tier-'+esc(p.tier)+'">'+esc(p.tier)+'</span></td>';
   const v=k==='overall'?(p.overall??'NR'):k==='gp'?(p.gp??'—'):k==='fg'||k==='three'?fmtPct(p[k]):typeof p[k]==='number'||p[k]==null?fmt(p[k]):p[k];return '<td>'+esc(v)+'</td>';
 }).join('')+'</tr>').join('')+'</tbody></table></div>'+(rows.length?'':'<p class="sc-status">No roster or player box scores available.</p>');
}
function showStats(root,s,preview,stale){
 const rank=(n,total)=>n==null?'UNRANKED':'#'+n+' OF '+total;
 const stat=(label,value,sub,klass='')=>'<div class="sc-tile '+klass+'"><span>'+label+'</span><strong>'+value+'</strong><small>'+sub+'</small></div>';
 root.innerHTML='<div class="sc-rank-grid">'+stat('OFFENSE',fmt(s.ppg),'POINTS PER GAME · '+rank(s.offRank,s.rankCount),'sc-rank')+stat('DEFENSE',fmt(s.papg),'POINTS ALLOWED · '+rank(s.defRank,s.rankCount),'sc-rank')+stat('FIELD GOAL',fmtPct(s.fg),s.shooting.fgm+' / '+s.shooting.fga+' FG · '+s.fgGames+' BOX SCORES')+stat('THREE POINT',fmtPct(s.three),s.shooting.three_pm+' / '+s.shooting.three_pa+' 3PT · '+s.threeGames+' BOX SCORES')+'</div><div class="sc-mini-grid">'+[['NET PPG',s.diff],['REB',s.reb],['AST',s.ast],['STL',s.stl],['BLK',s.blk],['TO',s.to]].map(([k,v])=>stat(k,fmt(v),'')).join('')+'</div><p class="sc-method">'+(preview?'DEMO STATS — illustrative, not official. ':stale?'Some live data may be stale. ':'')+s.gp+' scored games with player stats · '+s.unplayed+' official results without player stats excluded (including forfeits). Rankings use points scored (higher) and points allowed (lower) per played game, league-wide. Shooting uses total makes / attempts from complete five-player team box scores. REB, AST, STL, BLK and TO use '+s.complete+' complete team box scores.</p><div class="sc-roster-title"><h3>SEASON PLAYER STATS</h3><span>'+s.players.length+' players · click column to sort</span></div><p class="sc-method">Averages for games played with this team. Current roster plus recorded former players; ratings are league-wide and only shown for players with published game stats. Player profiles contain their full league season stats.</p><div class="sc-player-table"></div>';
 const table=root.querySelector('.sc-player-table');let sort='ppg',dir=-1;const redraw=()=>drawTable(table,s,sort,dir,preview);redraw();table.onclick=e=>{const b=e.target.closest('[data-sc-sort]');if(b){const k=b.dataset.scSort;dir=k===sort?-dir:(k==='name'||k==='position'||k==='tier'?1:-1);sort=k;redraw();}else if(e.target.closest('a'))close();};
}
function close(){if(active){const dialog=active.dialog;active=null;if(dialog.open)dialog.close();dialog.remove();}stopAnimation();stopAnimation=()=>{};seq++;}
async function open(t,data,{trigger,preview=false,demoRows,logoUrl,clipUrl,posterUrl}={}){
 close();const token=++seq, theme=TOLScoutAnimation.themes[t.slug]||['#ff2945','TOP ONE LEAGUE'];
 const dialog=document.createElement('dialog');dialog.className='sc-dialog';dialog.style.setProperty('--sc-accent',theme[0]);dialog.setAttribute('aria-labelledby','sc-title');
 const logo=logoUrl||'assets/'+t.slug+'.webp',clip=clipUrl||'assets/scout/'+t.slug+'.mp4',poster=posterUrl||'assets/scout/'+t.slug+'.webp';
 dialog.innerHTML='<div class="sc-shell"><div class="sc-top"><span>TOP ONE LEAGUE / SEASON 02 · '+(preview?'DEMO SCOUTING':'SCOUTING REPORT')+'</span><button class="sc-close" type="button" aria-label="Close scouting report">×</button></div><div class="sc-hero"><div class="sc-visual"><video class="sc-clip" muted playsinline webkit-playsinline loop preload="metadata" poster="'+esc(poster)+'" aria-hidden="true"></video><canvas class="sc-canvas sc-fallback" aria-hidden="true" hidden></canvas><button class="sc-play" type="button" hidden>▶ Play team entrance</button><div class="sc-hero-label">'+esc(theme[1])+'</div></div><div class="sc-team-head"><img alt="" src="'+esc(logo)+'"><div><div class="sc-seed">'+esc(t.conference||'')+' · '+(t.seed<=6?'SEED '+esc(t.seed):'OUTSIDE PLAYOFF FIELD')+(t.activitySwap?' · ACTIVITY SWAP':'')+'</div><h2 id="sc-title">'+esc(t.name)+'</h2><p>'+esc(t.wins)+'–'+esc(t.losses)+' <span>OFFICIAL RECORD</span></p></div></div></div><div class="sc-content"><div class="sc-status" role="status">Loading verified season statistics…</div></div><div class="sc-bottom"><button class="sc-back" type="button">← Back to bracket</button>'+(preview?'':'<a href="#team/'+esc(t.slug)+'">Full team roster →</a>')+'</div></div>';
 document.body.append(dialog);active={dialog,trigger};dialog.addEventListener('close',()=>{if(active?.dialog===dialog){close();if(trigger?.isConnected)trigger.focus({preventScroll:true});}});dialog.addEventListener('cancel',e=>{e.preventDefault();close();if(trigger?.isConnected)trigger.focus({preventScroll:true});});dialog.onclick=e=>{if(e.target===dialog||e.target.closest('.sc-close,.sc-back,.sc-bottom a')){close();if(trigger?.isConnected&&!e.target.closest('a'))trigger.focus({preventScroll:true});}};
 dialog.showModal();dialog.querySelector('.sc-close').focus({preventScroll:true});
 const video=dialog.querySelector('.sc-clip'),canvas=dialog.querySelector('.sc-fallback'),play=dialog.querySelector('.sc-play');let cleaned=false,stopCanvas=()=>{};
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||false;
 video.muted=true;video.defaultMuted=true;video.playsInline=true;video.loop=true;video.src=clip;
 const tryPlay=async()=>{if(cleaned)return;try{await video.play();if(!cleaned)play.hidden=true;}catch{if(!cleaned)play.hidden=false;}};
 video.addEventListener('playing',()=>{play.hidden=true;});video.addEventListener('error',()=>{if(cleaned||reduced){play.hidden=false;return;}video.hidden=true;canvas.hidden=false;play.hidden=true;stopCanvas();try{stopCanvas=TOLScoutAnimation.start(canvas,t.slug);}catch{canvas.hidden=true;video.hidden=false;play.hidden=false;}});
 play.onclick=()=>{if(video.error){video.hidden=false;canvas.hidden=true;stopCanvas();video.load();}tryPlay();};
 if(reduced){play.hidden=false;}else tryPlay();
 stopAnimation=()=>{cleaned=true;stopCanvas();video.pause();video.removeAttribute('src');video.load();};
 const root=dialog.querySelector('.sc-content');
 async function fetchStats(){root.innerHTML='<div class="sc-status" role="status">Loading verified season statistics…</div>';try{const raw=preview?demoRows:await load(data);if(token!==seq)return;const stats=compute(data,raw).find(s=>String(s.id)===String(t.id));if(!stats)throw Error('Team not available');showStats(root,stats,preview,Boolean(data.error));}catch(e){if(token!==seq)return;showPartial(root,t,data,e.message||'Connection unavailable.',fetchStats);console.warn('TOL scouting:',e.message);}}
 await fetchStats();
}
return {compute,open,close,load};
})();
