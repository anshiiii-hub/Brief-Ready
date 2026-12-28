import { z } from "zod";
export const inputSchema = z.object({request:z.string().max(12000,"Keep your request under 12,000 characters.").refine(s=>s.trim().length>=12,"Enter a client request with at least 12 characters."),mode:z.enum(["local","ai"]).default("local")});
export const prioritySchema=z.enum(["P1","P2","P3"]);
export const candidateSchema=z.object({
  title:z.string().min(1).max(240), quote:z.string().min(1).max(1600), kind:z.enum(["confirmed","unclear","excluded","preference"]), reason:z.string().min(1).max(500), category:z.string().max(80), question:z.string().max(350).optional(), priority:prioritySchema.optional()
});
export const missingSchema=z.object({title:z.string().min(1).max(200),reason:z.string().min(1).max(500),question:z.string().min(1).max(350),priority:prioritySchema});
export const optionSchema=z.object({title:z.string().min(1).max(100),includes:z.array(z.string().max(200)).min(1).max(5),excludes:z.array(z.string().max(200)).max(5),complexity:z.enum(["Lower","Medium","Higher"]),dependencies:z.array(z.string().max(150)).max(5)});
export const forkSchema=z.object({quote:z.string().min(1).max(1600),title:z.string().min(1).max(200),question:z.string().min(1).max(350),reason:z.string().min(1).max(350),options:z.array(optionSchema).min(2).max(3)});
export const extractionSchema=z.object({title:z.string().min(1).max(120),candidates:z.array(candidateSchema).max(36),missing:z.array(missingSchema).max(14),forks:z.array(forkSchema).max(6)});
export const verdictSchema=z.object({verdicts:z.array(z.object({index:z.number().int().nonnegative(),supported:z.boolean(),reason:z.string().max(400)})).max(36)});
export type Candidate=z.infer<typeof candidateSchema>;
export type Priority=z.infer<typeof prioritySchema>;
export type Missing=z.infer<typeof missingSchema>;
export type Option=z.infer<typeof optionSchema>;
export type ForkInput=z.infer<typeof forkSchema>;
export type Extraction=z.infer<typeof extractionSchema>;
export type Evidence={quote:string;start:number;end:number;source:"request"|"reply"};
export type Entry={id:string;title:string;kind:Candidate["kind"]|"missing";category:string;reason:string;question?:string;priority?:Priority;evidence?:Evidence;verification:"quoted"|"semantic"|"review"|"missing"|"edited"|"client-reply"};
export type Fork=ForkInput & {id:string;evidence:Evidence;relatedIds:string[]};
export type Review={provider?:string;title:string;request:string;entries:Entry[];forks:Fork[];mode:"local"|"ai";notice?:string;checks:{exact:number;semantic:number;downgraded:number};createdAt:string};
export type Resolution={forkId:string;option:number|null;reply:string;status:"proposed"|"recorded"|"confirmed";note:string};
export const resolveSchema=z.object({forkId:z.string().max(100),option:optionSchema,reply:z.string().trim().min(1).max(2000),index:z.number().int().min(0).max(2),mode:z.enum(["local","ai"]).default("local")});
