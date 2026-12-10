'use client';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type Address = {
  id: string; recipient_name: string; phone: string; line1: string; line2: string | null;
  city: string; state: string; postal_code: string; country: string; is_default: boolean;
};
type AddressForm = Omit<Address, 'id'>;
const callingCodes = [['+91','India (+91)'],['+1','United States / Canada (+1)'],['+44','United Kingdom (+44)'],['+61','Australia (+61)'],['+971','UAE (+971)'],['+65','Singapore (+65)'],['+81','Japan (+81)'],['+49','Germany (+49)'],['+33','France (+33)'],['+27','South Africa (+27)']];
const emptyForm: AddressForm = {
  recipient_name: '', phone: '', line1: '', line2: '', city: '', state: '',
  postal_code: '', country: 'India', is_default: false,
};

export function CustomerAddressBook() {
  const [token, setToken] = useState('');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [form, setForm] = useState<AddressForm>(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [phoneCode,setPhoneCode]=useState('+91');
  const [phoneLocal,setPhoneLocal]=useState('');
  const [gpsMode,setGpsMode]=useState<'exact'|'area'>('area');
  const [gpsBusy,setGpsBusy]=useState(false);

  const load = useCallback(async (accessToken: string) => {
    const response = await fetch('/api/account/addresses', {
      headers: { Authorization: 'Bearer ' + accessToken }, cache: 'no-store',
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Unable to load saved addresses.');
    setAddresses(payload.addresses || []);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { data } = await supabase?.auth.getSession() || { data: { session: null } };
        if (!data.session) { window.location.replace('/login?next=%2Faccount%2Faddresses'); return; }
        if (!active) return;
        setToken(data.session.access_token);
        await load(data.session.access_token);
      } catch (error: any) {
        if (active) setNotice(error.message || 'Unable to load saved addresses.');
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [load]);

  function startAdd() {
    setEditingId('');
    setForm({ ...emptyForm, recipient_name: '', phone: '', is_default: addresses.length === 0 });
    setPhoneCode('+91');setPhoneLocal('');
    setFormOpen(true); setNotice('');
  }

  function startEdit(address: Address) {
    const { id, ...values } = address;
    setEditingId(id); setForm({ ...values });
    const match=String(address.phone||'').match(/^(\+\d{1,4})\s*(.*)$/);
    setPhoneCode(match?.[1]||'+91');setPhoneLocal(match?.[2]||String(address.phone||''));
    setFormOpen(true); setNotice('');
  }

  async function useDeviceLocation(){
    if(!navigator.geolocation){setNotice('Device location is not supported in this browser.');return;}
    setGpsBusy(true);setNotice('Requesting your permission to use device location…');
    navigator.geolocation.getCurrentPosition(async position=>{
      try{
        const zoom=gpsMode==='exact'?18:14;
        const response=await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=${zoom}&lat=${position.coords.latitude}&lon=${position.coords.longitude}`,{headers:{Accept:'application/json'}});
        if(!response.ok)throw new Error('Could not look up this location. Please enter the address manually.');
        const data=await response.json();const a=data.address||{};
        const line1=[a.house_number,a.road||a.pedestrian||a.residential].filter(Boolean).join(' ').trim();
        const area=a.neighbourhood||a.suburb||a.quarter||a.village||a.hamlet||a.town_district||'';
        const city=a.city||a.town||a.municipality||a.county||'';
        setForm(old=>({...old,line1:line1||old.line1,line2:area||old.line2,city:city||old.city,state:a.state||old.state,postal_code:String(a.postcode||old.postal_code).replace(/\D/g,'').slice(0,6),country:a.country||old.country}));
        setNotice(gpsMode==='exact'?'Exact address suggestion filled in. Please review it before saving.':'Area-level location suggestion filled in. Please review it before saving.');
      }catch(error:any){setNotice(error.message||'Unable to read this location.');}
      finally{setGpsBusy(false);}
    },error=>{setGpsBusy(false);setNotice(error.code===1?'Location permission was denied. You can enter your address manually.':'Could not detect your location. Please try again.');},{enableHighAccuracy:gpsMode==='exact',timeout:15000,maximumAge:gpsMode==='exact'?0:300000});
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/account/addresses', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ ...form, phone: `${phoneCode} ${phoneLocal.replace(/[^0-9]/g,'')}`.trim(), id: editingId || undefined }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to save address.');
      await load(token);
      setFormOpen(false); setEditingId('');
      setNotice(editingId ? 'Address updated successfully.' : 'New address saved successfully.');
    } catch (error: any) { setNotice(error.message || 'Unable to save address.'); }
    finally { setBusy(false); }
  }

  async function remove(address: Address) {
    if (!window.confirm('Delete this saved address?')) return;
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/account/addresses', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ id: address.id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to delete address.');
      await load(token);
      setNotice('Address deleted. Your default address has been maintained.');
    } catch (error: any) { setNotice(error.message || 'Unable to delete address.'); }
    finally { setBusy(false); }
  }

  async function makeDefault(address: Address) {
    setBusy(true); setNotice('');
    try {
      const response = await fetch('/api/account/addresses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ ...address, is_default: true }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to update default address.');
      await load(token);
      setNotice('Default delivery address updated.');
    } catch (error: any) { setNotice(error.message || 'Unable to update default address.'); }
    finally { setBusy(false); }
  }

  return <section className="content-panel glass customer-address-book">
    <div className="aurix-account-back"><Link href="/account">← My account</Link></div>
    <div className="address-book-heading">
      <div><span className="eyebrow">✦ DELIVERY DETAILS</span><h2>Saved addresses</h2><p>Manage multiple delivery addresses for faster checkout.</p></div>
      {!formOpen && <button type="button" className="btn gold" onClick={startAdd}>＋ Add address</button>}
    </div>

    {formOpen && <form className="address-book-form" onSubmit={submit}>
      <div className="address-form-title"><b>{editingId ? 'Edit address' : 'Add a new address'}</b><button type="button" className="address-cancel" onClick={() => setFormOpen(false)}>Cancel</button></div>
      <div className="address-gps-tools">
        <div><b>Use your device location</b><small>Choose how precisely AURIX should suggest this delivery address.</small></div>
        <select aria-label="Location suggestion precision" value={gpsMode} onChange={e=>setGpsMode(e.target.value as 'exact'|'area')}><option value="area">Area / locality (recommended)</option><option value="exact">Exact address (GPS)</option></select>
        <button type="button" className="btn" onClick={useDeviceLocation} disabled={gpsBusy}>{gpsBusy?'Detecting…':'⌖ Detect my location'}</button>
      </div>
      <div className="form-grid">
        <label>Recipient name *<input required minLength={2} maxLength={100} value={form.recipient_name} onChange={e => setForm({ ...form, recipient_name: e.target.value })} /></label>
        <label>Phone number *<div className="address-phone-row"><select aria-label="Phone country calling code" value={phoneCode} onChange={e=>setPhoneCode(e.target.value)}>{callingCodes.map(([code,label])=><option key={code} value={code}>{label}</option>)}</select><input required inputMode="tel" minLength={6} maxLength={16} value={phoneLocal} onChange={e=>setPhoneLocal(e.target.value.replace(/[^0-9]/g,"").slice(0,15))} placeholder="9876543210" /></div></label>
        <label className="wide">Address line 1 *<input required maxLength={180} value={form.line1} onChange={e => setForm({ ...form, line1: e.target.value })} placeholder="House number, street, building" /></label>
        <label className="wide">Landmark / area<input maxLength={180} value={form.line2 || ''} onChange={e => setForm({ ...form, line2: e.target.value })} placeholder="Area, locality, landmark (optional)" /></label>
        <label>City *<input required maxLength={80} value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} /></label>
        <label>State *<input required maxLength={80} value={form.state} onChange={e => setForm({ ...form, state: e.target.value })} /></label>
        <label>PIN code *<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={form.postal_code} onChange={e => setForm({ ...form, postal_code: e.target.value.replace(/\D/g, '').slice(0, 6) })} /></label>
        <label>Country *<input required maxLength={80} value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} /></label>
        <label className="address-default-toggle"><input type="checkbox" checked={form.is_default} onChange={e => setForm({ ...form, is_default: e.target.checked })} /> Set as default delivery address</label>
      </div>
      <button className="btn gold" disabled={busy || !token}>{busy ? 'Saving…' : editingId ? 'Update address →' : 'Save address →'}</button>
    </form>}

    {loading ? <p className="muted-note">Loading saved addresses…</p> :
      addresses.length === 0 && !formOpen ? <div className="address-book-empty"><span>⌖</span><b>No saved addresses yet</b><p>Add a delivery address to make checkout quicker.</p><button className="btn gold" type="button" onClick={startAdd}>Add your first address →</button></div> :
      <div className="address-book-grid">{addresses.map(address => <article className="address-book-card glass" key={address.id}>
        <div className="address-card-top"><b>{address.recipient_name}</b>{address.is_default && <span className="address-default-badge">Default</span>}</div>
        <p>{address.line1}{address.line2 ? ', ' + address.line2 : ''}<br />{address.city}, {address.state} – {address.postal_code}<br />{address.country}</p>
        <small>☎ {address.phone}</small>
        <div className="address-card-actions">
          <button type="button" onClick={() => startEdit(address)}>Edit</button>
          {!address.is_default && <button type="button" disabled={busy} onClick={() => makeDefault(address)}>Set as default</button>}
          <button type="button" disabled={busy} onClick={() => remove(address)}>Delete</button>
        </div>
      </article>)}</div>}
    {notice && <p className="account-feedback" role="status">{notice}</p>}
  </section>;
}
