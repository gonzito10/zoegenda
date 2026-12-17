import { useState } from "react";
import { ICON_OPTIONS } from "../expenses/helpers";
import { inp, lbl } from "./styles";

// Formulario para crear una categoría de agenda: nombre + emoji.
export default function NewCategoryForm({ categories, onCreate }) {
  const [label, setLabel] = useState("");
  const [icon, setIcon] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function create() {
    const name = label.trim();
    if (!name) { setError("Ponele un nombre a la categoría."); return; }
    if (!icon) { setError("Elegí un emoji."); return; }
    if (categories.some(c => c.label.toLowerCase() === name.toLowerCase())) { setError("Ya hay una categoría con ese nombre."); return; }
    setSaving(true); setError("");
    try { await onCreate(name, icon); }
    catch (e) { setError("No se pudo guardar. Probá de nuevo."); setSaving(false); }
  }

  return (
    <div style={{background:"var(--bg)",border:"1px solid var(--border2)",borderRadius:10,padding:12,marginTop:8,display:"flex",flexDirection:"column",gap:12}}>
      <input value={label} onChange={e=>setLabel(e.target.value)} onKeyDown={e=>e.key==="Enter"&&create()} placeholder="Nombre de la categoría" maxLength={30} style={inp}/>
      <div>
        <label style={lbl}>Elegí un emoji</label>
        <div style={{display:"flex",flexDirection:"column",gap:8,maxHeight:180,overflowY:"auto"}}>
          {ICON_OPTIONS.map(g=>(
            <div key={g.group}>
              <div style={{fontSize:12,color:"var(--g4)",fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:5}}>{g.group}</div>
              <div style={{display:"flex",flexWrap:"wrap",gap:4}}>
                {[...new Set(g.icons)].map(i=>(
                  <button type="button" key={i} onClick={()=>setIcon(i)} aria-pressed={icon===i}
                    style={{width:34,height:34,padding:0,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:10,fontSize:18,cursor:"pointer",background:icon===i?"#FF6B6B22":"var(--card2)",border:`1.5px solid ${icon===i?"#FF6B6B":"transparent"}`}}>
                    {i}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      {(icon||label)&&<div style={{fontSize:13,color:"var(--text)"}}>{icon} {label}</div>}
      {error&&<div role="alert" style={{fontSize:13,color:"var(--danger)"}}>{error}</div>}
      <button type="button" onClick={create} disabled={saving} style={{background:"#FF6B6B",color:"#1A0B0B",border:"none",borderRadius:10,padding:9,fontSize:13,fontWeight:700,opacity:saving?0.6:1}}>
        {saving?"Guardando...":"Agregar categoría"}
      </button>
    </div>
  );
}
