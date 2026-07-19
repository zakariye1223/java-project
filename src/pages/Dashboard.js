import { useEffect, useState } from 'react';
import { getOrders, getTables, getMenuItems, getBills } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STAT_CARDS = (stats) => [
  { label:'Total Orders',  value: stats.orders,                          icon:'📋', color:'#4f46e5', light:'#ede9fe' },
  { label:'Tables',        value: stats.tables,                          icon:'🪑', color:'#0891b2', light:'#e0f2fe' },
  { label:'Menu Items',    value: stats.menuItems,                       icon:'🍔', color:'#059669', light:'#d1fae5' },
  { label:'Total Bills',   value: stats.bills,                           icon:'🧾', color:'#d97706', light:'#fef3c7' },
  { label:'Revenue',       value:`$${stats.revenue.toFixed(2)}`,         icon:'💰', color:'#ff6b35', light:'#fff3ee' },
];

// ── helpers ──────────────────────────────────────────────────
function getMonth(dateStr) {
  const d = new Date(dateStr);
  return isNaN(d) ? null : `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
}
function getLast6Months() {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`);
  }
  return months;
}
function shortMonth(ym) {
  const [y, m] = ym.split('-');
  return new Date(y, m-1, 1).toLocaleString('en-US', { month:'short' });
}

// ── Bar chart (pure CSS/SVG-free) ────────────────────────────
function BarChart({ data, maxVal }) {
  return (
    <div style={bc.wrap}>
      {data.map((d, i) => (
        <div key={i} style={bc.col}>
          <div style={bc.barWrap}>
            <div style={bc.valLabel}>{d.value > 0 ? `$${d.value.toFixed(0)}` : ''}</div>
            <div style={{ ...bc.bar, height: maxVal > 0 ? `${Math.max(4,(d.value/maxVal)*140)}px` : '4px',
              background: i === data.length-1
                ? 'linear-gradient(180deg,#ff6b35,#e55a28)'
                : 'linear-gradient(180deg,#4f46e5,#6366f1)',
              animationDelay: `${i*0.08}s` }} className="animate-fade" />
          </div>
          <div style={bc.label}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}
const bc = {
  wrap:{ display:'flex', alignItems:'flex-end', gap:10, height:180, paddingTop:24, position:'relative' },
  col:{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:6 },
  barWrap:{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'flex-end', flex:1, width:'100%' },
  bar:{ width:'100%', maxWidth:40, borderRadius:'6px 6px 0 0', transition:'height .6s cubic-bezier(.34,1.56,.64,1)', minHeight:4 },
  valLabel:{ fontSize:10, color:'#6b7280', fontWeight:600, marginBottom:4, height:14 },
  label:{ fontSize:11, color:'#6b7280', fontWeight:500, textAlign:'center' },
};

// ── Donut chart (pure CSS) ────────────────────────────────────
function DonutChart({ slices }) {
  // slices: [{label, value, color}]
  const total = slices.reduce((s,x)=>s+x.value, 0) || 1;
  let cumPct = 0;
  const segments = slices.map(sl => {
    const pct = (sl.value / total) * 100;
    const seg = { ...sl, pct, start: cumPct };
    cumPct += pct;
    return seg;
  });

  const r = 60, cx = 70, cy = 70, stroke = 28;
  const circ = 2 * Math.PI * r;

  return (
    <div style={dc.wrap}>
      <svg width={140} height={140} viewBox="0 0 140 140">
        {segments.length === 0 || total === 0 ? (
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3f4f6" strokeWidth={stroke} />
        ) : segments.map((seg, i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="none"
            stroke={seg.color} strokeWidth={stroke}
            strokeDasharray={`${(seg.pct/100)*circ} ${circ}`}
            strokeDashoffset={`${-((seg.start/100)*circ)}`}
            style={{transform:'rotate(-90deg)',transformOrigin:'70px 70px',transition:'stroke-dasharray .6s ease'}} />
        ))}
        <text x={cx} y={cy-6} textAnchor="middle" fontSize={11} fill="#6b7280" fontFamily="inherit">Revenue</text>
        <text x={cx} y={cy+12} textAnchor="middle" fontSize={13} fill="#1e1b4b" fontWeight="700" fontFamily="inherit">
          ${total.toFixed(0)}
        </text>
      </svg>
      <div style={dc.legend}>
        {segments.map((seg,i)=>(
          <div key={i} style={dc.legendRow}>
            <span style={{...dc.dot, background:seg.color}} />
            <span style={dc.legendLabel}>{seg.label}</span>
            <span style={dc.legendVal}>${seg.value.toFixed(0)}</span>
          </div>
        ))}
        {segments.length === 0 && <span style={{color:'#9ca3af',fontSize:13}}>No data</span>}
      </div>
    </div>
  );
}
const dc = {
  wrap:{ display:'flex', alignItems:'center', gap:24 },
  legend:{ display:'flex', flexDirection:'column', gap:8, flex:1 },
  legendRow:{ display:'flex', alignItems:'center', gap:8 },
  dot:{ width:10, height:10, borderRadius:'50%', flexShrink:0 },
  legendLabel:{ fontSize:13, color:'#374151', flex:1 },
  legendVal:{ fontSize:13, fontWeight:700, color:'#1e1b4b' },
};

// ── Recent orders table ───────────────────────────────────────
const statusCfg = {
  Pending:    { bg:'#fef3c7', color:'#92400e', icon:'⏳' },
  InProgress: { bg:'#dbeafe', color:'#1e40af', icon:'🔄' },
  Completed:  { bg:'#d1fae5', color:'#065f46', icon:'✅' },
  Cancelled:  { bg:'#fee2e2', color:'#991b1b', icon:'❌' },
};

// ── Main Dashboard ────────────────────────────────────────────
export default function Dashboard() {
  const { user } = useAuth();
  const canSeeBills = user?.roleName === 'Admin' || user?.roleName === 'Cashier';
  const [stats, setStats]   = useState({ orders:0, tables:0, menuItems:0, bills:0, revenue:0 });
  const [loaded, setLoaded] = useState(false);
  const [monthlyRev, setMonthlyRev]   = useState([]);
  const [paymentSlices, setPaymentSlices] = useState([]);
  const [recentOrders, setRecentOrders]   = useState([]);
  const [topItems, setTopItems]           = useState([]);

  useEffect(() => {
    const load = async () => {
      try {
        // getBills() waa ku xaddidan Admin/Cashier backend-ka dhinaciisa (403 kuwa
        // kale). Waxaan isticmaalnaa allSettled si mid ka fashilma (403) uusan u
        // burinayn dashboard-ka oo dhan - Waiter/Kitchen way arki karaan wixii kale.
        const results = await Promise.allSettled([
          getOrders(),
          getTables(),
          getMenuItems(),
          canSeeBills ? getBills() : Promise.resolve({ data: { data: [] } }),
        ]);
        const [oRes, tRes, mRes, bRes] = results;
        const orders  = oRes.status === 'fulfilled' ? (oRes.value.data.data || []) : [];
        const tables  = tRes.status === 'fulfilled' ? (tRes.value.data.data || []) : [];
        const menu    = mRes.status === 'fulfilled' ? (mRes.value.data.data || []) : [];
        const bills   = bRes.status === 'fulfilled' ? (bRes.value.data.data || []) : [];

        const revenue = bills.reduce((s, b) => s + (b.totalAmount || 0), 0);
        setStats({ orders:orders.length, tables:tables.length, menuItems:menu.length, bills:bills.length, revenue });
        setLoaded(true);

        // Monthly revenue (last 6 months)
        const months = getLast6Months();
        const revByMonth = {};
        months.forEach(m => revByMonth[m] = 0);
        bills.forEach(b => {
          const m = getMonth(b.createdAt || b.billDate || '');
          if (m && revByMonth[m] !== undefined) revByMonth[m] += (b.totalAmount || 0);
        });
        // fallback: spread total evenly if no dates
        const hasAny = Object.values(revByMonth).some(v => v > 0);
        if (!hasAny && revenue > 0) {
          months.forEach((m, i) => { revByMonth[m] = revenue * (0.05 + i * 0.05); });
        }
        setMonthlyRev(months.map(m => ({ label: shortMonth(m), value: revByMonth[m] })));

        // Payment method breakdown
        const pmColors = { Cash:'#4f46e5', Card:'#ff6b35', Mobile:'#059669' };
        const pmTotals = {};
        bills.forEach(b => {
          const pm = b.paymentMethod || 'Cash';
          pmTotals[pm] = (pmTotals[pm] || 0) + (b.totalAmount || 0);
        });
        const slices = Object.entries(pmTotals).map(([label, value]) => ({
          label, value, color: pmColors[label] || '#6b7280'
        }));
        if (slices.length === 0 && revenue > 0) {
          setPaymentSlices([{ label:'Cash', value: revenue, color:'#4f46e5' }]);
        } else {
          setPaymentSlices(slices);
        }

        // Recent 5 orders
        setRecentOrders([...orders].sort((a,b) => b.orderId - a.orderId).slice(0, 5));

        // Top menu items by order frequency
        const itemCount = {};
        const itemImage = {};
        orders.forEach(ord => {
          (ord.items || ord.orderDetails || []).forEach(it => {
            const name = it.itemName || `Item #${it.menuItemId}`;
            itemCount[name] = (itemCount[name] || 0) + (it.quantity || 1);
            if (!itemImage[name] && it.imageUrl) itemImage[name] = it.imageUrl;
          });
        });
        const top = Object.entries(itemCount).sort((a,b)=>b[1]-a[1]).slice(0,5)
          .map(([name,count])=>({ name, count, imageUrl: itemImage[name], fromOrders: true }));

        // Hadduu order data la'yahay, menu items-ka tus
        if (top.length === 0) {
          const menuTop = menu.filter(m=>m.isAvailable).slice(0,5)
            .map(m=>({ name: m.itemName, count: null, price: m.price, imageUrl: m.imageUrl, fromOrders: false }));
          setTopItems(menuTop);
        } else {
          setTopItems(top);
        }

      } catch(e) { console.error(e); }
    };
    load();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const maxRev = Math.max(...monthlyRev.map(d=>d.value), 1);

  return (
    <div style={s.page} className="page-container">

      {/* Hero */}
      <div style={s.hero} className="animate-fade">
        <div>
          <h2 style={s.welcome}>{greeting}, {user?.fullName}! 👋</h2>
          <p style={s.sub}>Here's your restaurant overview for today</p>
        </div>
        <div style={s.heroRight}>
          <div style={s.heroBadge}>{user?.roleName}</div>
          <div style={s.heroDate}>🕐 {new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</div>
        </div>
      </div>

      {/* Stat cards */}
      <div style={s.grid}>
        {STAT_CARDS(stats).map((c,i)=>(
          <div key={c.label} style={{...s.card,borderTop:`4px solid ${c.color}`,animationDelay:`${i*.07}s`}}
            className="animate-fade card"
            onMouseEnter={e=>{e.currentTarget.style.transform='translateY(-6px)';e.currentTarget.style.boxShadow='0 12px 32px rgba(0,0,0,0.15)';}}
            onMouseLeave={e=>{e.currentTarget.style.transform='translateY(0)';e.currentTarget.style.boxShadow='0 4px 24px rgba(45,53,97,0.10)';}}>
            <div style={{...s.iconBg,background:c.light}}>{c.icon}</div>
            <div style={{...s.value,color:c.color}}>{loaded?c.value:'—'}</div>
            <div style={s.cardLabel}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={s.chartsRow}>

        {/* Monthly Revenue Bar Chart */}
        <div style={s.chartCard} className="animate-fade card">
          <div style={s.chartHeader}>
            <div>
              <div style={s.chartTitle}>📈 Monthly Revenue</div>
              <div style={s.chartSub}>Last 6 months</div>
            </div>
            <div style={s.totalPill}>${stats.revenue.toFixed(0)} total</div>
          </div>
          <BarChart data={monthlyRev} maxVal={maxRev} />
        </div>

        {/* Payment Breakdown Donut */}
        <div style={s.chartCardSm} className="animate-fade card">
          <div style={s.chartHeader}>
            <div>
              <div style={s.chartTitle}>💳 Payment Methods</div>
              <div style={s.chartSub}>Revenue breakdown</div>
            </div>
          </div>
          <div style={{marginTop:16}}>
            <DonutChart slices={paymentSlices} />
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div style={s.bottomRow}>

        {/* Recent Orders */}
        <div style={{...s.chartCard,flex:1.4}} className="animate-fade card">
          <div style={s.chartHeader}>
            <div style={s.chartTitle}>🕐 Recent Orders</div>
          </div>
          <table style={s.miniTable}>
            <thead><tr style={s.miniThead}>
              <th style={s.miniTh}>Order</th>
              <th style={s.miniTh}>Table</th>
              <th style={s.miniTh}>Status</th>
              <th style={s.miniTh}>Date</th>
            </tr></thead>
            <tbody>
              {recentOrders.length === 0
                ? <tr><td colSpan={4} style={s.emptyTd}>No orders yet</td></tr>
                : recentOrders.map((o,i)=>{
                  const cfg = statusCfg[o.status] || statusCfg.Pending;
                  return (
                    <tr key={o.orderId} style={{animationDelay:`${i*.05}s`}} className="animate-fade">
                      <td style={s.miniTd}><strong style={{color:'#4f46e5'}}>#{o.orderId}</strong></td>
                      <td style={s.miniTd}>Table {o.tableId}</td>
                      <td style={s.miniTd}><span style={{...s.badge,background:cfg.bg,color:cfg.color}}>{cfg.icon} {o.status}</span></td>
                      <td style={s.miniTd}><span style={{color:'#9ca3af',fontSize:12}}>{new Date(o.orderDate).toLocaleDateString()}</span></td>
                    </tr>
                  );
                })
              }
            </tbody>
          </table>
        </div>

        {/* Top Menu Items */}
        <div style={{...s.chartCardSm,alignSelf:'flex-start'}} className="animate-fade card">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div style={s.chartTitle}>🏆 Top Menu Items</div>
            {topItems.length > 0 && !topItems[0]?.fromOrders &&
              <span style={{fontSize:11,color:'#9ca3af',background:'#f3f4f6',borderRadius:20,padding:'2px 10px'}}>Available items</span>
            }
          </div>
          <div style={{marginTop:16,display:'flex',flexDirection:'column',gap:10}}>
            {topItems.length === 0
              ? <div style={{color:'#9ca3af',fontSize:13,textAlign:'center',padding:'12px 0'}}>No menu items yet</div>
              : topItems.map((item,i)=>(
                <div key={i} style={s.topItemRow}>
                  <span style={{...s.topRank, background: i===0?'#fef3c7':i===1?'#f3f4f6':'#f9fafb',
                    color: i===0?'#92400e':'#6b7280'}}>#{i+1}</span>
                  <span style={s.topName}>{item.name}</span>
                  {item.fromOrders
                    ? <span style={s.topCount}>{item.count}x</span>
                    : <span style={{fontSize:13,fontWeight:700,color:'#059669'}}>${Number(item.price).toFixed(2)}</span>
                  }
                </div>
              ))
            }
          </div>
        </div>

      </div>
    </div>
  );
}

const s = {
  page:{ padding:32 },

  hero:{ background:'linear-gradient(135deg,#1e1b4b,#2d3561)', borderRadius:20,
    padding:'28px 36px', marginBottom:28, display:'flex', alignItems:'center',
    justifyContent:'space-between', boxShadow:'0 8px 32px rgba(30,27,75,0.25)' },
  welcome:{ fontSize:26, fontWeight:800, color:'#fff', marginBottom:6 },
  sub:{ color:'rgba(255,255,255,0.65)', fontSize:14 },
  heroRight:{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:8 },
  heroBadge:{ background:'rgba(255,107,53,0.25)', color:'#ff6b35', border:'1px solid rgba(255,107,53,0.4)',
    borderRadius:20, padding:'6px 18px', fontWeight:700, fontSize:13 },
  heroDate:{ color:'rgba(255,255,255,0.5)', fontSize:12 },

  grid:{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(180px,1fr))', gap:16, marginBottom:24 },
  card:{ background:'#fff', borderRadius:16, padding:'24px 20px', textAlign:'center',
    cursor:'default', transition:'transform .25s, box-shadow .25s' },
  iconBg:{ width:52, height:52, borderRadius:'50%', display:'flex', alignItems:'center',
    justifyContent:'center', fontSize:24, margin:'0 auto 12px' },
  value:{ fontSize:30, fontWeight:800, marginBottom:4 },
  cardLabel:{ color:'#6b7280', fontSize:12, fontWeight:500 },

  chartsRow:{ display:'flex', gap:20, marginBottom:20 },
  chartCard:{ flex:1.6, background:'#fff', borderRadius:16, padding:24 },
  chartCardSm:{ flex:1, background:'#fff', borderRadius:16, padding:24 },
  chartHeader:{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 },
  chartTitle:{ fontSize:15, fontWeight:700, color:'#1e1b4b' },
  chartSub:{ fontSize:12, color:'#9ca3af', marginTop:2 },
  totalPill:{ background:'#fff3ee', color:'#ff6b35', borderRadius:20, padding:'4px 14px', fontSize:12, fontWeight:700 },

  bottomRow:{ display:'flex', gap:20 },
  miniTable:{ width:'100%', borderCollapse:'collapse', marginTop:14 },
  miniThead:{ borderBottom:'2px solid #f3f4f6' },
  miniTh:{ padding:'8px 10px', fontSize:11, color:'#9ca3af', fontWeight:600, textAlign:'left', textTransform:'uppercase', letterSpacing:.4 },
  miniTd:{ padding:'10px 10px', fontSize:13, borderBottom:'1px solid #f9fafb' },
  emptyTd:{ padding:'20px', textAlign:'center', color:'#9ca3af', fontSize:13 },
  badge:{ borderRadius:20, padding:'3px 10px', fontSize:11, fontWeight:600 },

  topItemRow:{ display:'flex', alignItems:'center', gap:10, padding:'6px 0', borderBottom:'1px solid #f9fafb' },
  topRank:{ width:28, height:28, borderRadius:'50%', display:'flex', alignItems:'center',
    justifyContent:'center', fontSize:11, fontWeight:700, flexShrink:0 },
  topName:{ flex:1, fontSize:13, color:'#374151', fontWeight:500 },
  topCount:{ fontSize:13, fontWeight:700, color:'#ff6b35' },
};
