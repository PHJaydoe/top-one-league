/* Top One League — projected playoff field and local-only mock bracket.
   This file is loaded after app.js and before live.js. */
const TOLPlayoffs = (() => {
  'use strict';
  const escape = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ui = { picks: Object.create(null), signature: '', updated: null, available: false, stale: false, snapshot: null };
  const teamSlug = name => teams.find(t=>t.name===name)?.id;
  const fmtRecord = t => t ? t.wins+'–'+t.losses : '';
  const title = c => c==='East'?'Eastern':'Western';
  function rankConference(c, data) {
    return data.teams.filter(t=>t.conference===c && teamSlug(t.name)).map(t=>{
      const r=data.standings.find(x=>x.team_id===t.id);
      const wins=Number(r?.wins||0), losses=Number(r?.losses||0), played=wins+losses;
      const diff=data.games.reduce((n,g)=>g.winner_id===t.id?n+Number(g.winner_score)-Number(g.loser_score):g.loser_id===t.id?n+Number(g.loser_score)-Number(g.winner_score):n,0);
      return {id:t.id,name:t.name,slug:teamSlug(t.name),wins,losses,played,pct:played?wins/played:0,diff};
    }).sort((a,b)=>b.pct-a.pct||b.wins-a.wins||Number(b.played>0)-Number(a.played>0)||b.diff-a.diff||a.name.localeCompare(b.name))
      .map((t,i)=>({...t,seed:i+1}));
  }
  const standings = data => ['East','West'].map(c=>({conference:c,rows:rankConference(c,data)}));
  // Commissioner activity override — playoff picture only, never changes official standings.
  function activitySwap(confs) {
    return confs.map(c=>{
      const rows=c.rows.map(t=>({...t})), ri=rows.findIndex(t=>t.slug==='reno-venom'), ci=rows.findIndex(t=>t.slug==='cali-thieves');
      if(ri<0||ci<0)return {...c,rows};
      const reno=rows[ri],cali=rows[ci];
      if(ri<6&&ci>=6){rows[ri]=cali;rows[ci]=reno;}
      else if(ri<6&&ci<6){rows.splice(ci,1);const r=rows.indexOf(reno);rows.splice(r,1,cali);rows.splice(Math.max(6,ci),0,reno);}
      else if(ci>=6){rows.splice(ci,1);rows.splice(5,0,cali);const r=rows.indexOf(reno);if(r<6){rows.splice(r,1);rows.splice(6,0,reno);}}
      return {...c,rows:rows.map((t,i)=>({...t,seed:i+1,...(t.slug==='cali-thieves'?{activitySwap:true}:{}),...(t.slug==='reno-venom'?{activityOut:true}:{})}))};
    });
  }
  const activityBadge=t=>t.activitySwap?'<small class="po-activity-badge">Activity swap</small>':'';
  function receive(data, success) {
    const ready=success && ['East','West'].every(c=>rankConference(c,data).length===8) &&
      data.standings.length>0;
    if (ready) {
      ui.available=true;ui.stale=false;ui.updated=new Date();ui.snapshot=standings(data);
    } else if (ui.available) {ui.stale=true;}
    else {ui.available=false;ui.stale=true;}
  }
  function logo(t) {
    return t ? '<img class="po-logo" src="assets/'+escape(t.slug)+'.webp" alt="" loading="lazy">' : '<span aria-hidden="true" class="po-logo po-logo-empty">?</span>';
  }
  function seedRow(t) {
    return '<button type="button" class="po-seed-row'+(t.seed<=2?' po-bye-seed':t.seed>6?' po-out-seed':'')+'" data-po-scout="'+escape(t.id)+'" title="Open team scouting report"><b class="po-seed">'+t.seed+'</b>'+logo(t)+'<span class="po-seed-name">'+escape(t.name)+activityBadge(t)+'</span><span class="po-seed-record">'+fmtRecord(t)+'</span><span class="po-seed-status">'+(t.seed<=2?'BYE':t.seed<=6?'IN':'OUT')+'</span></button>';
  }
  function createModel(confs) {
    const signature=confs.map(c=>c.rows.slice(0,6).map(t=>t.id).join(',')).join('|');
    if(signature!==ui.signature){ui.signature=signature;ui.picks=Object.create(null);}
    const matches=[];
    const add=(id,label,a,b,emptyA,emptyB)=>{
      const participants=[a,b];
      let winner=a&&b?participants.find(t=>t.id===ui.picks[id]):null;
      if(!winner)delete ui.picks[id];
      const m={id,label,a,b,emptyA,emptyB,winner:winner||null};matches.push(m);return m;
    };
    const conferences=confs.map(({conference,rows})=>{
      const [s1,s2,s3,s4,s5,s6]=rows;
      const a=add(conference+'-45','4 vs 5',s4,s5,'Seed 4','Seed 5');
      const b=add(conference+'-36','3 vs 6',s3,s6,'Seed 3','Seed 6');
      const c=add(conference+'-semi1','Semifinal 1',s1,a.winner,'Seed 1','Winner 4 vs 5');
      const d=add(conference+'-semi2','Semifinal 2',s2,b.winner,'Seed 2','Winner 3 vs 6');
      const f=add(conference+'-final','Conference final',c.winner,d.winner,'Winner semifinal 1','Winner semifinal 2');
      return {conference,rows,opening:[a,b],semis:[c,d],final:f};
    });
    const final=add('championship','TOL Championship',conferences[0].final.winner,conferences[1].final.winner,'East champion','West champion');
    return {conferences,final,matches};
  }
  function slot(m,t,placeholder) {
    if(!t)return '<div class="po-slot po-placeholder"><span class="po-seed">—</span>'+logo(null)+'<span class="po-slot-name">'+escape(placeholder)+'</span><span class="po-slot-record">TBD</span></div>';
    const chosen=m.winner?.id===t.id, enabled=!!(m.a&&m.b);
    const inner='<span class="po-seed">'+t.seed+'</span>'+logo(t)+'<span class="po-slot-name">'+escape(t.name)+activityBadge(t)+(chosen?'<small>ADVANCES</small>':'')+'</span><span class="po-slot-record">'+fmtRecord(t)+'</span>';
    return '<div class="po-slot po-scout-slot'+(chosen?' po-chosen':'')+'"><button type="button" class="po-scout-open" data-po-scout="'+escape(t.id)+'" aria-label="Scout '+escape(t.name)+'">'+inner+'</button>'+(enabled?'<button type="button" class="po-advance-button po-pick" data-po-match="'+escape(m.id)+'" data-po-team="'+escape(t.id)+'" aria-pressed="'+chosen+'" aria-label="Advance '+escape(t.name)+'" title="Advance '+escape(t.name)+'">'+(chosen?'✓':'›')+'</button>':'')+'</div>';
  }
  function match(m,extra='') {
    return '<article class="po-match '+extra+(m.winner?' po-match-decided':m.a&&m.b?' po-match-open':' po-match-waiting')+'" data-po-card="'+escape(m.id)+'" aria-label="'+escape(m.label)+'"><div class="po-match-label"><span>'+escape(m.label)+'</span><span class="po-match-state">'+(m.winner?'ADVANCED':m.a&&m.b?'PICK WINNER':'TBD')+'</span></div>'+slot(m,m.a,m.emptyA)+slot(m,m.b,m.emptyB)+'</article>';
  }
  function conference(c) {
    return '<section class="po-conference po-'+c.conference.toLowerCase()+'" aria-label="'+title(c.conference)+' Conference bracket">'+
      '<div class="po-conference-head"><h3>'+title(c.conference)+' Conference</h3><span>6 Teams · 2 Byes</span></div>'+
      '<div class="po-conference-body"><div class="po-field"><h4>Playoff race</h4><div class="po-seeds">'+c.rows.map(seedRow).join('')+'</div></div>'+
      '<div class="po-bracket"><div class="po-round"><h4>First round</h4><div class="po-round-games">'+match(c.opening[0])+match(c.opening[1])+'</div></div>'+
      '<div class="po-round"><h4>Semifinals</h4><div class="po-round-games">'+match(c.semis[0])+match(c.semis[1])+'</div></div>'+
      '<div class="po-round po-last-round"><h4>Conference final</h4><div class="po-round-games">'+match(c.final)+'</div></div></div></div></section>';
  }
  function render(confs, {preview=false}={}) {
    if(!preview&&!ui.available)return '<div class="po-unavailable" role="status"><h3>'+ (ui.stale?'Standings unavailable':'Loading playoff standings')+'</h3><p>'+ (ui.stale?'The playoff field will appear when verified standings are available.':'Connecting to the Season 2 standings…')+'</p><a class="button" href="#standings">View standings</a></div>';
    const m=createModel(confs);
    const pickCount=m.matches.filter(x=>x.winner).length,havePick=pickCount>0;
    const updated=ui.updated?.toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET';
    return '<div class="po-hero"><div><span class="po-kicker">'+(preview?'STANDINGS SNAPSHOT':'PROJECTED PLAYOFF FIELD')+'</span><h3>12 teams. <em>One crown.</em></h3><p>Top six from each conference. Seeds 1 &amp; 2 earn a first-round bye.</p></div><div class="po-hero-numbers"><div><strong>6</strong><span>EAST</span></div><div><strong>6</strong><span>WEST</span></div></div></div>'+
      '<div class="po-toolbar"><div><span class="po-status '+(ui.stale?'po-stale':'')+'">'+(preview?'December 30 standings snapshot':ui.stale?'Last successful refresh · '+updated:'Live standings · '+updated)+'</span><p>Tap any team for its scouting report. Use the arrow to advance a team in the mock bracket. Picks are not official results.</p></div><div class="po-controls"><div class="po-progress"><div><span>BRACKET PICKS</span><strong>'+pickCount+'/'+m.matches.length+'</strong></div><div class="po-progress-track" role="progressbar" aria-label="Mock bracket picks" aria-valuemin="0" aria-valuemax="'+m.matches.length+'" aria-valuenow="'+pickCount+'"><span style="--progress:'+Math.round(pickCount/m.matches.length*100)+'%"></span></div></div><div class="po-control-buttons"><button type="button" id="po-favorite">Fill higher seeds</button><button type="button" id="po-reset" '+(havePick?'':'disabled')+'>Reset picks</button></div></div></div>'+
      m.conferences.map(conference).join('')+
      '<section class="po-championship"><div><span class="po-kicker">EAST VS WEST</span><h3>Championship</h3><p>Conference champions meet for the Top One title.</p></div>'+match(m.final,'po-championship-match')+'<div class="po-champion '+(m.final.winner?'po-champion-selected':'')+'" aria-live="polite"><span class="po-kicker">Mock champion</span>'+ (m.final.winner?'<button type="button" class="po-champion-scout" data-po-scout="'+escape(m.final.winner.id)+'"><div class="po-champion-logo">'+logo(m.final.winner)+'</div><strong>'+escape(m.final.winner.name)+'</strong></button>':'<div class="po-crown" aria-hidden="true">♛</div><strong>To be decided</strong>')+'</div></section>'+
      '<p class="po-rule">Commissioner activity swap: Cali Thieves replaces Reno Venom in the playoff field. Official records remain unchanged. Projected seeding: win percentage, total wins, teams with games played, point differential, then team name. Tiebreaks and byes are provisional until the commissioner confirms the format. Seeds 7–8 are currently outside the field.</p>';
  }
  function bind(el,confs,options={}) {
    // Preserve local simulation across automatic refreshes; no database writes.
    el.onclick=e=>{
      const scout=e.target.closest('[data-po-scout]');
      if(scout){const team=confs.flatMap(c=>c.rows.map(t=>({...t,conference:c.conference}))).find(t=>String(t.id)===scout.dataset.poScout);if(team)options.onScout?.(team,scout);return;}
      const btn=e.target.closest('button[data-po-match]');
      if(btn){
        const matchId=btn.dataset.poMatch,teamId=btn.dataset.poTeam;
        if(ui.picks[matchId]===teamId)delete ui.picks[matchId];else ui.picks[matchId]=teamId;
        if(matchId!=='championship'){
          const [c,round]=matchId.split('-');
          if(round==='45')delete ui.picks[c+'-semi1'];
          if(round==='36')delete ui.picks[c+'-semi2'];
          if(round!=='final')delete ui.picks[c+'-final'];
          delete ui.picks.championship;
        }
        const selected=ui.picks[matchId]===teamId;
        el.innerHTML=render(confs,options);
        const active=Array.from(el.querySelectorAll('[data-po-match]')).find(x=>x.dataset.poMatch===matchId&&x.dataset.poTeam===teamId);
        active?.focus({preventScroll:true});
        if(selected){
          active?.classList.add('po-just-picked');
          const [conference,round]=matchId.split('-');
          const next=round==='45'?conference+'-semi1':round==='36'?conference+'-semi2':round?.startsWith('semi')?conference+'-final':round==='final'?'championship':null;
          Array.from(el.querySelectorAll('[data-po-card]')).find(x=>x.dataset.poCard===matchId)?.classList.add('po-path-flash');
          if(next)Array.from(el.querySelectorAll('[data-po-card]')).find(x=>x.dataset.poCard===next)?.classList.add('po-advance-reveal');
          if(matchId==='championship')el.querySelector?.('.po-champion')?.classList.add('po-champion-reveal');
        }
      } else if(e.target.closest('#po-reset')){
        ui.picks=Object.create(null);el.innerHTML=render(confs,options);
      } else if(e.target.closest('#po-favorite')){
        // A deterministic mock scenario, not a prediction: choose the lower seed number.
        ui.picks=Object.create(null);
        for(let i=0;i<11;i++){
          const next=createModel(confs).matches.find(x=>x.a&&x.b&&!x.winner);
          if(!next||next.a.seed===next.b.seed)break;
          ui.picks[next.id]=(next.a.seed<=next.b.seed?next.a:next.b).id;
        }
        el.innerHTML=render(confs,options);
        if(createModel(confs).final.winner)el.querySelector?.('.po-champion')?.classList.add('po-champion-reveal');
      }
    };
  }
  return {ui,rankConference,standings,activitySwap,receive,render,bind,createModel};
})();
