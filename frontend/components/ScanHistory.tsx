"use client";
import type { ScanHistoryEntry } from "@/lib/types";
import DashboardIcon, {type IconName} from "./DashboardIcon";
interface Props { entries: ScanHistoryEntry[]; onView: (entry: ScanHistoryEntry)=>void; onClear: ()=>void }
export default function ScanHistory({entries,onView,onClear}: Props) {
 const columns: {label:string;icon?:IconName}[]=[{label:"#"},{label:"Website URL",icon:"link"},{label:"Result",icon:"shield"},{label:"Model",icon:"chip"},{label:"Date & Time",icon:"calendar"}];
 return <section className="scan-history new-history refresh-history"><div className="refresh-heading"><span className="refresh-icon"><DashboardIcon name="clock"/></span><div><h2>Scan History</h2><p>Previously scanned URLs and results</p></div>{entries.length>0 && <button type="button" className="history-clear-button" onClick={onClear}><DashboardIcon name="trash"/>Clear History</button>}</div>
 {entries.length===0 ? <div className="history-empty"><strong>No scans yet</strong><span>Completed scans will appear here.</span></div> : <div className="history-table-wrap"><table className="history-table"><thead><tr>{columns.map(c=><th key={c.label} scope="col"><span>{c.icon && <DashboardIcon name={c.icon}/>} {c.label}</span></th>)}</tr></thead><tbody>{entries.map((entry,i)=><tr key={entry.id}><td>{i+1}</td><td><button type="button" className="history-url-button" title={`View saved scan: ${entry.result.url}`} onClick={()=>onView(entry)}><DashboardIcon name="link"/><span>{entry.result.url}</span></button></td><td><span className={`history-pill ${entry.result.is_phishing?"risk":"positive"}`}><DashboardIcon name={entry.result.is_phishing?"alert":"check"}/>{entry.result.is_phishing?"Phishing":"Legitimate"}</span></td><td><span className="history-model-badge">{entry.result.model_display_name}</span></td><td><span className="history-date"><DashboardIcon name="calendar"/>{new Date(entry.scannedAt).toLocaleString()}</span></td></tr>)}</tbody></table></div>}
 </section>;
}
