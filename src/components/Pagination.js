export default function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div style={s.container}>
      <button style={{ ...s.btn, ...(page === 1 ? s.disabled : {}) }}
        disabled={page === 1} onClick={() => onPageChange(page - 1)}>← Prev</button>
      {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
        <button key={p}
          style={{ ...s.btn, ...(p === page ? s.active : {}) }}
          onClick={() => onPageChange(p)}>{p}</button>
      ))}
      <button style={{ ...s.btn, ...(page === totalPages ? s.disabled : {}) }}
        disabled={page === totalPages} onClick={() => onPageChange(page + 1)}>Next →</button>
    </div>
  );
}

const s = {
  container: { display:'flex', gap:6, justifyContent:'center', marginTop:24, flexWrap:'wrap' },
  btn: { padding:'7px 14px', border:'2px solid #e5e7eb', borderRadius:8, cursor:'pointer',
    background:'#fff', color:'#374151', fontWeight:500, fontSize:13, transition:'all .18s',
    fontFamily:'inherit' },
  active: { background:'linear-gradient(135deg,#ff6b35,#e55a28)', color:'#fff', border:'2px solid #ff6b35',
    boxShadow:'0 4px 12px rgba(255,107,53,0.35)', transform:'scale(1.08)' },
  disabled: { opacity:.4, cursor:'not-allowed' },
};
