'use client';
import {useCallback,useEffect,useState} from 'react';
import styles from './admin-finance.module.css';

type FinanceData={summary:any;expenses:any[];categories:any[];gatewayFees:any[];taxEntries:any[]};
const empty={description:'',category_id:'',category_name:'Other',expense_date:new Date().toISOString().slice(0,10),vendor:'',amount:'',tax_amount:'0',payment_method:'',reference_number:'',notes:''};
export function AdminFinance({token}:{token:string}){
 const [data,setData]=useState<FinanceData>({summary:{},expenses:[],categories:[],gatewayFees:[],taxEntries:[]});
 const [form,setForm]=useState<any>(empty),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const money=(v:any)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(v)||0);
 const load=useCallback(async()=>{if(!token)return;setError('');const r=await fetch('/api/admin/finance',{headers:{Authorization:'Bearer '+token},cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Finance data unavailable');setData(d);},[token]);
 useEffect(()=>{load().catch((e:any)=>setError(e.message));},[load]);
 async function save(e:any){e.preventDefault();setBusy(true);setError('');setMessage('');try{
  const category=data.categories.find(c=>c.id===form.category_id);
  const body={...form,category_name:category?.name||form.category_name,amount:Number(form.amount),tax_amount:Number(form.tax_amount||0)};
  const r=await fetch('/api/admin/finance',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});
  const d=await r.json();if(!r.ok)throw Error(d.error||'Expense save failed');
  setForm(empty);await load();setMessage('Expense recorded successfully.');
 }catch(e:any){setError(e.message)}finally{setBusy(false)}}
 async function voidExpense(id:string){if(!confirm('Mark this expense as void? It will remain in the audit history.'))return;try{
  const r=await fetch('/api/admin/finance',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id,status:'void'})});
  const d=await r.json();if(!r.ok)throw Error(d.error);await load();
 }catch(e:any){setError(e.message)}}
 const s=data.summary||{};
 const cards=[['Paid revenue',money(s.revenue)],['Cost of goods sold',s.cogs===null?'Incomplete':money(s.cogs)],['Gross profit',s.grossProfit===null?'Incomplete':money(s.grossProfit)],['Operating expenses',money(s.expenses)],['Gateway fees',money(s.gatewayFees)],['Net operating result',s.netResult===null?'Incomplete':money(s.netResult)]];
 return <section className={styles.root}>
  <header className={styles.header}><div><span className={styles.kicker}>AURIX / FINANCE</span><h3>Accounting & Finance</h3><p>Track recorded revenue, product costs, expenses and reconciliation inputs.</p></div><button type="button" onClick={()=>load().catch((e:any)=>setError(e.message))}>↻ Refresh</button></header>
  {error&&<p className={styles.error} role="alert">{error}</p>}{message&&<p className={styles.success} role="status">{message}</p>}
  <div className={styles.grid}>{cards.map(([label,value])=><article className={styles.metric} key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
  {!s.profitComplete&&<aside className={styles.warning}><b>Profit figures are incomplete.</b> {s.itemsWithoutCost||0} order item(s) have no verified checkout-time cost snapshot. Historical costs are not guessed. Update product cost prices for future orders; older records remain unknown unless you have reliable source records.</aside>}
  <div className={styles.columns}>
   <section className={styles.panel}><h4>Record an expense</h4><form onSubmit={save} className={styles.form}>
    <label>Description<input required maxLength={240} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
    <label>Category<select value={form.category_id} onChange={e=>{const c=data.categories.find(x=>x.id===e.target.value);setForm({...form,category_id:e.target.value,category_name:c?.name||'Other'})}}><option value="">Other</option>{data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label>Date<input type="date" required value={form.expense_date} onChange={e=>setForm({...form,expense_date:e.target.value})}/></label>
    <label>Amount (₹)<input type="number" min="0.01" step="0.01" required value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label>
    <label>Tax included (₹)<input type="number" min="0" step="0.01" value={form.tax_amount} onChange={e=>setForm({...form,tax_amount:e.target.value})}/></label>
    <label>Vendor<input value={form.vendor} onChange={e=>setForm({...form,vendor:e.target.value})}/></label>
    <label>Payment method<input value={form.payment_method} onChange={e=>setForm({...form,payment_method:e.target.value})}/></label>
    <label>Reference<input value={form.reference_number} onChange={e=>setForm({...form,reference_number:e.target.value})}/></label>
    <label className={styles.wide}>Notes<textarea rows={2} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label>
    <button className={styles.submit} disabled={busy}>{busy?'Saving…':'＋ Save expense'}</button>
   </form></section>
   <section className={styles.panel}><h4>Accounting data status</h4><div className={styles.statrow}><span>Paid orders included</span><b>{s.paidOrders||0}</b></div><div className={styles.statrow}><span>Items with cost snapshot</span><b>{s.itemsWithCost||0}</b></div><div className={styles.statrow}><span>Items missing cost</span><b>{s.itemsWithoutCost||0}</b></div><div className={styles.statrow}><span>Gateway fee records</span><b>{data.gatewayFees.length}</b></div><div className={styles.statrow}><span>Tax ledger entries</span><b>{data.taxEntries.length}</b></div><p className={styles.note}>Gateway fees and tax entries are shown only from records entered or imported. GST is not estimated from order totals. Confirm tax treatment with a qualified tax professional.</p></section>
  </div>
  <section className={styles.panel}><h4>Expense register</h4><div className={styles.tablewrap}><table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Vendor</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>{data.expenses.map(e=><tr key={e.id}><td>{e.expense_date}</td><td>{e.description}</td><td>{e.category_name}</td><td>{e.vendor||'—'}</td><td>{money(e.amount)}</td><td>{e.status}</td><td>{e.status==='recorded'?<button type="button" onClick={()=>voidExpense(e.id)}>Void</button>:'—'}</td></tr>)}</tbody></table>{!data.expenses.length&&<p className={styles.empty}>No expenses recorded for this period.</p>}</div></section>
 </section>;
}
