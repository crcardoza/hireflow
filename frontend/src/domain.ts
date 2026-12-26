export const modes = ['HYBRID','REMOTE','ONSITE'] as const;
export const stages = ['APPLIED','SHORTLISTED','INTERVIEW','HIRED','REJECTED'] as const;
export type Role = 'CANDIDATE'|'RECRUITER';
export type Mode = typeof modes[number];
export type Stage = typeof stages[number];
export type Text = readonly [string,string];

export interface Draft {
  title: string;
  city: string;
  mode: Mode;
  salary: number;
  description: string;
}
export interface Job extends Draft { id:string; open:boolean; sampleKey:string|null }
export interface Application { id:string; job:string; applicant:string; stage:Stage; interviewAt:string|null }
export interface Workspace { role:Role; jobs:Job[]; applications:Application[] }
export type Panel = {kind:'publish'}|{kind:'apply'; job:Job}|{kind:'interview'; application:Application};

export const labels:Record<Mode|Stage,Text> = {
  REMOTE:['Remote','Remoto'], HYBRID:['Hybrid','Híbrido'], ONSITE:['On-site','Presencial'],
  APPLIED:['Applied','Postulación enviada'], SHORTLISTED:['Shortlisted','En preselección'],
  INTERVIEW:['Interview scheduled','Entrevista programada'], HIRED:['Hired','Contratación confirmada'],
  REJECTED:['Not selected','Sin selección']
};
export const examples:Record<string,Pick<Draft,'title'|'description'>> = {
  platform: {title:'Ingeniero de plataformas',description:'Diseña procesos de despliegue confiables y mejora la observabilidad de los servicios en la nube.'},
  java: {title:'Desarrollador Java',description:'Crea API con Spring Boot, optimiza PostgreSQL y asesora a tus compañeros.'},
  design: {title:'Diseñador de producto',description:'Diseña prototipos accesibles junto a los equipos de producto e investigación.'},
  data: {title:'Analista de datos',description:'Convierte datos operativos en paneles para la toma de decisiones con SQL y Python.'}
};
export const errors:Record<number,Text> = {
  0:['Could not connect. Try again.','No se pudo conectar. Inténtalo de nuevo.'],
  400:['Check the form. Interviews must be in the future.','Revisa el formulario. La entrevista debe ser en el futuro.'],
  401:['Session expired. Reload to start over.','La sesión venció. Recarga para comenzar de nuevo.'],
  403:['Your role changed in another tab. Reload.','Tu rol cambió en otra pestaña. Recarga.'],
  404:['This record is no longer available. Reload.','Este registro ya no está disponible. Recarga.'],
  409:['The job or application changed. Reload.','La vacante o postulación cambió. Recarga.'],
  429:['This demo has reached the 40-job limit.','Esta demo alcanzó el límite de 40 vacantes.']
};

export const publicHost=/(^|\.)carlosrcardoza\.uk$/.test(location.hostname);
export function spanish(): boolean {
  return publicHost ? document.cookie.split('; ').includes('cc_lang=es') : localStorage.getItem('cc_lang')==='es';
}
export function saveLanguage(es:boolean): void {
  const code=es?'es':'en';
  if(publicHost) document.cookie=`cc_lang=${code}; Domain=carlosrcardoza.uk; Path=/; Max-Age=31536000; Secure; SameSite=Lax`;
  else localStorage.setItem('cc_lang',code);
}
export function blankDraft():Draft {
  return {title:'',city:'',mode:'HYBRID',description:'',salary:100000};
}

export async function request(path:string, body?:object):Promise<Workspace> {
  const options:RequestInit=body
    ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}
    : {cache:'no-store'};
  const response=await fetch('api/'+path,options);
  if(!response.ok) throw response.status;
  return response.json();
}

export async function validPdf(file:File):Promise<boolean> {
  if(file.size>2*1024*1024 || !file.name.toLowerCase().endsWith('.pdf')) return false;
  try {return await file.slice(0,5).text()==='%PDF-'} catch {return false}
}
