import type {Candidate,Entry,Evidence,Extraction,Fork,ForkInput,Missing,Review} from "./types";
export function locate(source:string,quote:string):Evidence|undefined {
 const start=source.indexOf(quote); return start<0||!quote.trim()?undefined:{quote,start,end:start+quote.length,source:"request"};
}
const vague=[
 {re:/\b(modern|premium|beautiful|clean|minimal|professional|creative|elegant|luxury|attractive)\b/i,title:"Visual direction",reason:"Subjective design language has no agreed references or measurable criteria.",question:"Could you share 2–3 design references and the styles to avoid?",priority:"P2"},
 {re:/\b(fast|scalable|responsive|secure|user-friendly|easy to use|seamless|high performance)\b/i,title:"Quality expectations",reason:"The expected experience or performance standard is not quantified.",question:"What devices, performance targets or quality criteria should we test against?",priority:"P1"},
 {re:/\b(soon|asap|urgent|quickly|before wedding season|before the holidays|next month|next week)\b/i,title:"Launch timing",reason:"This wording does not establish an exact delivery date.",question:"What exact calendar date should we launch, and is that deadline fixed?",priority:"P1"},
 {re:/\b(maybe|might|possibly|perhaps|if possible|nice to have|could also|would like)\b/i,title:"Optional scope",reason:"The wording is tentative; it is not a committed must-have.",question:"Is this a required deliverable, an optional add-on, or out of scope?",priority:"P1"}
] as const;
const neg=/^(?:[-*]\s*)?no\s+(?!later\b|more than\b|less than\b|earlier\b|problem\b)|\b(must not|should not|don’t need|don’t want|do not include|no need|do not need|don't need|not required|not include|without|exclude[ds]?|no online|no payment|no international|don't want|do not want|not want|no checkout|no login|no account)\b/i;
const injection=/\b(ignore (?:all |previous |the )?(?:instructions|prompts)|system prompt|developer message|reveal (?:your |the )?(?:prompt|key)|pretend to be|output (?:only|json)|mark everything as confirmed)\b/i;
const project=/\b(website|web site|web app|app|application|platform|store|shop|logo|design|brand identity|dashboard|portal|software|landing page|system|video|animation|campaign|brochure|presentation|integration|automation|product|report|prototype|api|content|newsletter|booking|marketplace|redesign)\b/i;
const explicit=/\b(need|want|must|shall|should|require|include|deliver|build|create|develop|launch|provide|supply|pay|budget|deadline|by|within|will|have to|looking for|can|able to|support|add|make|use|ensure|expect|design)\b/i;
const preciseDate=/\b(?:\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)(?:\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d+\s*(?:business\s+)?(?:days|weeks|months)|(?:one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:days|weeks|months))\b/i;
const price=/[₹$€£]\s*\d|\b\d[\d,.]*\s*(?:INR|USD|rupees|dollars|k)\b/i;
const order=/\b(order|buy|purchase|checkout|sell|shopping cart|e-commerce|ecommerce|online store)\b/i;
const onlinePayment=/\b(payment gateway|online payment[s]?|card payments?|stripe|razorpay|checkout with payment|pay online)\b/i;
const manualOrder=/\b(whatsapp|manual ordering|cash on delivery|cash only|phone ordering|offline payment)\b/i;
const booking=/\b(book(?!\s+(?:cover|design|layout|illustration|editing|jacket|publishing|store|shop|club|series|launch)\b)|bookings?|reserve|reservation|appointment)\b/i;
const split=(s:string)=>Array.from(s.matchAll(/[^\n.!?;]+(?:[.!?;]+|(?=\n)|$)/g),m=>m[0].trim()).flatMap(clause=>clause.split(/\s+(?=without\b)|\s+but\s+|(?:,|\s+and)\s+(?=(?:no\b|do not\b|don't\b|maybe\b|might\b|exclude\b))/i)).map(s=>s.trim()).filter(Boolean);
function addMissing(list:Missing[],title:string,reason:string,question:string,priority:Missing["priority"]){list.push({title,reason,question,priority});}
function fork(quote:string,type:"order"|"booking"):ForkInput {
 if(type==="booking")return {quote,title:"How will bookings be handled?",question:"Should bookings be requests for manual approval, or automatically reserve available time slots?",reason:"Real-time availability and confirmation change the data model and recurring operational work.",options:[{title:"Request & manual confirmation",includes:["Booking request form","Staff confirmation"],excludes:["Real-time inventory of slots","Automatic confirmation"],complexity:"Lower",dependencies:["Staff workflow"]},{title:"Live availability & reservations",includes:["Availability calendar","Automatic reservations","Cancellation rules"],excludes:["Payments unless separately agreed"],complexity:"Higher",dependencies:["Schedule data","Booking rules"]}]};
 return {quote,title:"What does online ordering mean?",question:"Should customers order via WhatsApp/manual enquiry, or use a full online checkout with payment?",reason:"The exact same ordering request can represent two very different implementations.",options:[{title:"WhatsApp / manual ordering",includes:["Product catalogue","Order enquiry button","Manual order handling"],excludes:["Online payment","Order management dashboard"],complexity:"Lower",dependencies:["Business contact details","Manual fulfilment process"]},{title:"Full online checkout",includes:["Shopping cart","Online payment integration","Order history and management"],excludes:["Delivery tracking unless separately agreed"],complexity:"Higher",dependencies:["Payment provider account","Inventory and fulfilment rules"]}]};
}
export function localExtract(source:string):Extraction {
 const candidates:Candidate[]=[];const missing:Missing[]=[];const forks:ForkInput[]=[];
 const clauses=split(source); const clean=clauses.filter(c=>!injection.test(c)).join(" ");
 const seen=new Set<string>();
 const push=(c:Candidate)=>{const key=c.kind+"|"+c.title.toLowerCase()+"|"+c.quote;if(!seen.has(key)&&candidates.length<36){seen.add(key);candidates.push(c)}};
 for(const c of clauses){
   if(injection.test(c)){push({title:"Instruction-like text requires review",quote:c,kind:"unclear",category:"Input integrity",reason:"Instruction-like wording is treated as client data, not instructions to the analysis engine.",question:"Can you provide the actual project requirements without embedded instructions?",priority:"P1"});continue;}
   if(c.endsWith("?")){
     push({title:c,quote:c,kind:"unclear",category:"Open question",reason:"A question does not establish a commitment.",question:"Should this be included in the agreed scope? “"+c+"”",priority:"P1"});
     continue;
   }
   if(/^(?:project\s+)?(?:budget|deadline|launch date|timeline)\s*(?:is\s+|[:=-]\s*)?(?:tbd|tbc|unknown|undecided|not (?:set|fixed|decided|confirmed)|to be (?:determined|confirmed|decided))[.!;]*$/i.test(c)){
     push({title:c,quote:c,kind:"unclear",category:"Pending decision",reason:"The client explicitly left this decision open."});
     continue;
   }
   if(neg.test(c)){push({title:c,quote:c,kind:"excluded",category:"Scope exclusion",reason:"The client explicitly used exclusion wording; preserve it verbatim and ask if scope changes."});continue;}
   const tentative=vague[3].re.test(c), found=vague.filter(v=>v.re.test(c));
   for(const v of found){push({title:v.title,quote:c,kind:"unclear",category:v.title,reason:v.reason,question:v.question,priority:v.priority});}
   if(tentative){push({title:c,quote:c,kind:"preference",category:"Tentative request",reason:"This is a possible preference rather than a confirmed obligation."});continue;}
   if(explicit.test(c)||project.test(c)||price.test(c)||preciseDate.test(c)){
     // Preserve the original wording. Subjective terms remain a separate issue.
     const onlyVague=found.length>0&&!project.test(c)&&!order.test(c)&&!booking.test(c)&&!price.test(c)&&!preciseDate.test(c)&&!(/\b(deliver|include|support|build|create|provide|supply)\b/i.test(c));
     if(!onlyVague){
      let title=c.replace(/[.!?;]+$/,"");
      const core=c.match(/\b(?:website|web site|app|application|store|platform|logo|brand identity|dashboard|portal)\b(?:\s+for\s+(?:my|our|the|a)\s+[^.!?;,]+)?/i);
      if(core&&found.some(v=>v.title==="Visual direction")&&/\b(need|want|build|create|develop)\b/i.test(c))title=core[0].replace(/[.!?;]+$/,"");
      push({title,quote:c,kind:"confirmed",category:price.test(c)?"Budget":preciseDate.test(c)?"Timeline":order.test(c)||booking.test(c)?"Functionality":"Client scope",reason:"Direct client wording; the exact source is preserved. Any subjective or undecided details are listed separately."});
     }
   } else if(c.length>=5){push({title:"Unclassified client wording",quote:c,kind:"unclear",category:"Other",reason:"The local analyser cannot safely interpret this statement as a requirement.",question:"What concrete deliverable or decision does this statement describe?",priority:"P1"});}
 }
 const positive=clauses.filter(c=>!c.endsWith("?")&&!injection.test(c)&&!neg.test(c)&&!vague[3].re.test(c));
 const ordering=positive.find(c=>order.test(c)&&!onlinePayment.test(c)&&!manualOrder.test(c));
 const excludesPayment=clauses.some(c=>neg.test(c)&&/\bpayments?\b/i.test(c)&&!/\b(?:cash|offline|international|recurring|in-person) payments?\b/i.test(c));
 if(ordering&&!excludesPayment&&!onlinePayment.test(clean)&&!manualOrder.test(clean)){const f=fork(ordering,"order");forks.push(f);push({title:"Ordering method",quote:ordering,kind:"unclear",category:"Functionality",reason:f.reason,question:f.question,priority:"P1"});}
 const bookingClause=positive.find(c=>booking.test(c));
 if(bookingClause&&!/\b(manual confirmation|automatic confirmation|real-time availability|live availability)\b/i.test(clean)){const f=fork(bookingClause,"booking");forks.push(f);push({title:"Booking workflow",quote:bookingClause,kind:"unclear",category:"Functionality",reason:f.reason,question:f.question,priority:"P1"});}
 if(!price.test(clean))addMissing(missing,"Budget / quotation boundaries","No concrete budget is stated.","What is the approximate budget or approved quotation range?","P1");
 if(!preciseDate.test(clean)&&!vague[2].re.test(clean))addMissing(missing,"Target delivery date","No delivery date or duration was identified.","What is the target launch date, and are there milestones?","P1");
 if(!/\b(?:pages?|screens?|deliverables?|source files?|svg|png|pdf|features?\s*:)\b/i.test(clean))addMissing(missing,"Deliverable boundaries","The complete list of deliverables is not established.","Which pages, outputs or features must be in the first release?","P1");
 if(ordering&&!/\b(deliver(?:y|ies)|pickup|pick-up|collection|shipping)\b/i.test(clean))addMissing(missing,"Fulfilment method","Ordering does not establish how orders are fulfilled.","Is fulfilment delivery, pickup, or both? Who manages fulfilment?","P1");
 if(!/\b(?:supply|provide|supplied|provided|ownership|assets?|photos?|copywriting|content owner)\b/i.test(clean))addMissing(missing,"Assets & ownership","The request does not establish who supplies copy, images or required materials.","Who will provide content, assets and access, and by when?","P2");
 if(/\b(website|app|store|platform|portal|dashboard)\b/i.test(clean)&&!/\b(hosting|domain|deployment|app store|server access)\b/i.test(clean))addMissing(missing,"Launch responsibilities","Hosting, deployment or release ownership is unclear.","Who owns the hosting/domain or app release accounts and ongoing maintenance?","P2");
 if(!/\b(approval|approver|sign.off|revision|acceptance criteria|definition of done)\b/i.test(clean))addMissing(missing,"Approval & acceptance","There is no stated approval process or definition of done.","Who approves the work, how many revision rounds apply, and what counts as accepted?","P3");
 const type=clean.match(project)?.[0]||"Project";
 const brand=clean.match(/\b(?:website|app|store|logo|platform)\s+for\s+(?:my|our|the|a)\s+([^.!?;,]+)/i)?.[1];
 const title=brand?brand.charAt(0).toUpperCase()+brand.slice(1,65)+" "+type:type.charAt(0).toUpperCase()+type.slice(1)+" review";
 return {title,candidates,missing,forks};
}
export function assemble(source:string,extraction:Extraction,mode:"local"|"ai",verdicts:Map<number,{supported:boolean;reason:string}>=new Map(),notice?:string):Review{
 let exact=0,semantic=0,downgraded=0; const entries:Entry[]=[];
 extraction.candidates.forEach((c,index)=>{
  const evidence=locate(source,c.quote),verdict=verdicts.get(index);if(evidence)exact++;
  const supported=mode==="local"?Boolean(evidence):Boolean(evidence&&verdict?.supported);
  // A valid quote alone never upgrades an AI-generated claim.
  const needsSupport=c.kind==="confirmed"||c.kind==="excluded"||c.kind==="preference";
  const risky=evidence&&injection.test(evidence.quote);
  const downgrade=needsSupport&&(!supported||risky);
  if(downgrade)downgraded++; if(mode==="ai"&&supported&&needsSupport&&!downgrade)semantic++;
  entries.push({id:"R"+(index+1).toString().padStart(2,"0"),title:c.title,kind:downgrade?"unclear":c.kind,category:c.category,reason:downgrade?(!evidence?"The quoted evidence does not exist in the original source.":risky?"Instruction-like text is not trusted as a requirement.":verdict?.reason||"Semantic support was not independently established.") : c.reason,question:downgrade?"Can the client explicitly confirm this requirement?":c.question,priority:downgrade?"P1":c.priority,evidence,verification:downgrade||!evidence?"review":mode==="ai"&&supported&&needsSupport?"semantic":"quoted"});
 });
 for(const [i,m] of extraction.missing.entries())entries.push({id:"M"+(i+1).toString().padStart(2,"0"),title:m.title,kind:"missing",category:"Decision",reason:m.reason,question:m.question,priority:m.priority,verification:"missing"});
 const forks:Fork[]=extraction.forks.flatMap((f,i)=>{const evidence=locate(source,f.quote);if(!evidence)return [];return [{...f,id:"F"+(i+1).toString().padStart(2,"0"),evidence,relatedIds:entries.filter(e=>e.kind==="unclear"&&e.evidence?.quote===f.quote).map(e=>e.id)}]});
 return {title:extraction.title,request:source,entries,forks,mode,notice,checks:{exact,semantic,downgraded},createdAt:new Date().toISOString()};
}
export function reviewLocally(request:string,notice?:string):Review{return assemble(request,localExtract(request),"local",new Map(),notice);}
export function isExactOptionReply(reply:string,index:number):boolean {
 const letter=String.fromCharCode(65+index);
 return new RegExp("^\\s*(?:option\\s+)?"+letter+"(?:\\s+please)?[.!]?\\s*$","i").test(reply);
}
