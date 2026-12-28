import {test} from "node:test";
import assert from "node:assert/strict";
import {reviewLocally} from "../lib/engine";
import {examples} from "../lib/examples";
import {fragment,questionnaire,readAnswers,readForm,responseText} from "../lib/clarify";
import {buildBrief,clientMessage} from "../lib/brief";
const review=reviewLocally(examples[0].request);
const data=questionnaire(review,review.entries,{});
const [fork,deadline]=data.items;
test("client link carries only the decision fields and deduplicates fork questions",()=>{
 assert.deepEqual(readForm(fragment(data)),data);
 assert.equal(data.items.filter(i=>i.question===fork.question).length,1);
 assert.ok(!decodeURIComponent(fragment(data)).includes(review.request));
 assert.throws(()=>readForm("invalid"));
});
test("accept only replies for the same review and unchanged choices",()=>{
 const input=responseText(data,{[fork.id]:fork.choices[1],[deadline.id]:"15 May"});
 assert.equal(Object.keys(readAnswers(data,input)).length,2);
 assert.throws(()=>readAnswers({...data,review:"other"},input));
 assert.throws(()=>readAnswers(data,responseText(data,{[fork.id]:"Made up"})));
 assert.throws(()=>readAnswers(data,input.replace(deadline.question,"Modified question")));
});
test("recorded answers are separate from source evidence in exports",()=>{
 const answers=readAnswers(data,responseText(data,{[deadline.id]:"15 May"}));
 const entries=review.entries.filter(e=>!answers[e.id]);
 const message=clientMessage(entries,review.title);
 assert.ok(!message.includes(deadline.question));
 const draft=buildBrief(review,entries,{},{},message,answers);
 assert.ok(draft.includes("## Recorded client answers")&&draft.includes("Reply: 15 May"));
 assert.ok(draft.includes(review.request));
});

test("pasted replies survive line-ending changes and cannot add questions inside an answer",()=>{
 const answer="First line\n\n[M01] New question\n> second line";
 const text=responseText(data,{[deadline.id]:answer});
 const imported=readAnswers(data,text.replaceAll("\n","\r\n"));
 assert.deepEqual(Object.keys(imported),[deadline.id]);
 assert.equal(imported[deadline.id].answer,answer);
 assert.throws(()=>readAnswers(data,text+"\n\n"+text.split("\n\n")[1]));
});
