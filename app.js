const DEFAULT_TASKS = [
  {id:'wake', phase:'Morning launch', title:'Get out of bed on time', detail:'Target: 4:15–4:25 AM', essential:true, timeSensitive:true},
  {id:'ready', phase:'Morning launch', title:'Get ready without scrolling', detail:'Wash, dress, coffee, keys', essential:true},
  {id:'online', phase:'Morning rideshare', title:'Go online by 5:00 AM', detail:'Start near Richmond Highway / Costco area', essential:true, timeSensitive:true},
  {id:'morning_shift', phase:'Morning rideshare', title:'Complete the 5:00–9:00 AM shift', detail:'Prioritize short pickups and DCA / Arlington / DC', essential:true, timeSensitive:true},
  {id:'log_morning', phase:'Morning rideshare', title:'Log hours and earnings', detail:'Record the actual numbers, not estimates', essential:true},
  {id:'career', phase:'Career action', title:'Submit one interpreter or legal application', detail:'Court, legal, government, medical, or remote', essential:true},
  {id:'lawprep', phase:'Career action', title:'Do 30 minutes of law-school or legal-writing preparation', detail:'Stop after 30 focused minutes', essential:false},
  {id:'afternoon', phase:'Afternoon rideshare', title:'Complete the 3:30–8:00 PM shift', detail:'Thursday and Friday may run later', essential:true, timeSensitive:true},
  {id:'log_evening', phase:'Afternoon rideshare', title:'Log evening hours and earnings', detail:'Check your hourly rate', essential:true},
  {id:'shutdown', phase:'Evening shutdown', title:'Prepare clothes, keys, and phone for tomorrow', detail:'Remove friction before sleep', essential:true},
  {id:'sleep', phase:'Evening shutdown', title:'Start wind-down and protect sleep', detail:'No endless scrolling in bed', essential:true}
];

const dateKey = () => new Date().toLocaleDateString('en-CA');
const storeKey = `momentum:${dateKey()}`;
let showAll = false;
let installPrompt = null;

function loadToday(){
  const saved = JSON.parse(localStorage.getItem(storeKey) || 'null');
  return saved || {mission:'Complete both peak shifts and one career action.', tasks:Object.fromEntries(DEFAULT_TASKS.map(t=>[t.id,false])), hours:0, earnings:0, reset:false};
}
let state = loadToday();

function save(){ localStorage.setItem(storeKey, JSON.stringify(state)); updateHistory(); render(); }
function completedCount(){ return DEFAULT_TASKS.filter(t=>state.tasks[t.id]).length; }
function percent(){ return Math.round((completedCount()/DEFAULT_TASKS.length)*100); }
function currentTask(){ return DEFAULT_TASKS.find(t=>!state.tasks[t.id]); }
function previousDone(index){ return index===0 || state.tasks[DEFAULT_TASKS[index-1].id]; }

function toggleTask(id){
  const idx = DEFAULT_TASKS.findIndex(t=>t.id===id);
  if(!previousDone(idx) && !state.tasks[id]) return;
  state.tasks[id] = !state.tasks[id];
  save();
}

function render(){
  document.getElementById('missionText').textContent = state.mission;
  document.getElementById('progressFill').style.width = `${percent()}%`;
  document.getElementById('progressText').textContent = `${percent()}%`;
  document.getElementById('todayDone').textContent = completedCount();
  document.getElementById('streakValue').textContent = calculateStreak();
  document.getElementById('weekScore').textContent = `${calculateWeekScore()}%`;
  document.getElementById('hoursInput').value = state.hours || '';
  document.getElementById('earningsInput').value = state.earnings || '';
  document.getElementById('rateText').textContent = state.hours>0 ? `Today: $${(state.earnings/state.hours).toFixed(2)} per hour.` : 'Hourly rate will appear here.';

  const cur = currentTask();
  document.getElementById('currentTaskArea').innerHTML = cur ? `
    <div class="current-task">
      <button class="task-check" data-id="${cur.id}" aria-label="Complete task"></button>
      <div><div class="task-title">${cur.title}</div><div class="task-sub">${cur.detail}</div></div>
    </div>` : `<div class="task-title">Day complete. Protect your sleep and repeat tomorrow.</div>`;

  const list = document.getElementById('taskList');
  list.innerHTML='';
  let phase='';
  DEFAULT_TASKS.forEach((task,i)=>{
    if(!showAll && cur && task.id!==cur.id && !state.tasks[task.id]) return;
    if(task.phase!==phase){ phase=task.phase; const p=document.createElement('div'); p.className='phase'; p.textContent=phase; list.appendChild(p); }
    const locked=!previousDone(i)&&!state.tasks[task.id];
    const row=document.createElement('div'); row.className=`task-item ${locked?'locked':''}`;
    row.innerHTML=`<button class="task-check ${state.tasks[task.id]?'done':''}" data-id="${task.id}">${state.tasks[task.id]?'✓':''}</button><div><div class="task-title">${task.title}</div><div class="task-meta">${task.detail}</div></div>`;
    list.appendChild(row);
  });
  document.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>toggleTask(b.dataset.id));
  renderHistory();
  renderWeeklySummary();
}

function updateHistory(){
  const h=JSON.parse(localStorage.getItem('momentum:history')||'{}');
  h[dateKey()]={score:percent(), hours:state.hours||0, earnings:state.earnings||0};
  localStorage.setItem('momentum:history',JSON.stringify(h));
}
function lastDays(n){ const arr=[]; for(let i=n-1;i>=0;i--){ const d=new Date(); d.setDate(d.getDate()-i); arr.push(d.toLocaleDateString('en-CA')); } return arr; }
function calculateWeekScore(){ const h=JSON.parse(localStorage.getItem('momentum:history')||'{}'); const vals=lastDays(7).map(d=>h[d]?.score||0); return Math.round(vals.reduce((a,b)=>a+b,0)/7); }
function calculateStreak(){ const h=JSON.parse(localStorage.getItem('momentum:history')||'{}'); let streak=0; for(let i=0;i<365;i++){ const d=new Date(); d.setDate(d.getDate()-i); const k=d.toLocaleDateString('en-CA'); if((h[k]?.score||0)>=70) streak++; else if(i===0 && percent()<70) continue; else break; } return streak; }
function renderHistory(){ const h=JSON.parse(localStorage.getItem('momentum:history')||'{}'); const box=document.getElementById('history'); box.innerHTML=''; lastDays(7).reverse().forEach(k=>{ const score=h[k]?.score||0; const d=new Date(`${k}T12:00:00`); box.innerHTML += `<div class="history-row"><span>${d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}</span><div class="history-bar"><span style="width:${score}%"></span></div><span class="history-score">${score}%</span></div>`; }); }

function renderWeeklySummary(){
  const h = JSON.parse(localStorage.getItem('momentum:history') || '{}');
  const days = lastDays(7);
  let totalHours = 0, totalEarnings = 0, daysLogged = 0;
  days.forEach(k => {
    const d = h[k];
    if (d && d.hours > 0) { totalHours += d.hours; totalEarnings += d.earnings || 0; daysLogged++; }
  });
  const avgRate = totalHours > 0 ? (totalEarnings / totalHours) : 0;
  document.getElementById('weekTotalHours').textContent = (totalHours % 1 === 0) ? totalHours : totalHours.toFixed(1);
  document.getElementById('weekTotalEarnings').textContent = '$' + totalEarnings.toFixed(0);
  document.getElementById('weekAvgRate').textContent = avgRate > 0 ? '$' + avgRate.toFixed(2) : '—';
  document.getElementById('weekDaysLogged').textContent = daysLogged > 0 ? daysLogged + ' of 7 days logged' : 'No shifts logged yet';
}

document.getElementById('showAllBtn').onclick=()=>{showAll=!showAll;document.getElementById('showAllBtn').textContent=showAll?'Focus mode':'Show all';render();};
document.getElementById('saveLogBtn').onclick=()=>{ state.hours=Number(document.getElementById('hoursInput').value)||0; state.earnings=Number(document.getElementById('earningsInput').value)||0; save(); };
document.getElementById('resetBtn').onclick=()=>{
  if(!confirm('Reset the rest of today without erasing completed tasks?')) return;
  const hour=new Date().getHours();
  DEFAULT_TASKS.forEach(t=>{ if(t.timeSensitive && !state.tasks[t.id]) state.tasks[t.id]=true; });
  state.reset=true;
  state.mission = hour<15 ? 'Restart now: one career action, then the afternoon shift.' : 'Restart now: one useful action, an evening shift if practical, and prepare tomorrow.';
  save();
};
const dialog=document.getElementById('missionDialog');
document.getElementById('editMissionBtn').onclick=()=>{document.getElementById('missionInput').value=state.mission;dialog.showModal();};
document.getElementById('saveMissionBtn').onclick=(e)=>{e.preventDefault();state.mission=document.getElementById('missionInput').value.trim()||state.mission;dialog.close();save();};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;document.getElementById('installBtn').classList.remove('hidden');});
document.getElementById('installBtn').onclick=async()=>{if(installPrompt){installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;}};
if('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js');
updateHistory(); render();
