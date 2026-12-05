"use client";
import type { ModelInfo } from "@/lib/types";
import DashboardIcon, { type IconName } from "./DashboardIcon";
interface Props { model?: ModelInfo; nTrain?: number; nTest?: number }
const pct = (v?: number) => v == null ? "—" : `${(v*100).toFixed(1)}%`;
export default function MetricsBar({model,nTrain,nTest}: Props) {
 if (!model) return null;
 const m=model.metrics;
 const items: {label:string;value:string;icon:IconName}[]=[
 {label:"Accuracy",value:pct(m.test_accuracy),icon:"target"},
 {label:"F1 Score",value:pct(m.test_f1),icon:"chart"},
 {label:"ROC AUC",value:m.test_roc_auc?.toFixed(3) ?? "—",icon:"curve"},
 {label:"Train / Test URLs",value:nTrain != null && nTest != null ? `${nTrain.toLocaleString()} / ${nTest.toLocaleString()}` : "—",icon:"db"}];
 return <section className="metrics-section refresh-metrics"><div className="refresh-heading"><span className="refresh-icon"><DashboardIcon name="chart"/></span><div><h2>Model Performance</h2><p>Performance metrics of the trained models</p></div></div><div className="metrics-bar">{items.map((it,i)=><div className={`metric refresh-metric metric-tone-${i}`} key={it.label}><div className="refresh-metric-label"><DashboardIcon name={it.icon}/><span>{it.label}</span></div><strong>{it.value}</strong></div>)}</div></section>;
}
