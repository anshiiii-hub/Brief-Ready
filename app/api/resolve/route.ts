import { readBody } from "@/lib/body";
import { NextResponse } from "next/server";
import { resolveSchema } from "@/lib/types";
import { isExactOptionReply } from "@/lib/engine";
export async function POST(req:Request){
 try{
  const raw=await readBody(req,16000);
  if(raw===null)return NextResponse.json({error:"Reply is too large."},{status:413});const data=resolveSchema.parse(JSON.parse(raw));
 // Exact option-label replies are unambiguous only within the selected fork. Free text stays recorded.
 const confirmed=isExactOptionReply(data.reply,data.index);
 return NextResponse.json({forkId:data.forkId,option:data.index,reply:data.reply,status:confirmed?"confirmed":"recorded",note:confirmed?"Exact option-label reply recorded. This is user-provided evidence, not independently authenticated.":"Reply recorded for human review. It is not automatically treated as approval."});
 }catch{return NextResponse.json({error:"Enter a valid reply and select a scope option."},{status:400});}
}
