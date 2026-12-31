'use strict';
const $=id=>document.getElementById(id), E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let token='',data={teams:[],players:[],games:[]},editing=null,busy=false;
const fields=['points','rebounds','assists','steals','blocks','turnovers','fouls','fgm','fga','three_pm','three_pa','ftm','fta'];const labels=['PTS','REB','AST','STL','BLK','TO','PF','FGM','FGA','3PM','3PA','FTM','FTA'];
const status=s=>$('status').textContent=s;
const SESSION_KEY='tol-commissioner-session-v2';
function rememberSession(value){token=value||'';try{if(token)sessionStorage.setItem(SESSION_KEY,token);else sessionStorage.removeItem(SESSION_KEY);}catch{}}
function clearSession(message){
  rememberSession('');deleting=null;pendingForfeit=null;
  for(const id of ['delete-dialog','forfeit-dialog'])if($(id).open)$(id).close();
  $('portal').hidden=true;$('lock').hidden=true;$('login').hidden=false;
  status(message||'Session locked.');$('code').focus();
}
async function requestFunction(endpoint,payload){
  let r;
  try{r=await fetch(TOL_CONFIG.url.replace(/\/$/,'')+'/functions/v1/'+endpoint,{method:'POST',headers:{apikey:TOL_CONFIG.key,'Content-Type':'application/json'},body:JSON.stringify(payload)});}
  catch{throw Error(endpoint==='tol-forfeit-game'?'Cannot reach the commissioner service. Confirm tol-forfeit-game is deployed with legacy JWT verification off; its own session authentication stays enabled.':'Cannot reach the admin service. Check your connection and try again.');}
  const j=await r.json().catch(()=>({}));
  if(!r.ok||j.error){
    const err=Error(j.error||j.message||(r.status===404?'Commissioner function not deployed.':'Request failed (HTTP '+r.status+').'));
    err.status=r.status;err.reason=j.reason;throw err;
  }
  return j;
}
async function api(action,extra={}){
  try{return await requestFunction('tol-admin',{action,token,...extra});}
  catch(err){if(action!=='login'&&err.status===401)clearSession('Session expired. Unlock the portal again.');throw err;}
}
async function commissionerAction(action,extra){
  try{return await requestFunction('tol-forfeit-game',{action,token,...extra});}
  catch(err){if(err.reason==='session_invalid'){clearSession('Session expired. Unlock the portal again.');}throw err;}
}
const activeTeams=()=>data.teams.filter(t=>['East','West'].includes(t.conference));const name=id=>data.teams.find(t=>t.id===id)?.name||'Unknown';const opts=(items,selected)=>items.map(([id,n])=>`<option value="${E(id)}" ${id===selected?'selected':''}>${E(n)}</option>`).join('');
function localDate(d){const x=new Date(d);return new Date(x.getTime()-x.getTimezoneOffset()*60000).toISOString().slice(0,16)}
function renderGames(){
  $('games').innerHTML='<div class="scroll"><table><thead><tr><th>Date</th><th>Winner</th><th>Score</th><th>Loser</th><th>Actions</th></tr></thead><tbody>'+data.games.map(g=>`<tr><td>${E(new Date(g.game_date).toLocaleDateString())}</td><td>${E(name(g.winner_id))}</td><td>${E(g.winner_score)}–${E(g.loser_score)}</td><td>${E(name(g.loser_id))}</td><td class="game-actions"><button type="button" data-game="${E(g.id)}">View / edit</button><button type="button" class="danger-button" data-delete="${E(g.id)}">Delete game</button></td></tr>`).join('')+'</tbody></table></div>';
  if(!data.games.length)$('games').innerHTML='<p>No published games.</p>';
  $('games').querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{if(!busy)edit(b.dataset.game)});
  $('games').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>openDelete(b.dataset.delete));
}
async function load(){data=await api('load');const t=activeTeams().map(t=>[t.id,t.name]);for(const id of ['winner','loser'])$(id).innerHTML=opts(t,$(id).value);renderGames();}
let deleting=null;
function openDelete(id){
  if(busy||!token)return;
  const g=data.games.find(x=>x.id===id);if(!g)return status('Game not found. Refresh data first.');
  deleting={...g};
  $('delete-summary').textContent=name(g.winner_id)+' '+g.winner_score+' – '+g.loser_score+' '+name(g.loser_id)+' · '+new Date(g.game_date).toLocaleDateString();
  $('delete-status').textContent='';$('delete-dialog').showModal();$('delete-cancel').focus();
}
function cancelDelete(){
  if(busy)return;
  deleting=null;$('delete-dialog').close();
}
$('delete-cancel').onclick=cancelDelete;
$('delete-dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();else {deleting=null;}});
$('delete-edit').onclick=()=>{if(editing)openDelete(editing)};
$('delete-form').onsubmit=async e=>{
  e.preventDefault();if(busy||!token||!deleting)return;
  const g=deleting;
  $('delete-status').textContent='Removing game…';busy=true;
  $('delete-confirm').disabled=true;$('delete-cancel').disabled=true;
  try{
    const expected={winner_id:g.winner_id,loser_id:g.loser_id,winner_score:Number(g.winner_score),loser_score:Number(g.loser_score),game_date:g.game_date};
    const j=await commissionerAction('delete_game',{game_id:g.id,expected});
    if(!['deleted','already_removed'].includes(j.status)){throw Error('Removal was not confirmed. Refresh the game list before retrying.');}
    data.games=data.games.filter(x=>x.id!==g.id);renderGames();
    if(editing===g.id)reset();
    deleting=null;$('delete-dialog').close();
    const message=j.status==='already_removed'?'Game was already removed.':`Game deleted. ${Number(j.removed_stats)||0} player stat rows removed. Affected overalls recalculated.`;
    status(message+' Standings and playoff bracket update automatically.');
    try{await load();}catch{status(message+' Refresh failed; use Refresh data to reload.');}
  }catch(err){if(token){$('delete-status').textContent=err.message||'Removal not confirmed. Refresh data before retrying.';$('delete-cancel').focus();}}
  finally{busy=false;$('delete-confirm').disabled=false;$('delete-cancel').disabled=false;}
};
function rows(stats=[]){$('boxscore').hidden=$('forfeit').checked;$('boxscore').innerHTML=['winner','loser'].map(side=>{const id=$(side).value;const roster=data.players.filter(p=>p.team_id===id);const old=stats.filter(s=>s.team_id===id);const choices=[...roster,...data.players.filter(p=>old.some(s=>s.player_id===p.id)&&!roster.some(x=>x.id===p.id))];return `<h3>${E(name(id))}</h3><div class="scroll"><table><thead><tr><th>Player</th>${labels.map(x=>`<th>${x}</th>`).join('')}<th>Grade</th></tr></thead><tbody>${Array.from({length:5},(_,i)=>{const s=old[i]||{};return `<tr data-team="${E(id)}"><td><select class="player"><option value="">Select player</option>${opts(choices.map(p=>[p.id,p.gamertag]),s.player_id)}</select></td>${fields.map(f=>`<td><input data-field="${f}" type="number" min="0" value="${E(s[f]??0)}"></td>`).join('')}<td><input class="grade" maxlength="3" value="${E(s.teammate_grade||'')}"></td></tr>`}).join('')}</tbody></table></div>`}).join('');}
// Dedicated new-forfeit workflow. Normal game creation and correction stay on tol-admin.
const forfeitSelected=()=>$('forfeit').checked;
function syncForfeit(){
  const on=forfeitSelected();
  // Keep native required validation for normally played games only.
  $('ws').required=!on;$('ls').required=!on;
  $('boxscore').hidden=on;
  $('forfeit-note').hidden=!on;
  $('message-label').hidden=on&&!editing;
  $('publish').textContent=editing?'Save corrections':on?'Publish forfeit win':'Publish game';
  if(on&&!editing){
    if($('ws').value.trim()==='')$('ws').value='25';
    if($('ls').value.trim()==='')$('ls').value='0';
  }
}
let pendingForfeit=null;
function openForfeit(game){
  if(!token||busy)return;
  // Generate once and reuse the same UUID on retry; a network error cannot duplicate this game.
  pendingForfeit={request_id:crypto.randomUUID(),game};
  $('forfeit-summary').textContent=name(game.winner_id)+' '+game.winner_score+' – '+game.loser_score+' '+name(game.loser_id)+' · '+new Date(game.game_date).toLocaleDateString();
  $('forfeit-status').textContent='';
  $('forfeit-dialog').showModal();$('forfeit-confirm').focus();
}
function cancelForfeit(){
  if(busy)return;
  pendingForfeit=null;$('forfeit-dialog').close();
}
$('forfeit-cancel').onclick=cancelForfeit;
$('forfeit-dialog').addEventListener('cancel',e=>{if(busy)e.preventDefault();else{pendingForfeit=null;}});
$('forfeit-form').onsubmit=async e=>{
  e.preventDefault();if(busy||!token||!pendingForfeit)return;
  $('forfeit-status').textContent='Publishing official forfeit…';busy=true;
  for(const id of ['forfeit-confirm','forfeit-cancel','publish'])$(id).disabled=true;
  try{
    const j=await commissionerAction('publish_forfeit',pendingForfeit);
    if(!['published','already_published'].includes(j.status))throw Error('Forfeit was not confirmed. Retry in this dialog or refresh the games list before starting again.');
    pendingForfeit=null;$('forfeit-dialog').close();
    const message=j.status==='already_published'?'This forfeit was already published; no duplicate added.':'Forfeit win published. No individual stats added.';
    reset();status(message);
    try{await load();status(message+' Standings and playoff seeding will use the verified result.');}
    catch{status(message+' Use Refresh data to reload the game list.');}
  }catch(err){if(token){$('forfeit-status').textContent=err.message||'Forfeit not confirmed. Retry here or refresh data before starting again.';$('forfeit-confirm').focus();}}
  finally{busy=false;for(const id of ['forfeit-confirm','forfeit-cancel','publish'])$(id).disabled=false;}
};
function reset(){editing=null;$('delete-edit').hidden=true;$('editor').hidden=false;$('players').hidden=true;$('game').reset();$('date').value=localDate(new Date());$('loser').selectedIndex=1;rows();syncForfeit();}
async function edit(id){try{const g=data.games.find(x=>x.id===id);const {stats}=await api('game_stats',{game_id:id});editing=id;$('delete-edit').hidden=false;$('editor').hidden=false;$('players').hidden=true;for(const [k,v] of Object.entries({winner:g.winner_id,loser:g.loser_id,ws:g.winner_score,ls:g.loser_score,date:localDate(g.game_date),message:g.discord_message_id}))$(k).value=v;$('forfeit').checked=!stats.length;rows(stats);syncForfeit();$('editor').scrollIntoView();}catch(e){status(e.message)}}
async function showPortal(){await load();$('login').hidden=true;$('portal').hidden=false;$('lock').hidden=false;reset();status('Portal unlocked.');}
$('login').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;const code=$('code').value;$('code').value='';try{const result=await api('login',{code});if(typeof result.token!=='string'||!result.token)throw Error('Login did not return a session.');rememberSession(result.token);await showPortal();}catch(e){clearSession(e.message);}finally{busy=false;}};
$('lock').onclick=()=>{clearSession('Portal locked.');location.reload();};$('new').onclick=reset;$('reload').onclick=async()=>{try{await load();reset();status('Refreshed.')}catch(e){status(e.message)}};for(const id of ['winner','loser'])$(id).onchange=()=>rows();$('forfeit').onchange=syncForfeit;
$('game').onsubmit=async e=>{e.preventDefault();if(busy)return;const on=forfeitSelected();const d=new Date($('date').value);if(!Number.isFinite(d.getTime()))return status('Select a valid game date/time.');
const score=(id,fallback)=>$(id).value.trim()===''?(on?fallback:NaN):Number($(id).value);
const game={winner_id:$('winner').value,loser_id:$('loser').value,winner_score:score('ws',25),loser_score:score('ls',0),game_date:d.toISOString(),discord_message_id:$('message').value.trim()};
if(!game.winner_id||!game.loser_id||game.winner_id===game.loser_id)return status('Choose two different teams.');
if(!Number.isSafeInteger(game.winner_score)||!Number.isSafeInteger(game.loser_score)||game.loser_score<0||game.winner_score<=game.loser_score)return status('Enter valid whole-number scores, with the winning team ahead.');
if(on&&!editing){delete game.discord_message_id;$('ws').value=String(game.winner_score);$('ls').value=String(game.loser_score);return openForfeit(game);}
const stats=$('forfeit').checked?[]:[...$('boxscore').querySelectorAll('tr[data-team]')].filter(r=>r.querySelector('.player').value).map(r=>{const player_id=r.querySelector('.player').value;return {player_id,team_id:r.dataset.team,screenshot_gamertag:data.players.find(p=>p.id===player_id).gamertag,teammate_grade:r.querySelector('.grade').value||null,...Object.fromEntries([...r.querySelectorAll('[data-field]')].map(i=>[i.dataset.field,Number(i.value)]))}});if(!$('forfeit').checked&&stats.length!==10)return status('Select five players on each team.');if(!confirm('Save this official result?'))return;busy=true;$('publish').disabled=true;try{await api(editing?'edit_game':'add_game',{game_id:editing,game,stats,forfeit:$('forfeit').checked});await load();reset();status('Game saved.');}catch(e){status(e.message)}finally{busy=false;$('publish').disabled=false}};
$('manage').onclick=()=>{$('editor').hidden=true;$('players').hidden=false;$('players').innerHTML='<h2>Manage players</h2><label>Player<select id="pick">'+opts(data.players.map(p=>[p.id,p.gamertag]))+'</select></label><div id="playerform"></div>';const draw=()=>{const p=data.players.find(p=>p.id===$('pick').value);if(!p)return;$('playerform').innerHTML=`<form id="pf"><div class="grid"><label>Gamertag<input id="tag" required value="${E(p.gamertag)}"></label><label>Team<select id="pt"><option value="">Free agent</option>${opts(activeTeams().map(t=>[t.id,t.name]),p.team_id)}</select></label><label>Tier<select id="tier">${opts(['S','A','B','C'].map(x=>[x,x]),p.tier)}</select></label><label>Overall<input id="ovr" type="number" min="0" max="99" value="${E(p.overall)}"></label><label>Position<input id="pos" value="${E(p.position)}"></label><label>Secondary position<input id="sec" value="${E(p.secondary_position)}"></label></div><label class="check"><input id="bench" type="checkbox" ${p.bench?'checked':''}> Bench</label><button>Save player</button></form>`;$('pf').onsubmit=async e=>{e.preventDefault();try{await api('edit_player',{player_id:p.id,player:{gamertag:$('tag').value,team_id:$('pt').value||null,tier:$('tier').value,overall:$('ovr').value===''?null:Number($('ovr').value),position:$('pos').value,secondary_position:$('sec').value,bench:$('bench').checked}});await load();status('Player saved.')}catch(e){status(e.message)}}};$('pick').onchange=draw;draw()};

// Reuse only the existing expiring session, never the passcode. Reloading an active
// tab does not require another login. The server confirms the token before unlocking.
(async()=>{let saved='';try{saved=sessionStorage.getItem(SESSION_KEY)||'';}catch{}if(!saved)return;token=saved;busy=true;try{await showPortal();}catch(e){clearSession('Session unavailable. Unlock the portal again.');}finally{busy=false;}})();
