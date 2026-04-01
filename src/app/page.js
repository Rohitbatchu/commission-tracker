'use client';
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase } from '@/lib/supabase';

const COLLEGES = {
  mca: { name: 'BR MCA', short: 'BR MCA', color: '#0d9488' },
  agri1: { name: 'GNT BR AG POLY', short: 'GNT AGRI', color: '#7c3aed' },
  agri2: { name: 'NRPM BR AG POLY', short: 'NRPM AGRI', color: '#dc2626' },
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const todayStr = () => new Date().toISOString().split('T')[0];

export default function Page() {
  const [user, setUser] = useState(null);
  const [page, setPage] = useState('batches');
  const [batches, setBatches] = useState([]);
  const [agents, setAgents] = useState([]);
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [selectedCollege, setSelectedCollege] = useState('mca');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [agentMode, setAgentMode] = useState('existing');
  const [agentSearch, setAgentSearch] = useState('');
  const [batchTab, setBatchTab] = useState('students');
  const [reportBatchId, setReportBatchId] = useState('');
  const [printReportData, setPrintReportData] = useState(null);
  const [dbConnected, setDbConnected] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedAgent, setExpandedAgent] = useState(null);

  const [fStudentName, setFStudentName] = useState('');
  const [fAgentId, setFAgentId] = useState('');
  const [fNewAgentName, setFNewAgentName] = useState('');
  const [fNewAgentPhone, setFNewAgentPhone] = useState('');
  const [fCommission, setFCommission] = useState('');
  const [fBatchName, setFBatchName] = useState('');
  const [fPayAmount, setFPayAmount] = useState('');
  const [fPayNote, setFPayNote] = useState('');
  const [fPayFile, setFPayFile] = useState(null);
  const [fPayFileName, setFPayFileName] = useState('');
  const [fEditCommission, setFEditCommission] = useState('');
  const [fPayStudentId, setFPayStudentId] = useState('');
  const [fPayStudentName, setFPayStudentName] = useState('');
  const [fPayMaxAmount, setFPayMaxAmount] = useState(0);
  const [fViewStudentId, setFViewStudentId] = useState('');
  const [fEditStudentId, setFEditStudentId] = useState('');
  const [viewAttachment, setViewAttachment] = useState(null);
  const [fOldPass, setFOldPass] = useState('');
  const [fNewPass, setFNewPass] = useState('');
  const [fConfirmPass, setFConfirmPass] = useState('');
  const [fChangeUserId, setFChangeUserId] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [saving, setSaving] = useState(false);

  const fileInputRef = useRef(null);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 4000); };
  const activeCollege = user?.role === 'admin' ? selectedCollege : user?.college;

  // ── Connection Check ──
  const checkConnection = useCallback(async () => {
    try {
      const { error } = await supabase.from('users').select('id').limit(1);
      setDbConnected(!error);
      return !error;
    } catch {
      setDbConnected(false);
      return false;
    }
  }, []);

  // Periodic connection check every 30 seconds
  useEffect(() => {
    if (!user) return;
    checkConnection();
    const interval = setInterval(checkConnection, 30000);
    return () => clearInterval(interval);
  }, [user, checkConnection]);

  const loadCollegeData = useCallback(async (college) => {
    try {
      const [b, a, s, p] = await Promise.all([
        supabase.from('batches').select('*').eq('college', college).order('created_at', { ascending: false }),
        supabase.from('agents').select('*').eq('college', college).order('name'),
        supabase.from('students').select('*').eq('college', college).order('created_at', { ascending: false }),
        supabase.from('payments').select('*').eq('college', college),
      ]);
      if (b.error || a.error || s.error || p.error) { setDbConnected(false); showToast('Failed to load data — check connection', 'error'); return; }
      setBatches(b.data || []); setAgents(a.data || []); setStudents(s.data || []); setPayments(p.data || []);
      setDbConnected(true);
    } catch (e) { console.error(e); setDbConnected(false); showToast('Connection error', 'error'); }
  }, []);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('ct_user') : null;
    if (saved) {
      try {
        const u = JSON.parse(saved); setUser(u);
        const college = u.role === 'admin' ? 'mca' : u.college;
        setSelectedCollege(college);
        loadCollegeData(college).then(() => setLoading(false));
      } catch { setLoading(false); }
    } else { setLoading(false); }
  }, [loadCollegeData]);

  useEffect(() => { if (user && activeCollege) loadCollegeData(activeCollege); }, [activeCollege, user, loadCollegeData]);

  const handleLogin = async () => {
    try {
      const { data, error } = await supabase.from('users').select('*').eq('username', loginForm.username).eq('password', loginForm.password).single();
      if (error || !data) { setLoginError('Invalid username or password'); return; }
      setUser(data); setLoginError(''); localStorage.setItem('ct_user', JSON.stringify(data));
      const college = data.role === 'admin' ? 'mca' : data.college;
      setSelectedCollege(college); await loadCollegeData(college); setPage('batches');
    } catch { setLoginError('Connection error. Check your internet.'); }
  };

  const handleLogout = () => {
    localStorage.removeItem('ct_user'); setUser(null);
    setBatches([]); setAgents([]); setStudents([]); setPayments([]);
    setPage('batches'); setSelectedBatch(null); setSelectedCollege('mca');
    setSearch(''); setModal(null); setLoginForm({ username: '', password: '' }); setLoginError('');
  };

  const closeModal = () => {
    setModal(null);
    setFStudentName(''); setFAgentId(''); setFNewAgentName(''); setFNewAgentPhone('');
    setFCommission(''); setFBatchName(''); setFPayAmount(''); setFPayNote('');
    setFEditCommission(''); setFPayStudentId(''); setFPayStudentName('');
    setFPayMaxAmount(0); setFViewStudentId(''); setFEditStudentId('');
    setAgentMode('existing'); setAgentSearch('');
    setFPayFile(null); setFPayFileName(''); setViewAttachment(null);
    setFOldPass(''); setFNewPass(''); setFConfirmPass(''); setFChangeUserId('');
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const valid = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (!valid.includes(file.type)) { showToast('Only images and PDF allowed', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { showToast('Max 5MB', 'error'); return; }
    setFPayFile(file); setFPayFileName(file.name);
  };

  const uploadAttachment = async (file) => {
    const ext = file.name.split('.').pop();
    const filePath = `${activeCollege}/${uid()}.${ext}`;
    const { error } = await supabase.storage.from('attachments').upload(filePath, file, { upsert: false });
    if (error) { console.error('Upload:', error); return null; }
    const { data } = supabase.storage.from('attachments').getPublicUrl(filePath);
    return data?.publicUrl || null;
  };

  // ── Safe save wrapper ──
  const safeSave = async (table, data, action = 'insert') => {
    const connected = await checkConnection();
    if (!connected) { showToast('No database connection! Check your internet and try again.', 'error'); return { error: true }; }
    let result;
    if (action === 'insert') result = await supabase.from(table).insert(data);
    else if (action === 'update') result = await supabase.from(table).update(data.values).eq('id', data.id);
    else if (action === 'delete') result = await supabase.from(table).delete().eq('id', data.id);
    if (result.error) {
      console.error(`Save error (${table}):`, result.error);
      showToast(`Failed to save! Error: ${result.error.message}`, 'error');
      return { error: true };
    }
    return { error: false };
  };

  // ── CRUD ──
  const addBatch = async () => {
    const name = fBatchName.trim();
    if (!name) return;
    if (batches.some(b => b.name.toLowerCase() === name.toLowerCase())) { showToast('Batch exists!', 'error'); return; }
    setSaving(true);
    const batch = { id: uid(), name, college: activeCollege, created_at: todayStr() };
    const { error } = await safeSave('batches', batch);
    setSaving(false);
    if (error) return;
    setBatches(prev => [batch, ...prev]);
    closeModal(); showToast('Batch created!');
  };

  const addStudent = async () => {
    if (!fStudentName.trim() || !fCommission) { showToast('Fill name and commission', 'error'); return; }
    setSaving(true);
    let finalAgentId = null;
    if (agentMode === 'existing' && fAgentId) { finalAgentId = fAgentId; }
    else if (agentMode === 'new' && fNewAgentName.trim()) {
      const existing = agents.find(a => a.name.toLowerCase() === fNewAgentName.trim().toLowerCase());
      if (existing) { finalAgentId = existing.id; }
      else {
        const newAgent = { id: uid(), name: fNewAgentName.trim(), phone: fNewAgentPhone, college: activeCollege };
        const { error } = await safeSave('agents', newAgent);
        if (error) { setSaving(false); return; }
        setAgents(prev => [...prev, newAgent]); finalAgentId = newAgent.id;
      }
    }
    const student = { id: uid(), name: fStudentName.trim(), batch_id: selectedBatch.id, agent_id: finalAgentId, commission: Number(fCommission), college: activeCollege, created_at: todayStr() };
    const { error } = await safeSave('students', student);
    setSaving(false);
    if (error) return;
    setStudents(prev => [student, ...prev]);
    closeModal(); showToast('Student added!');
  };

  const addPayment = async () => {
    if (!fPayAmount || Number(fPayAmount) <= 0) return;
    const student = students.find(s => s.id === fPayStudentId);
    const paid = payments.filter(p => p.student_id === fPayStudentId).reduce((s, p) => s + Number(p.amount), 0);
    if (paid + Number(fPayAmount) > Number(student.commission)) { showToast('Exceeds balance!', 'error'); return; }
    setSaving(true);
    let attachmentUrl = null, attachmentName = null;
    if (fPayFile) {
      attachmentUrl = await uploadAttachment(fPayFile);
      if (!attachmentUrl) { showToast('File upload failed', 'error'); setSaving(false); return; }
      attachmentName = fPayFileName;
    }
    const payment = { id: uid(), student_id: fPayStudentId, amount: Number(fPayAmount), date: todayStr(), note: fPayNote, attachment_url: attachmentUrl, attachment_name: attachmentName, college: activeCollege };
    const { error } = await safeSave('payments', payment);
    setSaving(false);
    if (error) return;
    setPayments(prev => [...prev, payment]);
    closeModal(); showToast('Payment recorded!');
  };

  const doEditCommission = async () => {
    if (user?.role !== 'admin') return;
    setSaving(true);
    const { error } = await supabase.from('students').update({ commission: Number(fEditCommission) }).eq('id', fEditStudentId);
    setSaving(false);
    if (error) { showToast('Failed to update', 'error'); return; }
    setStudents(prev => prev.map(s => s.id === fEditStudentId ? { ...s, commission: Number(fEditCommission) } : s));
    closeModal(); showToast('Updated');
  };

  const deleteStudent = async (id) => {
    if (user?.role !== 'admin') return;
    await supabase.from('payments').delete().eq('student_id', id);
    await supabase.from('students').delete().eq('id', id);
    setStudents(prev => prev.filter(s => s.id !== id));
    setPayments(prev => prev.filter(p => p.student_id !== id));
    showToast('Deleted');
  };

  const deleteBatch = async (id) => {
    if (user?.role !== 'admin') return;
    const sids = students.filter(s => s.batch_id === id).map(s => s.id);
    if (sids.length > 0) await supabase.from('payments').delete().in('student_id', sids);
    await supabase.from('students').delete().eq('batch_id', id);
    await supabase.from('batches').delete().eq('id', id);
    setBatches(prev => prev.filter(b => b.id !== id));
    setStudents(prev => prev.filter(s => s.batch_id !== id));
    setPayments(prev => prev.filter(p => !sids.includes(p.student_id)));
    if (selectedBatch?.id === id) { setSelectedBatch(null); setPage('batches'); }
    showToast('Batch deleted');
  };

  const deletePayment = async (id) => {
    if (user?.role !== 'admin') return;
    const payment = payments.find(p => p.id === id);
    if (payment?.attachment_url) {
      try { const url = new URL(payment.attachment_url); const p = url.pathname.split('/storage/v1/object/public/attachments/'); if (p[1]) await supabase.storage.from('attachments').remove([decodeURIComponent(p[1])]); } catch {}
    }
    await supabase.from('payments').delete().eq('id', id);
    setPayments(prev => prev.filter(p => p.id !== id));
    showToast('Payment deleted');
  };

  const changePassword = async () => {
    if (!fNewPass || !fConfirmPass) { showToast('Fill all fields', 'error'); return; }
    if (fNewPass !== fConfirmPass) { showToast("Passwords don't match", 'error'); return; }
    if (fNewPass.length < 4) { showToast('Min 4 characters', 'error'); return; }
    setSaving(true);
    if (fChangeUserId) {
      const { error } = await supabase.from('users').update({ password: fNewPass }).eq('id', fChangeUserId);
      if (error) { showToast('Failed', 'error'); setSaving(false); return; }
    } else {
      const { data } = await supabase.from('users').select('password').eq('id', user.id).single();
      if (data?.password !== fOldPass) { showToast('Wrong current password', 'error'); setSaving(false); return; }
      const { error } = await supabase.from('users').update({ password: fNewPass }).eq('id', user.id);
      if (error) { showToast('Failed', 'error'); setSaving(false); return; }
      const updated = { ...user, password: fNewPass }; setUser(updated); localStorage.setItem('ct_user', JSON.stringify(updated));
    }
    closeModal(); setSaving(false); showToast('Password changed!');
  };

  const loadAllUsers = async () => { const { data } = await supabase.from('users').select('*'); setAllUsers(data || []); };

  // ── Helpers ──
  const getAgentName = (aid) => agents.find(a => a.id === aid)?.name || 'Direct';
  const getStudentPaid = (sid) => payments.filter(p => p.student_id === sid).reduce((s, p) => s + Number(p.amount), 0);
  const getBatchStats = (bid) => { const sts = students.filter(s => s.batch_id === bid); const tc = sts.reduce((s, st) => s + Number(st.commission), 0); const tp = sts.reduce((s, st) => s + getStudentPaid(st.id), 0); return { count: sts.length, totalCommission: tc, totalPaid: tp, balance: tc - tp }; };
  const getAgentReport = (bid) => { const sts = students.filter(s => s.batch_id === bid); const map = {}; sts.forEach(s => { const aid = s.agent_id || 'direct'; if (!map[aid]) map[aid] = { name: getAgentName(s.agent_id), students: 0, commission: 0, paid: 0 }; map[aid].students++; map[aid].commission += Number(s.commission); map[aid].paid += getStudentPaid(s.id); }); return Object.values(map).map(a => ({ ...a, balance: a.commission - a.paid })); };
  const filteredStudents = useMemo(() => { if (!selectedBatch) return []; let list = students.filter(s => s.batch_id === selectedBatch.id); if (search) { const q = search.toLowerCase(); list = list.filter(s => s.name.toLowerCase().includes(q) || getAgentName(s.agent_id).toLowerCase().includes(q)); } return list; }, [students, agents, selectedBatch, search]);
  const filteredAgentsForPicker = useMemo(() => { if (!agentSearch) return agents; const q = agentSearch.toLowerCase(); return agents.filter(a => a.name.toLowerCase().includes(q) || a.phone?.includes(q)); }, [agents, agentSearch]);
  const openPrintReport = (bid) => { const batch = batches.find(b => b.id === bid); if (!batch) return; setPrintReportData({ batch, report: getAgentReport(bid), stats: getBatchStats(bid), college: COLLEGES[activeCollege]?.name, batchStudents: students.filter(s => s.batch_id === bid) }); };

  const accent = COLLEGES[activeCollege]?.color || '#0d9488';
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  // ── Styles ──
  const S = {
    app: { display: 'flex', height: '100vh', fontFamily: "'Segoe UI', system-ui, sans-serif", background: '#f1f5f9', color: '#1e293b', fontSize: 14, overflow: 'hidden' },
    sidebar: { width: 250, minWidth: 250, background: '#0f172a', color: '#fff', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 50 },
    main: { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 },
    topbar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', background: '#fff', borderBottom: '1px solid #e2e8f0', minHeight: 54, gap: 10, flexWrap: 'wrap' },
    content: { flex: 1, overflow: 'auto', padding: '20px' },
    card: { background: '#fff', borderRadius: 12, padding: '20px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', marginBottom: 16 },
    stat: (c) => ({ background: '#fff', borderRadius: 12, padding: '16px 18px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', borderLeft: `4px solid ${c}`, flex: '1 1 140px', minWidth: 140 }),
    btn: (bg, c = '#fff') => ({ background: bg || accent, color: c, border: 'none', borderRadius: 8, padding: '8px 16px', cursor: saving ? 'wait' : 'pointer', fontSize: 13, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6, opacity: saving ? 0.6 : 1, whiteSpace: 'nowrap' }),
    btnSm: (bg = '#f1f5f9', c = '#475569') => ({ background: bg, color: c, border: 'none', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', fontSize: 12, fontWeight: 500, whiteSpace: 'nowrap' }),
    input: { width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid #d1d5db', fontSize: 14, outline: 'none', boxSizing: 'border-box' },
    label: { fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 6, display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' },
    table: { width: '100%', borderCollapse: 'collapse' },
    th: { padding: '10px 12px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', borderBottom: '2px solid #e2e8f0', background: '#f8fafc', whiteSpace: 'nowrap' },
    td: { padding: '10px 12px', borderBottom: '1px solid #f1f5f9', fontSize: 13 },
    badge: (bg, c) => ({ background: bg, color: c, padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600, display: 'inline-block' }),
    navItem: (active) => ({ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px', cursor: 'pointer', background: active ? 'rgba(255,255,255,0.1)' : 'transparent', color: active ? '#fff' : '#94a3b8', borderLeft: active ? `3px solid ${accent}` : '3px solid transparent', fontSize: 13, fontWeight: active ? 600 : 400 }),
    modalBg: { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)', padding: 16 },
    modalBox: { background: '#fff', borderRadius: 16, padding: '24px', width: '100%', maxWidth: 520, maxHeight: '85vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.15)' },
    toast: (t) => ({ position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)', background: t === 'error' ? '#dc2626' : '#059669', color: '#fff', padding: '12px 24px', borderRadius: 10, fontSize: 13, fontWeight: 500, zIndex: 2000, boxShadow: '0 8px 24px rgba(0,0,0,0.15)', animation: 'slideUp 0.3s ease', maxWidth: 'calc(100vw - 40px)', textAlign: 'center' }),
    connDot: (ok) => ({ width: 8, height: 8, borderRadius: '50%', background: ok === null ? '#94a3b8' : ok ? '#22c55e' : '#ef4444', display: 'inline-block', flexShrink: 0 }),
  };

  const mSidebar = {
    position: 'fixed', top: 0, left: 0, bottom: 0, width: 260,
    background: '#0f172a', color: '#fff', display: 'flex', flexDirection: 'column',
    zIndex: 100, transform: mobileMenuOpen ? 'translateX(0)' : 'translateX(-100%)',
    transition: 'transform 0.25s ease',
  };

  // ── PRINT REPORT ──
  if (printReportData) {
    const { batch, report, stats, college, batchStudents } = printReportData;
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: '#fff', zIndex: 5000, overflow: 'auto' }}>
        <div className="no-print" style={{ position: 'sticky', top: 0, background: '#0f172a', color: '#fff', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 10, gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>Report — {batch.name}</span>
          <div style={{ display: 'flex', gap: 10 }}>
            <button style={{ ...S.btn('#0d9488'), fontSize: 13 }} onClick={() => window.print()}>🖨 Print / Save PDF</button>
            <button style={{ ...S.btn('#475569'), fontSize: 13 }} onClick={() => setPrintReportData(null)}>✕ Close</button>
          </div>
        </div>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px', color: '#1e293b' }}>
          <div style={{ marginBottom: 28, paddingBottom: 16, borderBottom: '2px solid #e2e8f0' }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: '0 0 4px' }}>{college}</h1>
            <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 4px', color: '#475569' }}>Commission Report — {batch.name}</h2>
            <p style={{ fontSize: 13, color: '#94a3b8', margin: 0 }}>Generated on {new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div style={{ display: 'flex', gap: 12, marginBottom: 28, flexWrap: 'wrap' }}>
            {[{ l: 'Students', v: stats.count, c: '#6366f1' }, { l: 'Total Commission', v: fmt(stats.totalCommission), c: '#d97706' }, { l: 'Total Paid', v: fmt(stats.totalPaid), c: '#059669' }, { l: 'Balance Due', v: fmt(stats.balance), c: '#dc2626' }].map((s, i) => (
              <div key={i} style={{ flex: '1 1 140px', padding: '12px 16px', borderLeft: `4px solid ${s.c}`, background: '#f8fafc', borderRadius: 6 }}>
                <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px', color: '#94a3b8', fontWeight: 600 }}>{s.l}</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: s.c }}>{s.v}</div>
              </div>
            ))}
          </div>
          <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 12px' }}>Agent-wise Breakdown</h3>
          <div style={{ overflowX: 'auto', marginBottom: 28 }}>
          <table style={S.table}>
            <thead><tr>{['Agent', 'Students', 'Commission', 'Paid', 'Balance', 'Status'].map((h, i) => <th key={i} style={{ ...S.th, textAlign: i > 0 ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
            <tbody>
              {report.map((r, i) => (<tr key={i}><td style={{ ...S.td, fontWeight: 500, borderBottom: '1px solid #e2e8f0' }}>{r.name}</td><td style={{ ...S.td, textAlign: 'right', borderBottom: '1px solid #e2e8f0' }}>{r.students}</td><td style={{ ...S.td, textAlign: 'right', fontWeight: 600, borderBottom: '1px solid #e2e8f0' }}>{fmt(r.commission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669', borderBottom: '1px solid #e2e8f0' }}>{fmt(r.paid)}</td><td style={{ ...S.td, textAlign: 'right', color: r.balance > 0 ? '#dc2626' : '#059669', fontWeight: 500, borderBottom: '1px solid #e2e8f0' }}>{fmt(r.balance)}</td><td style={{ ...S.td, textAlign: 'right', borderBottom: '1px solid #e2e8f0' }}><span style={S.badge(...(r.balance === 0 ? ['#d1fae5', '#059669'] : r.paid > 0 ? ['#fef3c7', '#d97706'] : ['#fee2e2', '#dc2626']))}>{r.balance === 0 ? 'Cleared' : r.paid > 0 ? 'Partial' : 'Pending'}</span></td></tr>))}
              <tr style={{ background: '#f8fafc', fontWeight: 700 }}><td style={{ ...S.td, borderBottom: '2px solid #e2e8f0' }}>Overall</td><td style={{ ...S.td, textAlign: 'right', borderBottom: '2px solid #e2e8f0' }}>{stats.count}</td><td style={{ ...S.td, textAlign: 'right', borderBottom: '2px solid #e2e8f0' }}>{fmt(stats.totalCommission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669', borderBottom: '2px solid #e2e8f0' }}>{fmt(stats.totalPaid)}</td><td style={{ ...S.td, textAlign: 'right', color: '#dc2626', borderBottom: '2px solid #e2e8f0' }}>{fmt(stats.balance)}</td><td style={{ ...S.td, borderBottom: '2px solid #e2e8f0' }}></td></tr>
            </tbody>
          </table>
          </div>
          <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 12px' }}>Student-wise Detail</h3>
          <div style={{ overflowX: 'auto' }}>
          <table style={S.table}>
            <thead><tr>{['#', 'Student', 'Agent', 'Commission', 'Paid', 'Balance'].map((h, i) => <th key={i} style={{ ...S.th, textAlign: i > 2 ? 'right' : 'left' }}>{h}</th>)}</tr></thead>
            <tbody>{batchStudents.map((s, idx) => { const paid = getStudentPaid(s.id); return (<tr key={s.id}><td style={{ ...S.td, color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>{idx + 1}</td><td style={{ ...S.td, fontWeight: 500, borderBottom: '1px solid #e2e8f0' }}>{s.name}</td><td style={{ ...S.td, borderBottom: '1px solid #e2e8f0' }}>{getAgentName(s.agent_id)}</td><td style={{ ...S.td, textAlign: 'right', fontWeight: 600, borderBottom: '1px solid #e2e8f0' }}>{fmt(s.commission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669', borderBottom: '1px solid #e2e8f0' }}>{fmt(paid)}</td><td style={{ ...S.td, textAlign: 'right', color: Number(s.commission) - paid > 0 ? '#dc2626' : '#059669', borderBottom: '1px solid #e2e8f0' }}>{fmt(Number(s.commission) - paid)}</td></tr>); })}</tbody>
          </table>
          </div>
          <div style={{ marginTop: 36, paddingTop: 14, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#94a3b8' }}><span>Commission Tracker • {college}</span><span>{batch.name} • {new Date().toLocaleDateString('en-IN')}</span></div>
        </div>
      </div>
    );
  }

  if (loading) return (<div style={{ ...S.app, alignItems: 'center', justifyContent: 'center' }}><div style={{ width: 40, height: 40, border: '3px solid #e2e8f0', borderTopColor: '#0d9488', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} /></div>);

  // ── LOGIN ──
  if (!user) return (
    <div style={{ ...S.app, alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0f172a, #1e293b)', padding: 20 }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: '40px 32px', width: '100%', maxWidth: 400, boxShadow: '0 25px 60px rgba(0,0,0,0.3)', animation: 'slideUp 0.5s ease' }}>
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{ width: 52, height: 52, background: 'linear-gradient(135deg, #0d9488, #0891b2)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px', fontSize: 22, color: '#fff' }}>⬡</div>
          <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Commission Tracker</h1>
          <p style={{ fontSize: 13, color: '#94a3b8', margin: '6px 0 0' }}>Sign in to continue</p>
        </div>
        {loginError && <div style={{ background: '#fef2f2', color: '#dc2626', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 14 }}>{loginError}</div>}
        <div style={{ marginBottom: 16 }}><label style={S.label}>Username</label><input style={S.input} placeholder="Username" value={loginForm.username} onChange={e => setLoginForm(f => ({ ...f, username: e.target.value }))} onKeyDown={e => e.key === 'Enter' && handleLogin()} /></div>
        <div style={{ marginBottom: 24 }}><label style={S.label}>Password</label><input style={S.input} type="password" placeholder="Password" value={loginForm.password} onChange={e => setLoginForm(f => ({ ...f, password: e.target.value }))} onKeyDown={e => e.key === 'Enter' && handleLogin()} /></div>
        <button style={{ ...S.btn('#0d9488'), width: '100%', justifyContent: 'center', padding: 12, fontSize: 14, borderRadius: 10 }} onClick={handleLogin}>Sign In</button>
      </div>
    </div>
  );

  const viewStudent = students.find(s => s.id === fViewStudentId);
  const viewPaymentsList = payments.filter(p => p.student_id === fViewStudentId);
  const viewPaid = viewPaymentsList.reduce((s, p) => s + Number(p.amount), 0);
  const navItems = [{ id: 'batches', label: 'Batches', icon: '📂' }, { id: 'agents', label: 'Agents', icon: '🤝' }, { id: 'reports', label: 'Reports', icon: '📋' }, { id: 'settings', label: 'Settings', icon: '⚙' }];

  const SidebarContent = () => (<>
    <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>⬡ Commission Tracker</div>
        <button className="mobile-only" onClick={() => setMobileMenuOpen(false)} style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 20, cursor: 'pointer', padding: 0, display: 'none' }}>✕</button>
      </div>
      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4, textTransform: 'uppercase', letterSpacing: '1px' }}>{COLLEGES[activeCollege]?.name}</div>
    </div>
    {user.role === 'admin' && (<div style={{ padding: '14px 20px 8px' }}><div style={{ fontSize: 10, fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 8 }}>College</div><select style={{ ...S.input, background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1px solid rgba(255,255,255,0.15)', fontSize: 12 }} value={selectedCollege} onChange={e => { setSelectedCollege(e.target.value); setSelectedBatch(null); setPage('batches'); setMobileMenuOpen(false); }}>{Object.entries(COLLEGES).map(([id, c]) => <option key={id} value={id} style={{ color: '#1e293b' }}>{c.name}</option>)}</select></div>)}
    <nav style={{ flex: 1, padding: '12px 0' }}><div style={{ fontSize: 10, fontWeight: 600, color: '#475569', textTransform: 'uppercase', letterSpacing: '1px', padding: '8px 20px' }}>Menu</div>{navItems.map(item => (<div key={item.id} style={S.navItem(page === item.id || (item.id === 'batches' && page === 'batchDetail'))} onClick={() => { setPage(item.id); if (item.id === 'batches') setSelectedBatch(null); setSearch(''); if (item.id === 'settings') loadAllUsers(); setMobileMenuOpen(false); }}><span>{item.icon}</span> {item.label}</div>))}</nav>
    <div style={{ padding: '14px 20px 18px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
      <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>{user.name}</div>
      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 12 }}>{user.role === 'admin' ? 'Administrator' : COLLEGES[user.college]?.short + ' Staff'}</div>
      <button type="button" onClick={e => { e.preventDefault(); e.stopPropagation(); handleLogout(); }} style={{ width: '100%', padding: '10px 0', textAlign: 'center', cursor: 'pointer', borderRadius: 8, fontSize: 13, fontWeight: 600, color: '#f87171', background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}>⎋ Sign Out</button>
    </div>
  </>);

  return (
    <div style={S.app}>
      <style>{`
        @keyframes slideUp{from{transform:translateY(20px);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes spin{to{transform:rotate(360deg)}}
        *{box-sizing:border-box}
        select{cursor:pointer}
        input:focus{border-color:${accent}!important;box-shadow:0 0 0 3px ${accent}22}
        @media(max-width:768px){
          .desktop-sidebar{display:none!important}
          .mobile-only{display:block!important}
          .hamburger-btn{display:flex!important}
          .stat-grid{gap:8px!important}
          .action-btns{flex-direction:column!important}
        }
        @media(min-width:769px){
          .mobile-overlay{display:none!important}
          .hamburger-btn{display:none!important}
        }
        @media print{.no-print{display:none!important}}
      `}</style>

      {/* Desktop Sidebar */}
      <div className="desktop-sidebar" style={S.sidebar}><SidebarContent /></div>

      {/* Mobile Overlay */}
      {mobileMenuOpen && <div className="mobile-overlay" onClick={() => setMobileMenuOpen(false)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 90 }} />}
      <div className="mobile-overlay" style={mSidebar}><SidebarContent /></div>

      {/* MAIN */}
      <div style={S.main}>
        <div style={S.topbar}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="hamburger-btn" onClick={() => setMobileMenuOpen(true)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', padding: 0, color: '#475569', display: 'none' }}>☰</button>
            <div style={S.connDot(dbConnected)} title={dbConnected === null ? 'Checking...' : dbConnected ? 'Connected' : 'Disconnected'} />
            <span style={{ fontSize: 13, fontWeight: 500, color: '#64748b' }}>{page === 'batchDetail' ? selectedBatch?.name : navItems.find(n => n.id === page)?.label || ''}</span>
            {dbConnected === false && <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 600 }}>⚠ No connection</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {(page === 'batchDetail' || page === 'agents') && (<input style={{ ...S.input, width: 200, paddingLeft: 12, fontSize: 13 }} placeholder="🔍 Search..." value={search} onChange={e => setSearch(e.target.value)} />)}
            {user.role === 'admin' && <span style={S.badge('#ede9fe', '#7c3aed')}>Admin</span>}
          </div>
        </div>

        <div style={S.content}>
          {/* BATCHES */}
          {page === 'batches' && (<div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}><div><h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px' }}>Batches</h2><p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>{COLLEGES[activeCollege]?.name}</p></div><button style={S.btn()} onClick={() => { setFBatchName(''); setModal('addBatch'); }}>+ New Batch</button></div>
            {batches.length === 0 ? (<div style={{ ...S.card, textAlign: 'center', padding: '48px 20px' }}><div style={{ fontSize: 44, marginBottom: 12 }}>📂</div><div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>No batches yet</div><button style={S.btn()} onClick={() => { setFBatchName(''); setModal('addBatch'); }}>+ Create First Batch</button></div>) : (<div style={{ display: 'grid', gap: 10 }}>{batches.map(b => { const bs = getBatchStats(b.id); return (<div key={b.id} style={{ ...S.card, marginBottom: 0, padding: '16px 20px', cursor: 'pointer', border: '1px solid #e2e8f0' }} onClick={() => { setSelectedBatch(b); setPage('batchDetail'); setSearch(''); setBatchTab('students'); }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}><div style={{ width: 40, height: 40, borderRadius: 8, background: `${accent}15`, color: accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0 }}>{b.name.substring(0, 3)}</div><div style={{ minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.name}</div><div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{bs.count} students</div></div></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'right', fontSize: 12 }}><div style={{ color: '#94a3b8' }}>Commission</div><div style={{ fontWeight: 700, fontSize: 14 }}>{fmt(bs.totalCommission)}</div></div>
                  <div style={{ textAlign: 'right', fontSize: 12 }}><div style={{ color: '#059669' }}>Paid</div><div style={{ fontWeight: 700, fontSize: 14, color: '#059669' }}>{fmt(bs.totalPaid)}</div></div>
                  <div style={{ textAlign: 'right', fontSize: 12 }}><div style={{ color: '#dc2626' }}>Balance</div><div style={{ fontWeight: 700, fontSize: 14, color: '#dc2626' }}>{fmt(bs.balance)}</div></div>
                  {user.role === 'admin' && <button style={S.btnSm('#fee2e2', '#dc2626')} onClick={e => { e.stopPropagation(); if(confirm('Delete batch?')) deleteBatch(b.id); }}>✕</button>}
                  <span style={{ color: '#cbd5e1', fontSize: 18 }}>›</span>
                </div>
              </div>
            </div>); })}</div>)}
          </div>)}

          {/* BATCH DETAIL */}
          {page === 'batchDetail' && selectedBatch && (() => { const bs = getBatchStats(selectedBatch.id); const report = getAgentReport(selectedBatch.id); return (<div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, cursor: 'pointer', color: '#64748b', fontSize: 13 }} onClick={() => { setPage('batches'); setSelectedBatch(null); }}>← Back</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
              <div><h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px' }}>{selectedBatch.name}</h2><p style={{ color: '#64748b', fontSize: 13, margin: 0 }}>{COLLEGES[activeCollege]?.name}</p></div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button style={S.btn('#f0fdfa', accent)} onClick={() => openPrintReport(selectedBatch.id)}>📄 Export</button><button style={S.btn()} onClick={() => { setFStudentName(''); setFAgentId(''); setFNewAgentName(''); setFNewAgentPhone(''); setFCommission(''); setAgentMode('existing'); setAgentSearch(''); setModal('addStudent'); }}>+ Add Student</button></div>
            </div>
            <div className="stat-grid" style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>{[{ l: 'Students', v: bs.count, c: '#6366f1' }, { l: 'Total Commission', v: fmt(bs.totalCommission), c: '#d97706' }, { l: 'Total Paid', v: fmt(bs.totalPaid), c: '#059669' }, { l: 'Balance Due', v: fmt(bs.balance), c: '#dc2626' }].map((s, i) => (<div key={i} style={S.stat(s.c)}><div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.l}</div><div style={{ fontSize: 20, fontWeight: 700, marginTop: 4, color: s.c }}>{s.v}</div></div>))}</div>
            <div style={{ display: 'flex', marginBottom: 16, borderBottom: '2px solid #e2e8f0' }}>{[['students', 'Students'], ['report', 'Agent Report']].map(([id, label]) => (<div key={id} onClick={() => setBatchTab(id)} style={{ padding: '10px 16px', cursor: 'pointer', fontSize: 13, fontWeight: 600, color: batchTab === id ? accent : '#94a3b8', borderBottom: batchTab === id ? `2px solid ${accent}` : '2px solid transparent', marginBottom: -2 }}>{label}</div>))}</div>
            {batchTab === 'students' && (<div style={S.card}><h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 600 }}>Students ({filteredStudents.length})</h3>{filteredStudents.length === 0 ? <div style={{ textAlign: 'center', padding: 36, color: '#94a3b8' }}><div style={{ fontSize: 32, marginBottom: 8 }}>👨‍🎓</div><div>{search ? 'No match.' : 'No students yet.'}</div></div> : (<div style={{ overflowX: 'auto' }}><table style={S.table}><thead><tr><th style={S.th}>#</th><th style={S.th}>Student</th><th style={S.th}>Agent</th><th style={{ ...S.th, textAlign: 'right' }}>Comm.</th><th style={{ ...S.th, textAlign: 'right' }}>Paid</th><th style={{ ...S.th, textAlign: 'right' }}>Bal.</th><th style={{ ...S.th, textAlign: 'center' }}>Status</th><th style={{ ...S.th, textAlign: 'right' }}>Actions</th></tr></thead><tbody>{filteredStudents.map((s, idx) => { const paid = getStudentPaid(s.id); const bal = Number(s.commission) - paid; const status = bal === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Pending'; const sc = { Paid: ['#d1fae5', '#059669'], Partial: ['#fef3c7', '#d97706'], Pending: ['#fee2e2', '#dc2626'] }; return (<tr key={s.id}><td style={{ ...S.td, color: '#94a3b8', fontSize: 12 }}>{idx + 1}</td><td style={{ ...S.td, fontWeight: 500 }}>{s.name}</td><td style={S.td}>{getAgentName(s.agent_id)}</td><td style={{ ...S.td, textAlign: 'right', fontWeight: 600 }}>{fmt(s.commission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669' }}>{fmt(paid)}</td><td style={{ ...S.td, textAlign: 'right', color: bal > 0 ? '#dc2626' : '#059669' }}>{fmt(bal)}</td><td style={{ ...S.td, textAlign: 'center' }}><span style={S.badge(...sc[status])}>{status}</span></td><td style={{ ...S.td, textAlign: 'right' }}><div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end', flexWrap: 'wrap' }}>{bal > 0 && <button style={S.btnSm('#d1fae5', '#059669')} onClick={() => { setFPayStudentId(s.id); setFPayStudentName(s.name); setFPayMaxAmount(bal); setFPayAmount(''); setFPayNote(''); setFPayFile(null); setFPayFileName(''); setModal('addPayment'); }}>Pay</button>}<button style={S.btnSm()} onClick={() => { setFViewStudentId(s.id); setModal('viewPayments'); }}>History</button>{user.role === 'admin' && <><button style={S.btnSm('#ede9fe', '#7c3aed')} onClick={() => { setFEditStudentId(s.id); setFEditCommission(String(s.commission)); setModal('editCommission'); }}>Edit</button><button style={S.btnSm('#fee2e2', '#dc2626')} onClick={() => { if(confirm(`Delete "${s.name}"?`)) deleteStudent(s.id); }}>✕</button></>}</div></td></tr>); })}</tbody></table></div>)}</div>)}
            {batchTab === 'report' && (<div style={S.card}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, gap: 10, flexWrap: 'wrap' }}><h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Agent-wise</h3><button style={S.btnSm('#f0fdfa', accent)} onClick={() => openPrintReport(selectedBatch.id)}>📄 Export</button></div>{report.length === 0 ? <div style={{ textAlign: 'center', padding: 36, color: '#94a3b8' }}>No data.</div> : (<div style={{ overflowX: 'auto' }}><table style={S.table}><thead><tr><th style={S.th}>Agent</th><th style={{ ...S.th, textAlign: 'right' }}>Students</th><th style={{ ...S.th, textAlign: 'right' }}>Comm.</th><th style={{ ...S.th, textAlign: 'right' }}>Paid</th><th style={{ ...S.th, textAlign: 'right' }}>Balance</th><th style={{ ...S.th, textAlign: 'center' }}>Status</th></tr></thead><tbody>{report.map((r, i) => (<tr key={i}><td style={{ ...S.td, fontWeight: 500 }}>{r.name}</td><td style={{ ...S.td, textAlign: 'right' }}>{r.students}</td><td style={{ ...S.td, textAlign: 'right', fontWeight: 600 }}>{fmt(r.commission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669' }}>{fmt(r.paid)}</td><td style={{ ...S.td, textAlign: 'right', color: r.balance > 0 ? '#dc2626' : '#059669', fontWeight: 500 }}>{fmt(r.balance)}</td><td style={{ ...S.td, textAlign: 'center' }}><span style={S.badge(...(r.balance === 0 ? ['#d1fae5', '#059669'] : r.paid > 0 ? ['#fef3c7', '#d97706'] : ['#fee2e2', '#dc2626']))}>{r.balance === 0 ? 'Cleared' : r.paid > 0 ? 'Partial' : 'Pending'}</span></td></tr>))}<tr style={{ background: '#f8fafc', fontWeight: 700 }}><td style={S.td}>Overall</td><td style={{ ...S.td, textAlign: 'right' }}>{bs.count}</td><td style={{ ...S.td, textAlign: 'right' }}>{fmt(bs.totalCommission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669' }}>{fmt(bs.totalPaid)}</td><td style={{ ...S.td, textAlign: 'right', color: '#dc2626' }}>{fmt(bs.balance)}</td><td style={S.td}></td></tr></tbody></table></div>)}</div>)}
          </div>); })()}

          {/* AGENTS */}
          {page === 'agents' && (() => {
            const list = search ? agents.filter(a => a.name.toLowerCase().includes(search.toLowerCase()) || a.phone?.includes(search)) : agents;
            return (<div>
              <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px' }}>Agents</h2>
              <p style={{ color: '#64748b', fontSize: 13, margin: '0 0 20px' }}>{COLLEGES[activeCollege]?.name} — Click on an agent to see batch-wise breakdown</p>
              <div style={S.card}>
                {list.length === 0 ? <div style={{ textAlign: 'center', padding: 36, color: '#94a3b8' }}>🤝 {search ? 'No match.' : 'No agents yet.'}</div> : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={S.table}>
                      <thead><tr>
                        <th style={S.th}></th>
                        <th style={S.th}>Agent</th><th style={S.th}>Phone</th>
                        <th style={{ ...S.th, textAlign: 'right' }}>Students</th>
                        <th style={{ ...S.th, textAlign: 'right' }}>Comm.</th>
                        <th style={{ ...S.th, textAlign: 'right' }}>Paid</th>
                        <th style={{ ...S.th, textAlign: 'right' }}>Balance</th>
                      </tr></thead>
                      <tbody>
                        {list.map(a => {
                          const sts = students.filter(s => s.agent_id === a.id);
                          const comm = sts.reduce((s, st) => s + Number(st.commission), 0);
                          const paid = sts.reduce((s, st) => s + getStudentPaid(st.id), 0);
                          const isExpanded = expandedAgent === a.id;

                          // Batch-wise breakdown
                          const batchMap = {};
                          sts.forEach(s => {
                            const batch = batches.find(b => b.id === s.batch_id);
                            const bName = batch?.name || 'Unknown';
                            if (!batchMap[bName]) batchMap[bName] = { students: 0, commission: 0, paid: 0 };
                            batchMap[bName].students++;
                            batchMap[bName].commission += Number(s.commission);
                            batchMap[bName].paid += getStudentPaid(s.id);
                          });
                          const batchBreakdown = Object.entries(batchMap).map(([name, data]) => ({ name, ...data, balance: data.commission - data.paid }));

                          return (
                            <React.Fragment key={a.id}>
                              <tr onClick={() => setExpandedAgent(isExpanded ? null : a.id)} style={{ cursor: 'pointer', background: isExpanded ? '#f8fafc' : 'transparent' }}>
                                <td style={{ ...S.td, fontSize: 14, color: '#94a3b8', width: 30, textAlign: 'center' }}>{isExpanded ? '▼' : '▶'}</td>
                                <td style={{ ...S.td, fontWeight: 600 }}>{a.name}</td>
                                <td style={S.td}>{a.phone || '—'}</td>
                                <td style={{ ...S.td, textAlign: 'right' }}>{sts.length}</td>
                                <td style={{ ...S.td, textAlign: 'right', fontWeight: 600 }}>{fmt(comm)}</td>
                                <td style={{ ...S.td, textAlign: 'right', color: '#059669' }}>{fmt(paid)}</td>
                                <td style={{ ...S.td, textAlign: 'right', color: comm - paid > 0 ? '#dc2626' : '#059669', fontWeight: 500 }}>{fmt(comm - paid)}</td>
                              </tr>
                              {isExpanded && batchBreakdown.length > 0 && (
                                <tr><td colSpan="7" style={{ padding: '0 12px 16px 44px', background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                                  <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b', marginBottom: 8, marginTop: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Batch-wise breakdown for {a.name}</div>
                                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                    <thead><tr>
                                      <th style={{ padding: '6px 10px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>Batch</th>
                                      <th style={{ padding: '6px 10px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>Students</th>
                                      <th style={{ padding: '6px 10px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>Commission</th>
                                      <th style={{ padding: '6px 10px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>Paid</th>
                                      <th style={{ padding: '6px 10px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>Balance</th>
                                      <th style={{ padding: '6px 10px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#94a3b8', borderBottom: '1px solid #e2e8f0' }}>Status</th>
                                    </tr></thead>
                                    <tbody>
                                      {batchBreakdown.map((bb, idx) => (
                                        <tr key={idx}>
                                          <td style={{ padding: '8px 10px', fontSize: 13, fontWeight: 500, borderBottom: '1px solid #f1f5f9' }}>{bb.name}</td>
                                          <td style={{ padding: '8px 10px', fontSize: 13, textAlign: 'right', borderBottom: '1px solid #f1f5f9' }}>{bb.students}</td>
                                          <td style={{ padding: '8px 10px', fontSize: 13, textAlign: 'right', fontWeight: 600, borderBottom: '1px solid #f1f5f9' }}>{fmt(bb.commission)}</td>
                                          <td style={{ padding: '8px 10px', fontSize: 13, textAlign: 'right', color: '#059669', borderBottom: '1px solid #f1f5f9' }}>{fmt(bb.paid)}</td>
                                          <td style={{ padding: '8px 10px', fontSize: 13, textAlign: 'right', color: bb.balance > 0 ? '#dc2626' : '#059669', fontWeight: 500, borderBottom: '1px solid #f1f5f9' }}>{fmt(bb.balance)}</td>
                                          <td style={{ padding: '8px 10px', fontSize: 13, textAlign: 'center', borderBottom: '1px solid #f1f5f9' }}>
                                            <span style={S.badge(...(bb.balance === 0 ? ['#d1fae5', '#059669'] : bb.paid > 0 ? ['#fef3c7', '#d97706'] : ['#fee2e2', '#dc2626']))}>{bb.balance === 0 ? 'Cleared' : bb.paid > 0 ? 'Partial' : 'Pending'}</span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </td></tr>
                              )}
                              {isExpanded && batchBreakdown.length === 0 && (
                                <tr><td colSpan="7" style={{ padding: '12px 12px 12px 44px', background: '#f8fafc', borderBottom: '2px solid #e2e8f0', color: '#94a3b8', fontSize: 13 }}>No students linked to this agent.</td></tr>
                              )}
                            </React.Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>);
          })()}

          {/* REPORTS */}
          {page === 'reports' && (() => { const bid = reportBatchId || batches[0]?.id || ''; const batch = batches.find(b => b.id === bid); const report = bid ? getAgentReport(bid) : []; const stats = bid ? getBatchStats(bid) : { count: 0, totalCommission: 0, totalPaid: 0, balance: 0 }; return (<div><h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px' }}>Reports</h2><p style={{ color: '#64748b', fontSize: 13, margin: '0 0 20px' }}>{COLLEGES[activeCollege]?.name}</p>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 20, flexWrap: 'wrap' }}><select style={{ ...S.input, width: 'auto', minWidth: 200 }} value={bid} onChange={e => setReportBatchId(e.target.value)}>{batches.length === 0 && <option value="">No batches</option>}{batches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select>{bid && <button style={S.btn()} onClick={() => openPrintReport(bid)}>📄 Export</button>}</div>
            {!bid ? <div style={{ ...S.card, textAlign: 'center', padding: 36, color: '#94a3b8' }}>No batches.</div> : (<><div className="stat-grid" style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>{[{ l: 'Students', v: stats.count, c: '#6366f1' }, { l: 'Commission', v: fmt(stats.totalCommission), c: '#d97706' }, { l: 'Paid', v: fmt(stats.totalPaid), c: '#059669' }, { l: 'Balance', v: fmt(stats.balance), c: '#dc2626' }].map((s, i) => (<div key={i} style={S.stat(s.c)}><div style={{ fontSize: 11, color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{s.l}</div><div style={{ fontSize: 18, fontWeight: 700, marginTop: 4, color: s.c }}>{s.v}</div></div>))}</div>
              <div style={S.card}><h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 600 }}>Agent-wise — {batch?.name}</h3>{report.length === 0 ? <div style={{ textAlign: 'center', padding: 30, color: '#94a3b8' }}>No data.</div> : (<div style={{ overflowX: 'auto' }}><table style={S.table}><thead><tr><th style={S.th}>Agent</th><th style={{ ...S.th, textAlign: 'right' }}>Students</th><th style={{ ...S.th, textAlign: 'right' }}>Comm.</th><th style={{ ...S.th, textAlign: 'right' }}>Paid</th><th style={{ ...S.th, textAlign: 'right' }}>Balance</th><th style={{ ...S.th, textAlign: 'center' }}>Status</th></tr></thead><tbody>{report.map((r, i) => (<tr key={i}><td style={{ ...S.td, fontWeight: 500 }}>{r.name}</td><td style={{ ...S.td, textAlign: 'right' }}>{r.students}</td><td style={{ ...S.td, textAlign: 'right', fontWeight: 600 }}>{fmt(r.commission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669' }}>{fmt(r.paid)}</td><td style={{ ...S.td, textAlign: 'right', color: r.balance > 0 ? '#dc2626' : '#059669', fontWeight: 500 }}>{fmt(r.balance)}</td><td style={{ ...S.td, textAlign: 'center' }}><span style={S.badge(...(r.balance === 0 ? ['#d1fae5', '#059669'] : r.paid > 0 ? ['#fef3c7', '#d97706'] : ['#fee2e2', '#dc2626']))}>{r.balance === 0 ? 'Cleared' : r.paid > 0 ? 'Partial' : 'Pending'}</span></td></tr>))}<tr style={{ background: '#f8fafc', fontWeight: 700 }}><td style={S.td}>Overall</td><td style={{ ...S.td, textAlign: 'right' }}>{stats.count}</td><td style={{ ...S.td, textAlign: 'right' }}>{fmt(stats.totalCommission)}</td><td style={{ ...S.td, textAlign: 'right', color: '#059669' }}>{fmt(stats.totalPaid)}</td><td style={{ ...S.td, textAlign: 'right', color: '#dc2626' }}>{fmt(stats.balance)}</td><td style={S.td}></td></tr></tbody></table></div>)}</div></>)}
          </div>); })()}

          {/* SETTINGS */}
          {page === 'settings' && (<div><h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 4px' }}>Settings</h2><p style={{ color: '#64748b', fontSize: 13, margin: '0 0 20px' }}>Manage passwords</p>
            <div style={S.card}><h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 600 }}>🔒 Change Your Password</h3><button style={S.btn()} onClick={() => { setFOldPass(''); setFNewPass(''); setFConfirmPass(''); setFChangeUserId(''); setModal('changePassword'); }}>Change Password</button></div>
            {user.role === 'admin' && (<div style={S.card}><h3 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 600 }}>👥 Manage Staff Passwords</h3><div style={{ overflowX: 'auto' }}><table style={S.table}><thead><tr><th style={S.th}>User</th><th style={S.th}>Username</th><th style={S.th}>College</th><th style={{ ...S.th, textAlign: 'right' }}>Action</th></tr></thead><tbody>{allUsers.filter(u => u.id !== 'admin').map(u => (<tr key={u.id}><td style={{ ...S.td, fontWeight: 500 }}>{u.name}</td><td style={S.td}>{u.username}</td><td style={S.td}>{COLLEGES[u.college]?.name || '—'}</td><td style={{ ...S.td, textAlign: 'right' }}><button style={S.btnSm('#ede9fe', '#7c3aed')} onClick={() => { setFChangeUserId(u.id); setFNewPass(''); setFConfirmPass(''); setModal('resetStaffPassword'); }}>Reset</button></td></tr>))}</tbody></table></div></div>)}
          </div>)}
        </div>
      </div>

      {/* MODALS */}
      {modal && (<div style={S.modalBg} onClick={closeModal}><div style={S.modalBox} onClick={e => e.stopPropagation()}>
        {modal === 'addBatch' && <><h3 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 700 }}>Create New Batch</h3><div style={{ marginBottom: 16 }}><label style={S.label}>Batch Name</label><input style={S.input} placeholder="e.g., MCA 2025-27" value={fBatchName} onChange={e => setFBatchName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addBatch()} /></div><div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}><button style={S.btn('#e2e8f0', '#475569')} onClick={closeModal}>Cancel</button><button style={S.btn()} onClick={addBatch} disabled={saving}>{saving ? 'Saving...' : 'Create'}</button></div></>}

        {modal === 'addStudent' && <><h3 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 700 }}>Add Student to {selectedBatch?.name}</h3>
          <div style={{ marginBottom: 14 }}><label style={S.label}>Student Name *</label><input style={S.input} placeholder="Full name" value={fStudentName} onChange={e => setFStudentName(e.target.value)} /></div>
          <div style={{ marginBottom: 12 }}><label style={S.label}>Agent</label><div style={{ display: 'flex', marginBottom: 10, borderRadius: 8, overflow: 'hidden', border: '1px solid #e2e8f0' }}>{[['existing', 'Select Existing'], ['new', 'Add New']].map(([m, l]) => (<button key={m} type="button" onClick={() => { setAgentMode(m); setFAgentId(''); setFNewAgentName(''); setFNewAgentPhone(''); }} style={{ flex: 1, padding: '9px 10px', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500, background: agentMode === m ? accent : '#f8fafc', color: agentMode === m ? '#fff' : '#64748b' }}>{l}</button>))}</div></div>
          {agentMode === 'existing' && <>{agents.length === 0 ? <div style={{ padding: 14, background: '#f8fafc', borderRadius: 8, marginBottom: 14, fontSize: 13, color: '#64748b', textAlign: 'center' }}>No agents. Try "Add New".</div> : <><div style={{ marginBottom: 8 }}><input style={S.input} placeholder="Search agents..." value={agentSearch} onChange={e => setAgentSearch(e.target.value)} /></div><div style={{ maxHeight: 160, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: 8, marginBottom: 14 }}>{filteredAgentsForPicker.length === 0 ? <div style={{ padding: 14, textAlign: 'center', color: '#94a3b8', fontSize: 13 }}>No match.</div> : filteredAgentsForPicker.map(a => (<div key={a.id} onClick={() => setFAgentId(a.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '9px 12px', cursor: 'pointer', borderBottom: '1px solid #f1f5f9', background: fAgentId === a.id ? `${accent}12` : 'transparent', borderLeft: fAgentId === a.id ? `3px solid ${accent}` : '3px solid transparent' }}><div><div style={{ fontWeight: 500, fontSize: 13 }}>{a.name}</div><div style={{ fontSize: 11, color: '#94a3b8' }}>{a.phone || 'No phone'}</div></div>{fAgentId === a.id && <span style={{ color: accent, fontWeight: 700 }}>✓</span>}</div>))}</div>{fAgentId && <div style={{ padding: '8px 12px', background: `${accent}08`, border: `1px solid ${accent}30`, borderRadius: 8, marginBottom: 14, fontSize: 13 }}>Selected: <b>{getAgentName(fAgentId)}</b></div>}</>}</>}
          {agentMode === 'new' && <><div style={{ marginBottom: 12 }}><label style={{ ...S.label, fontSize: 11 }}>Agent Name *</label><input style={S.input} placeholder="Name" value={fNewAgentName} onChange={e => setFNewAgentName(e.target.value)} /></div><div style={{ marginBottom: 14 }}><label style={{ ...S.label, fontSize: 11 }}>Phone</label><input style={S.input} placeholder="Phone" value={fNewAgentPhone} onChange={e => setFNewAgentPhone(e.target.value)} /></div></>}
          <div style={{ marginBottom: 18 }}><label style={S.label}>Commission (₹) *</label><input style={S.input} type="number" placeholder="5000" value={fCommission} onChange={e => setFCommission(e.target.value)} /></div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}><button style={S.btn('#e2e8f0', '#475569')} onClick={closeModal}>Cancel</button><button style={S.btn()} onClick={addStudent} disabled={saving}>{saving ? 'Saving...' : 'Add Student'}</button></div></>}

        {modal === 'addPayment' && <><h3 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 700 }}>Record Payment</h3><p style={{ color: '#64748b', fontSize: 13, margin: '0 0 18px' }}>For: {fPayStudentName} • Pending: {fmt(fPayMaxAmount)}</p>
          <div style={{ marginBottom: 12 }}><label style={S.label}>Amount (₹)</label><input style={S.input} type="number" placeholder="0" value={fPayAmount} onChange={e => setFPayAmount(e.target.value)} /></div>
          <div style={{ marginBottom: 12 }}><label style={S.label}>Note</label><input style={S.input} placeholder="Cash, UPI, etc." value={fPayNote} onChange={e => setFPayNote(e.target.value)} /></div>
          <div style={{ marginBottom: 18 }}><label style={S.label}>Proof (image/PDF, max 5MB)</label><input ref={fileInputRef} type="file" accept="image/*,.pdf" onChange={handleFileSelect} style={{ display: 'none' }} /><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><button type="button" style={{ ...S.btn('#f1f5f9', '#475569'), fontSize: 12 }} onClick={() => fileInputRef.current?.click()}>📎 {fPayFileName ? 'Change' : 'Choose File'}</button>{fPayFileName ? <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#059669' }}><span>✓ {fPayFileName}</span><span style={{ cursor: 'pointer', color: '#dc2626', fontWeight: 700 }} onClick={() => { setFPayFile(null); setFPayFileName(''); }}>✕</span></div> : <span style={{ fontSize: 12, color: '#94a3b8' }}>No file</span>}</div></div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}><button style={S.btn('#e2e8f0', '#475569')} onClick={closeModal}>Cancel</button><button style={S.btn('#059669')} onClick={addPayment} disabled={saving}>{saving ? 'Uploading...' : 'Record'}</button></div></>}

        {modal === 'viewPayments' && viewStudent && <><h3 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 700 }}>Payment History</h3><p style={{ color: '#64748b', fontSize: 13, margin: '0 0 6px' }}>{viewStudent.name}</p><div style={{ display: 'flex', gap: 12, marginBottom: 16, fontSize: 12, flexWrap: 'wrap' }}><span>Commission: <b>{fmt(viewStudent.commission)}</b></span><span>Paid: <b style={{ color: '#059669' }}>{fmt(viewPaid)}</b></span><span>Balance: <b style={{ color: '#dc2626' }}>{fmt(Number(viewStudent.commission) - viewPaid)}</b></span></div>
          {viewPaymentsList.length === 0 ? <div style={{ textAlign: 'center', padding: 24, color: '#94a3b8' }}>No payments yet.</div> : (<div style={{ overflowX: 'auto' }}><table style={S.table}><thead><tr><th style={S.th}>Date</th><th style={{ ...S.th, textAlign: 'right' }}>Amount</th><th style={S.th}>Note</th><th style={{ ...S.th, textAlign: 'center' }}>Proof</th>{user.role === 'admin' && <th style={{ ...S.th, textAlign: 'right' }}>Action</th>}</tr></thead><tbody>{viewPaymentsList.map(p => (<tr key={p.id}><td style={S.td}>{p.date}</td><td style={{ ...S.td, textAlign: 'right', fontWeight: 600, color: '#059669' }}>{fmt(p.amount)}</td><td style={S.td}>{p.note || '—'}</td><td style={{ ...S.td, textAlign: 'center' }}>{p.attachment_url ? <span style={{ cursor: 'pointer', color: accent, fontWeight: 600, fontSize: 12 }} onClick={() => setViewAttachment(p.attachment_url)}>📎 View</span> : <span style={{ color: '#cbd5e1', fontSize: 12 }}>—</span>}</td>{user.role === 'admin' && <td style={{ ...S.td, textAlign: 'right' }}><button style={S.btnSm('#fee2e2', '#dc2626')} onClick={() => deletePayment(p.id)}>Delete</button></td>}</tr>))}</tbody></table></div>)}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}><button style={S.btn('#e2e8f0', '#475569')} onClick={closeModal}>Close</button></div></>}

        {modal === 'editCommission' && <><h3 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 700 }}>Edit Commission</h3><div style={{ marginBottom: 18 }}><label style={S.label}>Amount (₹)</label><input style={S.input} type="number" value={fEditCommission} onChange={e => setFEditCommission(e.target.value)} /></div><div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}><button style={S.btn('#e2e8f0', '#475569')} onClick={closeModal}>Cancel</button><button style={S.btn('#7c3aed')} onClick={doEditCommission} disabled={saving}>{saving ? '...' : 'Save'}</button></div></>}

        {modal === 'changePassword' && <><h3 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 700 }}>🔒 Change Password</h3><div style={{ marginBottom: 12 }}><label style={S.label}>Current Password</label><input style={S.input} type="password" value={fOldPass} onChange={e => setFOldPass(e.target.value)} /></div><div style={{ marginBottom: 12 }}><label style={S.label}>New Password</label><input style={S.input} type="password" value={fNewPass} onChange={e => setFNewPass(e.target.value)} /></div><div style={{ marginBottom: 18 }}><label style={S.label}>Confirm</label><input style={S.input} type="password" value={fConfirmPass} onChange={e => setFConfirmPass(e.target.value)} /></div><div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}><button style={S.btn('#e2e8f0', '#475569')} onClick={closeModal}>Cancel</button><button style={S.btn()} onClick={changePassword} disabled={saving}>{saving ? '...' : 'Change'}</button></div></>}

        {modal === 'resetStaffPassword' && <><h3 style={{ margin: '0 0 4px', fontSize: 18, fontWeight: 700 }}>Reset Staff Password</h3><p style={{ color: '#64748b', fontSize: 13, margin: '0 0 18px' }}>{allUsers.find(u => u.id === fChangeUserId)?.name}</p><div style={{ marginBottom: 12 }}><label style={S.label}>New Password</label><input style={S.input} type="password" value={fNewPass} onChange={e => setFNewPass(e.target.value)} /></div><div style={{ marginBottom: 18 }}><label style={S.label}>Confirm</label><input style={S.input} type="password" value={fConfirmPass} onChange={e => setFConfirmPass(e.target.value)} /></div><div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}><button style={S.btn('#e2e8f0', '#475569')} onClick={closeModal}>Cancel</button><button style={S.btn('#7c3aed')} onClick={changePassword} disabled={saving}>{saving ? '...' : 'Reset'}</button></div></>}
      </div></div>)}

      {/* ATTACHMENT VIEWER */}
      {viewAttachment && (<div style={S.modalBg} onClick={() => setViewAttachment(null)}><div style={{ ...S.modalBox, maxWidth: 700, textAlign: 'center' }} onClick={e => e.stopPropagation()}><div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}><h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Payment Proof</h3><span style={{ cursor: 'pointer', fontSize: 20, color: '#94a3b8', fontWeight: 700 }} onClick={() => setViewAttachment(null)}>✕</span></div>
        {viewAttachment.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? <img src={viewAttachment} alt="Proof" style={{ maxWidth: '100%', maxHeight: '60vh', borderRadius: 8, border: '1px solid #e2e8f0' }} /> : <div style={{ padding: 36, background: '#f8fafc', borderRadius: 8 }}><div style={{ fontSize: 36, marginBottom: 12 }}>📄</div><a href={viewAttachment} target="_blank" rel="noreferrer" style={{ ...S.btn(), textDecoration: 'none', display: 'inline-flex' }}>⬇ Open PDF</a></div>}
      </div></div>)}

      {toast && <div style={S.toast(toast.type)}>{toast.msg}</div>}
    </div>
  );
}
