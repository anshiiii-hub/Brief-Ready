"use client";
import {useState,useRef,useEffect} from "react";
import {ArrowRight,Check,Copy,ExternalLink,MessagesSquare,X} from "lucide-react";
import {fragment,readAnswers,responseText,type Questionnaire,type Answers} from "@/lib/clarify";
import {priorityNames} from "@/lib/brief";

export function ClientForm({data}:{data:Questionnaire}){
 const [values,setValues]=useState<Record<string,string>>({});
 const [feedback,setFeedback]=useState("");
 const count=data.items.filter(i=>values[i.id]?.trim()).length;
 const content=responseText(data,values);
 const update=(id:string,v:string)=>{setValues(old=>({...old,[id]:v}));setFeedback("")};
 return <main className="client-page">
  <div className="client-top"><b>brief<span>ready.</span></b> / CLIENT QUESTIONS</div>
  <h1>{data.title}</h1>
  <p>Answer what you can. Your replies clarify scope and do not approve a quote. This questionnaire was created by the sender. Leave out passwords and sensitive details.</p>
  <div className="progressline"><progress max={data.items.length} value={count}/><b>{count} of {data.items.length} answered</b></div>
  {data.items.map((q,i)=><fieldset className="ask" key={q.id}><legend>{String(i+1).padStart(2,"0")} / {priorityNames[q.priority]}</legend>
   <label htmlFor={q.id}>{q.question}</label>
   {q.choices.length?<div className="pick">{q.choices.map((v,index)=><button key={index} aria-pressed={values[q.id]===v} onClick={()=>update(q.id,values[q.id]===v?"":v)}>{String.fromCharCode(65+index)} · {v}</button>)}</div>:
   <textarea rows={2} id={q.id} maxLength={2000} value={values[q.id]||""} onChange={e=>update(q.id,e.target.value)} placeholder="Your answer…"/>}
  </fieldset>)}
  <div className="return-box"><h3>Send your answers back</h3><p>Copy the response and paste it into your conversation with the sender. Nothing is sent automatically. Leaving this page clears your answers.</p>
  <button className="primary" disabled={!count} onClick={async()=>{try{await navigator.clipboard.writeText(content);setFeedback("Copied. Paste the response into your conversation.")}catch{setFeedback("Select and copy the response below.")}}}><Copy size={16}/> Copy answers</button>
  {feedback&&<p role="status">{feedback}</p>}{count>0&&<details open={feedback.startsWith("Select")}><summary>View response</summary><textarea readOnly aria-label="Response to copy" value={content}/></details>}</div>
 </main>
}

export function Handoff({data,onAccept}:{data:Questionnaire;onAccept:(answers:Answers)=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const [text,setText]=useState("");
 const [note,setNote]=useState("");
 const [pending,setPending]=useState<Answers>({});
 const [link,setLink]=useState("");
 useEffect(()=>{setLink(location.origin+"/reply#"+fragment(data));setPending({});setNote("");setText("")},[data]);
 const [selected,setSelected]=useState<string[]>([]);
 const close=()=>dialog.current?.close();
 if(!data.items.length)return null;
 return <><button className="secondary handoff" onClick={()=>dialog.current?.showModal()}><MessagesSquare size={16}/> Client Q&amp;A <ArrowRight size={15}/></button>
 <dialog className="handoff-dialog" ref={dialog} aria-label="Client questionnaire">
 <div className="handoff-title"><h2>Client questionnaire</h2><button className="iconBtn" onClick={close} aria-label="Close questionnaire"><X size={19}/></button></div>
 <h3>1. Share {data.items.length} open questions</h3>
 <p>Anyone with this link can read the project title, questions and option names. Check them for sensitive details before sharing. The link contains the form itself. Keep this review open to import replies. Turn on “Keep on refresh” before leaving the page.</p>
 {link.length<=16000?<div className="send-actions"><a className="secondary" href={link} target="_blank" rel="noreferrer">Preview form <ExternalLink size={14}/></a>
 <button className="primary small" onClick={async()=>{try{await navigator.clipboard.writeText(link);setNote("Questionnaire link copied")}catch{setNote("Open the preview and copy its address.")}}}><Copy size={15}/> Copy link</button></div>:<p>This form is too large to share by link. Copy questions from Decision Gate.</p>}
 <h3>2. Review the returned answers</h3><p>Paste the response from the client. Check the sender yourself. Select only answers that resolve the question. Scope choices will be recorded as client replies.</p>
 <textarea aria-label="Returned answers" placeholder="Paste the copied response…" maxLength={200000} value={text} onChange={e=>{setText(e.target.value);setNote("");setPending({})}}/>
 <button className="secondary" disabled={!text.trim()} onClick={()=>{try{setPending(readAnswers(data,text));setSelected([]);setNote("Check each answer before recording it.")}catch{setNote("This response is invalid or belongs to a different set of open questions.")}}}>Check answers</button>
 {note&&<p role="status">{note}</p>}
 {Object.entries(pending).map(([id,v])=><label key={id} className="accept"><input type="checkbox" checked={selected.includes(id)} onChange={e=>setSelected(e.target.checked?[...selected,id]:selected.filter(k=>k!==id))}/><span>{v.question}<b>{v.answer}</b></span></label>)}
 {Object.keys(pending).length>0&&<button className="primary" disabled={!selected.length} onClick={()=>{onAccept(Object.fromEntries(selected.map(id=>[id,pending[id]])));close()}}><Check size={16}/> Record selected ({selected.length})</button>}
 </dialog></>;
}
