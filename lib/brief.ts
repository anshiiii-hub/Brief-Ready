import type {Answers} from "./clarify";
import type {Entry,Review,Resolution} from "./types";
export const priorityNames={P1:"Before quotation",P2:"Before kickoff",P3:"Before sign-off"};
export function entriesForReview(review:Review,resolutions:Record<string,Resolution>):Entry[]{
 const resolved=new Set<string>();const additions:Entry[]=[];
 for(const fork of review.forks){const answer=resolutions[fork.id];if(answer?.status==="confirmed"&&answer.option!==null){
   const selected=fork.options[answer.option];if(!selected)continue;
   for(const id of fork.relatedIds){const entry=review.entries.find(e=>e.id===id);if(entry?.question===fork.question)resolved.add(id);}
   additions.push({id:fork.id+"-"+String.fromCharCode(65+answer.option),title:selected.title,kind:"confirmed",category:"Recorded client decision",reason:"User recorded a specific client selection. Not independently authenticated.",evidence:{quote:answer.reply,start:0,end:answer.reply.length,source:"reply"},verification:"client-reply"});
 }}
 return [...review.entries.filter(e=>!resolved.has(e.id)),...additions];
}
export function unanswered(entries:Entry[]){const used=new Set<string>();return entries.filter(e=>{if(!e.question||!e.priority||used.has(e.question))return false;used.add(e.question);return true;}).sort((a,b)=>a.priority!.localeCompare(b.priority!));}
export function clientMessage(entries:Entry[],title:string){
 const questions=unanswered(entries);if(!questions.length)return "Hi! Thanks for clarifying the scope. Please review the attached draft and confirm any changes before we proceed.";return "Hi! Thanks for sharing your request for "+title+". Before we finalise the scope and quotation, could you clarify the following?\n\n"+(["P1","P2","P3"] as const).map(p=>{const group=questions.filter(e=>e.priority===p);return group.length?priorityNames[p]+"\n"+group.map((e,i)=>(i+1)+". "+e.question).join("\n"):"";}).filter(Boolean).join("\n\n")+"\n\nThanks! This will help us agree on an accurate brief.";
}
export function buildBrief(review:Review,entries:Entry[],resolutions:Record<string,Resolution>,checked:Record<string,boolean>,questionText:string,answers:Answers={}){
 const format=(items:Entry[])=>items.length?items.map(e=>"- "+e.title+" ["+e.id+"]"+(e.evidence?' — '+(e.evidence.source==="reply"?"Recorded reply":"Source")+' “'+e.evidence.quote+'”':"")+"\n  "+e.reason).join("\n"):"- None identified.";
 const confirmed=entries.filter(e=>e.kind==="confirmed");const questions=unanswered(entries);
 return ["# "+review.title,"DRAFT FOR CLIENT REVIEW · "+review.mode.toUpperCase()+" analysis","## Original request",review.request,"## Confirmed requirements",format(confirmed),"## Deliverables / scope checklist",confirmed.filter(e=>!["Budget","Timeline"].includes(e.category)).map(e=>"- ["+(checked[e.id]?"x":" ")+"] "+e.title+" ["+e.id+"]").join("\n")||"- [ ] Confirm deliverables with the client.","## Unclear requirements",format(entries.filter(e=>e.kind==="unclear")),"## Missing decisions",format(entries.filter(e=>e.kind==="missing")),"## Exclusions",format(entries.filter(e=>e.kind==="excluded")),"## Preferences / tentative requests",format(entries.filter(e=>e.kind==="preference")),"## Scope forks & recorded replies",review.forks.map(f=>{const r=resolutions[f.id];return "### "+f.title+"\nSource: “"+f.quote+"”\n"+f.options.map((o,i)=>String.fromCharCode(65+i)+". "+o.title+" — "+o.includes.join("; ")+" (excludes: "+o.excludes.join("; ")+")").join("\n")+"\nStatus: "+(r?.status||"unresolved")+(r?.option!=null?" — option "+String.fromCharCode(65+r.option):"")+(r?.reply?'\nRecorded reply: “'+r.reply+'”':"")}).join("\n\n")||"No forks identified.",...(Object.keys(answers).length?["## Recorded client answers",Object.values(answers).map(v=>"- "+v.question+"\n  Reply: "+v.answer).join("\n")]:[]),"## Questions for the client",questions.map(q=>"- ["+q.priority+"] "+q.question).join("\n")||"No automatically identified questions.","## Client message",questionText,"## Review status","This is a draft. Verify all requirements, estimates, scope decisions and approval with the client. Local analysis uses rules; AI semantic verification is advisory."].join("\n\n");
}
