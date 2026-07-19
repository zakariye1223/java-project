import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/orders',    label: 'Orders',    icon: '📋' },
  { to: '/menu',      label: 'Menu',      icon: '🍔' },
  { to: '/categories',label: 'Categories',icon: '📂' },
  { to: '/tables',    label: 'Tables',    icon: '🪑' },
  { to: '/bills',     label: 'Bills',     icon: '🧾' },
];

// Sawir SVG ah (logo) - waa vector, sidaas darteed wuu ka muuqan doonaa si cad
// dhammaan qalabyada (mobile, tablet, desktop) iyada oo aan loo baahnayn network.
function Logo() {
  return (
    <svg width="30" height="30" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="24" cy="24" r="23" fill="#ff6b35" stroke="#f7c59f" strokeWidth="2"/>
      <path d="M16 12v10a3 3 0 003 3v11a1.5 1.5 0 003 0V25a3 3 0 003-3V12a1 1 0 00-2 0v8a1 1 0 01-2 0v-8a1 1 0 00-2 0v8a1 1 0 01-2 0v-8a1 1 0 00-2 0z" fill="#fff"/>
      <path d="M32 12c-2.2 0-4 2.4-4 7 0 3.5 1.3 5.7 3 6.6V35a1 1 0 002 0V25.6c1.7-.9 3-3.1 3-6.6 0-4.6-1.8-7-4-7z" fill="#fff"/>
    </svg>
  );
}

export default function Navbar() {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [hoveredLink, setHoveredLink] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 900);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth <= 900);
      if (window.innerWidth > 900) setMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  const handleLogout = () => { logoutUser(); navigate('/login'); };

  const allLinks = user?.roleName === 'Admin' ? [...links, { to:'/users', label:'Users', icon:'👤' }] : links;

  const renderLink = (to, label, icon) => {
    const active = pathname === to;
    return (
      <Link key={to} to={to}
        style={{ ...s.link, ...(isMobile ? s.linkMobile : {}), ...(active ? s.linkActive : {}), ...(hoveredLink === to && !active ? s.linkHover : {}) }}
        onMouseEnter={() => setHoveredLink(to)}
        onMouseLeave={() => setHoveredLink(null)}>
        <span>{icon}</span>
        <span>{label}</span>
        {active && !isMobile && <span style={s.activeDot} />}
      </Link>
    );
  };

  return (
    <nav style={s.nav}>
      <div style={s.topRow}>
        <div style={s.brand}>
          <Logo />
          <span style={s.brandText}>Restaurant</span>
        </div>

        {!isMobile && (
          <div style={s.links}>
            {allLinks.map(({ to, label, icon }) => renderLink(to, label, icon))}
          </div>
        )}

        <div style={s.right}>
          {!isMobile && (
            <div style={s.userPill}>
              <span style={s.avatar}>{user?.fullName?.[0]?.toUpperCase() || '?'}</span>
              <div>
                <div style={s.userName}>{user?.fullName}</div>
                <div style={s.userRole}>{user?.roleName}</div>
              </div>
            </div>
          )}
          {!isMobile && (
            <button onClick={handleLogout} style={s.logoutBtn}>🚪 Logout</button>
          )}
          {isMobile && (
            <button aria-label="Menu" onClick={() => setMenuOpen(o => !o)} style={s.hamburgerBtn}>
              {menuOpen ? '✕' : '☰'}
            </button>
          )}
        </div>
      </div>

      {isMobile && menuOpen && (
        <div style={s.mobileMenu} className="animate-slide">
          <div style={s.userPillMobile}>
            <span style={s.avatar}>{user?.fullName?.[0]?.toUpperCase() || '?'}</span>
            <div>
              <div style={s.userName}>{user?.fullName}</div>
              <div style={s.userRole}>{user?.roleName}</div>
            </div>
          </div>
          {allLinks.map(({ to, label, icon }) => renderLink(to, label, icon))}
          <button onClick={handleLogout} style={{ ...s.logoutBtn, ...s.logoutBtnMobile }}>🚪 Logout</button>
        </div>
      )}
    </nav>
  );
}

const s = {
  nav: { background:'linear-gradient(90deg,#1e1b4b 0%,#2d3561 100%)',
    position:'sticky', top:0, zIndex:100, boxShadow:'0 4px 20px rgba(0,0,0,0.25)' },
  topRow: { display:'flex', alignItems:'center', justifyContent:'space-between',
    padding:'0 20px', height:64, gap:12 },
  brand: { display:'flex', alignItems:'center', gap:10, flexShrink:0 },
  brandText: { fontSize:20, fontWeight:800, color:'#fff',
    background:'linear-gradient(90deg,#ff6b35,#f7c59f)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' },
  links: { display:'flex', gap:4, alignItems:'center', flex:1, justifyContent:'center', flexWrap:'wrap' },
  link: { display:'flex', alignItems:'center', gap:6, color:'rgba(255,255,255,0.65)',
    textDecoration:'none', fontSize:13, fontWeight:500, padding:'6px 12px',
    borderRadius:10, transition:'all .2s', position:'relative' },
  linkMobile: { fontSize:15, padding:'12px 14px', width:'100%', boxSizing:'border-box' },
  linkHover: { color:'#fff', background:'rgba(255,255,255,0.1)' },
  linkActive: { color:'#fff', background:'rgba(255,107,53,0.25)', fontWeight:700 },
  activeDot: { position:'absolute', bottom:-2, left:'50%', transform:'translateX(-50%)',
    width:4, height:4, borderRadius:'50%', background:'#ff6b35' },
  right: { display:'flex', alignItems:'center', gap:12, flexShrink:0 },
  userPill: { display:'flex', alignItems:'center', gap:10, background:'rgba(255,255,255,0.08)',
    borderRadius:12, padding:'6px 14px 6px 8px' },
  userPillMobile: { display:'flex', alignItems:'center', gap:10, background:'rgba(255,255,255,0.08)',
    borderRadius:12, padding:'10px 14px', marginBottom:8 },
  avatar: { width:32, height:32, borderRadius:'50%', background:'linear-gradient(135deg,#ff6b35,#f7c59f)',
    display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#fff', fontSize:14, flexShrink:0 },
  userName: { fontSize:13, fontWeight:600, color:'#fff', lineHeight:1.2 },
  userRole: { fontSize:11, color:'rgba(255,255,255,0.55)' },
  logoutBtn: { background:'rgba(255,255,255,0.12)', color:'#fff', border:'none',
    borderRadius:10, padding:'7px 14px', cursor:'pointer', fontSize:13, fontWeight:500 },
  logoutBtnMobile: { width:'100%', padding:'12px 14px', marginTop:8, fontSize:15 },
  hamburgerBtn: { background:'rgba(255,255,255,0.12)', color:'#fff', border:'none',
    borderRadius:10, width:40, height:40, fontSize:18, cursor:'pointer' },
  mobileMenu: { display:'flex', flexDirection:'column', padding:'10px 16px 16px',
    borderTop:'1px solid rgba(255,255,255,0.1)' },
};
