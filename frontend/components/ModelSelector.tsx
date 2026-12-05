"use client";
import type { ModelInfo } from "@/lib/types";
import DashboardIcon from "./DashboardIcon";
interface Props { models: ModelInfo[]; selected: string; onChange: (name: string) => void; disabled?: boolean }
export default function ModelSelector({ models, selected, onChange, disabled }: Props) {
 if (!models.length) return null;
 return <label className="field model-field"><span className="field-label">Model</span><div className="refresh-input"><DashboardIcon name="layers"/><select className="select" value={selected} onChange={e=>onChange(e.target.value)} disabled={disabled}>{models.map(m=><option key={m.name} value={m.name}>{m.display_name}</option>)}</select></div></label>;
}
