"use client";
import {useEffect,useState} from "react";
import {ClientForm} from "@/components/clarify";
import {readForm,type Questionnaire} from "@/lib/clarify";
export default function Reply(){
 const [data,setData]=useState<Questionnaire|null>();
 useEffect(()=>{
  function load(){try{setData(readForm(location.hash.slice(1)))}catch{setData(null)}}
  load();window.addEventListener("hashchange",load);return ()=>window.removeEventListener("hashchange",load);
 },[]);
 if(!data)return <main className="client-page">{data===null?"This questionnaire link is incomplete or invalid. Ask the sender for a fresh link.":"Opening questionnaire…"}</main>;
 return <ClientForm key={JSON.stringify(data)} data={data}/>;
}
