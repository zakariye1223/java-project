import { useEffect, useState } from 'react';
import { getBills, getOrders, generateBill } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/Pagination';

const PAGE_SIZE = 5;

export function BillsPage() {
  const { user } = useAuth();
  const [bills, setBills] = useState([]);
  const [completedOrders, setCompletedOrders] = useState([]);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ orderId:'', taxRate:15, discountAmount:0, paymentMethod:'Cash' });
  const [msg, setMsg] = useState({text:'',type:''});

  const load = async () => {
    try {
      const [b,o] = await Promise.all([getBills(),getOrders()]);
      setBills(b.data.data||[]);
      const billedIds = new Set((b.data.data||[]).map(b=>b.orderId));
      setCompletedOrders((o.data.data||[]).filter(o=>o.status==='InProgress'&&!billedIds.has(o.orderId)));
    } catch {}
  };
  useEffect(()=>{load();},[]);

  const totalPages = Math.ceil(bills.length/PAGE_SIZE);
  const paged = bills.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  const flash = (text,type='success')=>{setMsg({text,type});setTimeout(()=>setMsg({text:'',type:''}),3000);};

  const handleSubmit = async(e)=>{
    e.preventDefault();
    try {
      await generateBill({...form,orderId:Number(form.orderId),cashierId:user.userId,taxRate:Number(form.taxRate),discountAmount:Number(form.discountAmount)});
      flash('Bill generated!');
      setShowForm(false); setForm({orderId:'',taxRate:15,discountAmount:0,paymentMethod:'Cash'}); load();
    } catch(err){ flash(err.response?.data?.message||'Error','error'); }
  };

  const totalRevenue = bills.reduce((sum,b)=>sum+(b.totalAmount||0),0);

  return (
    <div style={s.page} className="page-container">
      <div style={s.header} className="animate-fade">
        <div>
          <h2 style={s.title}>🧾 Bills</h2>
          <p style={s.sub}>{bills.length} bills · <strong style={{color:'#059669'}}>${totalRevenue.toFixed(2)}</strong> total revenue</p>
        </div>
        <button style={s.addBtn} onClick={()=>setShowForm(true)}
          onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'}
          onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>+ Generate Bill</button>
      </div>

      {msg.text && <div style={{...s.msg,...(msg.type==='error'?s.msgError:s.msgSuccess)}} className="animate-slide">{msg.type==='error'?'⚠️':'✅'} {msg.text}</div>}

      {showForm && (
        <div style={s.formCard} className="animate-slide card">
          <h3 style={s.formTitle}>🧾 Generate Bill</h3>
          <form onSubmit={handleSubmit}>
            <div style={s.row}>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Order *</label>
                <select style={s.input} value={form.orderId} onChange={e=>setForm({...form,orderId:e.target.value})}>
                  <option value="">Select order</option>
                  {completedOrders.map(o=><option key={o.orderId} value={o.orderId}>Order #{o.orderId} — Table {o.tableId}</option>)}
                </select>
              </div>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Payment Method</label>
                <select style={s.input} value={form.paymentMethod} onChange={e=>setForm({...form,paymentMethod:e.target.value})}>
                  <option>Cash</option><option>Card</option><option>Mobile</option>
                </select>
              </div>
            </div>
            <div style={s.row}>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Tax Rate (%)</label>
                <input style={s.input} type="number" value={form.taxRate} onChange={e=>setForm({...form,taxRate:e.target.value})} />
              </div>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Discount ($)</label>
                <input style={s.input} type="number" value={form.discountAmount} onChange={e=>setForm({...form,discountAmount:e.target.value})} />
              </div>
            </div>
            <div style={s.formBtns}>
              <button type="submit" style={s.saveBtn}>🧾 Generate</button>
              <button type="button" style={s.cancelBtn} onClick={()=>setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div style={s.tableWrap} className="card animate-fade">
        <table style={s.table}>
          <thead><tr style={s.thead}>
            <th style={s.th}>Bill #</th><th style={s.th}>Order #</th><th style={s.th}>Subtotal</th>
            <th style={s.th}>Tax</th><th style={s.th}>Discount</th><th style={s.th}>Total</th>
            <th style={s.th}>Payment</th><th style={s.th}>Status</th>
          </tr></thead>
          <tbody>
            {paged.length===0?<tr><td colSpan={8} style={s.empty}>No bills yet 📭</td></tr>
            :paged.map((b,i)=>(
              <tr key={b.billId} className="animate-fade" style={{animationDelay:`${i*.04}s`}}>
                <td style={s.td}><strong style={{color:'#4f46e5'}}>#{b.billId}</strong></td>
                <td style={s.td}><span style={s.ordBadge}>#{b.orderId}</span></td>
                <td style={s.td}>${Number(b.subTotal||0).toFixed(2)}</td>
                <td style={s.td}><span style={{color:'#d97706'}}>${Number(b.taxAmount||0).toFixed(2)}</span></td>
                <td style={s.td}><span style={{color:'#7c3aed'}}>${Number(b.discountAmount||0).toFixed(2)}</span></td>
                <td style={s.td}><strong style={{color:'#059669',fontSize:15}}>${Number(b.totalAmount||0).toFixed(2)}</strong></td>
                <td style={s.td}>{b.paymentMethod}</td>
                <td style={s.td}><span style={b.isPaid?s.badgeGreen:s.badgeYellow}>{b.isPaid?'✅ Paid':'⏳ Pending'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

// ── USERS PAGE ────────────────────────────────────────────────
import { getUsers, createUser, updateUser, deleteUser } from '../services/api';

const emptyUser = { userId:0, fullName:'', username:'', password:'', email:'', phone:'', roleName:'Waiter', isActive:true };

export function UsersPage() {
  const { user: currentUser } = useAuth();
  const [all, setAll] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(emptyUser);
  const [editing, setEditing] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState({text:'',type:''});

  const load = async()=>{ try { const r=await getUsers(); setAll(r.data.data||[]); } catch {} };
  useEffect(()=>{load();},[]);

  const filtered = all.filter(u=>u.fullName.toLowerCase().includes(search.toLowerCase())||u.username.toLowerCase().includes(search.toLowerCase()));
  const totalPages = Math.ceil(filtered.length/PAGE_SIZE);
  const paged = filtered.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);

  const flash = (text,type='success')=>{setMsg({text,type});setTimeout(()=>setMsg({text:'',type:''}),3000);};

  const validate = ()=>{
    const e={};
    if (!form.fullName.trim()) e.fullName='Full name is required';
    if (!form.username.trim()) e.username='Username is required';
    if (!editing&&!form.password) e.password='Password is required';
    if (!form.email.trim()) e.email='Email is required';
    setErrors(e); return Object.keys(e).length===0;
  };

  const isAdminUser = (u) => u.roleName === 'Admin' || u.roleName === 'admin';

  const handleSubmit = async(e)=>{
    e.preventDefault(); if (!validate()) return;
    // Admin-ka kuma beddeli karo user Admin ah (hadduusan isagu Admin ahayn)
    if (editing && isAdminUser(form) && currentUser?.roleName !== 'Admin') {
      flash('Admin users cannot be modified.', 'error'); return;
    }
    try {
      if (editing) await updateUser(form); else await createUser(form);
      flash(editing?'User updated!':'User created!');
      setShowForm(false); setForm(emptyUser); setEditing(false); load();
    } catch(err){ flash(err.response?.data?.message||'Error','error'); }
  };

  const handleEdit = (u)=>{
    if (isAdminUser(u) && currentUser?.roleName !== 'Admin') {
      flash('⛔ Admin users cannot be edited.', 'error'); return;
    }
    setForm({...u,password:''}); setEditing(true); setShowForm(true);
  };

  const handleDelete = async(id)=>{
    const target = all.find(u => u.userId === id);
    if (target && isAdminUser(target)) {
      flash('⛔ Admin users cannot be deleted.', 'error'); return;
    }
    if (!window.confirm('Delete this user?')) return;
    try { await deleteUser(id); flash('Deleted!'); load(); } catch {}
  };

  const roleColors = { Admin:{bg:'#fee2e2',color:'#991b1b'}, Waiter:{bg:'#dbeafe',color:'#1e40af'}, Cashier:{bg:'#d1fae5',color:'#065f46'}, Kitchen:{bg:'#fef3c7',color:'#92400e'} };

  return (
    <div style={s.page} className="page-container">
      <div style={s.header} className="animate-fade">
        <div>
          <h2 style={s.title}>👤 Users</h2>
          <p style={s.sub}>{all.length} users total</p>
        </div>
        <button style={s.addBtn} onClick={()=>{setForm(emptyUser);setEditing(false);setShowForm(true);}}
          onMouseEnter={e=>e.currentTarget.style.transform='translateY(-2px)'}
          onMouseLeave={e=>e.currentTarget.style.transform='translateY(0)'}>+ Add User</button>
      </div>

      {msg.text && <div style={{...s.msg,...(msg.type==='error'?s.msgError:s.msgSuccess)}} className="animate-slide">{msg.type==='error'?'⚠️':'✅'} {msg.text}</div>}

      {showForm && (
        <div style={s.formCard} className="animate-slide card">
          <h3 style={s.formTitle}>{editing?'✏️ Edit User':'➕ New User'}</h3>
          <form onSubmit={handleSubmit}>
            <div style={s.row}>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Full Name *</label>
                <input style={{...s.input,...(errors.fullName?s.inputErr:{})}} value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} />
                {errors.fullName&&<span style={s.errText}>{errors.fullName}</span>}
              </div>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Username *</label>
                <input style={{...s.input,...(errors.username?s.inputErr:{})}} value={form.username} onChange={e=>setForm({...form,username:e.target.value})} />
                {errors.username&&<span style={s.errText}>{errors.username}</span>}
              </div>
            </div>
            <div style={s.row}>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>{editing?'New Password':'Password *'}</label>
                <input style={{...s.input,...(errors.password?s.inputErr:{})}} type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} />
                {errors.password&&<span style={s.errText}>{errors.password}</span>}
              </div>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Email *</label>
                <input style={{...s.input,...(errors.email?s.inputErr:{})}} type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} />
                {errors.email&&<span style={s.errText}>{errors.email}</span>}
              </div>
            </div>
            <div style={s.row}>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Phone</label>
                <input style={s.input} value={form.phone||''} onChange={e=>setForm({...form,phone:e.target.value})} />
              </div>
              <div style={{...s.field,flex:1}}>
                <label style={s.label}>Role</label>
                <select style={s.input} value={form.roleName} onChange={e=>setForm({...form,roleName:e.target.value})}>
                  {['Admin','Waiter','Cashier','Kitchen'].map(r=><option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div style={{...s.field,flex:1,display:'flex',alignItems:'flex-end',paddingBottom:14}}>
                <label style={{...s.checkLabel}}>
                  <input type="checkbox" checked={form.isActive} onChange={e=>setForm({...form,isActive:e.target.checked})} style={s.checkbox}/> Active
                </label>
              </div>
            </div>
            <div style={s.formBtns}>
              <button type="submit" style={s.saveBtn}>💾 Save</button>
              <button type="button" style={s.cancelBtn} onClick={()=>setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div style={s.searchWrap}>
        <span style={s.searchIcon}>🔍</span>
        <input style={s.search} placeholder="Search users..." value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} />
      </div>

      <div style={s.tableWrap} className="card">
        <table style={s.table}>
          <thead><tr style={s.thead}>
            <th style={s.th}>Name</th><th style={s.th}>Username</th><th style={s.th}>Email</th>
            <th style={s.th}>Role</th><th style={s.th}>Status</th><th style={s.th}>Actions</th>
          </tr></thead>
          <tbody>
            {paged.length===0?<tr><td colSpan={6} style={s.empty}>No users found 📭</td></tr>
            :paged.map((u,i)=>{
              const rc = roleColors[u.roleName]||{bg:'#f3f4f6',color:'#374151'};
              return (
                <tr key={u.userId} className="animate-fade" style={{animationDelay:`${i*.04}s`}}>
                  <td style={s.td}>
                    <div style={s.userCell}>
                      <span style={s.avatar}>{u.fullName[0].toUpperCase()}</span>
                      <strong style={{color:'#1e1b4b'}}>{u.fullName}</strong>
                    </div>
                  </td>
                  <td style={s.td}><span style={{color:'#6b7280',fontFamily:'monospace'}}>@{u.username}</span></td>
                  <td style={s.td}>{u.email}</td>
                  <td style={s.td}><span style={{...s.badge,background:rc.bg,color:rc.color}}>{u.roleName}</span></td>
                  <td style={s.td}><span style={u.isActive?s.badgeGreen:s.badgeRed}>{u.isActive?'✅ Active':'❌ Inactive'}</span></td>
                  <td style={s.td}>
                    <button style={s.editBtn} onClick={()=>handleEdit(u)}>✏️</button>
                    <button style={s.delBtn} onClick={()=>handleDelete(u.userId)}>🗑️</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  );
}

const s = {
  page:{padding:32},header:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:24},
  title:{margin:0,fontSize:26,fontWeight:800,color:'#1e1b4b'},sub:{color:'#6b7280',fontSize:13,marginTop:4},
  addBtn:{background:'linear-gradient(135deg,#ff6b35,#e55a28)',color:'#fff',border:'none',borderRadius:12,
    padding:'11px 22px',cursor:'pointer',fontWeight:700,fontSize:14,boxShadow:'0 4px 16px rgba(255,107,53,0.35)',transition:'transform .2s'},
  msg:{borderRadius:12,padding:'12px 16px',marginBottom:20,fontWeight:500,fontSize:14},
  msgSuccess:{background:'#d1fae5',color:'#065f46',border:'1px solid #6ee7b7'},
  msgError:{background:'#fee2e2',color:'#991b1b',border:'1px solid #fca5a5'},
  formCard:{background:'#fff',borderRadius:16,padding:28,marginBottom:24},
  formTitle:{margin:'0 0 20px',fontSize:18,fontWeight:700,color:'#1e1b4b'},
  row:{display:'flex',gap:16,flexWrap:'wrap'},field:{marginBottom:16},
  label:{display:'block',fontSize:13,fontWeight:600,color:'#374151',marginBottom:6},
  input:{width:'100%',border:'2px solid #e5e7eb',borderRadius:10,padding:'10px 14px',fontSize:14,boxSizing:'border-box',outline:'none',transition:'border-color .2s',fontFamily:'inherit'},
  inputErr:{borderColor:'#ef4444'},errText:{color:'#ef4444',fontSize:12,marginTop:4,display:'block'},
  checkLabel:{display:'flex',alignItems:'center',gap:8,fontSize:14,fontWeight:500,color:'#374151',cursor:'pointer'},
  checkbox:{width:16,height:16,accentColor:'#ff6b35'},
  formBtns:{display:'flex',gap:10},
  saveBtn:{background:'linear-gradient(135deg,#4f46e5,#4338ca)',color:'#fff',border:'none',borderRadius:10,padding:'10px 24px',cursor:'pointer',fontWeight:700,fontSize:14},
  cancelBtn:{background:'#f3f4f6',color:'#374151',border:'none',borderRadius:10,padding:'10px 24px',cursor:'pointer',fontWeight:500},
  searchWrap:{position:'relative',marginBottom:16},searchIcon:{position:'absolute',left:14,top:'50%',transform:'translateY(-50%)',fontSize:16,pointerEvents:'none'},
  search:{width:'100%',border:'2px solid #e5e7eb',borderRadius:12,padding:'11px 14px 11px 42px',fontSize:14,boxSizing:'border-box',outline:'none',fontFamily:'inherit'},
  tableWrap:{overflow:'hidden',borderRadius:16},table:{width:'100%',borderCollapse:'collapse'},
  thead:{background:'linear-gradient(90deg,#1e1b4b,#2d3561)'},
  th:{padding:'14px 16px',color:'rgba(255,255,255,0.85)',textAlign:'left',fontSize:12,fontWeight:600,textTransform:'uppercase',letterSpacing:.5},
  td:{padding:'13px 16px',fontSize:14,borderBottom:'1px solid #f3f4f6'},
  userCell:{display:'flex',alignItems:'center',gap:10},
  avatar:{width:34,height:34,borderRadius:'50%',background:'linear-gradient(135deg,#4f46e5,#7c3aed)',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:14,flexShrink:0},
  ordBadge:{background:'#ede9fe',color:'#5b21b6',borderRadius:8,padding:'3px 9px',fontSize:13,fontWeight:600},
  badge:{borderRadius:20,padding:'4px 12px',fontSize:12,fontWeight:600},
  empty:{textAlign:'center',padding:40,color:'#9ca3af',fontSize:15},
  badgeGreen:{background:'#d1fae5',color:'#065f46',borderRadius:20,padding:'4px 12px',fontSize:12,fontWeight:600},
  badgeRed:{background:'#fee2e2',color:'#991b1b',borderRadius:20,padding:'4px 12px',fontSize:12,fontWeight:600},
  badgeYellow:{background:'#fef3c7',color:'#92400e',borderRadius:20,padding:'4px 12px',fontSize:12,fontWeight:600},
  editBtn:{background:'#eff6ff',color:'#1d4ed8',border:'none',borderRadius:8,padding:'6px 10px',cursor:'pointer',marginRight:6,fontSize:13},
  delBtn:{background:'#fff0f0',color:'#dc2626',border:'none',borderRadius:8,padding:'6px 10px',cursor:'pointer',fontSize:13},
};
