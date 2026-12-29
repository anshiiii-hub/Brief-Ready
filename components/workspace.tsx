"use client";
import { useEffect,useMemo,useRef,useState } from "react";
import { ArrowDownToLine,ArrowLeft,ArrowRight,ArrowUpRight,BookOpen,Check,CheckCircle2,ChevronDown,ChevronRight,Clipboard,Copy,FileCheck2,FileText,GitBranch,Layers3,LoaderCircle,MessageSquare,Minus,Plus,Quote,RefreshCw,ScanLine,ShieldCheck,SlidersHorizontal,Sparkles,TriangleAlert,X,Printer,PenLine } from "lucide-react";
import {ScopePreview} from "./scope-preview";
import {Handoff} from "./clarify";
import {questionnaire,type Answers} from "@/lib/clarify";
import { examples } from "@/lib/examples";
import type {Entry,Fork,Review,Resolution} from "@/lib/types";
import { buildBrief,clientMessage,entriesForReview,priorityNames,unanswered } from "@/lib/brief";
type Tab="review"|"forks"|"questions"|"brief";
const labels={confirmed:"Confirmed",unclear:"Unclear",missing:"Missing",excluded:"Excluded",preference:"Tentative"} as const;
const statuses={quoted:"Exact source",semantic:"Semantic check passed",review:"Needs review",missing:"No source claim",edited:"User edited", "client-reply":"Recorded reply"};
const tabs=[{id:"review",label:"Forensic",icon:ScanLine},{id:"forks",label:"Scope Fork",icon:GitBranch},{id:"questions",label:"Decision Gate",icon:MessageSquare},{id:"brief",label:"Draft brief",icon:FileText}] as const;
async function copyText(value:string){if(navigator.clipboard && window.isSecureContext){await navigator.clipboard.writeText(value);return;}const el=document.createElement("textarea");el.value=value;el.style.position="fixed";el.style.opacity="0";document.body.append(el);el.select();const copied=document.execCommand("copy");el.remove();if(!copied)throw new Error("Clipboard unavailable");}
export default function Workspace(){
 const [request,setRequest]=useState(examples[0].request);
 const [mode,setMode]=useState<"local"|"ai">("local");
 const [aiAvailable,setAiAvailable]=useState(false);
 const [review,setReview]=useState<Review|null>(null);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [tab,setTab]=useState<Tab>("review");
 const [filter,setFilter]=useState<"all"|Entry["kind"]>("all");
 const [selected,setSelected]=useState<Entry|null>(null);
 const [resolutions,setResolutions]=useState<Record<string,Resolution>>({});
 const [answers,setAnswers]=useState<Answers>({});
 const [checked,setChecked]=useState<Record<string,boolean>>({});
 const [entryEdits,setEntryEdits]=useState<Record<string,string>>({});
 const [draftOverride,setDraftOverride]=useState<string|null>(null);
 const [questionOverride,setQuestionOverride]=useState<string|null>(null);
 const [toast,setToast]=useState("");
 const [mobileSource,setMobileSource]=useState(false);
 const [showHelp,setShowHelp]=useState(false);
 const [keep,setKeep]=useState(false);
 const [mounted,setMounted]=useState(false);
 const storageKey="briefready:review:v1";
 useEffect(()=>{
  try{
   const raw=sessionStorage.getItem(storageKey);
   if(raw){
    const saved=JSON.parse(raw);
    if(!Array.isArray(saved.review?.entries)||!Array.isArray(saved.review?.forks)||typeof saved.request!=="string")throw Error();
    setRequest(saved.request);setReview(saved.review);setResolutions(saved.resolutions);setAnswers(saved.answers);
    setChecked(saved.checked);setEntryEdits(saved.entryEdits);setDraftOverride(saved.draftOverride);
    setQuestionOverride(saved.questionOverride);setTab(saved.tab);setKeep(true);setToast("Restored this tab’s review");
   }
  }catch{setToast("Tab storage unavailable. Export your work before leaving.")}
  setMounted(true);
 },[]);
 useEffect(()=>{
  if(!mounted)return;
  try{
   if(!keep||!review){sessionStorage.removeItem(storageKey);return}
   sessionStorage.setItem(storageKey,JSON.stringify({request,review,resolutions,answers,checked,entryEdits,draftOverride,questionOverride,tab}));
  }catch{if(keep){setKeep(false);setToast("Unable to save this review. Export the draft before leaving.")}}
 },[mounted,keep,request,review,resolutions,answers,checked,entryEdits,draftOverride,questionOverride,tab]);
 const topRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{fetch("/api/review",{cache:"no-store"}).then(r=>r.json()).then(d=>setAiAvailable(Boolean(d.aiAvailable))).catch(()=>{});},[]);
 useEffect(()=>{if(!toast)return;const id=setTimeout(()=>setToast(""),2600);return()=>clearTimeout(id)},[toast]);
 const allEntries=useMemo(()=>review?entriesForReview(review,resolutions).map(e=>entryEdits[e.id]!==undefined?{...e,title:entryEdits[e.id],kind:e.kind==="confirmed"?"unclear" as const:e.kind,verification:"edited" as const,reason:"Edited by the user; evidence no longer establishes the edited claim.",question:"Can the client confirm the edited wording?",priority:"P1" as const}:e):[],[review,resolutions,entryEdits]);
 const entries=useMemo(()=>allEntries.filter(e=>!answers[e.id]||answers[e.id].question!==e.question),[allEntries,answers]);
 const form=useMemo(()=>review?questionnaire(review,entries,resolutions):null,[review,entries,resolutions]);
 function recordAnswers(incoming:Answers){
  if(!review)return;
  const saved:Answers={};
  const choices:Record<string,Resolution>={};
  for(const [id,row] of Object.entries(incoming)){
   const fork=review.forks.find(f=>f.id===id);
   if(!fork){saved[id]=row;continue}
   const option=fork.options.findIndex(o=>o.title===row.answer);
   if(option>=0)choices[id]={forkId:id,option,reply:row.answer,status:"confirmed",note:"Questionnaire selection reviewed by the user."};
  }
  setAnswers(old=>({...old,...saved}));setResolutions(old=>({...old,...choices}));
  setSelected(null);setFilter("all");go("questions");setToast("Selected answers recorded");
 }
 const questions=useMemo(()=>unanswered(entries),[entries]);
 const questionText=questionOverride??(review?clientMessage(entries,review.title):"");
 const generated=review?buildBrief(review,entries,resolutions,checked,questionText,answers):"";
 const draft=draftOverride??generated;
 const counts={confirmed:entries.filter(e=>e.kind==="confirmed").length,unclear:entries.filter(e=>e.kind==="unclear").length,missing:entries.filter(e=>e.kind==="missing").length,excluded:entries.filter(e=>e.kind==="excluded").length,preference:entries.filter(e=>e.kind==="preference").length};
 const blockers=form?.items.filter(q=>q.priority==="P1").length||0;
 const pendingForks=review?.forks.filter(f=>resolutions[f.id]?.status!=="confirmed").length||0;
 const stale=Boolean(review&&review.request!==request);
 const currentState=blockers||pendingForks?"Needs clarification":questions.some(q=>q.priority==="P2")?"Quotation review":"Kickoff review";
 const displayed=entries.filter(e=>filter==="all"||e.kind===filter);
 const hasChanges=Boolean((Object.keys(answers).length||Object.keys(resolutions).length||draftOverride!==null||questionOverride!==null||Object.keys(entryEdits).length)||Object.values(checked).some(Boolean));
 async function analyze(){if(review&&hasChanges&&!confirm("Start a new analysis? This replaces your current answers and edits."))return;if(loading)return;setError("");if(request.trim().length<12){setError("Paste a client request with at least 12 characters.");return;}
  setLoading(true);try{const response=await fetch("/api/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({request,mode})});const value=await response.json();if(!response.ok)throw new Error(value.error||"Review failed.");setReview(value);setKeep(false);setTab("review");setFilter("all");setSelected(null);setResolutions({});setAnswers({});setEntryEdits({});setChecked({});setDraftOverride(null);setQuestionOverride(null);setToast("Review complete");if(window.innerWidth<800)requestAnimationFrame(()=>document.getElementById("results")?.scrollIntoView({behavior:"smooth",block:"start"}));}catch(e){setError(e instanceof Error?e.message:"Review failed. Try again.");}finally{setLoading(false)}}
 function reset(){if((keep||hasChanges)&&!confirm("Clear this review, its decisions and edits?"))return;setKeep(false);setRequest("");setReview(null);setSelected(null);setResolutions({});setAnswers({});setEntryEdits({});setChecked({});setDraftOverride(null);setQuestionOverride(null);setTab("review");setError("");}
 async function copy(value:string,label:string){try{await copyText(value);setToast(label+" copied")}catch{setToast("Clipboard unavailable — select text and copy manually.")}}
 function download(){const blob=new Blob([draft],{type:"text/markdown;charset=utf-8"});const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download="briefready-draft.md";link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);setToast("Markdown exported")}
 function go(next:Tab){requestAnimationFrame(()=>{const el=document.getElementById("results");if(el&&el.getBoundingClientRect().top<0)el.scrollIntoView({block:"start"})});setTab(next);setSelected(null);if(next!=="review")setFilter("all");}
 const proofDialog=useRef<HTMLDialogElement>(null);
 function select(e:Entry){
  setSelected(e);setMobileSource(true);
  requestAnimationFrame(()=>{
   const mobile=window.matchMedia("(max-width:800px)").matches;
   const box=mobile?proofDialog.current:document.getElementById("source-proof");
   if(mobile)proofDialog.current?.showModal();
   (box?.querySelector("mark")||box)?.scrollIntoView({block:"center",behavior:"instant"});
  });
 }
 const evidence=selected?.evidence?.source==="request"?selected.evidence:null;
 const activeRequest=review?.request||request;
 return <div className="app">
  <header className="topbar">
   <a href="/" className="brand" aria-label="BriefReady home"><span className="brandmark"><ScanLine size={22} strokeWidth={2.8}/></span><span>brief<span className="brand-accent">ready.</span></span></a>
   <div className="headerCenter"><span className="team">THE 25TH HOUR</span><span className="headsep"/><span>Scope intelligence workspace</span></div>
   <div className="headerActions"><button className="ghost help-btn" onClick={()=>setShowHelp(v=>!v)}><BookOpen size={15}/> Guide</button><button className="ghost" disabled={loading} onClick={reset}><Plus size={16}/> <span>New review</span></button></div>
  </header>
  {showHelp&&<div className="guide"><div><strong>How it works</strong><p>Paste a client request. Review exact source evidence, compare unresolved scope options, and edit or copy a draft. Rule-based mode works without an API key. Use Client Q&A to share open questions and check returned answers. Enable Keep on refresh to retain your work in this tab. AI mode can send your request to Google Gemini and Groq. Choose Local to keep it off external AI services.</p></div><button aria-label="Close guide" className="iconBtn" onClick={()=>setShowHelp(false)}><X size={18}/></button></div>}
  <section className="masthead"><div><div className="eyebrow"><span className="dot"/> PROJECT SCOPE AUDIT</div><h1>Clarity before <em>commitment.</em></h1><p>Turn a messy client request into a brief you can actually agree on.</p></div><div className="mast-meta"><div className="meta-label"><ShieldCheck size={17}/> Trace every requirement.</div><span>Inspect quotes, settle decisions and export a brief.</span></div></section>
  <main className="workarea" ref={topRef}>
   <aside className={"source-panel "+(mobileSource?"mobile-open":"")}>
    <div className="panel-header"><div><span className="kicker">INPUT</span><h2>Client request</h2></div><span className="panel-icon"><Quote size={18}/></span></div>
    <label className="input-label" htmlFor="request">Paste the original message</label>
    <textarea id="request" className="source-input" disabled={loading} value={request} onChange={e=>setRequest(e.target.value)} placeholder="Paste a WhatsApp message, email or project description…" maxLength={12000} rows={6}/>
    <div className="input-foot"><span>{request.length.toLocaleString()} / 12,000</span><button disabled={loading} onClick={()=>setRequest("")} className="link-button">Clear</button></div>
    <div className="model-box"><div><span className="kicker">ANALYSIS ENGINE</span><div className="engine-options"><button className={mode==="local"?"engine active":"engine"} onClick={()=>setMode("local")}><ShieldCheck size={14}/> Local</button><button className={mode==="ai"?"engine active":"engine"} onClick={()=>setMode("ai")} disabled={!aiAvailable} title={aiAvailable?"Use configured AI services":"Configure a server AI key to enable"}><Sparkles size={14}/> AI</button></div></div><p>{mode==="ai"?"Your request may go to Google Gemini and Groq for analysis.":"Rule-based audit · no external AI calls."}{!aiAvailable&&" AI requires a server API key."}</p></div>
    <button className="primary analyze" onClick={analyze} disabled={loading||request.trim().length<12}>{loading?<><LoaderCircle className="spin" size={18}/> Reviewing request…</>:<><ScanLine size={18}/> Review brief <ArrowRight size={18} className="push"/></>}</button>
    {error&&<div className="alert error" role="alert">{error}</div>}
    {stale&&<div className="alert"><TriangleAlert size={16}/> Source changed. Re-review to update the audit.</div>}
    <div className="example-box"><span className="kicker">TRY A SAMPLE</span>{examples.map((ex,i)=><button className="example" disabled={loading} aria-pressed={request===ex.request} key={ex.label} onClick={()=>{setRequest(ex.request);setError("");}}><span className="sample-index">0{i+1}</span><span><strong>{ex.label}</strong><small>{ex.type}</small></span><ChevronRight size={16}/></button>)}</div>
    {review&&<div className="source-proof" id="source-proof"><div className="source-proof-head"><span className="kicker">ORIGINAL SOURCE / READ-ONLY</span><span className="tiny-badge">Preserved</span></div><div className="source-quote">{evidence?<>{activeRequest.slice(0,evidence.start)}<mark>{activeRequest.slice(evidence.start,evidence.end)}</mark>{activeRequest.slice(evidence.end)}</>:activeRequest}</div>{selected&&<div className="selected-evidence"><strong>{selected.id} · {selected.title}</strong><p>{selected.evidence?.source==="reply"?"Recorded client reply: "+selected.evidence.quote:selected.evidence?"Exact source located at characters "+selected.evidence.start+"–"+selected.evidence.end:"No exact source evidence."}</p><p>{selected.reason}</p><button className="link-button" onClick={()=>{setSelected(null);setMobileSource(false)}}>Clear selection</button></div>}</div>}
    <div className="source-footer"><ShieldCheck size={15}/><span>No account needed. Save in this tab or export your draft.</span></div>
   </aside>
   <section className="results" id="results">
    <div className="results-header"><div><div className="kicker">{review?"REVIEW WORKSPACE":"SCOPE PREVIEW"}</div><h2>{review?review.title:"One request. What’s in scope?"}</h2></div>{review?<div className={"status-state "+(blockers||pendingForks?"warn":"good")}><span className="status-dot"/>{currentState}</div>:<span className="small-label">Updates as you type</span>}</div>
    {review&&<><div className="stats"><button className={"stat "+(filter==="confirmed"&&tab==="review"?"stat-active":"")} onClick={()=>{go("review");setFilter("confirmed")}}><span><CheckCircle2 size={17}/> Confirmed</span><strong>{counts.confirmed.toString().padStart(2,"0")}</strong><small>Source-backed</small></button><button className={"stat amber "+(filter==="unclear"&&tab==="review"?"stat-active":"")} onClick={()=>{go("review");setFilter("unclear")}}><span><TriangleAlert size={17}/> Unclear</span><strong>{counts.unclear.toString().padStart(2,"0")}</strong><small>Needs a decision</small></button><button className={"stat rose "+(filter==="missing"&&tab==="review"?"stat-active":"")} onClick={()=>{go("review");setFilter("missing")}}><span><Minus size={17}/> Missing</span><strong>{counts.missing.toString().padStart(2,"0")}</strong><small>Not stated</small></button><button className="stat neutral" onClick={()=>go("questions")}><span><GitBranch size={17}/> Quote blockers</span><strong>{blockers.toString().padStart(2,"0")}</strong><small>Prioritise these</small></button></div>
    <div className="mode-strip"><span><ShieldCheck size={15}/> {review.mode==="ai"?(review.provider || "AI")+" · "+review.checks.semantic+" semantic checks":"Local rules-based analysis"}</span><span>{review.checks.exact} exact references · {review.checks.downgraded} downgraded</span></div>{review.notice&&<div className="alert" role="status"><TriangleAlert size={17}/>{review.notice}</div>}</>}
    {review&&form&&<div className="decision-band"><div><strong>{pendingForks?pendingForks+" open scope "+(pendingForks===1?"choice":"choices"):blockers?blockers+" questions before quoting":"Review your brief"}</strong><button className="link-button" onClick={()=>go(pendingForks?"forks":blockers?"questions":"brief")}>{pendingForks?"Compare options":blockers?"View questions":"Open draft"} →</button></div><label className="save-tab"><input type="checkbox" checked={keep} onChange={e=>setKeep(e.target.checked)}/> Keep on refresh in this tab</label><Handoff data={form} onAccept={recordAnswers}/></div>}
    {review&&<nav className="tabs" aria-label="Review views">{tabs.map(t=><button className={tab===t.id?"tab active":"tab"} key={t.id} aria-current={tab===t.id?"page":undefined} onClick={()=>go(t.id)} disabled={!review&&t.id!=="review"}><t.icon size={17}/><span>{t.label}</span>{review&&t.id==="forks"&&<span className="count-pill">{review.forks.length}</span>}{review&&t.id==="questions"&&<span className="count-pill">{questions.length}</span>}</button>)}</nav>}
    {!review?<ScopePreview key={request} request={request} run={analyze} loading={loading} ai={mode==="ai"}/>:
     tab==="review"?<div className="tab-content"><div className="section-head"><div><h3>Evidence ledger</h3><p>Click a source quotation to inspect exactly where it came from.</p></div><span className="small-label">{displayed.length} findings</span></div><div className="filters">{(["all","confirmed","unclear","missing","excluded","preference"] as const).map(f=><button key={f} className={filter===f?"filter active":"filter"} onClick={()=>setFilter(f)}>{f==="all"?"All findings":labels[f]}{f!=="all"&&<span>{counts[f]}</span>}</button>)}</div><div className="ledger">{displayed.length?displayed.map(e=><EntryRow key={e.id} e={e} selected={selected?.id===e.id} onSelect={()=>select(e)} onEdit={v=>setEntryEdits(old=>({...old,[e.id]:v}))}/>):<div className="simple-empty">No {filter==="all"?"":filter} findings in this review.</div>}</div><div className="next-bar"><span><ShieldCheck size={16}/> {review.mode==="ai"?"AI checks are advisory; confirm the scope with your client.":"Exact quotes are verified; local rules cannot guarantee semantic correctness."}</span><button className="secondary" onClick={()=>go(review.forks.length?"forks":"questions")}>Resolve decisions <ArrowRight size={16}/></button></div></div>:
     tab==="forks"?<div className="tab-content"><div className="section-head"><div><h3>Scope Forks</h3><p>Compare what the same request could mean before committing to a build.</p></div><span className="small-label">{pendingForks} unresolved</span></div>{review.forks.length?review.forks.map(f=><ForkCard key={f.id} fork={f} value={resolutions[f.id]} onChange={r=>setResolutions(old=>({...old,[f.id]:r}))}/>):<div className="simple-empty"><GitBranch size={26}/><h3>No scope forks identified</h3><p>Continue to the decision gate to review the remaining questions.</p></div>}<div className="next-bar"><span>Choosing an option is not client approval.</span><button className="secondary" onClick={()=>go("questions")}>Decision Gate <ArrowRight size={16}/></button></div></div>:
     tab==="questions"?<div className="tab-content"><div className="section-head"><div><h3>Decision Gate</h3><p>Ask the questions that unblock work, in the right order.</p></div><button className="secondary" onClick={()=>copy(questionText,"Client message")}><Copy size={15}/> Copy questions</button></div>{Object.keys(answers).length>0&&<div className="answer-log"><h4>Recorded client answers</h4>{Object.entries(answers).map(([id,v])=><article key={id}><small>{v.question}</small><p>{v.answer}</p><button className="link-button" onClick={()=>setAnswers(old=>{const next={...old};delete next[id];return next})}>Reopen question</button></article>)}</div>}
     {questionOverride!==null&&<p className="alert">Your custom message is preserved. Reset to generated to use the latest open questions.</p>}
     {(["P1","P2","P3"] as const).map(p=><div className="question-group" key={p}><div className="question-head"><span className={"priority "+p}>{p}</span><strong>{priorityNames[p]}</strong><small>{questions.filter(q=>q.priority===p).length} open</small></div>{questions.filter(q=>q.priority===p).map(q=><div className="question" key={q.id}><MessageSquare size={16}/><div><strong>{q.question}</strong><p>{q.reason}</p><small>{q.id} · {q.title}</small></div></div>)}{!questions.some(q=>q.priority===p)&&<div className="question clear"><Check size={16}/> No open questions detected at this priority.</div>}</div>)}<div className="section-head message-heading"><div><h3>Client-ready message</h3><p>Edit before sending through your own channel.</p></div>{questionOverride!==null&&<button className="link-button" onClick={()=>setQuestionOverride(null)}>Reset to generated</button>}</div><textarea className="draft-editor message" aria-label="Editable client message" value={questionText} onChange={e=>setQuestionOverride(e.target.value)}/><div className="next-bar"><span>Nothing is sent automatically.</span><button className="secondary" onClick={()=>go("brief")}>Draft brief <ArrowRight size={16}/></button></div></div>:
     <div className="tab-content"><div className="section-head"><div><h3>Project brief</h3><p>Make the final edits. Keep the original evidence intact.</p></div><span className="draft-status"><PenLine size={14}/> Draft</span></div><div className="deliverables"><div className="deliverables-head"><strong><FileCheck2 size={17}/> Deliverables checklist</strong><span>{entries.filter(e=>e.kind==="confirmed"&&checked[e.id]).length} checked</span></div>{entries.filter(e=>e.kind==="confirmed"&&!["Budget","Timeline"].includes(e.category)).map(e=><label key={e.id}><input type="checkbox" checked={!!checked[e.id]} onChange={ev=>{
 const done=ev.target.checked;
 setChecked(old=>({...old,[e.id]:done}));
 setDraftOverride(old=>old===null?null:old.split("\n").map(line=>
 line.endsWith(" ["+e.id+"]")?line.replace(/^- \[[ xX]\]/,done?"- [x]":"- [ ]"):line
 ).join("\n"));
}}/><span>{e.title}</span><small>{e.id}</small></label>)}{!entries.some(e=>e.kind==="confirmed"&&!["Budget","Timeline"].includes(e.category))&&<p>No confirmed deliverables. Clarify the scope first.</p>}</div><div className="editor-toolbar"><strong><FileText size={16}/> Editable Markdown</strong><div><button className="iconBtn" title="Print / save PDF" onClick={()=>window.print()}><Printer size={17}/></button><button className="iconBtn" title="Download Markdown" onClick={download}><ArrowDownToLine size={17}/></button><button className="secondary" onClick={()=>copy(draft,"Complete brief")}><Copy size={15}/> Copy brief</button></div></div>{draftOverride!==null&&<div className="alert"><PenLine size={16}/> Manually edited draft. Changes to the ledger no longer update this text automatically. <button className="link-button" onClick={()=>setDraftOverride(null)}>Regenerate</button></div>}<textarea className="draft-editor" aria-label="Editable project brief" value={draft} onChange={e=>setDraftOverride(e.target.value)}/><div className="print-only"><h1>BriefReady · Draft review</h1><pre>{draft}</pre></div><div className="next-bar"><span>Drafts require client approval before execution.</span><button className="primary small" onClick={()=>copy(draft,"Complete brief")}><Clipboard size={16}/> Copy complete brief</button></div></div>}
   </section>
  </main>
  <dialog ref={proofDialog} className="handoff-dialog proof-dialog" aria-labelledby="proof-title" onClose={()=>{setSelected(null);setMobileSource(false)}}>
   <div className="handoff-title"><h2 id="proof-title">{selected?.evidence?.source==="reply"?"Recorded reply":"Original source"}</h2><button type="button" className="iconBtn" aria-label="Close source" onClick={()=>proofDialog.current?.close()}><X size={20}/></button></div>
   <h3>{selected?.title}</h3>
   <div className="source-quote">{evidence?<>{activeRequest.slice(0,evidence.start)}<mark>{activeRequest.slice(evidence.start,evidence.end)}</mark>{activeRequest.slice(evidence.end)}</>:selected?.evidence?.quote}</div>
   <p>{selected?.reason}</p>
   <button className="primary" type="button" onClick={()=>proofDialog.current?.close()}>Return to finding</button>
  </dialog>
  <footer className="footer"><span>BRIEFREADY / THE 25TH HOUR</span><span>HackTheFuture · Round 2</span><span>Made for the work before the work.</span></footer>
  {toast&&<div className="toast" role="status"><CheckCircle2 size={18}/>{toast}</div>}
 </div>
}
function EntryRow({e,selected,onSelect,onEdit}:{e:Entry;selected:boolean;onSelect:()=>void;onEdit:(v:string)=>void}){
 const [editing,setEditing]=useState(false);const [value,setValue]=useState(e.title);
 return <article className={"entry "+e.kind+(selected?" selected":"")}><div className="entry-marker">{e.kind==="confirmed"?<CheckCircle2 size={19}/>:e.kind==="unclear"?<TriangleAlert size={19}/>:e.kind==="missing"?<Minus size={19}/>:e.kind==="excluded"?<X size={19}/>:<GitBranch size={19}/>}</div><div className="entry-main"><div className="entry-meta"><span className={"entry-status "+e.kind}>{labels[e.kind]}</span><span className="entry-id">{e.id}</span><span className="entry-id">{e.category}</span>{e.priority&&<span className={"priority "+e.priority}>{e.priority}</span>}</div>{editing?<form className="edit-field" onSubmit={ev=>{ev.preventDefault();if(value.trim()){onEdit(value.trim());setEditing(false)}}}><input aria-label="Edit finding" value={value} onChange={ev=>setValue(ev.target.value)} maxLength={240}/><button type="submit" className="secondary">Save</button><button type="button" className="iconBtn" onClick={()=>setEditing(false)} aria-label="Cancel edit"><X size={16}/></button></form>:<div className="entry-title"><h4>{e.title}</h4><button className="iconBtn edit-icon" aria-label={"Edit "+e.title} onClick={()=>{setValue(e.title);setEditing(true)}}><PenLine size={14}/></button></div>}<p>{e.reason}</p>{e.evidence?<button className="quote-pill" onClick={onSelect}><Quote size={15}/><span>“{e.evidence.quote}”</span><ArrowUpRight size={15}/></button>:<span className="no-quote">— No original quote required / available</span>}{e.question&&<div className="entry-question"><MessageSquare size={14}/>{e.question}</div>}</div><div className="entry-verification"><span className={e.verification==="semantic"||e.verification==="quoted"?"verify good":"verify"}>{e.verification==="semantic"||e.verification==="quoted"?<Check size={13}/>:<span className="verify-dot"/>}{statuses[e.verification]}</span></div></article>
}
function ForkCard({fork,value,onChange}:{fork:Fork;value?:Resolution;onChange:(r:Resolution)=>void}){
 const [reply,setReply]=useState(value?.reply||"");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const selected=value?.option??null;
 async function record(){if(selected===null||!reply.trim())return;setBusy(true);setError("");try{const r=await fetch("/api/resolve",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({forkId:fork.id,option:fork.options[selected],reply,index:selected})});const data=await r.json();if(!r.ok)throw new Error(data.error);onChange(data)}catch(e){setError(e instanceof Error?e.message:"Could not record response.")}finally{setBusy(false)}}
 return <article className="fork"><div className="fork-top"><div><span className="kicker">{fork.id} / DECISION REQUIRED</span><h3>{fork.title}</h3></div><span className={"status-state "+(value?.status==="confirmed"?"good":"warn")}><span className="status-dot"/>{value?.status==="confirmed"?"Reply confirmed":value?.status==="recorded"?"Reply pending review":value?.status==="proposed"?"Proposed":"Unresolved"}</span></div><blockquote><Quote size={16}/> “{fork.quote}”</blockquote><p>{fork.reason}</p><div className="fork-options">{fork.options.map((o,i)=><button className={"fork-option "+(selected===i?"chosen":"")} key={o.title} aria-pressed={selected===i} disabled={busy} onClick={()=>{if(selected===i)return;if(value?.reply&&!confirm("Clear the recorded client reply and switch options?"))return;onChange({forkId:fork.id,option:i,reply:"",status:"proposed",note:"Freelancer-proposed option"});setReply("");}}><div className="option-top"><span className="option-letter">{String.fromCharCode(65+i)}</span><span className="option-complexity">{o.complexity} complexity</span>{selected===i&&<CheckCircle2 size={17}/>}</div><h4>{o.title}</h4><span className="kicker">INCLUDES</span>{o.includes.map(v=><span className="option-item" key={v}><Check size={14}/>{v}</span>)}<span className="kicker">EXCLUDES</span>{o.excludes.map(v=><span className="option-item exclusion" key={v}><Minus size={14}/>{v}</span>)}<span className="kicker">DEPENDENCIES</span><span className="option-item">{o.dependencies.join(" · ")||"To confirm"}</span></button>)}</div><div className="fork-reply"><strong>Record actual client response</strong><p>Send the options to the client first. An exact A/B/C reply is recognised; free text is retained for manual review, never treated as approval.</p><textarea aria-label="Client response" value={reply} onChange={e=>setReply(e.target.value)} disabled={selected===null} placeholder={selected===null?"Select a proposed option first":"Paste response, e.g. Option A"} rows={2}/><div className="reply-actions"><button className="secondary" disabled={busy} onClick={()=>{if(value?.reply&&!confirm("Reopen this decision and clear the recorded client reply?"))return;setReply("");onChange({forkId:fork.id,option:null,reply:"",status:"proposed",note:"Ask the client for a custom alternative."})}}>Custom / unresolved</button><button className="primary small" disabled={selected===null||reply.trim().length<1||busy} onClick={record}>{busy?<LoaderCircle size={15} className="spin"/>:<Check size={15}/>} Record response</button></div>{value?.reply&&<p className="reply-note"><strong>Recorded:</strong> “{value.reply}” · {value.note}</p>}{error&&<div className="alert error">{error}</div>}</div></article>
}
