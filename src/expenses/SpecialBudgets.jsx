import Icon from "../app/Icon";
import { useState } from "react";
import { supabase } from "../supabase";
import { inp, lbl, fmtMoney, fmtDay, parseAmount, loadExpenses, loadSpecialBudgets } from "./helpers";

const ICONS = ["🏖️","✈️","🚗","🏕️","🎄","🎁","🎉","🏠","🛠️","🎓","👶","💍","🐶","💰"];
const EMPTY = { id:null, name:"", icon:"🏖️", amount:"", caps:{} };

export default function SpecialBudgets({ ctx }) {
  const { allCats, budgetColor, expenses, getCat, groupId, setEditExp, setExpenses, setShowModal, setSpecials, specials } = ctx;
  const [form, setForm] = useState(null); // null = formulario cerrado
  const [showCaps, setShowCaps] = useState(false);
  const [openId, setOpenId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showDone, setShowDone] = useState(false);

  const reload = async () => setSpecials(await loadSpecialBudgets(groupId));
  const openForm = b => {
    setForm(b ? { id:b.id, name:b.name, icon:b.icon, amount:String(b.amount), caps:{...b.category_limits} } : { ...EMPTY, caps:{} });
    setShowCaps(!!b && Object.keys(b.category_limits||{}).length > 0);
  };

  async function save(){
    const amount = parseAmount(form.amount);
    if(!form.name.trim() || !(amount>0)){ alert("Poné un nombre y un monto total."); return; }
    const category_limits = {};
    Object.entries(form.caps).forEach(([cat, v]) => { const n = parseAmount(v); if(n>0) category_limits[cat] = n; });
    const row = { group_id: groupId, name: form.name.trim(), icon: form.icon, amount, category_limits };
    setSaving(true);
    const { error } = form.id
      ? await supabase.from("special_budgets").update(row).eq("id", form.id)
      : await supabase.from("special_budgets").insert(row);
    setSaving(false);
    if(error){ alert("No se pudo guardar. Probá de nuevo."); return; }
    await reload(); setForm(null);
  }
  async function setArchived(b, archived){
    await supabase.from("special_budgets").update({ archived }).eq("id", b.id);
    await reload();
  }
  async function remove(b){
    if(!window.confirm(`¿Eliminar "${b.name}"? Los gastos no se borran: vuelven a contar en el presupuesto mensual.`)) return;
    await supabase.from("special_budgets").delete().eq("id", b.id);
    await reload(); setExpenses(await loadExpenses(groupId));
  }

  const bar = (pct, h=10) => (
    <div style={{height:h,borderRadius:6,background:"var(--border)",overflow:"hidden"}}>
      <div style={{width:`${Math.min(100,pct)}%`,height:"100%",background:budgetColor(pct),borderRadius:6}}/>
    </div>
  );
  const iconBtn = {background:"transparent",border:"none",color:"var(--g6)",cursor:"pointer",padding:8,display:"flex"};
  const linkBtn = {background:"transparent",border:"none",color:"var(--coral)",cursor:"pointer",fontSize:13,fontWeight:600,padding:"8px 0"};

  function card(b){
    const items = expenses.filter(e => e.special_budget_id === b.id).sort((x,y)=>y.date.localeCompare(x.date));
    const spent = items.reduce((s,e)=>s+e.amount,0);
    const pct = spent / b.amount * 100;
    const caps = b.category_limits || {};
    const byCat = {};
    Object.keys(caps).forEach(c => { byCat[c] = 0; });
    items.forEach(e => { byCat[e.category] = (byCat[e.category]||0) + e.amount; });
    const isOpen = openId === b.id;
    return (
      <div key={b.id} style={{background:"var(--card)",border:"1px solid var(--border)",borderRadius:16,padding:"12px 14px",marginBottom:10,opacity:b.archived?0.75:1}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <span style={{fontSize:20}}>{b.icon}</span>
          <span style={{flex:1,minWidth:0,fontFamily:"Fraunces,serif",fontSize:16,fontWeight:600,color:"var(--title)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{b.name}</span>
          <button onClick={()=>openForm(b)} style={iconBtn} aria-label="Editar presupuesto"><Icon name="edit" size={17}/></button>
          <button onClick={()=>remove(b)} style={iconBtn} aria-label="Eliminar presupuesto"><Icon name="trash" size={17}/></button>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",gap:8,margin:"4px 0 8px"}}>
          <span style={{fontSize:20,fontWeight:700,fontFamily:"Fraunces,serif"}}>{spent<=b.amount?`Quedan ${fmtMoney(b.amount-spent)}`:`Excedido ${fmtMoney(spent-b.amount)}`}</span>
          <span style={{fontSize:13,fontWeight:700,color:budgetColor(pct),whiteSpace:"nowrap"}}>{pct>=100?"Superado":pct>=80?"Cerca del límite":"Va bien"} · {Math.round(pct)}%</span>
        </div>
        {bar(pct)}
        <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"var(--g5)",marginTop:6}}>
          <span>Gastado {fmtMoney(spent)}</span><span>Total {fmtMoney(b.amount)}</span>
        </div>
        {Object.keys(caps).length > 0 && (()=>{ const assigned = Object.values(caps).reduce((t,v)=>t+Number(v),0), left = b.amount - assigned;
          return <div style={{fontSize:12,color:left<0?"var(--danger)":"var(--g5)",marginTop:4}}>Asignado a categorías {fmtMoney(assigned)} · {left<0?`pasado del total por ${fmtMoney(-left)}`:`sin asignar ${fmtMoney(left)}`}</div>; })()}
        {Object.keys(byCat).length > 0 && (
          <div style={{marginTop:10,paddingTop:8,borderTop:"1px solid var(--border)"}}>
            {Object.entries(byCat).sort((x,y)=>y[1]-x[1]).map(([id, total]) => {
              const c = getCat(id), cap = caps[id];
              return (
                <div key={id} style={{marginBottom:8}}>
                  <div style={{display:"flex",justifyContent:"space-between",gap:8,fontSize:13,marginBottom:cap?4:0}}>
                    <span>{c.icon} {c.label}</span>
                    <span style={{color:cap?budgetColor(total/cap*100):"var(--g8)",fontWeight:600,textAlign:"right"}}>{fmtMoney(total)}{cap?` de ${fmtMoney(cap)}`:""}{cap && total>cap?" · superado":""}</span>
                  </div>
                  {cap && bar(total/cap*100, 6)}
                </div>
              );
            })}
          </div>
        )}
        <div style={{display:"flex",justifyContent:"space-between",flexWrap:"wrap",gap:8,marginTop:4}}>
          {!b.archived && <button style={linkBtn} onClick={()=>{ setEditExp({ special_budget_id:b.id }); setShowModal(true); }}>+ Cargar gasto</button>}
          {items.length>0 && <button style={linkBtn} onClick={()=>setOpenId(isOpen?null:b.id)}>{isOpen?"Ocultar gastos ▴":`Ver gastos (${items.length}) ▾`}</button>}
          <button style={{...linkBtn,color:"var(--g6)"}} onClick={()=>setArchived(b, !b.archived)}>{b.archived?"Reabrir":"Dar por terminado"}</button>
        </div>
        {isOpen && items.map(e => (
          <div key={e.id} onClick={()=>{ setEditExp(e); setShowModal(true); }} style={{display:"flex",justifyContent:"space-between",gap:8,padding:"8px 0",borderTop:"1px solid var(--border)",cursor:"pointer",fontSize:13}}>
            <span style={{minWidth:0}}>{getCat(e.category).icon} {e.description}<span style={{color:"var(--g5)",fontSize:12}}> · {fmtDay(e.date)}{e.installments>1?` · cuota ${e.installment_number}/${e.installments}`:""}</span></span>
            <strong>{fmtMoney(e.amount)}</strong>
          </div>
        ))}
      </div>
    );
  }

  const active = specials.filter(b=>!b.archived), done = specials.filter(b=>b.archived);
  const capsTotal = form ? Object.values(form.caps).reduce((s,v)=>s+(parseAmount(v)||0),0) : 0;

  return (
    <div>
      <div style={{fontSize:12,color:"var(--g5)",lineHeight:1.5,marginBottom:10}}>
        Para vacaciones, una obra, las fiestas… Sus gastos entran en el balance como siempre, pero no cuentan en el presupuesto mensual.
      </div>
      {specials.length===0 && !form && <div style={{textAlign:"center",color:"var(--g4)",padding:"24px 10px",fontSize:13}}>Todavía no hay presupuestos especiales.</div>}
      {active.map(card)}

      {!form && <button onClick={()=>openForm(null)} style={{width:"100%",minHeight:44,background:"var(--card)",border:"1px dashed var(--border2)",borderRadius:10,color:"var(--coral)",fontSize:14,fontWeight:700,cursor:"pointer"}}>+ Nuevo presupuesto especial</button>}
      {form && (
        <div style={{background:"var(--card)",border:"1px dashed var(--border2)",borderRadius:10,padding:12,display:"flex",flexDirection:"column",gap:10}}>
          <div><label style={lbl}>Nombre</label><input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Ej: Vacaciones de verano" style={inp}/></div>
          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
            {ICONS.map(i=><div key={i} onClick={()=>setForm(f=>({...f,icon:i}))} style={{width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:10,fontSize:18,cursor:"pointer",background:form.icon===i?"#FF6B6B22":"var(--card2)",border:`1.5px solid ${form.icon===i?"#FF6B6B":"transparent"}`}}>{i}</div>)}
          </div>
          <div><label style={lbl}>Monto total</label><input value={form.amount} onChange={e=>setForm(f=>({...f,amount:e.target.value}))} inputMode="decimal" placeholder="$0" style={inp}/></div>
          <button style={{...linkBtn,textAlign:"left"}} onClick={()=>setShowCaps(v=>!v)}>{showCaps?"Ocultar topes por categoría ▴":"+ Topes por categoría (opcional) ▾"}</button>
          {showCaps && allCats.map(c=>(
            <div key={c.id} style={{display:"flex",alignItems:"center",gap:8}}>
              <span style={{flex:1,fontSize:13,minWidth:0}}>{c.icon} {c.label}</span>
              <input value={form.caps[c.id]??""} onChange={e=>setForm(f=>({...f,caps:{...f.caps,[c.id]:e.target.value}}))} inputMode="decimal" placeholder="Sin tope" style={{...inp,width:140}}/>
            </div>
          ))}
          {showCaps && parseAmount(form.amount) > 0 && (()=>{ const total = parseAmount(form.amount), left = total - capsTotal, over = left < 0;
            return <div style={{background:"var(--bg)",border:`1px solid ${over?"var(--danger)":"var(--border2)"}`,borderRadius:10,padding:"8px 12px",fontSize:13,lineHeight:1.6}}>
              <div style={{display:"flex",justifyContent:"space-between"}}><span style={{color:"var(--g5)"}}>Asignado a categorías</span><strong>{fmtMoney(capsTotal)}</strong></div>
              <div style={{display:"flex",justifyContent:"space-between"}}><span style={{color:"var(--g5)"}}>{over?"Te pasaste del total por":"Sin asignar"}</span><strong style={{color:over?"var(--danger)":"var(--text)"}}>{fmtMoney(Math.abs(left))}</strong></div>
              <div style={{height:6,borderRadius:4,background:"var(--border)",overflow:"hidden",marginTop:6}}><div style={{width:`${Math.min(100,capsTotal/total*100)}%`,height:"100%",background:over?"var(--danger)":"var(--ok)"}}/></div>
              {!over && capsTotal>0 && <div style={{fontSize:12,color:"var(--g5)",marginTop:4}}>Lo que queda sin asignar se puede gastar en cualquier categoría.</div>}
            </div>; })()}
          <button onClick={save} disabled={saving} style={{background:"#FF6B6B",color:"#1A0B0B",border:"none",borderRadius:10,padding:11,fontSize:14,fontWeight:700,cursor:"pointer",opacity:saving?.6:1}}>{saving?"Guardando…":form.id?"Guardar cambios":"Crear presupuesto"}</button>
          <button onClick={()=>setForm(null)} style={{background:"transparent",border:"none",color:"var(--g6)",fontSize:13,cursor:"pointer",padding:6}}>Cancelar</button>
        </div>
      )}

      {done.length>0 && <>
        <button style={{...linkBtn,color:"var(--g6)",marginTop:12}} onClick={()=>setShowDone(v=>!v)}>Terminados ({done.length}) {showDone?"▴":"▾"}</button>
        {showDone && done.map(card)}
      </>}
    </div>
  );
}
