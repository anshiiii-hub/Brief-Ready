"""Generate the Round 2 PDF after filling actual public links.

Requires: python -m pip install reportlab pillow
Usage:
python docs/generate_submission.py --project-url https://... --repo-url https://...
"""
import argparse
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle
from xml.sax.saxutils import escape
p=argparse.ArgumentParser()
p.add_argument("--project-url",default="PENDING - add verified public deployment URL")
p.add_argument("--repo-url",default="PENDING - add verified public repository URL")
p.add_argument("--output",default=str(Path(__file__).parent/"BriefReady_Round2_Submission.pdf"))
p.add_argument("--live-providers-verified",action="store_true",help="Use only after actually verifying a live provider request.")
args=p.parse_args()
assets=Path(__file__).parent/"assets"
W,H=A4
ink="#172d2b";muted="#61776b";line="#dbe5d9";lime="#d9f66a";paper="#f2f5ef";green="#387153"
c=canvas.Canvas(args.output,pagesize=A4)
c.setTitle("BriefReady | HackTheFuture Round 2")
c.setAuthor("The 25th Hour")
def rect(x,y,w,h,color,stroke=None,r=0):
 c.setFillColor(HexColor(color));c.setStrokeColor(HexColor(stroke or color))
 if r:c.roundRect(x,H-y-h,w,h,r,stroke=bool(stroke),fill=1)
 else:c.rect(x,H-y-h,w,h,stroke=bool(stroke),fill=1)
def text(x,y,s,size=12,color=ink,font="Helvetica"):
 c.setFillColor(HexColor(color));c.setFont(font,size);c.drawString(x,H-y-size,s)
def para(x,y,s,w=515,size=11,color=ink,leading=None,font="Helvetica"):
 style=ParagraphStyle("s",fontName=font,fontSize=size,leading=leading or size*1.4,textColor=HexColor(color),spaceAfter=0)
 a=Paragraph(s,style);_,h=a.wrap(w,1000);a.drawOn(c,x,H-y-h);return h
def section(page,label,title,sub):
 rect(0,0,W,H,paper);rect(0,0,W,58,ink);text(38,17,"briefready.",21,lime,"Helvetica-Bold");text(385,23,"THE 25TH HOUR  /  ROUND 2",9,"#c6d8cd","Helvetica-Bold")
 text(38,78,label.upper(),9,green,"Helvetica-Bold");text(38,98,title,25,ink,"Helvetica-Bold");para(38,134,sub,520,11,muted)
def footer(page):
 rect(38,802,519,1,line);text(38,813,"HACKTHEFUTURE  /  BUILDX",9,muted,"Helvetica-Bold");text(385,813,f"ROUND 2  /  {page:02d} OF 04",9,muted)
 c.showPage()
def img(path,x,y,w):
 image=ImageReader(str(path));iw,ih=image.getSize();h=w*ih/iw;c.drawImage(image,x,H-y-h,w,h,mask="auto");return h
def item(x,y,title,body,w):
 text(x,y,title,12,ink,"Helvetica-Bold");return para(x,y+18,body,w,10,muted)+18
def card(x,y,w,h,label,value,body):
 rect(x,y,w,h,"#ffffff",line,7);text(x+12,y+12,label,9,green,"Helvetica-Bold");text(x+12,y+29,value,24,ink,"Helvetica-Bold");para(x+12,y+60,body,w-24,10,muted)
# Page 1: mission and actual screenshot
rect(0,0,W,H,ink);text(38,33,"THE 25TH HOUR   /   HACKTHEFUTURE",10,"#b2c8ba","Helvetica-Bold")
rect(38,63,100,24,lime,r=4);text(47,69,"ROUND 2 BUILD",9,ink,"Helvetica-Bold")
text(38,105,"BriefReady.",51,"#f4f9ef","Helvetica-Bold")
text(38,168,"Clarity before commitment.",22,lime,"Helvetica-Bold")
para(38,206,"An evidence-backed project scope auditor that turns ambiguous client requests into actionable, editable briefs - without silently inventing requirements.",515,14,"#c5d7cd",19)
rect(38,274,519,354,"#ffffff",r=6);img(assets/"01-intake.jpg",44,280,507)
text(38,641,"THE PROBLEM",9,lime,"Helvetica-Bold");para(38,657,"Freelancers and small agencies often quote before scope is settled. A vague phrase can hide different implementations, timelines and costs. BriefReady makes that gap visible.",519,11,"#d5e3d9")
text(38,716,"TEAM RESPONSIBILITIES",9,lime,"Helvetica-Bold");para(38,734,"Dhruv Aggarwal leads product and integration. Anshita owns AI evaluation, Mridul Khanna owns the API and deployment, and Aryan Gupta owns the interface and mobile experience.",519,11,"#d5e3d9")
rect(38,802,519,1,"#466359");text(38,813,"ACTUAL APPLICATION SCREENSHOT  /  LOCAL MODE",9,"#b2c8ba","Helvetica-Bold");text(462,813,"01 / 04",9,"#b2c8ba")
c.showPage()
# Page 2: show core review
section(2,"Working product","From request to client-ready brief","Users can paste a client message, inspect the classifications, choose scope alternatives, edit the result and copy it without signing in.")
h=img(assets/"02-forensic.jpg",38,183,519)
text(38,183+h+7,"ACTUAL REVIEW SCREENSHOT  /  Local mode, bakery request",9,green,"Helvetica-Bold")
y=183+h+29
# compact four steps
for xx,yy,title,body in [(38,y,"01  Forensic","Confirmed, unclear, missing, excluded and tentative items; exact quotes highlighted in the preserved source."),(306,y,"02  Scope Fork","Compare concrete alternatives, inclusions, exclusions and relative complexity. Record client replies separately."),(38,y+82,"03  Decision Gate","Prioritised questions for quotation, kickoff and sign-off; edit and copy a client message."),(306,y+82,"04  Editable brief","Checklist, editable Markdown, complete copy, download and browser PDF export.")]:
 item(xx,yy,title,body,250)
footer(2)
# Page 3: architecture and verification
section(3,"Implementation","A small, auditable system","Next.js App Router + React + TypeScript + Tailwind CSS + Zod. Optional Gemini and Groq APIs. No sign-in required.")
Y=182
for x,w,label,body in [(38,155,"REQUEST","Original client text"),(220,155,"API / ZOD","Input + schema checks"),(402,155,"EXTRACTION","Local rules or AI")]:
 rect(x,Y,w,55,"#ffffff",line,5);text(x+10,Y+10,label,10,green,"Helvetica-Bold");para(x+10,Y+28,body,w-20,10,ink)
text(198,Y+17,">",15,green,"Helvetica-Bold");text(380,Y+17,">",15,green,"Helvetica-Bold")
for x,w,label,body in [(38,155,"EXACT QUOTE","Server locates evidence"),(220,155,"SEMANTIC CRITIC","AI mode only; downgrade"),(402,155,"WORKSPACE","Ledger + editable draft")]:
 rect(x,Y+77,w,55,"#ffffff",line,5);text(x+10,Y+87,label,10,green,"Helvetica-Bold");para(x+10,Y+105,body,w-20,10,ink)
text(198,Y+94,">",15,green,"Helvetica-Bold");text(380,Y+94,">",15,green,"Helvetica-Bold")
para(38,Y+148,"<b>Verification rule:</b> exact quotations are validated against the original text. AI claims also require an independent semantic verdict. Unsupported claims are downgraded. Groq can take over on Gemini quota errors. Local review remains available.",519,10,muted)
card(38,380,164,103,"AUTOMATED TESTS","32 / 32","Engine and API tests passed.")
card(216,380,164,103,"PRODUCTION BUILD","PASS","Strict TypeScript and build.")
card(394,380,163,103,"BROWSER SMOKE","PASS","Desktop + mobile.")
text(38,505,"Verified in the build environment",14,ink,"Helvetica-Bold")
para(38,526,"Exact offsets, unsupported claims, missing verdicts, negative and tentative statements, date and budget handling, instruction-like input, mocked provider failures, reply recording, custom input, source highlighting, editing, clipboard, Markdown, PDF print and mobile overflow.",519,11,muted)
rect(38,610,519,110,"#ffffff",line,6);text(50,624,"LIVE CHECKS AND LIMITATIONS",10,green,"Helvetica-Bold")
live="Gemini and Groq each passed a live bakery review on Render, including evidence checks and Markdown export." if args.live_providers_verified else "Gemini and Groq have only been tested with simulated responses."
para(50,646,escape(live)+"<br/>Public links are listed on page 4. The local engine is English-centric, and exact quotes/model checks are advisory, not proof.",495,11,muted)
footer(3)
# Page 4: changes and roadmap
section(4,"Submission & roadmap","What changed since Round 1","Core Round 1 commitments retained: Forensic, Scope Fork, Decision Gate and human-controlled brief editing.")
text(38,180,"ROUND 2 IMPLEMENTATION CHANGES",10,green,"Helvetica-Bold")
para(38,198,"Added no-key local auditing, explicit opt-in AI mode, transparent fallback, exact evidence offsets, conservative reply handling, in-session editing and export. Scope selection alone is never approval. Free-text replies remain pending review. Drafts stay in browser memory until a refresh or reset.",519,11,muted)
text(38,280,"THREE ROUND 3 IMPROVEMENTS",10,green,"Helvetica-Bold")
for k,(title,body) in enumerate([("Live edit-drift guard","Check edited obligations against source evidence, detect unsupported scope changes and keep an edit history."),("Cross-quote tension detector","Identify conflicting requirements across messages and show both quotations with a targeted resolution question."),("Adversarial noun-drift critic","Detect invented technologies, entities or features; build a 20+ adversarial-case model evaluation and reviewer report.")]):
 y=302+k*78;rect(38,y,519,68,"#ffffff",line,6);text(50,y+11,str(k+1).zfill(2),16,green,"Helvetica-Bold");text(84,y+10,title,13,ink,"Helvetica-Bold");para(84,y+29,body,455,10,muted)
text(38,552,"SUBMISSION LINKS",10,green,"Helvetica-Bold")
for yy,label,url in [(570,"Public working application",args.project_url),(618,"Public source repository",args.repo_url)]:
 rect(38,yy,519,41,"#ffffff",line,5);text(48,yy+6,label,9,muted,"Helvetica-Bold");para(48,yy+19,escape(url),495,10,green)
 if url.startswith("https://"): c.linkURL(url,(38,H-yy-41,557,H-yy),relative=0)
text(38,674,"DISCLOSURE & LIMITATIONS",10,green,"Helvetica-Bold")
para(38,692,"ChatGPT coding assistance was used to develop the implementation. Gemini and Groq are optional AI providers. No user-study, accuracy or latency statistics are claimed. Codex assisted with integration, regression fixes, testing and deployment.",519,10,muted)
para(38,755,"Team delivery target   /   30 December 2026, 8 PM IST",519,10,ink,font="Helvetica-Bold")
footer(4)
c.save()
print(args.output)
