const $=id=>document.getElementById(id);
const KEY="spendtrack-expenses-v1";
let expenses=load(),selectedCategory="Food",deferredInstall=null;
const icons={Food:"🍔",Travel:"🚌",Shopping:"🛍️",Bills:"🧾",Health:"💊",Other:"✦"};
function load(){try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return []}}
function save(){localStorage.setItem(KEY,JSON.stringify(expenses))}
function money(n){return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(n||0)}
function dateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function total(list){return list.reduce((s,e)=>s+Number(e.amount),0)}
function dateObj(s){return new Date(s+"T00:00:00")}
function niceDate(s){const d=dateObj(s);return d.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
function render(){
 const now=new Date(),today=dateKey(),month=now.getMonth(),year=now.getFullYear();
 const todayList=expenses.filter(e=>e.date===today),monthList=expenses.filter(e=>{let d=dateObj(e.date);return d.getMonth()===month&&d.getFullYear()===year}),yearList=expenses.filter(e=>dateObj(e.date).getFullYear()===year);
 $("monthTotal").textContent=money(total(monthList));$("todayTotal").textContent=money(total(todayList));$("yearTotal").textContent=money(total(yearList));
 $("todayCount").textContent=`${todayList.length} expense${todayList.length===1?"":"s"}`;$("yearCount").textContent=`${yearList.length} expense${yearList.length===1?"":"s"}`;
 $("monthLabel").textContent=now.toLocaleDateString("en-IN",{month:"long",year:"numeric"});$("yearChip").textContent=year;
 renderChart(year);renderTransactions($("transactions"),[...expenses].sort((a,b)=>b.createdAt-a.createdAt).slice(0,5));
}
function renderChart(year){
 const sums=Array(12).fill(0);expenses.forEach(e=>{const d=dateObj(e.date);if(d.getFullYear()===year)sums[d.getMonth()]+=Number(e.amount)});
 const max=Math.max(...sums,1);$("chart").innerHTML=sums.map((v,i)=>`<div class="bar-wrap"><div class="bar ${i===new Date().getMonth()?"current":""}" title="${money(v)}" style="height:${Math.max(v?5:2,v/max*100)}%"></div></div>`).join("");
}
function renderTransactions(target,list){
 if(!list.length){target.innerHTML='<div class="empty"><div>◷</div><strong>No expenses found</strong><p>Your transactions will appear here.</p></div>';return}
 target.innerHTML=list.map(e=>`<div class="tx"><div class="tx-icon">${icons[e.category]||"✦"}</div><div class="tx-info"><strong>${escapeHtml(e.title)}</strong><small>${e.category} · ${niceDate(e.date)}</small></div><div class="tx-amount">−${money(e.amount)}</div></div>`).join("");
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2100)}
function openAdd(){$("date").value=dateKey();$("expenseDialog").showModal();setTimeout(()=>$("amount").focus(),100)}
$("openAdd").onclick=openAdd;$("closeAdd").onclick=()=>$("expenseDialog").close();
$("categories").addEventListener("click",e=>{const b=e.target.closest("button[data-category]");if(!b)return;selectedCategory=b.dataset.category;document.querySelectorAll(".category").forEach(x=>x.classList.toggle("selected",x===b))});
$("expenseForm").addEventListener("submit",e=>{
 e.preventDefault();const amount=Number($("amount").value),title=$("title").value.trim(),date=$("date").value;
 if(!Number.isFinite(amount)||amount<=0||!title||!date){toast("Please enter valid expense details.");return}
 expenses.push({id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),amount,title,category:selectedCategory,date,createdAt:Date.now()});save();render();$("expenseForm").reset();selectedCategory="Food";document.querySelectorAll(".category").forEach(x=>x.classList.toggle("selected",x.dataset.category==="Food"));$("expenseDialog").close();toast("Expense saved!");
});
function openHistory(){populateMonths();renderAll();$("listDialog").showModal()}
function populateMonths(){const sel=$("monthFilter"),old=sel.value;const months=[...new Set(expenses.map(e=>e.date.slice(0,7)))].sort().reverse();sel.innerHTML='<option value="all">All months</option>'+months.map(m=>`<option value="${m}">${new Date(m+"-02").toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</option>`).join("");sel.value=months.includes(old)?old:"all"}
function renderAll(){const q=$("searchInput").value.toLowerCase(),m=$("monthFilter").value;const list=[...expenses].filter(e=>(m==="all"||e.date.startsWith(m))&&(e.title.toLowerCase().includes(q)||e.category.toLowerCase().includes(q))).sort((a,b)=>b.createdAt-a.createdAt);renderTransactions($("allTransactions"),list)}
$("viewAllBtn").onclick=openHistory;$("historyNav").onclick=openHistory;$("closeList").onclick=()=>$("listDialog").close();$("searchInput").oninput=renderAll;$("monthFilter").onchange=renderAll;
$("reportNav").onclick=()=>{$("reportYearTotal").textContent=money(total(expenses.filter(e=>dateObj(e.date).getFullYear()===new Date().getFullYear())));renderCategoryReport();$("reportDialog").showModal()};
$("closeReport").onclick=()=>$("reportDialog").close();
function renderCategoryReport(){const sums={};expenses.forEach(e=>sums[e.category]=(sums[e.category]||0)+Number(e.amount));const entries=Object.entries(sums).sort((a,b)=>b[1]-a[1]);const max=Math.max(...entries.map(x=>x[1]),1);$("categoryReport").innerHTML=entries.length?entries.map(([k,v])=>`<div class="category-line"><div class="category-line-top"><span>${icons[k]||"✦"} ${k}</span><strong>${money(v)}</strong></div><div class="track"><div class="fill" style="width:${v/max*100}%"></div></div></div>`).join(""):'<p class="dialog-note">Add expenses to see your category breakdown.</p>'}
$("exportBtn").onclick=()=>{if(!expenses.length){toast("No expenses to export yet.");return}const rows=[["Date","Description","Category","Amount (INR)"],...expenses.map(e=>[e.date,e.title,e.category,e.amount])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="spendtrack-expenses.csv";a.click();URL.revokeObjectURL(url);toast("CSV export started.")};
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferredInstall){toast("Use Chrome menu → Add to Home screen.");return}deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").hidden=true};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();