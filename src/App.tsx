import React,{useCallback,useEffect,useMemo,useRef,useState} from "react";
import {Capacitor,registerPlugin} from "@capacitor/core";
import {CapacitorNfc} from "@capgo/capacitor-nfc";
import {Activity,Archive,Check,ChevronRight,CircleHelp,Copy,FileText,History,Home,Info,Nfc,PenLine,Radio,Search,Settings,ShieldCheck,Smartphone,Tag,Trash2,WifiOff,X} from "lucide-react";
import {Button} from "./components/Button";
import {Input} from "./components/Input";
import {Textarea} from "./components/Textarea";
import styles from "./App.module.css";

type SavedTag={id:string;label:string;type:string;uid:string;text:string;date:number;records:number;techs?:string[];maxSize?:number|null;writable?:boolean|null};
type NfcEvent={type?:string;tag?:{id?:number[];type?:string|null;techTypes?:string[];maxSize?:number|null;isWritable?:boolean|null;ndefMessage?:Array<{tnf:number;type:number[];id:number[];payload:number[]}>|null}};
type Listener={remove:()=>Promise<void>};
type EmulationStatus={supported:boolean;enabled:boolean;active:boolean};
type NfcEmulationApi={
 start:(options:{text:string})=>Promise<EmulationStatus>;
 stop:()=>Promise<EmulationStatus>;
 getStatus:()=>Promise<EmulationStatus>;
};
const NfcEmulation=registerPlugin<NfcEmulationApi>("NfcEmulation");
const STORE="nfc-vault-history-v1";
const hex=(bytes?:number[]) => (bytes||[]).map(b=>b.toString(16).padStart(2,"0").toUpperCase()).join(":")||"Onbekend";
const techLabel=(t:string)=>({"android.nfc.tech.Ndef":"NDEF","android.nfc.tech.NdefFormatable":"NDEF formatteerbaar","android.nfc.tech.NfcA":"NFC-A / ISO 14443-A","android.nfc.tech.NfcB":"NFC-B / ISO 14443-B","android.nfc.tech.NfcF":"NFC-F / FeliCa","android.nfc.tech.NfcV":"NFC-V / ISO 15693","android.nfc.tech.IsoDep":"ISO-DEP / ISO 14443-4","android.nfc.tech.MifareClassic":"MIFARE Classic-technologie","android.nfc.tech.MifareUltralight":"MIFARE Ultralight / NTAG-familie","android.nfc.tech.NfcBarcode":"NFC-barcode"}[t]||t.replace("android.nfc.tech.",""));
const protocolSummary=(item:SavedTag)=>{const all=(item.type+" "+(item.techs||[]).join(" ")).toLowerCase();if(all.includes("mifare ultralight"))return "MIFARE Ultralight/NTAG herkend";if(all.includes("mifareclassic"))return "MIFARE Classic-technologie herkend; geen pasemulatie";if(all.includes("iso-dep"))return "ISO-DEP aanwezig; kaartfamilie niet met zekerheid vastgesteld";if(all.includes("ndef"))return "NDEF-tag herkend";return "Technologie beperkt herkenbaar"};
const decodeRecord=(r:{type:number[];payload:number[]})=>{const type=new TextDecoder().decode(new Uint8Array(r.type||[]));const p=new Uint8Array(r.payload||[]);if(type==="T"&&p.length){const n=p[0]&63;return new TextDecoder().decode(p.slice(1+n))}if(type==="U"&&p.length){const prefixes=["","http://www.","https://www.","http://","https://","tel:","mailto:"];return (prefixes[p[0]]||"")+new TextDecoder().decode(p.slice(1))}return new TextDecoder().decode(p)||("NDEF-record ("+(type||"onbekend")+")")};

export default function App(){
 const [tab,setTab]=useState("home"),[supported,setSupported]=useState<boolean|null>(null),[nfcStatus,setNfcStatus]=useState("Controleren…"),[scanning,setScanning]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState("Klaar om te scannen"),[error,setError]=useState(""),[current,setCurrent]=useState<SavedTag|null>(null),[writeText,setWriteText]=useState(""),[query,setQuery]=useState("");
 const [emulationText,setEmulationText]=useState("NFC Vault testkaart"),[emulationSupport,setEmulationSupport]=useState<boolean|null>(null),[emulationEnabled,setEmulationEnabled]=useState<boolean|null>(null),[emulationActive,setEmulationActive]=useState(false),[emulationBusy,setEmulationBusy]=useState(false);
 const [history,setHistory]=useState<SavedTag[]>(()=>{try{const old=JSON.parse(localStorage.getItem(STORE)||"[]") as SavedTag[];return old.map(x=>({...x,techs:x.techs||[],maxSize:x.maxSize??null,writable:x.writable??null}))}catch{return []}});
 const listener=useRef<Listener|null>(null);
 useEffect(()=>{localStorage.setItem(STORE,JSON.stringify(history))},[history]);
 useEffect(()=>()=>{void listener.current?.remove();void CapacitorNfc.stopScanning().catch(()=>undefined)},[]);
 const checkNfc=useCallback(async()=>{try{const s=await CapacitorNfc.isSupported();setSupported(s.supported);if(!s.supported){setNfcStatus("Geen NFC-hardware");return}const result=await CapacitorNfc.getStatus();setNfcStatus(result.status==="NFC_OK"?"NFC ingeschakeld":result.status==="NFC_DISABLED"?"NFC uitgeschakeld":result.status)}catch{setSupported(false);setNfcStatus("Alleen beschikbaar in de Android-app")}},[]);
 useEffect(()=>{void checkNfc()},[checkNfc]);
 useEffect(()=>{
  if(Capacitor.getPlatform()!=="android")return;
  let alive=true;
  void NfcEmulation.getStatus().then(status=>{
   if(!alive)return;
   setEmulationSupport(status.supported);
   setEmulationEnabled(status.enabled);
   setEmulationActive(status.active);
  }).catch(()=>{if(alive)setEmulationSupport(false)});
  return()=>{alive=false};
 },[]);

 const saveEvent=useCallback((event:NfcEvent)=>{const tag=event.tag,records=tag?.ndefMessage||[],decoded=records.map(decodeRecord);const item:SavedTag={id:Date.now()+"-"+Math.random().toString(16).slice(2,7),label:decoded[0]?.slice(0,48)||tag?.type||"NFC-tag",type:tag?.type||event.type||"NFC-tag",uid:hex(tag?.id),text:decoded.join("\n")||"Geen NDEF-tekst gevonden",date:Date.now(),records:records.length,techs:tag?.techTypes||[],maxSize:tag?.maxSize??null,writable:tag?.isWritable??null};setCurrent(item);setHistory(old=>[item,...old].slice(0,100));setMessage("Tag gelezen");setError("");setScanning(false);void listener.current?.remove();listener.current=null;void CapacitorNfc.stopScanning().catch(()=>undefined)},[]);
 const startScan=async()=>{setBusy(true);setError("");setMessage("Houd een NFC-tag bij je telefoon…");try{if(supported===false)throw new Error("NFC is niet beschikbaar. Open NFC Vault op een Android-telefoon met NFC.");await listener.current?.remove();listener.current=await CapacitorNfc.addListener("nfcEvent",saveEvent);await CapacitorNfc.startScanning({invalidateAfterFirstRead:true});setScanning(true);setMessage("Zoeken naar een NFC-tag")}catch(e){setError(e instanceof Error?e.message:"Scannen is niet gestart.");setMessage("Scannen mislukt")}finally{setBusy(false)}};
 const stopScan=async()=>{try{await CapacitorNfc.stopScanning();await listener.current?.remove()}catch{}listener.current=null;setScanning(false);setMessage("Scannen gestopt")};
 const writeTag=async()=>{if(!writeText.trim()){setError("Vul eerst tekst in om te schrijven.");return}setBusy(true);setError("");setMessage("Houd een beschrijfbare tag bij je telefoon…");try{await listener.current?.remove();const handle=await CapacitorNfc.addListener("nfcEvent",async()=>{try{const enc=new TextEncoder(),lang=Array.from(enc.encode("nl")),payload=[lang.length,...lang,...Array.from(enc.encode(writeText))];await CapacitorNfc.write({allowFormat:true,records:[{tnf:1,type:[0x54],id:[],payload}]});setMessage("Tekst succesvol geschreven");setTab("home");setWriteText("")}catch(e){setError(e instanceof Error?e.message:"Schrijven mislukt.")}finally{await handle.remove();listener.current=null;await CapacitorNfc.stopScanning().catch(()=>undefined);setBusy(false)}});listener.current=handle;await CapacitorNfc.startScanning({invalidateAfterFirstRead:false})}catch(e){setError(e instanceof Error?e.message:"Schrijven is niet gestart.");setBusy(false)}};
 const startEmulation=async()=>{
  if(Capacitor.getPlatform()!=="android"){setError("Kaartemulatie is in deze build niet beschikbaar op iOS of in de browser.");return}
  if(!emulationText.trim()){setError("Vul eerst een testbericht in.");return}
  setEmulationBusy(true);setError("");setMessage("Testkaart-emulatie starten…");
  try{
   const status=await NfcEmulation.start({text:emulationText.trim()});
   setEmulationSupport(status.supported);setEmulationEnabled(status.enabled);setEmulationActive(status.active);
   setMessage("Eigen NDEF-testkaart is actief");
  }catch(e){setError(e instanceof Error?e.message:"Kaartemulatie kon niet worden gestart.");setMessage("Emulatie niet gestart")}
  finally{setEmulationBusy(false)}
 };
 const stopEmulation=async()=>{
  setEmulationBusy(true);setError("");
  try{
   const status=await NfcEmulation.stop();
   setEmulationSupport(status.supported);setEmulationEnabled(status.enabled);setEmulationActive(status.active);
   setMessage("Testkaart-emulatie gestopt");
  }catch(e){setError(e instanceof Error?e.message:"Emulatie kon niet worden gestopt.")}
  finally{setEmulationBusy(false)}
 };
 const filtered=useMemo(()=>history.filter(x=>(x.label+" "+x.type+" "+x.uid+" "+x.text).toLowerCase().includes(query.toLowerCase())),[history,query]);
 const copy=async(value:string)=>{try{await navigator.clipboard.writeText(value);setMessage("Gekopieerd naar klembord")}catch{setError("Kopiëren is niet beschikbaar op dit apparaat.")}};
 const remove=(id:string)=>setHistory(old=>old.filter(x=>x.id!==id));
 return <main className={styles.app}>
  <header className={styles.topbar}><div className={styles.brand}><div className={styles.brandIcon}><Nfc size={23}/></div><div><div className={styles.brandName}>NFC <span>VAULT</span></div><div className={styles.brandSub}>PERSONAL TAG MANAGER</div></div></div><div className={styles.offline}><WifiOff size={13}/> Offline beschikbaar</div></header>
  <section className={styles.statusLine}><span className={[styles.statusDot,supported?styles.online:""].join(" ")}/><span>{nfcStatus}</span><button onClick={()=>void checkNfc()} aria-label="NFC-status vernieuwen"><Activity size={15}/></button></section>
  {error&&<div className={styles.error}><Info size={16}/><span>{error}</span><button onClick={()=>setError("")} aria-label="Melding sluiten"><X size={15}/></button></div>}
  {tab==="home"&&<><section className={styles.hero}><div className={styles.eyebrow}>NFC CONTROL CENTER <span>01 / 04</span></div><h1>Alles over je<br/><em>NFC-tags.</em></h1><p>Lees, schrijf en beheer je eigen NFC-tags. Direct vanaf je telefoon.</p><div className={styles.heroActions}><Button onClick={()=>void startScan()} disabled={busy||scanning}><Nfc/> {busy?"Even wachten…":"Scan een tag"}</Button><Button variant="outline" onClick={()=>setTab("write")}><PenLine/> Schrijven</Button></div>{scanning&&<div className={styles.scanPanel}><div className={styles.scanPulse}><Nfc size={30}/></div><div><strong>Zoeken naar tags</strong><small>Houd een tag tegen de achterkant van je telefoon.</small></div><Button size="sm" variant="outline" onClick={()=>void stopScan()}>Stop</Button></div>}</section>
  <section className={styles.metrics}><div><span>OPGESLAGEN TAGS</span><strong>{String(history.length).padStart(2,"0")}</strong></div><div><span>LAATSTE ACTIE</span><strong className={styles.metricSmall}>{message}</strong></div></section>
  <section className={styles.section}><div className={styles.sectionHead}><div><div className={styles.eyebrow}>QUICK ACTIONS</div><h2>Wat wil je doen?</h2></div></div><div className={styles.actionGrid}>
   <Action icon={<Radio/>} title="Tag uitlezen" detail="Bekijk NDEF-inhoud" onClick={()=>void startScan()}/><Action icon={<PenLine/>} title="Tag beschrijven" detail="Schrijf eigen tekst" onClick={()=>setTab("write")}/><Action icon={<Archive/>} title="Mijn geschiedenis" detail={history.length+" opgeslagen scans"} onClick={()=>setTab("history")}/><Action icon={<Settings/>} title="App & NFC" detail="Status en mogelijkheden" onClick={()=>setTab("settings")}/><Action icon={<Radio/>} title="Kaart emuleren" detail="Eigen NDEF-testkaart" onClick={()=>setTab("emulation")}/>
  </div></section>{current&&<section className={styles.section}><div className={styles.sectionHead}><div><div className={styles.eyebrow}>RECENT GELEZEN</div><h2>Laatste tag</h2></div><button className={styles.textLink} onClick={()=>setTab("history")}>Alles bekijken <ChevronRight size={14}/></button></div><TagCard item={current} onCopy={copy}/></section>}</>}
  {tab==="write"&&<section className={styles.page}><div className={styles.eyebrow}>NDEF WRITER / 02</div><h1>Schrijf een<br/><em>bericht.</em></h1><p className={styles.lead}>Zet tekst op een beschrijfbare NFC-tag. Bestaande inhoud kan worden overschreven.</p><div className={styles.formCard}><label htmlFor="writeText">TEKST OM TE SCHRIJVEN</label><Textarea id="writeText" value={writeText} onChange={e=>setWriteText(e.target.value)} placeholder="Typ hier je tekst of notitie…" rows={5}/><div className={styles.formFoot}><span>{writeText.length} tekens</span><span>NDEF · Tekstrecord</span></div><Button className={styles.fullButton} onClick={()=>void writeTag()} disabled={busy||!writeText.trim()}><PenLine/> {busy?"Wachten op tag…":"Schrijven naar NFC-tag"}</Button></div><div className={styles.notice}><ShieldCheck size={18}/><span>Controleer altijd of je de juiste eigen tag gebruikt. Schrijven kan bestaande gegevens vervangen.</span></div></section>}
  {tab==="emulation"&&<section className={styles.page}><div className={styles.eyebrow}>HOST CARD EMULATION / TEST</div><h1>Emuleer een<br/><em>testkaart.</em></h1><p className={styles.lead}>Laat je Android-telefoon een zelfgemaakt, alleen-lezen NDEF-testbericht presenteren aan een NFC-lezer.</p>
   {Capacitor.getPlatform()==="android"?<>
    <div className={styles.formCard}><label htmlFor="emulationText">BERICHT OP JE TESTKAART</label><Textarea id="emulationText" value={emulationText} onChange={e=>setEmulationText(e.target.value)} placeholder="Bijvoorbeeld: NFC Vault demo" rows={4}/><div className={styles.formFoot}><span>{new TextEncoder().encode(emulationText).length}/240 bytes</span><span>NFC Forum Type 4 · NDEF</span></div>
     {emulationActive?<Button className={styles.fullButton} variant="outline" onClick={()=>void stopEmulation()} disabled={emulationBusy}><Radio/> {emulationBusy?"Stoppen…":"Stop testkaart-emulatie"}</Button>:<Button className={styles.fullButton} onClick={()=>void startEmulation()} disabled={emulationBusy||!emulationText.trim()||new TextEncoder().encode(emulationText).length>240||emulationSupport===false||emulationEnabled===false}><Radio/> {emulationBusy?"Activeren…":"Start testkaart-emulatie"}</Button>}
    </div>
    <div className={styles.notice}><ShieldCheck size={18}/><span>{emulationActive?"Je eigen testbericht staat klaar. Houd de ontgrendelde telefoon bij een NFC-lezer terwijl NFC Vault open is.":"Alleen het hierboven zelf ingevoerde testbericht wordt aangeboden. De emulatie is read-only en maakt geen kopie van een bestaande kaart."}</span></div>
    {emulationSupport===false&&<div className={styles.notice}><Info size={18}/><span>Dit Android-apparaat meldt geen ondersteuning voor NFC Host Card Emulation (HCE).</span></div>}
    {emulationEnabled===false&&<div className={styles.notice}><Info size={18}/><span>Schakel NFC in via de Android-instellingen en probeer opnieuw.</span></div>}
    <div className={styles.settingsCard}><Setting icon={<Smartphone/>} title="Android HCE" detail="Eigen NDEF-bericht via een standaard Type 4-taginterface" status={emulationActive?"Actief":"Gereed"} muted={!emulationActive}/><Setting icon={<ShieldCheck/>} title="Emulatieprofiel" detail="Alleen-lezen · zelf aangemaakte tekst · geen beveiligde passen" status="Demo"/></div>
   </>:Capacitor.getPlatform()==="ios"?<div className={styles.notice}><Info size={18}/><span>Kaartemulatie is in deze iOS-build niet actief. Apple laat HCE in de EER alleen toe voor geschikte apps met een door Apple toegekende HCE-entitlement. Daarvoor is een organisatie-inschrijving en goedkeuring vereist. Ondertekend installeren alleen voegt die entitlement niet toe. NFC lezen en NDEF schrijven blijven aparte functies.</span></div>:<div className={styles.notice}><Info size={18}/><span>Kaartemulatie vereist de native Android-app en een Android-telefoon met NFC HCE-ondersteuning.</span></div>}
  </section>}
  {tab==="history"&&<section className={styles.page}><div className={styles.eyebrow}>LOCAL ARCHIVE / 03</div><h1>Scan-<em>geschiedenis.</em></h1><p className={styles.lead}>Je gegevens blijven lokaal op dit apparaat.</p><div className={styles.searchBox}><Search size={17}/><Input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Zoek op naam, UID of inhoud…"/></div>{filtered.length?<div className={styles.historyList}>{filtered.map(item=><div key={item.id} className={styles.historyItem}><TagCard item={item} onCopy={copy}/><button className={styles.deleteButton} onClick={()=>remove(item.id)} aria-label="Verwijder opgeslagen tag"><Trash2 size={16}/></button></div>)}</div>:<div className={styles.empty}><History size={28}/><strong>Nog geen scans</strong><span>Scan een NFC-tag om hem hier terug te vinden.</span></div>}</section>}
  {tab==="settings"&&<section className={styles.page}><div className={styles.eyebrow}>DEVICE & CAPABILITIES / 04</div><h1>App-<em>status.</em></h1><p className={styles.lead}>Informatie over NFC Vault en de mogelijkheden van je apparaat.</p><div className={styles.settingsCard}>
   <Setting icon={<Smartphone/>} title="Native NFC-plugin" detail={supported?"Hardware gevonden":"Niet beschikbaar in browser-preview"} status={supported?"Beschikbaar":"Onbekend"}/>
   <Setting icon={<FileText/>} title="NDEF lezen & schrijven" detail="NFC Forum Type 1–4 en MIFARE Ultralight/NTAG waar ondersteund" status="Ondersteund"/>
   <Setting icon={<Radio/>} title="Technologieherkenning" detail="NFC-A/B/F/V, ISO-DEP en zichtbare Android-tagtechnologieën" status="Detectie"/>
   <Setting icon={<Archive/>} title="Lokale opslag" detail="Geschiedenis op dit apparaat" status="Lokaal"/>
   <Setting icon={<ShieldCheck/>} title="Beveiligde school- en toegangspassen" detail="Niet te vervangen door alleen een UID of een NDEF-kopie" status="Aanbieder nodig" muted/>
   <Setting icon={<Radio/>} title="HCE / kaartemulatie" detail="Android: eigen read-only NDEF-testkaart. iOS: Apple HCE-entitlement vereist." status="Platformafhankelijk" muted/>
  </div><div className={styles.notice}><CircleHelp size={18}/><span>Een ISO-DEP-detectie bewijst niet dat een kaart DESFire is. NFC Vault leest en schrijft NDEF-tags en herkent beschikbare tagtechnologieën. Het kopieert of emuleert geen beveiligde passen. Voor een digitale schoolpas moet de school of pasaanbieder een officiële mobiele pas aanbieden.</span></div><Button variant="outline" className={styles.fullButton} onClick={()=>void checkNfc()}><Activity/> NFC-status vernieuwen</Button></section>}
  <nav className={styles.nav}>{[{id:"home",label:"Home",icon:Home},{id:"write",label:"Schrijven",icon:PenLine},{id:"history",label:"Geschiedenis",icon:History},{id:"emulation",label:"Emulatie",icon:Radio},{id:"settings",label:"Instellingen",icon:Settings}].map(x=><button key={x.id} onClick={()=>{setTab(x.id);setError("")}} className={tab===x.id?styles.navActive:""}><x.icon size={19}/><span>{x.label}</span></button>)}</nav>
  <footer className={styles.footer}><span>NFC VAULT</span><span>MADE FOR YOUR OWN TAGS · V2.1</span></footer>
 </main>
}
function Action({icon,title,detail,onClick}:{icon:React.ReactNode;title:string;detail:string;onClick:()=>void}){return <button onClick={onClick} className={styles.actionCard}><span className={styles.actionIcon}>{icon}</span><strong>{title}</strong><small>{detail}</small><ChevronRight size={17}/></button>}
function Setting({icon,title,detail,status,muted=false}:{icon:React.ReactNode;title:string;detail:string;status:string;muted?:boolean}){return <div className={styles.settingRow}><span className={styles.settingIcon}>{icon}</span><div><strong>{title}</strong><small>{detail}</small></div><span className={muted?styles.pillMuted:styles.pill}>{status}</span></div>}
function TagCard({item,onCopy}:{item:SavedTag;onCopy:(v:string)=>void}){const techs=item.techs||[];return <article className={styles.tagCard}><div className={styles.tagTop}><span className={styles.tagSymbol}><Tag size={17}/></span><div className={styles.tagTitle}><strong>{item.label}</strong><small>{item.type} · {item.records} record(s)</small></div><span className={styles.tagOk}><Check size={13}/> GELEZEN</span></div><div className={styles.uid}><span>TAG UID</span><code>{item.uid}</code></div><div className={styles.protocolInfo}><strong>{protocolSummary(item)}</strong><small>{item.writable==null?"Schrijfstatus onbekend":item.writable?"Beschrijfbaar volgens tag":"Alleen-lezen volgens tag"}{item.maxSize?" · "+item.maxSize+" bytes":""}</small>{techs.length>0&&<div className={styles.techChips}>{techs.map(t=><span key={t}>{techLabel(t)}</span>)}</div>}</div><div className={styles.tagContent}>{item.text}</div><div className={styles.tagBottom}><small>{new Date(item.date).toLocaleString("nl-NL",{dateStyle:"medium",timeStyle:"short"})}</small><button onClick={()=>onCopy(item.text)}><Copy size={14}/> Kopieer inhoud</button></div></article>}
