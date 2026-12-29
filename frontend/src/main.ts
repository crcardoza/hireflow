import {providePrimeNG} from 'primeng/config';
import Aura from '@primeuix/themes/aura';
import {definePreset} from '@primeuix/themes';
const controls=providePrimeNG({theme:{
  preset:definePreset(Aura,{semantic:{primary:{50:'{violet.50}',100:'{violet.100}',200:'{violet.200}',300:'{violet.300}',400:'{violet.400}',500:'{violet.500}',600:'{violet.600}',700:'{violet.700}',800:'{violet.800}',900:'{violet.900}',950:'{violet.950}'}}}),options:{darkModeSelector:false}}});
import {DatePickerModule} from 'primeng/datepicker';
import {PrimeNG} from 'primeng/config';
import {inject, effect as localeEffect} from '@angular/core';
import {SelectModule} from 'primeng/select';
import {Component, ElementRef, HostListener, computed, effect, signal, viewChild} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {FormsModule} from '@angular/forms';
import {Application, Job, Mode, Panel, Role, Stage, Text, Workspace, blankDraft, errors, examples,
        labels, modes, request, saveLanguage, spanish, stages, validPdf} from './domain';

@Component({
  selector:'hire-root',
  imports:[DatePickerModule,SelectModule,FormsModule],
  templateUrl:'./app.html'
})
class HireFlow {
  get workModes(){return modes.map(value=>({value,label:this.label(value)}))}
  get modeOptions(){return [{label:this.t('All work modes','Todas las modalidades'),value:''},...this.workModes]}
  get stageOptions(){return [{label:this.t('All stages','Todas las etapas'),value:''},
    ...stages.map(value=>({value,label:this.label(value)}))]}
  readonly modes=modes;
  readonly stages=stages;
  readonly es=signal(spanish());
  readonly state=signal<Workspace|null>(null);
  readonly recruiter=computed(()=>this.state()?.role==='RECRUITER');
  readonly busy=signal(false);
  readonly error=signal<Text|null>(null);
  readonly panel=signal<Panel|null>(null);
  readonly dialog=viewChild.required<ElementRef<HTMLDialogElement>>('editor');
  readonly resume=signal<File|null>(null);
  readonly validating=signal(false);
  readonly invalid=signal(false);
  private readonly attachments=new Map<string,File>();
  private serial=0;
  draft=blankDraft();
  when: Date|null=null;
  query='';
  mode:Mode|''='';
  stage:Stage|''='';
  tracking=false;

  private readonly prime = inject(PrimeNG);
  private readonly original = {...this.prime.translation};
  private readonly calendarLocale = localeEffect(()=>{
    this.prime.setTranslation(this.es()?{
      dayNames:'domingo lunes martes miércoles jueves viernes sábado'.split(' '),
      dayNamesShort:'dom lun mar mié jue vie sáb'.split(' '),
      dayNamesMin:'Do Lu Ma Mi Ju Vi Sá'.split(' '),
      monthNames:'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '),
      monthNamesShort:'ene feb mar abr may jun jul ago sep oct nov dic'.split(' '),
      firstDayOfWeek:1,today:'Hoy',clear:'Borrar',chooseDate:'Elegir fecha',chooseMonth:'Elegir mes',
      chooseYear:'Elegir año',prevMonth:'Mes anterior',nextMonth:'Mes siguiente',
      prevYear:'Año anterior',nextYear:'Año siguiente',emptyMessage:'Sin resultados',
      aria:{...this.original.aria,selectAll:'Seleccionar todo',unselectAll:'Desmarcar todo'}
    }:this.original);
  });
  constructor() {
    effect(()=>{
      document.documentElement.lang=this.es()?'es':'en';
      document.title='HireFlow | '+this.t('Careers','Empleos');
    });
    void this.update('workspace');
  }

  @HostListener('window:focus')
  sync() {this.es.set(spanish())}
  toggle() {this.es.update(value=>!value); saveLanguage(this.es())}
  t(en:string,es:string) {return this.es()?es:en}
  label(value:Stage|Mode) {return this.t(...labels[value])}
  money(value:number) {
    return new Intl.NumberFormat(this.t('en-US','es-US'),{
      style:'currency',currency:'USD',maximumFractionDigits:0
    }).format(value);
  }
  date(time:string) {
    return new Date(time).toLocaleString(this.t('en-US','es-US'),{
      month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'
    });
  }
  display(job:Job) {return this.es() && job.sampleKey ? examples[job.sampleKey] : job}
  job(id:string) {return this.state()!.jobs.find(j=>j.id===id)!}
  count(id:string) {return this.state()!.applications.filter(a=>a.job===id).length}
  total(stage:Stage) {return this.state()!.applications.filter(a=>a.stage===stage).length}
  openCount() {return this.state()!.jobs.filter(job=>job.open).length}
  matches(job:Job,extra='') {
    const terms=[this.display(job).title,job.city,extra].join(' ').toLocaleLowerCase();
    return terms.includes(this.query.trim().toLocaleLowerCase());
  }
  jobs() {
    return this.state()!.jobs.filter(j=>(this.recruiter()||j.open) && (!this.mode||this.mode===j.mode) && this.matches(j));
  }
  applications() {
    return this.state()!.applications.filter(a=>(!this.stage||a.stage===this.stage) && this.matches(this.job(a.job),a.applicant));
  }

  private async update(path:string,body?:object):Promise<boolean> {
    if(this.busy()) return false;
    this.busy.set(true);
    this.error.set(null);
    try {
      this.state.set(await request(path,body));
      return true;
    } catch(code) {
      this.error.set(errors[Number(code)]??errors[0]);
      return false;
    } finally {this.busy.set(false)}
  }
  async switchRole(role:Role) {
    if(await this.update('role',{role})) this.tab(false);
  }
  tab(tracking:boolean) {
    this.tracking=tracking;
    this.query='';
    this.mode='';
    this.stage='';
  }
  show(panel:Panel) {
    this.panel.set(panel);
    this.error.set(null);
    this.dialog().nativeElement.showModal();
  }
  close() {
    this.serial++;
    this.panel.set(null);
    this.invalid.set(false);
    this.resume.set(null);
    this.validating.set(false);
    this.when=null;
    this.error.set(null);
    this.dialog().nativeElement.close();
  }
  async publish() {
    if(await this.update('jobs',this.draft)) {
      this.draft=blankDraft();
      this.tab(false);
      this.close();
    }
  }
  availability(job:Job) {return this.update(`jobs/${job.id}/availability`,{open:!job.open})}
  async choose(file:File|undefined) {
    const current=++this.serial;
    this.resume.set(null);
    this.invalid.set(false);
    this.validating.set(true);
    const valid=file && await validPdf(file);
    if(current!==this.serial) return;
    this.invalid.set(!!file&&!valid);
    this.resume.set(valid?file:null);
    this.validating.set(false);
  }
  async apply(job:Job) {
    if(this.invalid() || this.validating()) return;
    const file=this.resume();
    if(await this.update(`jobs/${job.id}/apply`,{})) {
      if(file) this.attachments.set(job.id,file);
      this.tab(true);
      this.close();
    }
  }
  attachment(application:Application) {
    return application.applicant==='Alex Rivera' ? this.attachments.get(application.job) : undefined;
  }
  download(file:File) {
    const link=document.createElement('a');
    link.href=URL.createObjectURL(file);
    link.download=file.name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  async decide(application:Application, stage:Stage) {
    const interviewAt=stage==='INTERVIEW'?this.when?.toISOString():undefined;
    if(await this.update(`applications/${application.id}/stage`,{stage,interviewAt})) {
      if(this.panel()) this.close();
      this.stage='';
    }
  }
  reload() {location.reload()}
}
bootstrapApplication(HireFlow,{providers:[controls]});
