import { NextResponse } from "next/server";
import { inputSchema } from "@/lib/types";
import { reviewLocally } from "@/lib/engine";
import { aiReview,hasKey } from "@/lib/gemini";
import { allow } from "@/lib/rate";
export const runtime="nodejs";
export const maxDuration=60;
export async function GET(){return NextResponse.json({aiAvailable:hasKey()},{headers:{"Cache-Control":"no-store"}});}
export async function POST(req:Request){
 try{
  if(Number(req.headers.get("content-length")||0)>100000)return NextResponse.json({error:"Request is too large."},{status:413});
  const raw=await req.text();if(raw.length>100000)return NextResponse.json({error:"Request is too large."},{status:413});
  const parsed=inputSchema.safeParse(JSON.parse(raw));if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||"Invalid request."},{status:400});
  const {request,mode}=parsed.data;
  if(mode==="ai"&&(!allow("ai-global",30)||!allow("ai:"+(req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown"),6)))return NextResponse.json(reviewLocally(request,"AI rate limit reached. A live local audit is shown."));
  return NextResponse.json(mode==="ai"?await aiReview(request):reviewLocally(request),{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"Invalid request. Please check your input and try again."},{status:400});}
}
