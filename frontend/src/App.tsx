import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  MapPin, Printer, Camera, FileText, Home, AlertTriangle,
  FileCheck, ChevronRight, ChevronLeft, RotateCcw,
  Save, List, Trash2, FolderOpen, X, Search, CheckCircle, Eye, EyeOff,
  Users, LogOut, Menu, BarChart3, Lock, Download, Copy, KeyRound,
  UserX, UserCheck, Crosshair, Shield, ShieldCheck, Plus, ArrowUp, ArrowDown, Images
} from 'lucide-react';
import { OfficialReportLayout } from './components/OfficialReportLayout';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import { IndicatorsModal } from './components/IndicatorsModal';
import logoDefesaCivil from './components/logo-defesa-civil.png';
import {
  FormData,
  SavedReport,
  FotoExtra,
  MAX_EXTRA_PHOTOS,
  PatologiaKey,
  PatologiaEntry,
  BAIRROS,
  TIPOLOGIAS,
  ORGAOS,
  PATOLOGIA_LABELS,
  initialData,
  DRAFT_LS_KEY,
} from './types';
import { formatPhone, formatCpfOrRg, exportReportsToCsv } from './utils/helpers';

const TABS = [
  {id:1,label:'Identificação',sublabel:'Solicitante e tipologia',icon:FileText},
  {id:2,label:'Edificação',sublabel:'Características e danos',icon:Home},
  {id:3,label:'Riscos e Impacto',sublabel:'Análise e população',icon:AlertTriangle},
  {id:4,label:'Medidas',sublabel:'Ações e encaminhamentos',icon:FileCheck},
  {id:5,label:'Fotos e Despacho',sublabel:'Registro fotográfico',icon:Camera},
];

// Types and constants imported from './types'

// ============================================================
// SMALL HELPERS
// ============================================================
const RadioChip = ({label,checked,onChange}:{label:React.ReactNode;checked:boolean;onChange:()=>void}) => (
  <label className={`option-chip${checked?' selected':''}`} onClick={onChange}>
    <span style={{width:14,height:14,borderRadius:'50%',border:`2px solid ${checked?'var(--brand)':'var(--gray-300)'}`,background:checked?'var(--brand)':'white',flexShrink:0,display:'inline-block'}}/>
    {label}
  </label>
);

const CheckChip = ({label,checked,onChange}:{label:React.ReactNode;checked:boolean;onChange:()=>void}) => (
  <label className={`option-chip${checked?' selected':''}`} onClick={onChange}>
    <span style={{width:14,height:14,borderRadius:3,border:`2px solid ${checked?'var(--brand)':'var(--gray-300)'}`,background:checked?'var(--brand)':'white',flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center'}}>
      {checked&&<span style={{width:7,height:7,background:'white',borderRadius:1,display:'block'}}/>}
    </span>
    {label}
  </label>
);

const SectionHeader = ({num,title}:{num:number;title:string}) => (
  <div className="section-header">
    <div className="section-header-num">{num}</div>
    <h3>{title}</h3>
  </div>
);

const Field = ({label,children,fullWidth=false}:{label:string;children:React.ReactNode;fullWidth?:boolean}) => (
  <div className={`form-group${fullWidth?' full-width':''}`}>
    <label className="form-label">{label}</label>
    {children}
  </div>
);

// ============================================================
// AGENTS MANAGEMENT PANEL (ADMIN ONLY)
// ============================================================
const AgentsManagementPanel = ({
  token, currentUser, onClose
}:{
  token: string;
  currentUser: any;
  onClose: () => void;
}) => {
  const [agents, setAgents] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [matricula, setMatricula] = useState('');
  const [role, setRole] = useState('AGENT');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const fetchAgents = useCallback(async () => {
    try {
      const res = await fetch('/api/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setAgents(data);
      }
    } catch (err) {
      console.error('Failed to fetch agents:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const showTempSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3500);
  };

  const handleAddAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!name.trim() || !matricula.trim()) {
      setError('Nome e Matrícula são obrigatórios.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: name.trim(), matricula: matricula.trim(), role })
      });
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(resData.error || 'Erro ao adicionar agente.');
        return;
      }
      showTempSuccess('Agente cadastrado com sucesso!');
      setName('');
      setMatricula('');
      setRole('AGENT');
      fetchAgents();
    } catch {
      setError('Erro de conexão ao cadastrar agente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleRole = async (agent: any) => {
    const isAdmin = agent.role === 'ADMIN';
    const targetRole = isAdmin ? 'AGENT' : 'ADMIN';
    const actionLabel = isAdmin
      ? `remover perfil Administrador de ${agent.name} (voltar para Agente)`
      : `promover ${agent.name} para Administrador`;
    if (!window.confirm(`Deseja ${actionLabel}?`)) return;
    setError(null);
    setSuccess(null);
    setBusyId(agent.id);
    try {
      const res = await fetch(`/api/users/${agent.id}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: targetRole })
      });
      if (res.status === 404) {
        setError('Alteração de perfil ainda não está disponível nesta versão do servidor.');
        return;
      }
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(resData.error || 'Erro ao alterar perfil do agente.');
        return;
      }
      showTempSuccess(
        targetRole === 'ADMIN'
          ? `${agent.name} promovido a Administrador!`
          : `${agent.name} alterado para Agente.`
      );
      fetchAgents();
    } catch {
      setError('Erro de conexão ao alterar perfil.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (agent: any) => {
    const isActive = agent.active !== false;
    const actionLabel = isActive ? 'desativar' : 'reativar';
    if (!window.confirm(`Deseja ${actionLabel} o acesso de ${agent.name}?`)) return;
    setError(null);
    setSuccess(null);
    setBusyId(agent.id);
    try {
      const res = await fetch(`/api/users/${agent.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ active: !isActive })
      });
      if (res.status === 404) {
        setError('Ativação/desativação ainda não está disponível nesta versão do servidor.');
        return;
      }
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(resData.error || 'Erro ao alterar status do agente.');
        return;
      }
      showTempSuccess(isActive ? 'Acesso desativado com histórico preservado.' : 'Acesso reativado com sucesso!');
      fetchAgents();
    } catch {
      setError('Erro de conexão ao atualizar status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetAgentPassword = async (agent: any) => {
    if (!window.confirm(`Liberar redefinição de senha para ${agent.name} (${agent.matricula})?`)) return;
    setError(null);
    setSuccess(null);
    setBusyId(agent.id);
    try {
      const res = await fetch(`/api/users/${agent.id}/reset-password`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 404) {
        setError('Liberação de redefinição ainda não está disponível nesta versão do servidor.');
        return;
      }
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(resData.error || 'Erro ao liberar redefinição de senha.');
        return;
      }
      showTempSuccess(resData.message || 'Redefinição de senha liberada.');
      fetchAgents();
    } catch {
      setError('Erro de conexão ao liberar redefinição.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAgent = async (agent: any) => {
    if (agent.reportsCount && agent.reportsCount > 0) {
      setError(`Este agente possui ${agent.reportsCount} relatório(s) salvo(s). Use "Desativar" em vez de excluir para preservar o acervo oficial.`);
      return;
    }
    if (!window.confirm(`Excluir permanentemente o agente ${agent.name}?`)) return;
    setError(null);
    setSuccess(null);
    setBusyId(agent.id);
    try {
      const res = await fetch(`/api/users/${agent.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(resData.error || 'Erro ao excluir agente.');
        return;
      }
      showTempSuccess('Agente excluído com sucesso!');
      fetchAgents();
    } catch {
      setError('Erro de conexão ao excluir agente.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{
      position:'fixed',inset:0,zIndex:160,display:'flex',alignItems:'stretch',
    }}>
      {/* Overlay */}
      <div style={{flex:1,background:'rgba(0,0,0,.45)',backdropFilter:'blur(4px)'}} onClick={onClose}/>

      {/* Panel */}
      <div style={{
        width:'min(520px, 100vw)',background:'white',display:'flex',flexDirection:'column',
        boxShadow:'-8px 0 40px rgba(0,0,0,.2)',
        animation:'slideIn .25s ease',
      }}>
        {/* Header */}
        <div style={{
          padding:'20px 24px 16px',borderBottom:'1px solid var(--gray-200)',
          display:'flex',justifyContent:'space-between',alignItems:'center',
          background:'var(--gray-50)',
        }}>
          <div>
            <div style={{fontWeight:800,fontSize:'1rem',color:'var(--gray-800)'}}>Gerenciar Agentes</div>
            <div style={{fontSize:'0.75rem',color:'var(--gray-400)',marginTop:2}}>{agents.length} agente(s) cadastrado(s)</div>
          </div>
          <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',padding:6,borderRadius:6,color:'var(--gray-500)',display:'flex'}}>
            <X size={20}/>
          </button>
        </div>

        {/* Add Agent Form */}
        <div style={{padding:'20px 24px',borderBottom:'1px solid var(--gray-100)',background:'#fafafa'}}>
          <div style={{fontWeight:700,fontSize:'0.82rem',color:'var(--gray-700)',marginBottom:12}}>Cadastrar Novo Agente</div>

          {error && (
            <div style={{padding:'8px 12px',background:'#fef2f2',border:'1px solid #fecaca',borderRadius:6,color:'#b91c1c',fontSize:'0.75rem',marginBottom:12,fontWeight:500}}>
              {error}
            </div>
          )}
          {success && (
            <div style={{padding:'8px 12px',background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:6,color:'#15803d',fontSize:'0.75rem',marginBottom:12,fontWeight:500}}>
              {success}
            </div>
          )}

          <form onSubmit={handleAddAgent} style={{display:'flex',flexDirection:'column',gap:10}}>
            <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>
              <div style={{flex:1,minWidth:140}}>
                <label style={{fontSize:'0.7rem',fontWeight:600,color:'var(--gray-500)',display:'block',marginBottom:4}}>Matrícula</label>
                <input
                  value={matricula}
                  onChange={e=>setMatricula(e.target.value)}
                  placeholder="Ex: 12345"
                  style={{width:'100%',padding:'8px 10px',border:'1px solid var(--gray-200)',borderRadius:6,fontSize:'0.8rem',outline:'none',background:'white'}}
                />
              </div>
              <div style={{width:140}}>
                <label style={{fontSize:'0.7rem',fontWeight:600,color:'var(--gray-500)',display:'block',marginBottom:4}}>Perfil</label>
                <select
                  value={role}
                  onChange={e=>setRole(e.target.value)}
                  style={{width:'100%',padding:'8px 10px',border:'1px solid var(--gray-200)',borderRadius:6,fontSize:'0.8rem',outline:'none',background:'white'}}
                >
                  <option value="AGENT">Agente</option>
                  <option value="ADMIN">Administrador</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{fontSize:'0.7rem',fontWeight:600,color:'var(--gray-500)',display:'block',marginBottom:4}}>Nome do Agente</label>
              <input
                value={name}
                onChange={e=>setName(e.target.value)}
                placeholder="Nome completo"
                style={{width:'100%',padding:'8px 10px',border:'1px solid var(--gray-200)',borderRadius:6,fontSize:'0.8rem',outline:'none',background:'white'}}
              />
            </div>

            <button type="submit" disabled={isSubmitting} className="btn btn-primary" style={{marginTop:4,padding:'8px 16px',width:'100%',justifyContent:'center'}}>
              {isSubmitting ? 'Adicionando...' : 'Adicionar Agente'}
            </button>
          </form>
        </div>

        {/* Agents List */}
        <div style={{flex:1,overflowY:'auto',padding:'10px 0'}}>
          {agents.map(a => {
            const isActive = a.active !== false;
            const isBusy = busyId === a.id;
            return (
              <div key={a.id} style={{
                padding:'12px 20px',borderBottom:'1px solid var(--gray-100)',
                display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:10,
                opacity: isActive ? 1 : 0.72,
              }}>
                <div style={{minWidth:0,flex:1}}>
                  <div style={{fontWeight:700,fontSize:'0.85rem',color:'var(--gray-800)',display:'flex',alignItems:'center',gap:6,flexWrap:'wrap'}}>
                    <span>{a.name}</span>
                    {a.role === 'ADMIN' && (
                      <span style={{fontSize:'0.62rem',background:'var(--brand)',color:'white',padding:'1px 6px',borderRadius:4,fontWeight:700}}>
                        Admin
                      </span>
                    )}
                    <span style={{
                      fontSize:'0.62rem',
                      background: isActive ? '#dcfce7' : '#fee2e2',
                      color: isActive ? '#15803d' : '#b91c1c',
                      padding:'1px 6px',
                      borderRadius:4,
                      fontWeight:700
                    }}>
                      {isActive ? 'Ativo' : 'Desativado'}
                    </span>
                    {a.mustChangePassword && (
                      <span style={{
                        fontSize:'0.62rem',
                        background:'#fff7ed',
                        color:'#c2410c',
                        border:'1px solid #fed7aa',
                        padding:'1px 6px',
                        borderRadius:4,
                        fontWeight:700
                      }}>
                        Aguardando 1º acesso
                      </span>
                    )}
                  </div>
                  <div style={{fontSize:'0.74rem',color:'var(--gray-500)',marginTop:3,display:'flex',gap:10,flexWrap:'wrap'}}>
                    <span>Matrícula: <strong style={{color:'var(--gray-700)'}}>{a.matricula}</strong></span>
                    {typeof a.reportsCount === 'number' && (
                      <span>• {a.reportsCount} relatório(s)</span>
                    )}
                  </div>
                </div>

                {a.id !== currentUser?.id && (
                  <div style={{display:'flex',gap:5,flexShrink:0}}>
                    <button
                      onClick={() => handleToggleRole(a)}
                      disabled={isBusy}
                      style={{
                        background: a.role === 'ADMIN' ? '#eff6ff' : '#f5f3ff',
                        border: `1px solid ${a.role === 'ADMIN' ? '#bfdbfe' : '#ddd6fe'}`,
                        borderRadius:6,cursor:isBusy?'not-allowed':'pointer',
                        color: a.role === 'ADMIN' ? '#1d4ed8' : '#6d28d9',
                        padding:'6px 8px',display:'flex',alignItems:'center',
                      }}
                      title={a.role === 'ADMIN' ? 'Alterar para Agente' : 'Promover a Administrador'}
                    >
                      {a.role === 'ADMIN' ? <ShieldCheck size={13}/> : <Shield size={13}/>}
                    </button>
                    <button
                      onClick={() => handleResetAgentPassword(a)}
                      disabled={isBusy}
                      style={{
                        background:'#fff7ed',border:'1px solid #fed7aa',
                        borderRadius:6,cursor:isBusy?'not-allowed':'pointer',color:'#c2410c',
                        padding:'6px 8px',display:'flex',alignItems:'center',
                      }}
                      title="Liberar redefinição de senha (1º acesso)"
                    >
                      <KeyRound size={13}/>
                    </button>
                    <button
                      onClick={() => handleToggleStatus(a)}
                      disabled={isBusy}
                      style={{
                        background: isActive ? '#f1f5f9' : '#f0fdf4',
                        border: `1px solid ${isActive ? '#cbd5e1' : '#bbf7d0'}`,
                        borderRadius:6,cursor:isBusy?'not-allowed':'pointer',
                        color: isActive ? '#475569' : '#15803d',
                        padding:'6px 8px',display:'flex',alignItems:'center',
                      }}
                      title={isActive ? 'Desativar acesso (mantém relatórios)' : 'Reativar acesso'}
                    >
                      {isActive ? <UserX size={13}/> : <UserCheck size={13}/>}
                    </button>
                    <button
                      onClick={() => handleDeleteAgent(a)}
                      disabled={isBusy}
                      style={{
                        background:'#fef2f2',border:'1px solid #fecaca',
                        borderRadius:6,cursor:isBusy?'not-allowed':'pointer',color:'#dc2626',
                        padding:'6px 8px',display:'flex',alignItems:'center',
                        opacity: a.reportsCount > 0 ? 0.5 : 1
                      }}
                      title={a.reportsCount > 0 ? 'Possui relatórios — use Desativar' : 'Remover Agente'}
                    >
                      <Trash2 size={13}/>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// SAVED REPORTS PANEL
// ============================================================
const SavedReportsPanel = ({
  reports, onLoad, onPreview, onDuplicate, onDelete, onClose, searchTerm, onSearch, globalCount, isAgent, loadingReportId
}:{
  reports:SavedReport[];
  onLoad:(r:SavedReport)=>void;
  onPreview:(r:SavedReport)=>void;
  onDuplicate:(r:SavedReport)=>void;
  onDelete:(id:string)=>void;
  onClose:()=>void;
  searchTerm:string;
  onSearch:(v:string)=>void;
  globalCount:number;
  isAgent:boolean;
  loadingReportId:string|null;
}) => {
  const [filterYear, setFilterYear] = useState('');
  const [filterRegional, setFilterRegional] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [onlyInterdicao, setOnlyInterdicao] = useState(false);

  const years = useMemo(() => {
    const s = new Set<string>();
    reports.forEach(r => { if (r.ano) s.add(String(r.ano)); });
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [reports]);

  const regionais = useMemo(() => {
    const s = new Set<string>();
    reports.forEach(r => { if (r.regional) s.add(r.regional); });
    return Array.from(s).sort();
  }, [reports]);

  const categorias = useMemo(() => {
    const s = new Set<string>();
    reports.forEach(r => { if (r.eventoCat) s.add(r.eventoCat); });
    return Array.from(s).sort();
  }, [reports]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return reports.filter(r => {
      if (filterYear && String(r.ano) !== filterYear) return false;
      if (filterRegional && r.regional !== filterRegional) return false;
      if (filterCat && r.eventoCat !== filterCat) return false;
      if (onlyInterdicao) {
        const meds = Array.isArray(r.medidas) ? r.medidas : [];
        if (!meds.some(m => m.toLowerCase().includes('interdição'))) return false;
      }
      if (!q) return true;
      return (
        (r.numero||'').toLowerCase().includes(q) ||
        (r.solicitante||'').toLowerCase().includes(q) ||
        (r.bairro||'').toLowerCase().includes(q) ||
        (r.endereco||'').toLowerCase().includes(q) ||
        (r.eventoCat||'').toLowerCase().includes(q) ||
        (r.regional||'').toLowerCase().includes(q)
      );
    });
  }, [reports, searchTerm, filterYear, filterRegional, filterCat, onlyInterdicao]);

  const hasFilters = Boolean(searchTerm || filterYear || filterRegional || filterCat || onlyInterdicao);

  return (
    <div style={{
      position:'fixed',inset:0,zIndex:160,display:'flex',alignItems:'stretch',
    }}>
      {/* Overlay */}
      <div style={{flex:1,background:'rgba(0,0,0,.45)',backdropFilter:'blur(4px)'}} onClick={onClose}/>

      {/* Panel */}
      <div style={{
        width:'min(540px, 100vw)',background:'white',display:'flex',flexDirection:'column',
        boxShadow:'-8px 0 40px rgba(0,0,0,.2)',
        animation:'slideIn .25s ease',
      }}>
        {/* Header */}
        <div style={{
          padding:'18px 22px 14px',borderBottom:'1px solid var(--gray-200)',
          display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,
          background:'var(--gray-50)',
        }}>
          <div>
            <div style={{fontWeight:800,fontSize:'1rem',color:'var(--gray-800)'}}>Relatórios Salvos</div>
            <div style={{fontSize:'0.74rem',color:'var(--gray-400)',marginTop:2}}>
              {filtered.length} de {reports.length} relatório(s) {isAgent && `(${globalCount} no sistema)`}
            </div>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <button
              onClick={() => exportReportsToCsv(filtered)}
              disabled={filtered.length === 0}
              className="btn btn-secondary"
              style={{padding:'6px 10px',fontSize:'0.72rem'}}
              title="Exportar relatórios filtrados para CSV / Excel"
            >
              <Download size={13}/> CSV
            </button>
            <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',padding:6,borderRadius:6,color:'var(--gray-500)',display:'flex'}}>
              <X size={20}/>
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div style={{padding:'12px 20px',borderBottom:'1px solid var(--gray-100)',display:'flex',flexDirection:'column',gap:8}}>
          <div style={{display:'flex',alignItems:'center',gap:8,background:'var(--gray-100)',borderRadius:8,padding:'8px 12px'}}>
            <Search size={15} color="var(--gray-400)"/>
            <input
              value={searchTerm}
              onChange={e=>onSearch(e.target.value)}
              placeholder="Buscar por nº, solicitante, bairro, endereço..."
              style={{border:'none',background:'transparent',fontSize:'0.82rem',color:'var(--gray-800)',outline:'none',flex:1}}
            />
            {searchTerm && (
              <button onClick={()=>onSearch('')} style={{background:'none',border:'none',cursor:'pointer',color:'var(--gray-400)',display:'flex'}}>
                <X size={14}/>
              </button>
            )}
          </div>

          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6}}>
            <select
              value={filterYear}
              onChange={e=>setFilterYear(e.target.value)}
              style={{padding:'6px 8px',border:'1px solid var(--gray-200)',borderRadius:6,fontSize:'0.74rem',color:'var(--gray-700)',background:'white'}}
            >
              <option value="">Todos os anos</option>
              {years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <select
              value={filterRegional}
              onChange={e=>setFilterRegional(e.target.value)}
              style={{padding:'6px 8px',border:'1px solid var(--gray-200)',borderRadius:6,fontSize:'0.74rem',color:'var(--gray-700)',background:'white'}}
            >
              <option value="">Todas as regionais</option>
              {regionais.map(reg => <option key={reg} value={reg}>{reg}</option>)}
            </select>
          </div>

          <div style={{display:'flex',gap:6,alignItems:'center',flexWrap:'wrap'}}>
            <select
              value={filterCat}
              onChange={e=>setFilterCat(e.target.value)}
              style={{flex:1,minWidth:150,padding:'6px 8px',border:'1px solid var(--gray-200)',borderRadius:6,fontSize:'0.74rem',color:'var(--gray-700)',background:'white'}}
            >
              <option value="">Todas as categorias COBRADE</option>
              {categorias.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setOnlyInterdicao(v => !v)}
              style={{
                padding:'6px 10px',borderRadius:6,fontSize:'0.72rem',fontWeight:600,cursor:'pointer',
                border:`1px solid ${onlyInterdicao ? '#ea580c' : 'var(--gray-200)'}`,
                background: onlyInterdicao ? '#fff7ed' : 'white',
                color: onlyInterdicao ? '#c2410c' : 'var(--gray-600)',
              }}
            >
              Interdições
            </button>
            {hasFilters && (
              <button
                type="button"
                onClick={() => { onSearch(''); setFilterYear(''); setFilterRegional(''); setFilterCat(''); setOnlyInterdicao(false); }}
                style={{padding:'6px 8px',background:'none',border:'none',color:'var(--brand)',fontSize:'0.72rem',fontWeight:600,cursor:'pointer'}}
              >
                Limpar
              </button>
            )}
          </div>
        </div>

        {/* List */}
        <div style={{flex:1,overflowY:'auto',padding:'8px 0'}}>
          {filtered.length===0?(
            <div style={{textAlign:'center',padding:'48px 24px',color:'var(--gray-400)'}}>
              <FolderOpen size={40} style={{opacity:.3,marginBottom:12}}/>
              <div style={{fontWeight:600,marginBottom:4}}>Nenhum relatório encontrado</div>
              <div style={{fontSize:'0.78rem'}}>{hasFilters ? 'Ajuste os filtros para ver mais resultados' : 'Salve um relatório para aparecer aqui'}</div>
            </div>
          ):filtered.map(r => {
            const isBusy = loadingReportId === r._id;
            const hasInterdicao = Array.isArray(r.medidas) && r.medidas.some(m => m.toLowerCase().includes('interdição'));
            return (
              <div key={r._id} style={{
                padding:'14px 20px',borderBottom:'1px solid var(--gray-100)',
                display:'flex',flexDirection:'column',gap:8,
                transition:'background .12s',
              }}
                onMouseEnter={e=>(e.currentTarget.style.background='var(--gray-50)')}
                onMouseLeave={e=>(e.currentTarget.style.background='white')}
              >
                <div style={{flex:1,minWidth:0,cursor:'pointer'}} onClick={()=>!isBusy && onLoad(r)}>
                  <div style={{display:'flex',alignItems:'center',gap:6,marginBottom:4,flexWrap:'wrap'}}>
                    <span style={{
                      background:'linear-gradient(135deg,var(--brand),var(--brand-light))',
                      color:'white',borderRadius:5,padding:'2px 8px',
                      fontSize:'0.7rem',fontWeight:700,whiteSpace:'nowrap',
                    }}>
                      RPR {r.numero||'S/N'}/{r.ano}
                    </span>
                    {hasInterdicao && (
                      <span style={{background:'#fef2f2',color:'#b91c1c',border:'1px solid #fecaca',borderRadius:4,padding:'1px 6px',fontSize:'0.64rem',fontWeight:700}}>
                        Interdição
                      </span>
                    )}
                    <span style={{fontSize:'0.7rem',color:'var(--gray-400)'}}>
                      {r._savedAt ? new Date(r._savedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}) : ''}
                    </span>
                  </div>
                  <div style={{fontWeight:600,fontSize:'0.85rem',color:'var(--gray-800)',marginBottom:2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                    {r.solicitante||'Sem solicitante'}
                  </div>
                  <div style={{fontSize:'0.74rem',color:'var(--gray-500)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                    {[r.endereco,r.bairro,r.regional].filter(Boolean).join(' – ')||'Endereço não informado'}
                  </div>
                  {r.userName && (
                    <div style={{fontSize:'0.69rem',color:'var(--gray-400)',marginTop:2}}>
                      Elaborado por: <span style={{fontWeight:600,color:'var(--gray-600)'}}>{r.userName} ({r.userMatricula})</span>
                    </div>
                  )}
                  {r.eventoCat&&(
                    <div style={{fontSize:'0.7rem',color:'var(--brand)',marginTop:3,fontWeight:500}}>{r.eventoCat}</div>
                  )}
                </div>

                <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                  <button
                    onClick={()=>onLoad(r)}
                    disabled={isBusy}
                    style={{
                      display:'flex',alignItems:'center',gap:4,padding:'5px 10px',
                      background:'var(--gray-100)',border:'1px solid var(--gray-200)',
                      borderRadius:6,cursor:isBusy?'not-allowed':'pointer',fontSize:'0.72rem',fontWeight:600,color:'var(--gray-700)',
                    }}
                    title="Abrir / Editar"
                  >
                    <FolderOpen size={12}/> {isBusy ? 'Abrindo...' : 'Editar'}
                  </button>
                  <button
                    onClick={()=>onPreview(r)}
                    disabled={isBusy}
                    style={{
                      display:'flex',alignItems:'center',gap:4,padding:'5px 10px',
                      background:'#eff6ff',border:'1px solid #bfdbfe',
                      borderRadius:6,cursor:isBusy?'not-allowed':'pointer',fontSize:'0.72rem',fontWeight:600,color:'#1d4ed8',
                    }}
                    title="Visualizar / Gerar PDF direto"
                  >
                    <Printer size={12}/> PDF
                  </button>
                  <button
                    onClick={()=>onDuplicate(r)}
                    disabled={isBusy}
                    style={{
                      display:'flex',alignItems:'center',gap:4,padding:'5px 10px',
                      background:'#f0fdf4',border:'1px solid #bbf7d0',
                      borderRadius:6,cursor:isBusy?'not-allowed':'pointer',fontSize:'0.72rem',fontWeight:600,color:'#15803d',
                    }}
                    title="Duplicar endereço/evento como base para novo relatório"
                  >
                    <Copy size={12}/> Duplicar
                  </button>
                  <button
                    onClick={e=>{e.stopPropagation();onDelete(r._id);}}
                    disabled={isBusy}
                    style={{
                      display:'flex',alignItems:'center',padding:'5px 8px',marginLeft:'auto',
                      background:'#fef2f2',border:'1px solid #fecaca',
                      borderRadius:6,cursor:isBusy?'not-allowed':'pointer',color:'#dc2626',
                    }}
                    title="Excluir"
                  >
                    <Trash2 size={12}/>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('coepdc_token'));
  const [currentUser, setCurrentUser] = useState<{ id: string; matricula: string; name: string; role: string } | null>(
    JSON.parse(localStorage.getItem('coepdc_user') || 'null')
  );
  const [authMode, setAuthMode] = useState<'login' | 'forgot_password' | 'app'>(
    localStorage.getItem('coepdc_token') ? 'app' : 'login'
  );

  const [loginMatricula, setLoginMatricula] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  const [resetMatricula, setResetMatricula] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');

  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showResetPass, setShowResetPass] = useState(false);
  const [showResetConfirmPass, setShowResetConfirmPass] = useState(false);

  const [showAgentsPanel, setShowAgentsPanel] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showIndicators, setShowIndicators] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [data, setData] = useState<FormData>({
    ...initialData,
    equipe: currentUser ? `${currentUser.name} (Matrícula: ${currentUser.matricula})` : ''
  });
  const [activeTab, setActiveTab] = useState(1);
  const [showReports, setShowReports] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [globalCount, setGlobalCount] = useState<number>(0);
  const [saveToast, setSaveToast] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadingReportId, setLoadingReportId] = useState<string | null>(null);
  const [previewReport, setPreviewReport] = useState<{
    data: FormData;
    reportId?: string | null;
    savedAt?: string | null;
    updatedAt?: string | null;
    isCurrentForm?: boolean;
  } | null>(null);
  const [editingId, setEditingId] = useState<string|null>(null);
  const [editingMeta, setEditingMeta] = useState<{ savedAt?: string | null; updatedAt?: string | null } | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [pendingDraft, setPendingDraft] = useState<{ data: FormData; savedAt: string; withoutPhotos?: boolean } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [showExtraPhotosSection, setShowExtraPhotosSection] = useState(false);
  const [extraPhotoNotice, setExtraPhotoNotice] = useState<string | null>(null);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [validationModalErrors, setValidationModalErrors] = useState<string[] | null>(null);
  const skipDirtyRef = useRef(true);

  // Helper de validação dos campos obrigatórios
  const getValidationErrors = useCallback((formData: FormData) => {
    const errs: { field: string; message: string; tab: number }[] = [];

    // Matriz de Danos e Vícios Construtivos (Seção 4 / Aba 2)
    (Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).forEach(key => {
      const p = formData.patologias[key];
      const isChecked = Boolean(p.F || p.S || p.Q || p.C || p.B || p.L);
      if (isChecked && (!p.obs || !p.obs.trim())) {
        errs.push({
          field: `patologia_${key}`,
          message: `4. Matriz de Danos: Observação obrigatória para "${PATOLOGIA_LABELS[key]}". Detalhe a percepção de risco.`,
          tab: 2
        });
      }
    });

    // Informações Complementares / Orientações / Nexo Causal (Seção 8 / Aba 4)
    if (!formData.parecer || !formData.parecer.trim()) {
      errs.push({
        field: 'parecer',
        message: '8. Informações Complementares / Orientações à família/solicitante / Nexo Causal é de preenchimento obrigatório.',
        tab: 4
      });
    }

    return errs;
  }, []);

  // Define equipe padrão ao logar ou limpar o formulário
  useEffect(() => {
    if (currentUser && !editingId && !data.equipe) {
      skipDirtyRef.current = true;
      setData(prev => ({
        ...prev,
        equipe: `${currentUser.name} (Matrícula: ${currentUser.matricula})`
      }));
    }
  }, [currentUser, editingId, data.equipe]);

  // Verifica se há rascunho automático salvo localmente
  useEffect(() => {
    if (authMode !== 'app' || editingId) return;
    try {
      const raw = localStorage.getItem(DRAFT_LS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.data && typeof parsed.data === 'object') {
        const d = parsed.data as FormData;
        const hasContent = Boolean(
          d.solicitante?.trim() || d.endereco?.trim() || d.bairro?.trim() ||
          d.eventoCat?.trim() || d.parecer?.trim() || d.foto1
        );
        if (hasContent) {
          setPendingDraft(parsed);
        }
      }
    } catch {
      // ignora JSON inválido
    }
  }, [authMode, editingId]);

  // Rascunho automático no localStorage (debounce 800ms) quando usuário edita um novo relatório
  useEffect(() => {
    if (authMode !== 'app' || editingId) return;
    if (skipDirtyRef.current) {
      skipDirtyRef.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const payload = { data, savedAt: new Date().toISOString() };
      try {
        localStorage.setItem(DRAFT_LS_KEY, JSON.stringify(payload));
      } catch {
        try {
          const withoutPhotosData: FormData = {
            ...data,
            foto1: null, foto2: null, foto3: null, foto4: null,
            fotosExtras: []
          };
          localStorage.setItem(DRAFT_LS_KEY, JSON.stringify({
            data: withoutPhotosData,
            savedAt: payload.savedAt,
            withoutPhotos: true
          }));
        } catch {
          // armazenamento cheio, ignora silenciosamente
        }
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [data, authMode, editingId]);

  // Aviso ao tentar fechar/recarregar página com alterações não salvas
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const handleLogout = useCallback(() => {
    setToken(null);
    setCurrentUser(null);
    setAuthMode('login');
    localStorage.removeItem('coepdc_token');
    localStorage.removeItem('coepdc_user');
    setSavedReports([]);
    setGlobalCount(0);
    setEditingId(null);
    setEditingMeta(null);
    setIsDirty(false);
    skipDirtyRef.current = true;
    setData(initialData);
    setShowReports(false);
    setShowAgentsPanel(false);
    setShowChangePassword(false);
    setShowIndicators(false);
    setPreviewReport(null);
    setMobileMenuOpen(false);
  }, []);

  const fetchGlobalCount = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/dashboard/stats', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const stats = await res.json();
        setGlobalCount(stats.total);
      }
    } catch (err) {
      console.error('Failed to fetch global count:', err);
    }
  }, [token, handleLogout]);

  const fetchReports = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/reports?summary=1', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const reportsData = await res.json();
        setSavedReports(reportsData);
      }
      // Also fetch the global count of reports
      await fetchGlobalCount();
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    }
  }, [token, handleLogout, fetchGlobalCount]);

  // Busca relatório completo sob demanda quando a lista veio resumida (?summary=1)
  const fetchFullReport = useCallback(async (r: SavedReport): Promise<SavedReport | null> => {
    if (!r._isSummary || !token) return r;
    setLoadingReportId(r._id);
    try {
      const res = await fetch(`/api/reports/${r._id}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return null;
      }
      if (!res.ok) {
        alert('Não foi possível carregar os detalhes completos do relatório.');
        return null;
      }
      return await res.json();
    } catch {
      alert('Erro de conexão ao carregar o relatório completo.');
      return null;
    } finally {
      setLoadingReportId(null);
    }
  }, [token, handleLogout]);

  useEffect(() => {
    if (token && authMode === 'app') {
      fetchReports();
    }
  }, [token, authMode, fetchReports]);

  // Fetch the next available report number when creating a new report or changing the year
  useEffect(() => {
    if (!editingId && token && data.ano) {
      const fetchNextNumber = async () => {
        try {
          const res = await fetch(`/api/reports/next-number?ano=${data.ano}`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          if (res.ok) {
            const result = await res.json();
            skipDirtyRef.current = true;
            setData(prev => ({ ...prev, numero: result.nextNumero }));
          }
        } catch (err) {
          console.error("Error fetching next number:", err);
        }
      };
      fetchNextNumber();
    }
  }, [editingId, data.ano, token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!loginMatricula || !loginPassword) {
      setAuthError('Preencha a matrícula e a senha.');
      return;
    }
    setIsAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricula: loginMatricula.trim(), password: loginPassword })
      });
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(resData.error || 'Erro ao realizar login.');
        return;
      }
      localStorage.setItem('coepdc_token', resData.token);
      localStorage.setItem('coepdc_user', JSON.stringify(resData.user));
      setToken(resData.token);
      setCurrentUser(resData.user);
      setAuthMode('app');
      setLoginMatricula('');
      setLoginPassword('');
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    if (!resetMatricula || !resetPassword || !resetConfirmPassword) {
      setAuthError('Todos os campos são obrigatórios.');
      return;
    }
    if (resetPassword.length < 6) {
      setAuthError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (resetPassword !== resetConfirmPassword) {
      setAuthError('As senhas não coincidem.');
      return;
    }
    setIsAuthLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ matricula: resetMatricula.trim(), newPassword: resetPassword })
      });
      const resData = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(resData.error || 'Erro ao redefinir a senha.');
        return;
      }
      setAuthSuccess('Senha definida com sucesso! Faça login.');
      setResetMatricula('');
      setResetPassword('');
      setResetConfirmPassword('');
      setTimeout(() => {
        setAuthSuccess(null);
        setAuthMode('login');
      }, 2000);
    } catch {
      setAuthError('Erro de conexão com o servidor.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSave = async () => {
    if (isSaving) return;
    const errors = getValidationErrors(data);
    if (errors.length > 0) {
      setValidationAttempted(true);
      setValidationModalErrors(errors.map(e => e.message));
      setActiveTab(errors[0].tab);
      return;
    }
    setValidationModalErrors(null);
    setIsSaving(true);

    try {
      const method = editingId ? 'PUT' : 'POST';
      const url = editingId ? `/api/reports/${editingId}` : '/api/reports';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
      });

      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }

      if (res.ok) {
        const savedReport = await res.json();
        setSaveToast(true);
        setTimeout(() => setSaveToast(false), 2500);
        setIsDirty(false);
        localStorage.removeItem(DRAFT_LS_KEY);
        setPendingDraft(null);

        if (savedReport.numero) {
          skipDirtyRef.current = true;
          setData(prev => ({ ...prev, numero: savedReport.numero, ano: savedReport.ano || prev.ano }));
        }

        setEditingMeta({
          savedAt: savedReport._savedAt || null,
          updatedAt: savedReport._updatedAt || null
        });

        await fetchReports();

        if (!editingId) {
          setEditingId(savedReport._id);
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Erro ao salvar relatório: ${errData.error || 'Erro desconhecido'}`);
      }
    } catch (err) {
      console.error('Save failed:', err);
      alert('Erro de conexão ao salvar relatório.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadReport = async (r: SavedReport) => {
    const full = await fetchFullReport(r);
    if (!full) return;
    const { _id, _savedAt, _updatedAt, _updatedBy, _isSummary, hasPhotos, photosCount, userId, userName, userMatricula, ...formData } = full;
    skipDirtyRef.current = true;
    const loadedExtras = Array.isArray(formData.fotosExtras) ? formData.fotosExtras : [];
    setData({ ...initialData, ...(formData as FormData), fotosExtras: loadedExtras });
    setShowExtraPhotosSection(loadedExtras.length > 0);
    setExtraPhotoNotice(null);
    setEditingId(_id);
    setEditingMeta({ savedAt: _savedAt, updatedAt: _updatedAt || null });
    setIsDirty(false);
    setPendingDraft(null);
    setValidationAttempted(false);
    setValidationModalErrors(null);
    setShowReports(false);
    setActiveTab(1);
  };

  const handlePreviewSavedReport = async (r: SavedReport) => {
    const full = await fetchFullReport(r);
    if (!full) return;
    const { _id, _savedAt, _updatedAt, _updatedBy, _isSummary, hasPhotos, photosCount, userId, userName, userMatricula, ...formData } = full;
    setPreviewReport({
      data: { ...initialData, ...(formData as FormData) },
      reportId: _id,
      savedAt: _savedAt,
      updatedAt: _updatedAt || null,
      isCurrentForm: false
    });
  };

  const handleDuplicateReport = (r: SavedReport) => {
    if (isDirty && !window.confirm('Substituir os dados atuais não salvos por uma cópia deste relatório?')) {
      return;
    }
    skipDirtyRef.current = false;
    setData({
      ...initialData,
      endereco: r.endereco || '',
      coordenadas: r.coordenadas || '',
      bairro: r.bairro || '',
      regional: r.regional || '',
      pontoRef: r.pontoRef || '',
      eventoCat: r.eventoCat || '',
      eventoSub: r.eventoSub || '',
      uso: r.uso || '',
      construcao: r.construcao || '',
      situacaoGeo: r.situacaoGeo || '',
      equipe: currentUser ? `${currentUser.name} (Matrícula: ${currentUser.matricula})` : (r.equipe || ''),
      ano: new Date().getFullYear().toString(),
      data: new Date().toISOString().split('T')[0],
      numero: '',
      fotosExtras: [],
    });
    setShowExtraPhotosSection(false);
    setExtraPhotoNotice(null);
    setEditingId(null);
    setEditingMeta(null);
    setIsDirty(true);
    setValidationAttempted(false);
    setValidationModalErrors(null);
    setShowReports(false);
    setActiveTab(1);
  };

  const handleDeleteReport = async (id: string) => {
    if (!window.confirm('Excluir este relatório permanentemente?')) return;
    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }

      if (res.ok) {
        await fetchReports();
        if (editingId === id) {
          setEditingId(null);
          setEditingMeta(null);
          setIsDirty(false);
          skipDirtyRef.current = true;
          setValidationAttempted(false);
          setValidationModalErrors(null);
          setData({
            ...initialData,
            equipe: currentUser ? `${currentUser.name} (Matrícula: ${currentUser.matricula})` : ''
          });
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(`Erro ao excluir: ${errData.error || 'Erro desconhecido'}`);
      }
    } catch (err) {
      console.error('Delete failed:', err);
      alert('Erro de conexão ao excluir relatório.');
    }
  };

  const handleNewReport = () => {
    if (!window.confirm('Criar novo relatório? Os dados não salvos serão perdidos.')) return;
    localStorage.removeItem(DRAFT_LS_KEY);
    setPendingDraft(null);
    skipDirtyRef.current = true;
    setData({
      ...initialData,
      equipe: currentUser ? `${currentUser.name} (Matrícula: ${currentUser.matricula})` : ''
    });
    setEditingId(null);
    setEditingMeta(null);
    setIsDirty(false);
    setGpsStatus(null);
    setShowExtraPhotosSection(false);
    setExtraPhotoNotice(null);
    setValidationAttempted(false);
    setValidationModalErrors(null);
    setActiveTab(1);
    setMobileMenuOpen(false);
  };

  const handleRestoreDraft = () => {
    if (!pendingDraft) return;
    skipDirtyRef.current = true;
    setData({ ...initialData, ...pendingDraft.data });
    setPendingDraft(null);
    setIsDirty(true);
  };

  const handleDiscardDraft = () => {
    localStorage.removeItem(DRAFT_LS_KEY);
    setPendingDraft(null);
  };

  const handlePrint = () => {
    const errors = getValidationErrors(data);
    if (errors.length > 0) {
      setValidationAttempted(true);
      setValidationModalErrors(errors.map(e => e.message));
      setActiveTab(errors[0].tab);
      return;
    }
    setValidationModalErrors(null);
    setPreviewReport({
      data,
      reportId: editingId,
      savedAt: editingMeta?.savedAt || null,
      updatedAt: editingMeta?.updatedAt || null,
      isCurrentForm: true
    });
  };

  const handleNextTab = () => {
    if (activeTab === 2) {
      // Check if any marked pathology in Tab 2 has missing obs
      const tab2Errors = (Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).filter(key => {
        const p = data.patologias[key];
        const isChecked = Boolean(p.F || p.S || p.Q || p.C || p.B || p.L);
        return isChecked && (!p.obs || !p.obs.trim());
      });
      if (tab2Errors.length > 0) {
        setValidationAttempted(true);
        setValidationModalErrors(tab2Errors.map(key => `4. Matriz de Danos: Observação obrigatória para "${PATOLOGIA_LABELS[key]}". Detalhe a percepção de risco.`));
        return;
      }
    }
    if (activeTab === 4) {
      // Check if Tab 4 parecer is empty
      if (!data.parecer || !data.parecer.trim()) {
        setValidationAttempted(true);
        setValidationModalErrors(['8. Informações Complementares / Orientações à família/solicitante / Nexo Causal é de preenchimento obrigatório.']);
        return;
      }
    }

    if (activeTab < TABS.length) {
      setActiveTab(activeTab + 1);
    } else {
      handlePrint();
    }
  };

  // ---- Data handlers ----
  const set = useCallback((key:keyof FormData, value:unknown) => {
    setIsDirty(true);
    setData(prev=>({...prev,[key]:value}));
  },[]);

  const setText = useCallback((e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>) => {
    const { name, value } = e.target;
    let formatted = value;
    if (name === 'cpfRg') formatted = formatCpfOrRg(value);
    else if (name === 'telefoneFixo') formatted = formatPhone(value, false);
    else if (name === 'celular') formatted = formatPhone(value, true);
    setIsDirty(true);
    setData(prev=>({...prev,[name]:formatted}));
  },[]);

  const toggleArr = useCallback((key:keyof FormData, val:string) => {
    setIsDirty(true);
    setData(prev=>{
      const arr=prev[key] as string[];
      return {...prev,[key]:arr.includes(val)?arr.filter(i=>i!==val):[...arr,val]};
    });
  },[]);

  const togglePat = useCallback((pat:PatologiaKey, loc:string) => {
    setIsDirty(true);
    setData(prev=>({
      ...prev,
      patologias:{...prev.patologias,[pat]:{...prev.patologias[pat],[loc]:!prev.patologias[pat][loc as keyof PatologiaEntry]}}
    }));
  },[]);

  const setPatObs = useCallback((pat:PatologiaKey, val:string) => {
    setIsDirty(true);
    setData(prev=>({
      ...prev,
      patologias:{...prev.patologias,[pat]:{...prev.patologias[pat],obs:val}}
    }));
  },[]);

  const handleBairro = (e:React.ChangeEvent<HTMLSelectElement>) => {
    const b = BAIRROS.find(x=>x.nome===e.target.value);
    setIsDirty(true);
    setData(prev=>({...prev,bairro:e.target.value,regional:b?.regional??prev.regional}));
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocalização não suportada neste navegador.');
      return;
    }
    setGpsStatus('Obtendo localização...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
        set('coordenadas', coords);
        setGpsStatus(`GPS capturado (${coords})`);
        setTimeout(() => setGpsStatus(null), 4000);
      },
      () => {
        setGpsStatus('Não foi possível obter o GPS. Verifique a permissão do navegador.');
        setTimeout(() => setGpsStatus(null), 5000);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const compressImageFile = (file: File, maxSize = 800, quality = 0.68): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Falha ao ler imagem'));
      reader.onload = (event) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Falha ao carregar imagem'));
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxSize) {
              height = Math.round(height * (maxSize / width));
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = Math.round(width * (maxSize / height));
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        if (event.target?.result) {
          img.src = event.target.result as string;
        } else {
          reject(new Error('Arquivo vazio'));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handlePhoto = async (e:React.ChangeEvent<HTMLInputElement>, key:'foto1'|'foto2'|'foto3'|'foto4') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressedBase64 = await compressImageFile(file, 800, 0.7);
      set(key, compressedBase64);
    } catch {
      alert('Não foi possível processar a imagem selecionada.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddExtraPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const currentExtras = Array.isArray(data.fotosExtras) ? data.fotosExtras : [];
    const remaining = MAX_EXTRA_PHOTOS - currentExtras.length;
    if (remaining <= 0) {
      setExtraPhotoNotice(`Limite máximo atingido: ${MAX_EXTRA_PHOTOS} fotos complementares (12 no total).`);
      return;
    }

    const toProcess = files.slice(0, remaining);
    if (files.length > remaining) {
      setExtraPhotoNotice(`Foram selecionadas ${files.length} imagens. Adicionadas apenas ${remaining} para respeitar o limite de ${MAX_EXTRA_PHOTOS} fotos extras.`);
    } else {
      setExtraPhotoNotice(null);
    }

    const added: FotoExtra[] = [];
    for (let i = 0; i < toProcess.length; i++) {
      try {
        const src = await compressImageFile(toProcess[i], 800, 0.68);
        const id = typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}_${i}_${Math.random().toString(36).slice(2, 8)}`;
        added.push({ id, src, legenda: '' });
      } catch {
        // ignora arquivo inválido
      }
    }

    if (added.length > 0) {
      setIsDirty(true);
      setShowExtraPhotosSection(true);
      setData(prev => ({
        ...prev,
        fotosExtras: [...(Array.isArray(prev.fotosExtras) ? prev.fotosExtras : []), ...added].slice(0, MAX_EXTRA_PHOTOS)
      }));
    }
  };

  const handleExtraPhotoLegend = (id: string, legenda: string) => {
    setIsDirty(true);
    setData(prev => ({
      ...prev,
      fotosExtras: (prev.fotosExtras || []).map(f => (f.id === id ? { ...f, legenda } : f))
    }));
  };

  const handleRemoveExtraPhoto = (id: string) => {
    setIsDirty(true);
    setExtraPhotoNotice(null);
    setData(prev => ({
      ...prev,
      fotosExtras: (prev.fotosExtras || []).filter(f => f.id !== id)
    }));
  };

  const handleMoveExtraPhoto = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setIsDirty(true);
    setData(prev => {
      const list = [...(prev.fotosExtras || [])];
      if (target < 0 || target >= list.length) return prev;
      const tmp = list[index];
      list[index] = list[target];
      list[target] = tmp;
      return { ...prev, fotosExtras: list };
    });
  };

  const mapsUrl = data.coordenadas
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.coordenadas)}`
    : data.endereco
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.endereco}, ${data.bairro}, Fortaleza, CE`)}`
    : '#';

  // Calcula status visual (concluída / com erro) de cada aba
  const tabStatus = useMemo(() => {
    const errs = validationAttempted ? getValidationErrors(data) : [];
    const errorTabs = new Set(errs.map(e => e.tab));

    const completed = new Set<number>();
    if (data.solicitante.trim() || data.endereco.trim() || data.bairro.trim()) completed.add(1);
    if (data.uso || data.construcao || (Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).some(k => {
      const p = data.patologias[k];
      return p.F || p.S || p.Q || p.C || p.B || p.L || p.obs.trim();
    })) completed.add(2);
    if (data.solo.length > 0 || data.drenagem.length > 0 || data.vizinhanca.length > 0 || data.familias || data.vitimas.length > 0) completed.add(3);
    if (data.parecer.trim() && !errorTabs.has(4)) completed.add(4);
    if (data.foto1 || data.foto2 || data.foto3 || data.foto4 || (data.fotosExtras?.length || 0) > 0 || data.dataDespacho || data.parecerSupervisao.trim()) completed.add(5);

    return { errorTabs, completed };
  }, [data, validationAttempted, getValidationErrors]);

  // ================================================================
  // TAB RENDERS
  // ================================================================
  const renderTab1 = () => (
    <>
      <SectionHeader num={1} title="Identificação da Ocorrência"/>
      <div className="form-grid form-grid-2" style={{marginBottom:24}}>
        <Field label="Solicitante / Comunicante" fullWidth>
          <input name="solicitante" value={data.solicitante} onChange={setText} className="form-input" placeholder="Nome completo do solicitante"/>
        </Field>
        <div className="form-group full-width">
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:6}}>
            <label className="form-label" style={{marginBottom:0}}>
              Endereço da Ocorrência{' '}
              {(data.endereco || data.coordenadas) && (
                <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-link">
                  <MapPin size={10}/> Ver no Google Maps
                </a>
              )}
            </label>
            <button
              type="button"
              onClick={handleCaptureGps}
              className="maps-link"
              style={{background:'var(--brand-pale)',border:'1px solid rgba(255,107,0,0.25)',cursor:'pointer'}}
              title="Capturar latitude e longitude pelo GPS do aparelho"
            >
              <Crosshair size={11}/> Capturar GPS
            </button>
          </div>
          <input name="endereco" value={data.endereco} onChange={setText} className="form-input" placeholder="Rua, número, complemento"/>
          {(data.coordenadas || gpsStatus) && (
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,fontSize:'0.72rem',color:'var(--gray-500)',marginTop:2,flexWrap:'wrap'}}>
              <span>{gpsStatus || `Coordenadas GPS: ${data.coordenadas}`}</span>
              {data.coordenadas && (
                <button
                  type="button"
                  onClick={() => set('coordenadas', '')}
                  style={{background:'none',border:'none',color:'#dc2626',fontSize:'0.7rem',fontWeight:600,cursor:'pointer'}}
                >
                  Limpar GPS
                </button>
              )}
            </div>
          )}
        </div>
        <Field label="Bairro">
          <select name="bairro" value={data.bairro} onChange={handleBairro} className="form-input form-select">
            <option value="">Selecione o bairro...</option>
            {data.bairro && !BAIRROS.some(b => b.nome === data.bairro) && (
              <option value={data.bairro}>{data.bairro} (registro legado)</option>
            )}
            {BAIRROS.map(b=><option key={b.nome} value={b.nome}>{b.nome}</option>)}
          </select>
        </Field>
        <Field label="Regional (automático)">
          <input name="regional" value={data.regional} readOnly className="form-input" placeholder="Identificada pelo bairro"/>
        </Field>
        <Field label="Proprietário / Responsável">
          <input name="proprietario" value={data.proprietario} onChange={setText} className="form-input" placeholder="Nome do proprietário"/>
        </Field>
        <Field label="Ponto de Referência">
          <input name="pontoRef" value={data.pontoRef} onChange={setText} className="form-input" placeholder="Próximo a..."/>
        </Field>
        <Field label="Data da Ocorrência">
          <input type="date" name="data" value={data.data} onChange={setText} className="form-input"/>
        </Field>
        <Field label="Hora da Ocorrência">
          <input type="time" name="hora" value={data.hora} onChange={setText} className="form-input"/>
        </Field>
        <Field label="CPF / RG do Responsável">
          <input name="cpfRg" value={data.cpfRg} onChange={setText} className="form-input" placeholder="000.000.000-00"/>
        </Field>
        <Field label="Origem do Chamado">
          <input name="protocolo" value={data.protocolo} onChange={setText} className="form-input" placeholder="Número ou Texto"/>
        </Field>
        <Field label="Telefone Fixo do Solicitante">
          <input name="telefoneFixo" value={data.telefoneFixo || ''} onChange={setText} className="form-input" placeholder="(85) 0000-0000"/>
        </Field>
        <Field label="Celular do Solicitante">
          <input name="celular" value={data.celular || ''} onChange={setText} className="form-input" placeholder="(85) 90000-0000"/>
        </Field>
        <Field label="Celular é WhatsApp?">
          <div className="option-group" style={{ marginTop: 6 }}>
            <RadioChip label="Sim" checked={data.whatsapp === true} onChange={() => set('whatsapp', true)}/>
            <RadioChip label="Não" checked={data.whatsapp === false} onChange={() => set('whatsapp', false)}/>
          </div>
        </Field>
        <Field label="E-mail do Solicitante">
          <input type="email" name="email" value={data.email || ''} onChange={setText} className="form-input" placeholder="exemplo@email.com"/>
        </Field>
        <div className="form-group full-width">
          <label className="form-label">Vínculo com o Imóvel</label>
          <div className="option-group">
            {['Proprietário','Inquilino','Cedido','Ocupante','Outro'].map(v=>(
              <RadioChip key={v} label={v} checked={data.vinculo===v} onChange={()=>set('vinculo',v)}/>
            ))}
            {data.vinculo==='Outro'&&(
              <input name="vinculoOutro" value={data.vinculoOutro} onChange={setText} className="form-input" placeholder="Especifique..." style={{maxWidth:200}}/>
            )}
          </div>
        </div>
      </div>
      <div className="form-section-divider"/>
      <SectionHeader num={2} title="Tipologia do Evento (COBRADE)"/>
      <div className="form-grid form-grid-2">
        <Field label="Categoria Principal">
          <select value={data.eventoCat} onChange={e=>setData(p=>({...p,eventoCat:e.target.value,eventoSub:''}))} className="form-input form-select">
            <option value="">Selecione a categoria...</option>
            {Object.keys(TIPOLOGIAS).map(k=><option key={k} value={k}>{k}</option>)}
          </select>
        </Field>
        <Field label="Subcategoria">
          <select name="eventoSub" value={data.eventoSub} onChange={setText} disabled={!data.eventoCat} className="form-input form-select">
            <option value="">Selecione a subcategoria...</option>
            {data.eventoCat&&TIPOLOGIAS[data.eventoCat].map(s=><option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Observações / Outros eventos" fullWidth>
          <input name="eventoObs" value={data.eventoObs} onChange={setText} className="form-input" placeholder="Descreva outros eventos não listados..."/>
        </Field>
      </div>
    </>
  );

  const renderTab2 = () => (
    <>
      <SectionHeader num={3} title="Características da Edificação"/>
      <div className="form-grid form-grid-2" style={{marginBottom:24}}>
        <div className="form-group">
          <label className="form-label">Uso da Edificação</label>
          <div className="option-group">
            {['Residencial','Comercial','Misto','Público'].map(o=>(
              <RadioChip key={o} label={o} checked={data.uso===o} onChange={()=>set('uso',o)}/>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Tipo de Construção</label>
          <div className="option-group">
            {['Alvenaria','Madeira','Taipa','Pré-moldado','Mista (Madeira, Plástico e/ou Papelão)','Não se aplica'].map(o=>(
              <RadioChip key={o} label={o} checked={data.construcao===o} onChange={()=>set('construcao',o)}/>
            ))}
          </div>
          {(data.construcao==='Mista (Madeira, Plástico e/ou Papelão)' || data.construcao==='Não se aplica') && (
            <input name="construcaoObs" value={data.construcaoObs} onChange={setText} className="form-input" style={{marginTop:8}} placeholder="Observações sobre o tipo de construção..."/>
          )}
        </div>
        <Field label="Nº de Pavimentos">
          <input type="number" name="pavimentos" value={data.pavimentos} onChange={setText} className="form-input" placeholder="Ex: 2" min="1"/>
        </Field>
        <Field label="Idade Aproximada (anos)">
          <input type="number" name="idade" value={data.idade} onChange={setText} className="form-input" placeholder="Ex: 15" min="0"/>
        </Field>
        <div className="form-group full-width">
          <label className="form-label">Situação Geográfica</label>
          <div className="option-group">
            {['Plano','Encosta','Margem de Rio / Riacho','Baixada'].map(o=>(
              <RadioChip key={o} label={o} checked={data.situacaoGeo===o} onChange={()=>set('situacaoGeo',o)}/>
            ))}
          </div>
        </div>
      </div>
      <div className="form-section-divider"/>
      <SectionHeader num={4} title="Matriz de Danos e Vícios Construtivos"/>
      <div style={{
        background: '#fff7ed',
        border: '1px solid #fed7aa',
        borderRadius: 8,
        padding: '10px 14px',
        marginBottom: 16,
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: '0.78rem',
        color: '#9a3412'
      }}>
        <AlertTriangle size={16} color="#ea580c" style={{ flexShrink: 0 }} />
        <span>
          <strong>Atenção:</strong> Ao assinalar qualquer local (<strong>F, S, Q, C, B, L</strong>) de uma patologia, o preenchimento da <strong>Observação</strong> torna-se <strong style={{ color: '#c2410c' }}>OBRIGATÓRIO</strong> para detalhar sua percepção de risco e evitar lacunas na ocorrência.
        </span>
      </div>
      <p style={{fontSize:'0.78rem',color:'var(--gray-500)',marginBottom:16}}>
        Assinale o(s) local(ais): <strong>F</strong> = Fachada · <strong>S</strong> = Sala · <strong>Q</strong> = Quarto · <strong>C</strong> = Cozinha · <strong>B</strong> = Banheiro · <strong>L</strong> = Laje/Teto
      </p>
      <div style={{overflowX:'auto'}}>
        <table className="patologia-table">
          <thead>
            <tr>
              <th style={{width:'35%'}}>Patologia</th>
              {['F','S','Q','C','B','L'].map(l=><th key={l} className="center" style={{width:40}}>{l}</th>)}
              <th>Observações <span style={{color:'#ea580c',fontSize:'0.7rem',fontWeight:700}}>* (Obrigatório ao marcar)</span></th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).map(key=>{
              const p = data.patologias[key];
              const isChecked = Boolean(p.F || p.S || p.Q || p.C || p.B || p.L);
              const hasError = validationAttempted && isChecked && (!p.obs || !p.obs.trim());
              return (
                <tr key={key} style={{ background: hasError ? 'rgba(239, 68, 68, 0.05)' : isChecked ? 'rgba(255, 107, 0, 0.03)' : undefined }}>
                  <td style={{fontSize:'0.8rem',fontWeight:isChecked?600:500, color: hasError ? '#dc2626' : undefined}}>
                    {PATOLOGIA_LABELS[key]}
                    {isChecked && <span style={{color:'#ea580c',fontWeight:700,marginLeft:4}}>*</span>}
                  </td>
                  {(['F','S','Q','C','B','L'] as const).map(loc=>(
                    <td key={loc} className="center">
                      <input type="checkbox" className="pat-checkbox" checked={data.patologias[key][loc]} onChange={()=>togglePat(key,loc)}/>
                    </td>
                  ))}
                  <td>
                    <input
                      type="text"
                      value={data.patologias[key].obs}
                      onChange={e=>setPatObs(key,e.target.value)}
                      className="form-input"
                      style={{
                        fontSize:'0.78rem',
                        padding:'6px 10px',
                        borderColor: hasError ? '#dc2626' : isChecked ? '#ea580c' : undefined,
                        background: hasError ? '#fef2f2' : isChecked && !data.patologias[key].obs ? '#fffbeb' : undefined,
                        boxShadow: hasError ? '0 0 0 3px rgba(220,38,38,0.15)' : undefined
                      }}
                      placeholder={isChecked ? "⚠️ Obrigatório: detalhar percepção de risco..." : "Detalhar se necessário..."}
                    />
                    {hasError && (
                      <div style={{fontSize:'0.7rem',color:'#dc2626',fontWeight:600,marginTop:2}}>
                        Especifique a percepção de risco da patologia assinalada
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );

  const renderTab3 = () => (
    <>
      <SectionHeader num={5} title="Análise de Risco Externo e Ambiental"/>
      <div style={{display:'flex',flexDirection:'column',gap:16,marginBottom:24}}>
        {[
          {key:'solo' as const,label:'Solo / Terreno',opts:['Fissuras no solo','Degrau de abatimento','Inclinação de postes/árvores']},
          {key:'drenagem' as const,label:'Sistema de Drenagem',opts:['Galeria obstruída','Ausência de calhas','Água servida descartada no solo','Ausência do sistema']},
          {key:'vizinhanca' as const,label:'Vizinhança',opts:['Imóvel geminado em risco','Muro de arrimo sem dreno','Obra irregular adjacente']},
        ].map(({key,label,opts})=>(
          <div className="form-group" key={key}>
            <label className="form-label">{label}</label>
            <div className="option-group">
              {opts.map(o=><CheckChip key={o} label={o} checked={data[key].includes(o)} onChange={()=>toggleArr(key,o)}/>)}
            </div>
          </div>
        ))}
      </div>
      <div className="form-section-divider"/>
      <SectionHeader num={6} title="População Atingida e Impacto Social"/>
      <div className="form-grid form-grid-4" style={{marginBottom:20}}>
        {(['familias','adultos','criancas','idosos'] as const).map(k=>(
          <Field key={k} label={k==='familias'?'Famílias':k==='criancas'?'Crianças':k==='idosos'?'Idosos / PCD':'Adultos'}>
            <input type="number" name={k} value={data[k]} onChange={setText} className="form-input" placeholder="0" min="0"/>
          </Field>
        ))}
        <Field label="Óbitos">
          <input type="number" name="obitos" value={data.obitos} onChange={setText} className="form-input" placeholder="0" min="0"
            style={{borderColor: Number(data.obitos)>0 ? '#dc2626' : undefined, boxShadow: Number(data.obitos)>0 ? '0 0 0 3px rgba(220,38,38,.1)' : undefined}}/>
        </Field>
      </div>
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div className="form-group">
          <label className="form-label">Situação das Vítimas</label>
          <div className="option-group">
            {['Não houve','Desalojados','Desabrigados','Óbitos','Feridos'].map(o=>(
              <CheckChip key={o} label={o} checked={data.vitimas.includes(o)} onChange={()=>toggleArr('vitimas',o)}/>
            ))}
          </div>
        </div>
        <div className="form-group">
          <label className="form-label">Destino das Famílias</label>
          <div className="option-group">
            {['Abrigo Solidário (casa de amigos ou parentes)','Abrigo Público','Aluguel Social','Permanece no Local'].map(o=>(
              <CheckChip key={o} label={o} checked={data.destino.includes(o)} onChange={()=>toggleArr('destino',o)}/>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  const renderTab4 = () => {
    const isParecerErr = validationAttempted && (!data.parecer || !data.parecer.trim());

    return (
      <>
        <SectionHeader num={7} title="Medidas Administrativas e Operacionais Adotadas"/>
        <div style={{display:'flex',flexDirection:'column',gap:10,marginBottom:24}}>
          {[
            {key:'Isolamento de Área',desc:'Trecho isolado com fita zebrada / barreira física.'},
            {key:'Interdição TOTAL',desc:'Imóvel sem condições de habitabilidade imediata.'},
            {key:'Notificação Técnica',desc:'Proprietário orientado a realizar reformas / escoramento.'},
          ].map(({key,desc})=>(
            <CheckChip key={key} label={<><strong>{key}:</strong> {desc}</>} checked={data.medidas.includes(key)} onChange={()=>toggleArr('medidas',key)}/>
          ))}
          <div style={{display:'flex',alignItems:'center',gap:12,flexWrap:'wrap'}}>
            <CheckChip label={<strong>Interdição PARCIAL</strong>} checked={data.medidas.includes('Interdição PARCIAL')} onChange={()=>toggleArr('medidas','Interdição PARCIAL')}/>
            {data.medidas.includes('Interdição PARCIAL')&&(
              <input name="comodosAfetados" value={data.comodosAfetados} onChange={setText} className="form-input" style={{flex:1,minWidth:200}} placeholder="Informe os cômodos afetados..."/>
            )}
          </div>
          <div className="form-group">
            <label className="form-label">Assistência Humanitária Fornecida (com controle de logística)</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {['Entrega de Lona','Cesta Básica','Kit Higiene','Colchões','Redes','Mantas','Aluguel Social'].map(o => {
                const isChecked = data.assistencia.includes(o);
                const qtd = data.assistenciaQtd?.[o] || '';
                return (
                  <div key={o} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: isChecked ? 'rgba(16,140,127,0.05)' : 'transparent', padding: isChecked ? '8px 12px' : '4px 0', borderRadius: 6, border: isChecked ? '1px solid var(--brand)' : '1px solid transparent', transition: 'all 0.2s' }}>
                    <CheckChip label={<strong>{o}</strong>} checked={isChecked} onChange={() => toggleArr('assistencia', o)} />
                    {isChecked && o !== 'Aluguel Social' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                        <label style={{ fontSize: 13, fontWeight: 600, color: '#333' }}>Quantidade / Medida:</label>
                        <input
                          type="text"
                          value={qtd}
                          onChange={e => {
                            const val = e.target.value;
                            setData(prev => ({
                              ...prev,
                              assistenciaQtd: {
                                ...(prev.assistenciaQtd || {}),
                                [o]: val
                              }
                            }));
                          }}
                          className="form-input"
                          style={{ width: 140, padding: '4px 8px', fontSize: 13, height: 32 }}
                          placeholder={o.includes('Lona') ? 'Ex: 20 metros' : 'Ex: 2 unidades'}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <div className="form-section-divider"/>
        <SectionHeader num={8} title="Informações Complementares / Orientações à família/solicitante / Nexo Causal"/>
        <div className="form-group full-width" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <label className="form-label" style={{ marginBottom: 0 }}>
              Descrição do Nexo Causal, Orientações à Família/Solicitante e Encaminhamentos <span style={{ color: '#dc2626', fontWeight: 700 }}>* (OBRIGATÓRIO)</span>
            </label>
            {isParecerErr && (
              <span style={{ fontSize: '0.75rem', color: '#dc2626', fontWeight: 700, background: '#fef2f2', padding: '2px 8px', borderRadius: 4, border: '1px solid #fecaca' }}>
                ⚠️ Preenchimento obrigatório para a ocorrência
              </span>
            )}
          </div>
          <textarea
            name="parecer"
            value={data.parecer}
            onChange={setText}
            className="form-input form-textarea"
            rows={6}
            placeholder="Obrigatório: Descreva detalhadamente o nexo causal, orientações prestadas à família/solicitante, percepção de risco e os encaminhamentos necessários para a ocorrência..."
            style={{
              borderColor: isParecerErr ? '#dc2626' : undefined,
              background: isParecerErr ? '#fef2f2' : undefined,
              boxShadow: isParecerErr ? '0 0 0 3px rgba(220,38,38,0.15)' : undefined,
              fontSize: '0.85rem',
              lineHeight: 1.6
            }}
          />
        </div>
      <div className="form-section-divider" style={{marginTop:24}}/>
      <SectionHeader num={9} title="Destino / Encaminhamentos"/>
      <div className="form-group" style={{marginBottom:16}}>
        <label className="form-label">Encaminhar Para</label>
        <div className="option-group">
          {['NUPREV','NUCOM','CEAVUS','COORDENAÇÃO GERAL','CEMON','SENOT','OUTROS'].map(o=>(
            <CheckChip key={o} label={o} checked={data.encaminhamento.includes(o)} onChange={()=>toggleArr('encaminhamento',o)}/>
          ))}
        </div>
      </div>
      {data.encaminhamento.includes('OUTROS')&&(
        <div className="dispatch-box" style={{marginBottom:16}}>
          <div className="form-grid form-grid-2">
            <Field label="Selecione o Órgão / Secretaria" fullWidth>
              <select name="orgaoOutros" value={data.orgaoOutros} onChange={setText} className="form-input form-select">
                <option value="">Selecione na lista...</option>
                {ORGAOS.map((o,i)=><option key={i} value={o}>{o}</option>)}
                <option value="NAO_LISTADO">Outro – Digitar manualmente</option>
              </select>
            </Field>
            {data.orgaoOutros==='NAO_LISTADO'&&(
              <Field label="Especifique o Órgão" fullWidth>
                <input name="orgaoOutrosTexto" value={data.orgaoOutrosTexto} onChange={setText} className="form-input" placeholder="Nome do órgão / secretaria..."/>
              </Field>
            )}
            <Field label="Identificação do(s) Responsável(is) / Destinatário(s)" fullWidth>
              <input name="encOutrosIdentificacao" value={data.encOutrosIdentificacao} onChange={setText} className="form-input" placeholder="Nome, cargo, matrícula de quem recebe o encaminhamento..."/>
            </Field>
          </div>
        </div>
      )}
      {data.encaminhamento.length>0&&(
        <Field label="Detalhes do Encaminhamento (data, responsável, observações)" fullWidth>
          <textarea name="detalhesEncaminhamento" value={data.detalhesEncaminhamento} onChange={setText} className="form-input form-textarea" rows={3} placeholder="Ex: Relatório encaminhado para SENOT em 10/06/2026, recebido por Fulano de Tal."/>
        </Field>
      )}
    </>
  );
};

  const renderTab5 = () => (
    <>
      <SectionHeader num={10} title="Anexo Fotográfico de Campo"/>
      <p style={{fontSize:'0.78rem',color:'var(--gray-500)',marginBottom:20}}>
        Insira até 4 imagens representativas do ponto de vista estrutural e de risco.
      </p>
      <div className="photo-grid" style={{marginBottom:24}}>
        {([1,2,3,4] as const).map(num=>{
          const fk=`foto${num}` as 'foto1'|'foto2'|'foto3'|'foto4';
          const lk=`legenda${num}` as 'legenda1'|'legenda2'|'legenda3'|'legenda4';
          const titles=['Vista Geral / Fachada','Detalhe do Risco Principal','Registro Adicional','Registro Adicional'];
          return (
            <div className="photo-card" key={num}>
              <div className="photo-card-title">
                <Camera size={12}/> FOTO {String(num).padStart(2,'0')} – {titles[num-1]}
              </div>
              {data[fk]?(
                <div className="photo-preview" style={{flex:1,marginBottom:8}}>
                  <img src={data[fk]!} alt={`Foto ${num}`}/>
                  <span className="photo-remove-btn" onClick={()=>set(fk,null)}>✕ Remover imagem</span>
                </div>
              ):(
                <label className="photo-upload-area">
                  <Camera size={28} color="var(--gray-300)" style={{marginBottom:8}}/>
                  <span style={{fontSize:'0.8rem',color:'var(--gray-400)',fontWeight:500}}>Clique para selecionar</span>
                  <span style={{fontSize:'0.7rem',color:'var(--gray-300)',marginTop:4}}>JPG, PNG, WEBP</span>
                  <input type="file" accept="image/*" style={{display:'none'}} onChange={e=>handlePhoto(e,fk)}/>
                </label>
              )}
              <div className="photo-caption">
                <label className="form-label">Legenda</label>
                <input name={lk} value={data[lk]} onChange={setText} className="form-input" style={{fontSize:'0.78rem',padding:'7px 10px'}} placeholder={`Descrição da foto ${num}...`}/>
              </div>
            </div>
          );
        })}
      </div>

      {/* ---- ANEXO FOTOGRÁFICO COMPLEMENTAR (OPCIONAL: + ATÉ 8 FOTOS EXTRAS) ---- */}
      {(() => {
        const extraPhotos = Array.isArray(data.fotosExtras) ? data.fotosExtras : [];
        const mainCount = [data.foto1, data.foto2, data.foto3, data.foto4].filter(Boolean).length;
        const totalCount = mainCount + extraPhotos.length;
        const totalBytes = [data.foto1, data.foto2, data.foto3, data.foto4, ...extraPhotos.map(f => f.src)]
          .reduce((sum, s) => sum + (s ? s.length : 0), 0);
        const totalMB = (totalBytes / (1024 * 1024)).toFixed(2).replace('.', ',');
        const isExpanded = showExtraPhotosSection || extraPhotos.length > 0;
        const isFull = extraPhotos.length >= MAX_EXTRA_PHOTOS;

        return (
          <div style={{
            marginBottom: 32,
            background: '#f8fafc',
            border: '1.5px dashed #cbd5e1',
            borderRadius: 14,
            padding: '16px 18px'
          }}>
            {!isExpanded ? (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: 12, flexWrap: 'wrap'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Images size={20} color="var(--brand)" style={{ flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--gray-800)' }}>
                      Precisa anexar mais fotos a esta ocorrência?
                    </div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--gray-500)', marginTop: 1 }}>
                      Adicione até {MAX_EXTRA_PHOTOS} fotos extras (total de 12). Elas sairão em página de Anexo no final do PDF.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowExtraPhotosSection(true)}
                  style={{ borderColor: 'var(--brand)', color: 'var(--brand-dark)', background: 'var(--brand-pale)' }}
                >
                  <Plus size={15} /> Adicionar Fotos Complementares (Anexo)
                </button>
              </div>
            ) : (
              <>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  gap: 12, flexWrap: 'wrap', marginBottom: 14
                }}>
                  <div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--gray-800)', display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Images size={16} color="var(--brand)" /> Anexo Fotográfico Complementar (Opcional)
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--gray-500)', marginTop: 2 }}>
                      {extraPhotos.length} / {MAX_EXTRA_PHOTOS} foto(s) extra(s) · Total no relatório: <strong>{totalCount} / 12</strong> · Tamanho aprox.: <strong>~{totalMB} MB / 3,5 MB</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label
                      className="btn btn-primary"
                      style={{
                        padding: '7px 14px',
                        fontSize: '0.78rem',
                        opacity: isFull ? 0.5 : 1,
                        pointerEvents: isFull ? 'none' : 'auto',
                        cursor: isFull ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <Plus size={14} /> {isFull ? 'Limite atingido (8/8)' : 'Selecionar Foto(s)'}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={isFull}
                        style={{ display: 'none' }}
                        onChange={handleAddExtraPhotos}
                      />
                    </label>
                    {extraPhotos.length === 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => { setShowExtraPhotosSection(false); setExtraPhotoNotice(null); }}
                        style={{ padding: '7px 10px', fontSize: '0.75rem' }}
                      >
                        Fechar
                      </button>
                    )}
                  </div>
                </div>

                {extraPhotoNotice && (
                  <div style={{
                    background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8,
                    padding: '8px 12px', fontSize: '0.74rem', color: '#9a3412', marginBottom: 12
                  }}>
                    {extraPhotoNotice}
                  </div>
                )}

                {extraPhotos.length === 0 ? (
                  <div style={{
                    textAlign: 'center', padding: '22px 16px', background: 'white',
                    borderRadius: 10, border: '1px solid #e2e8f0', fontSize: '0.78rem', color: 'var(--gray-400)'
                  }}>
                    Nenhuma foto complementar adicionada ainda. Você pode selecionar várias imagens de uma só vez.
                  </div>
                ) : (
                  <div className="photo-grid">
                    {extraPhotos.map((foto, idx) => {
                      const num = 5 + idx;
                      return (
                        <div className="photo-card" key={foto.id} style={{ background: 'white' }}>
                          <div className="photo-card-title" style={{ justifyContent: 'space-between' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                              <Camera size={12} /> FOTO {String(num).padStart(2, '0')} – Anexo
                            </span>
                            <span style={{ display: 'inline-flex', gap: 4 }}>
                              <button
                                type="button"
                                onClick={() => handleMoveExtraPhoto(idx, -1)}
                                disabled={idx === 0}
                                style={{
                                  border: '1px solid var(--gray-200)', background: 'var(--gray-50)',
                                  borderRadius: 5, padding: '2px 5px', cursor: idx === 0 ? 'not-allowed' : 'pointer',
                                  opacity: idx === 0 ? 0.35 : 1, display: 'flex'
                                }}
                                title="Mover para cima"
                              >
                                <ArrowUp size={11} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMoveExtraPhoto(idx, 1)}
                                disabled={idx === extraPhotos.length - 1}
                                style={{
                                  border: '1px solid var(--gray-200)', background: 'var(--gray-50)',
                                  borderRadius: 5, padding: '2px 5px', cursor: idx === extraPhotos.length - 1 ? 'not-allowed' : 'pointer',
                                  opacity: idx === extraPhotos.length - 1 ? 0.35 : 1, display: 'flex'
                                }}
                                title="Mover para baixo"
                              >
                                <ArrowDown size={11} />
                              </button>
                            </span>
                          </div>
                          <div className="photo-preview" style={{ flex: 1, marginBottom: 8 }}>
                            <img src={foto.src} alt={`Foto ${num}`} />
                            <span className="photo-remove-btn" onClick={() => handleRemoveExtraPhoto(foto.id)}>
                              ✕ Remover imagem
                            </span>
                          </div>
                          <div className="photo-caption">
                            <label className="form-label">Legenda</label>
                            <input
                              value={foto.legenda}
                              onChange={e => handleExtraPhotoLegend(foto.id, e.target.value)}
                              className="form-input"
                              style={{ fontSize: '0.78rem', padding: '7px 10px' }}
                              placeholder={`Descrição da foto ${num}...`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })()}
      <div className="form-section-divider"/>
      <SectionHeader num={11} title="Fluxo de Despachos – Sistema Integrado"/>
      <div className="form-grid form-grid-2" style={{marginBottom:24}}>
        <Field label="Equipe Responsável">
          <input name="equipe" value={data.equipe} onChange={setText} className="form-input" placeholder="Nome dos técnicos de campo"/>
        </Field>
        <Field label="Data do Despacho">
          <input type="date" name="dataDespacho" value={data.dataDespacho} onChange={setText} className="form-input"/>
        </Field>
        <Field label="Parecer da Supervisão" fullWidth>
          <input name="parecerSupervisao" value={data.parecerSupervisao} onChange={setText} className="form-input" placeholder="Situação confirmada / Em acompanhamento / Resolvido..."/>
        </Field>
      </div>
      <div className="signature-row" style={{ gridTemplateColumns: '1fr 1fr', gap: '40px' }}>
        <div className="signature-field">
          <div className="signature-line"/>
          <p className="signature-label">Equipe Responsável</p>
          <p className="signature-sublabel">Vistoriador(a) COEPDC</p>
        </div>
        <div className="signature-field">
          <div className="signature-line"/>
          <p className="signature-label">Assinatura do Supervisor</p>
          <p className="signature-sublabel">Supervisão</p>
        </div>
        <div className="signature-field" style={{ gridColumn: '1 / -1', maxWidth: '320px', margin: '20px auto 0 auto' }}>
          <div className="signature-line"/>
          <p className="signature-label">Chefe do NUEME</p>
          <p className="signature-sublabel">Núcleo Emergencial</p>
        </div>
      </div>
      <div style={{marginTop: 32, fontSize: '0.65rem', color: '#64748b', textAlign: 'center', lineHeight: 1.5, padding: '0 20px'}}>
        <p>Documento emitido em observância à <strong>Lei Federal nº 12.608/2012</strong> (Política Nacional de Proteção e Defesa Civil), à legislação pertinente ao <strong>Sistema Municipal de Proteção e Defesa Civil de Fortaleza</strong> e <strong>CONFORME O CÓDIGO DA CIDADE DO MUNICÍPIO DE FORTALEZA (LEI COMPLEMENTAR Nº 270 DE 02 DE AGOSTO DE 2019)</strong>.</p>
      </div>
    </>
  );

  // ================================================================
  // RENDER
  // ================================================================
  if (authMode === 'login' || authMode === 'forgot_password') {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)',
        padding: '20px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}>
        <div style={{
          width: '100%',
          maxWidth: '420px',
          background: 'rgba(255, 255, 255, 0.03)',
          backdropFilter: 'blur(16px)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '16px',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.4)',
          overflow: 'hidden',
          animation: 'fadeIn 0.4s ease',
        }}>
          {/* Brand header */}
          <div style={{
            background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%)',
            padding: '30px 24px 24px',
            textAlign: 'center',
            borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          }}>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px',
              filter: 'drop-shadow(0 6px 12px rgba(0, 0, 0, 0.2))',
            }}>
              <img src={logoDefesaCivil} alt="Defesa Civil" style={{ height: '80px', width: 'auto', display: 'block' }} />
            </div>
            <h1 style={{fontSize: '1.25rem', fontWeight: 800, color: 'white', margin: 0, letterSpacing: '0.5px'}}>
              DEFESA CIVIL DE FORTALEZA
            </h1>
            <p style={{fontSize: '0.78rem', color: 'rgba(255, 255, 255, 0.85)', margin: '4px 0 0', fontWeight: 500}}>
              COEPDC · Núcleo Emergencial (NUEME)
            </p>
          </div>

          <div style={{padding: '32px 28px'}}>
            <h2 style={{fontSize: '1rem', color: 'white', fontWeight: 700, margin: '0 0 8px', textAlign: 'center'}}>
              {authMode === 'login' ? 'Acesso ao Sistema RDC' : 'Definir Senha de Acesso'}
            </h2>
            <p style={{fontSize: '0.78rem', color: '#94a3b8', margin: '0 0 24px', textAlign: 'center', lineHeight: 1.4}}>
              {authMode === 'login' 
                ? 'Insira sua matrícula e senha para iniciar seu expediente e preencher relatórios.' 
                : 'Cadastre sua senha inicial ou redefina-a informando sua matrícula.'}
            </p>

            {authError && (
              <div style={{
                padding: '12px 14px',
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.25)',
                borderRadius: '8px',
                color: '#f87171',
                fontSize: '0.78rem',
                fontWeight: 600,
                marginBottom: '20px',
                lineHeight: 1.4,
              }}>
                {authError}
              </div>
            )}

            {authSuccess && (
              <div style={{
                padding: '12px 14px',
                background: 'rgba(34, 197, 94, 0.15)',
                border: '1px solid rgba(34, 197, 94, 0.25)',
                borderRadius: '8px',
                color: '#4ade80',
                fontSize: '0.78rem',
                fontWeight: 600,
                marginBottom: '20px',
                lineHeight: 1.4,
              }}>
                {authSuccess}
              </div>
            )}

            {authMode === 'login' ? (
              <form onSubmit={handleLogin} style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                <div>
                  <label style={{fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '6px'}}>
                    Matrícula do Agente
                  </label>
                  <input
                    value={loginMatricula}
                    onChange={e => setLoginMatricula(e.target.value)}
                    placeholder="Digite sua matrícula..."
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '0.85rem',
                      outline: 'none',
                      transition: 'all 0.2s',
                    }}
                  />
                </div>

                <div>
                  <label style={{fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '6px'}}>
                    Senha de Acesso
                  </label>
                  <div style={{position: 'relative'}}>
                    <input
                      type={showLoginPass ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      placeholder="Digite sua senha..."
                      style={{
                        width: '100%',
                        padding: '10px 40px 10px 14px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '0.85rem',
                        outline: 'none',
                        transition: 'all 0.2s',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass(v => !v)}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                      title={showLoginPass ? 'Ocultar senha' : 'Ver senha'}
                    >
                      {showLoginPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isAuthLoading}
                  style={{
                    background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: isAuthLoading ? 'not-allowed' : 'pointer',
                    opacity: isAuthLoading ? 0.7 : 1,
                    marginTop: '8px',
                    boxShadow: '0 8px 16px rgba(249, 115, 22, 0.2)',
                    transition: 'all 0.15s',
                  }}
                >
                  {isAuthLoading ? 'Entrando...' : 'Entrar no Sistema'}
                </button>

                <div style={{textAlign: 'center', marginTop: '16px'}}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('forgot_password'); setAuthError(null); }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#fb923c',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    Primeiro acesso / Esqueci a senha
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} style={{display: 'flex', flexDirection: 'column', gap: '16px'}}>
                <div>
                  <label style={{fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '6px'}}>
                    Matrícula Cadastrada
                  </label>
                  <input
                    value={resetMatricula}
                    onChange={e => setResetMatricula(e.target.value)}
                    placeholder="Sua matrícula..."
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      borderRadius: '8px',
                      color: 'white',
                      fontSize: '0.85rem',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '6px'}}>
                    Nova Senha (mín. 6 caracteres)
                  </label>
                  <div style={{position: 'relative'}}>
                    <input
                      type={showResetPass ? 'text' : 'password'}
                      value={resetPassword}
                      onChange={e => setResetPassword(e.target.value)}
                      placeholder="Escolha uma senha forte..."
                      style={{
                        width: '100%',
                        padding: '10px 40px 10px 14px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPass(v => !v)}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                      title={showResetPass ? 'Ocultar senha' : 'Ver senha'}
                    >
                      {showResetPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8', display: 'block', marginBottom: '6px'}}>
                    Confirme a Senha
                  </label>
                  <div style={{position: 'relative'}}>
                    <input
                      type={showResetConfirmPass ? 'text' : 'password'}
                      value={resetConfirmPassword}
                      onChange={e => setResetConfirmPassword(e.target.value)}
                      placeholder="Digite a senha novamente..."
                      style={{
                        width: '100%',
                        padding: '10px 40px 10px 14px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '8px',
                        color: 'white',
                        fontSize: '0.85rem',
                        outline: 'none',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetConfirmPass(v => !v)}
                      style={{
                        position: 'absolute',
                        right: '10px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        color: '#94a3b8',
                        cursor: 'pointer',
                        display: 'flex',
                      }}
                      title={showResetConfirmPass ? 'Ocultar senha' : 'Ver senha'}
                    >
                      {showResetConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isAuthLoading}
                  style={{
                    background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '12px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: isAuthLoading ? 'not-allowed' : 'pointer',
                    opacity: isAuthLoading ? 0.7 : 1,
                    marginTop: '8px',
                    boxShadow: '0 8px 16px rgba(249, 115, 22, 0.2)',
                  }}
                >
                  {isAuthLoading ? 'Salvando...' : 'Salvar Nova Senha'}
                </button>

                <div style={{textAlign: 'center', marginTop: '16px'}}>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('login'); setAuthError(null); }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#94a3b8',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    Voltar para o Login
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Backdrop para menu mobile */}
      {mobileMenuOpen && (
        <div
          className="mobile-sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ---- SIDEBAR ---- */}
      <aside className={`sidebar${mobileMenuOpen ? ' mobile-open' : ''}`}>
        <div className="sidebar-logo" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '24px 16px 20px', position: 'relative' }}>
          {mobileMenuOpen && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              style={{
                position: 'absolute', top: 12, right: 12,
                background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white',
                width: 30, height: 30, borderRadius: 6, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
              title="Fechar menu"
            >
              <X size={16} />
            </button>
          )}
          <img src={logoDefesaCivil} alt="Defesa Civil" style={{ height: '90px', width: 'auto', display: 'block', marginBottom: '16px', filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.25))' }} />
          <h1>Sistema de Relatórios de Percepção de Riscos</h1>
          <p>Fortaleza – CE · NUEME</p>
        </div>

        {currentUser && (
          <div style={{
            margin: '0 16px 16px',
            padding: '12px 14px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.08)',
          }}>
            <div style={{fontSize: '0.8rem', fontWeight: 700, color: 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>
              {currentUser.name}
            </div>
            <div style={{fontSize: '0.68rem', color: '#94a3b8', marginTop: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <span>Matrícula: {currentUser.matricula}</span>
              <span style={{
                background: currentUser.role === 'ADMIN' ? 'var(--brand)' : 'rgba(255,255,255,0.1)',
                color: 'white',
                padding: '1px 5px',
                borderRadius: '4px',
                fontSize: '0.55rem',
                fontWeight: 700
              }}>
                {currentUser.role === 'ADMIN' ? 'Admin' : 'Agente'}
              </span>
            </div>
          </div>
        )}

        <div className="sidebar-section-label">Seções do Relatório</div>
        {TABS.map(tab => {
          const isErr = tabStatus.errorTabs.has(tab.id);
          const isDone = !isErr && activeTab !== tab.id && tabStatus.completed.has(tab.id);
          return (
            <button
              key={tab.id}
              className={`nav-item${activeTab===tab.id?' active':''}${isErr?' has-error':isDone?' completed':''}`}
              onClick={()=>{ setActiveTab(tab.id); setMobileMenuOpen(false); }}
            >
              <span className="nav-number">{tab.id}</span>
              <div style={{minWidth:0}}>
                <div style={{fontSize:'0.82rem'}}>{tab.label}</div>
                <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>{tab.sublabel}</div>
              </div>
            </button>
          );
        })}

        <div className="sidebar-section-label" style={{marginTop:8}}>Ações</div>

        <button className="nav-item" onClick={() => { setMobileMenuOpen(false); handleSave(); }} disabled={isSaving}>
          <span className="nav-number"><Save size={11}/></span>
          <div>
            <div>{isSaving ? 'Salvando...' : editingId ? 'Atualizar Relatório' : 'Salvar Relatório'}</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>{editingId?'Salvar alterações':'Gravar no banco'}</div>
          </div>
        </button>

        <button className="nav-item" onClick={()=>{ setShowReports(true); setMobileMenuOpen(false); }}>
          <span className="nav-number"><List size={11}/></span>
          <div>
            <div>Relatórios Salvos</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>
              {currentUser?.role === 'AGENT'
                ? `${savedReports.length} seu(s) · ${globalCount} total`
                : `${savedReports.length} relatório(s) no total`}
            </div>
          </div>
        </button>

        <button className="nav-item" onClick={()=>{ setShowIndicators(true); setMobileMenuOpen(false); }}>
          <span className="nav-number"><BarChart3 size={11}/></span>
          <div>
            <div>Indicadores</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Resumo operacional</div>
          </div>
        </button>

        {currentUser?.role === 'ADMIN' && (
          <button className="nav-item" onClick={() => { setShowAgentsPanel(true); setMobileMenuOpen(false); }}>
            <span className="nav-number" style={{background: 'var(--brand)'}}><Users size={11}/></span>
            <div>
              <div>Gerenciar Agentes</div>
              <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Cadastro e controle</div>
            </div>
          </button>
        )}

        <button className="nav-item" onClick={() => { setMobileMenuOpen(false); handlePrint(); }}>
          <span className="nav-number"><Eye size={11}/></span>
          <div>
            <div>Visualizar / Gerar PDF</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Emissão oficial</div>
          </div>
        </button>

        <button className="nav-item" onClick={handleNewReport}>
          <span className="nav-number"><RotateCcw size={11}/></span>
          <div>
            <div>Novo Relatório</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Limpar formulário</div>
          </div>
        </button>

        <button className="nav-item" onClick={() => { setShowChangePassword(true); setMobileMenuOpen(false); }}>
          <span className="nav-number"><Lock size={11}/></span>
          <div>
            <div>Alterar Senha</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Segurança da conta</div>
          </div>
        </button>

        <button className="nav-item" onClick={handleLogout} style={{color: '#f87171'}}>
          <span className="nav-number" style={{background: 'rgba(239,68,68,0.1)', color: '#ef4444'}}><LogOut size={11}/></span>
          <div>
            <div>Sair do Sistema</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Encerrar sessão</div>
          </div>
        </button>

        <div className="sidebar-footer">
          {editingId&&(
            <div style={{fontSize:'0.7rem',color:'#fb923c',marginBottom:8,display:'flex',alignItems:'center',gap:5}}>
              <CheckCircle size={11}/> Editando relatório salvo
            </div>
          )}
          <div className="sidebar-footer-info">
            Fortaleza · CE · COEPDC / SESEC<br/>v2.1.0 · {new Date().getFullYear()}
          </div>
        </div>
      </aside>

      {/* ---- MAIN ---- */}
      <div className="main-content">
        {/* Top Bar */}
        <div className="top-bar">
          <div style={{display:'flex',alignItems:'center',gap:10}}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              title="Abrir menu"
            >
              <Menu size={18} />
            </button>
            <div className="top-bar-title">
              <h2>{TABS.find(t=>t.id===activeTab)?.label}</h2>
              <span>{editingId?`Editando RPR ${data.numero||'S/N'}/${data.ano}`:(TABS.find(t=>t.id===activeTab)?.sublabel)}</span>
            </div>
          </div>
          <div className="top-bar-actions">
            <div className="report-num-input-group" style={{background:'var(--gray-100)',border:'1px solid var(--gray-200)'}}>
              <label style={{fontSize:'0.72rem',fontWeight:600,color:'var(--gray-500)'}}>RPR Nº</label>
              <input name="numero" value={data.numero} readOnly placeholder="____"
                title="Número gerado automaticamente pelo sistema"
                style={{background:'transparent',border:'none',color:'var(--gray-800)',fontWeight:700,fontSize:'1rem',width:52,textAlign:'center',outline:'none',cursor:'not-allowed'}}/>
              <span style={{color:'var(--gray-400)',fontSize:'0.9rem'}}>/</span>
              <input name="ano" value={data.ano} onChange={setText}
                title="Ano do relatório (altere para obter o próximo número daquele ano)"
                style={{background:'transparent',border:'none',color:'var(--gray-700)',fontWeight:600,fontSize:'0.9rem',width:48,textAlign:'center',outline:'none'}}/>
            </div>
            <button className="btn btn-secondary" onClick={()=>setShowReports(true)}>
              <List size={14}/> Relatórios
            </button>
            <button className="btn btn-success" onClick={handleSave} disabled={isSaving}>
              <Save size={14}/> {isSaving ? 'Salvando...' : editingId ? 'Atualizar' : 'Salvar'}
            </button>
            <button className="btn btn-secondary" onClick={()=>setActiveTab(Math.max(1,activeTab-1))} disabled={activeTab===1}>
              <ChevronLeft size={15}/>
            </button>
            <button className="btn btn-primary" onClick={handleNextTab}>
              {activeTab<TABS.length?<><ChevronRight size={15}/> Próxima</>:<><Printer size={15}/> Gerar PDF</>}
            </button>
          </div>
        </div>

        {/* Page Content */}
        <div className="page-content">
          {/* Banner de restauração de rascunho automático */}
          {pendingDraft && !editingId && (
            <div className="draft-banner" style={{
              background:'#eff6ff',border:'1px solid #bfdbfe',borderRadius:12,
              padding:'12px 16px',marginBottom:16,display:'flex',alignItems:'center',
              justifyContent:'space-between',gap:12,flexWrap:'wrap'
            }}>
              <div style={{fontSize:'0.8rem',color:'#1e40af',lineHeight:1.4}}>
                <strong>Rascunho automático encontrado</strong> (salvo em {new Date(pendingDraft.savedAt).toLocaleString('pt-BR')}).
                {pendingDraft.withoutPhotos && ' Obs: as fotos não couberam no armazenamento local.'}
              </div>
              <div style={{display:'flex',gap:8}}>
                <button type="button" className="btn btn-primary" style={{padding:'6px 12px',fontSize:'0.75rem'}} onClick={handleRestoreDraft}>
                  Restaurar Rascunho
                </button>
                <button type="button" className="btn btn-secondary" style={{padding:'6px 12px',fontSize:'0.75rem'}} onClick={handleDiscardDraft}>
                  Descartar
                </button>
              </div>
            </div>
          )}

          <div className="card">
            <div className="card-body">
              {activeTab===1&&renderTab1()}
              {activeTab===2&&renderTab2()}
              {activeTab===3&&renderTab3()}
              {activeTab===4&&renderTab4()}
              {activeTab===5&&renderTab5()}
            </div>
          </div>

          {/* Navigation Footer */}
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:20}}>
            <button className="btn btn-ghost" onClick={()=>setActiveTab(Math.max(1,activeTab-1))} disabled={activeTab===1}>
              <ChevronLeft size={15}/> Seção anterior
            </button>
            <div style={{display:'flex',gap:6}}>
              {TABS.map(t=>(
                <button key={t.id} onClick={()=>setActiveTab(t.id)} style={{
                  width:32,height:32,borderRadius:'50%',border:'none',cursor:'pointer',fontWeight:700,fontSize:'0.75rem',
                  background:activeTab===t.id?'var(--brand)':'var(--gray-200)',
                  color:activeTab===t.id?'white':'var(--gray-500)',transition:'all .15s',
                }}>{t.id}</button>
              ))}
            </div>
            <button className="btn btn-primary" onClick={handleNextTab}>
              {activeTab<TABS.length?<><ChevronRight size={15}/> Próxima seção</>:<><Printer size={15}/> Gerar PDF</>}
            </button>
          </div>
        </div>
      </div>

      {/* ---- OFFICIAL REPORT PREVIEW MODAL ---- */}
      {previewReport && (
        <OfficialReportLayout
          data={previewReport.data}
          reportId={previewReport.reportId}
          savedAt={previewReport.savedAt}
          updatedAt={previewReport.updatedAt}
          isSaving={isSaving}
          onClose={() => setPreviewReport(null)}
          onSave={previewReport.isCurrentForm ? handleSave : undefined}
        />
      )}

      {/* ---- SAVED REPORTS PANEL ---- */}
      {showReports&&(
        <SavedReportsPanel
          reports={savedReports}
          onLoad={handleLoadReport}
          onPreview={handlePreviewSavedReport}
          onDuplicate={handleDuplicateReport}
          onDelete={handleDeleteReport}
          onClose={()=>setShowReports(false)}
          searchTerm={searchTerm}
          onSearch={setSearchTerm}
          globalCount={globalCount}
          isAgent={currentUser?.role === 'AGENT'}
          loadingReportId={loadingReportId}
        />
      )}

      {/* ---- AGENTS MANAGEMENT PANEL ---- */}
      {showAgentsPanel && (
        <AgentsManagementPanel
          token={token!}
          currentUser={currentUser}
          onClose={() => setShowAgentsPanel(false)}
        />
      )}

      {/* ---- CHANGE PASSWORD MODAL ---- */}
      {showChangePassword && token && (
        <ChangePasswordModal
          token={token}
          onClose={() => setShowChangePassword(false)}
          onUnauthorized={handleLogout}
        />
      )}

      {/* ---- INDICATORS MODAL ---- */}
      {showIndicators && (
        <IndicatorsModal
          reports={savedReports}
          onClose={() => setShowIndicators(false)}
        />
      )}

      {/* ---- VALIDATION ALERT MODAL ---- */}
      {validationModalErrors && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 300,
          background: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 20
        }}>
          <div style={{
            background: 'white', borderRadius: 16, width: '100%', maxWidth: 520,
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)', overflow: 'hidden',
            animation: 'fadeIn 0.2s ease'
          }}>
            <div style={{
              background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
              color: 'white', padding: '18px 24px', display: 'flex', alignItems: 'center', gap: 12
            }}>
              <AlertTriangle size={24} color="white" style={{ flexShrink: 0 }} />
              <div>
                <h3 style={{ fontSize: '0.98rem', fontWeight: 800, margin: 0 }}>Campos Obrigatórios Pendentes</h3>
                <p style={{ fontSize: '0.75rem', opacity: 0.9, margin: '2px 0 0' }}>
                  Preencha as informações necessárias para continuar
                </p>
              </div>
            </div>
            
            <div style={{ padding: '20px 24px' }}>
              <p style={{ fontSize: '0.82rem', color: '#475569', marginBottom: 14, lineHeight: 1.5 }}>
                Para evitar lacunas de informação na ocorrência e assegurar o entendimento técnico, os seguintes campos são obrigatórios:
              </p>
              <ul style={{
                background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8,
                padding: '12px 16px 12px 28px', margin: '0 0 20px 0', fontSize: '0.8rem', color: '#b91c1c',
                display: 'flex', flexDirection: 'column', gap: 8
              }}>
                {validationModalErrors.map((msg, i) => (
                  <li key={i} style={{ lineHeight: 1.4, fontWeight: 500 }}>
                    {msg}
                  </li>
                ))}
              </ul>
              
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-primary"
                  onClick={() => setValidationModalErrors(null)}
                  style={{ padding: '9px 20px', fontSize: '0.85rem' }}
                >
                  Entendido, vou preencher
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---- SAVE TOAST ---- */}
      {saveToast&&(
        <div style={{
          position:'fixed',bottom:24,right:24,
          background:'#16a34a',color:'white',
          padding:'12px 20px',borderRadius:10,
          display:'flex',alignItems:'center',gap:8,
          boxShadow:'0 8px 24px rgba(0,0,0,.2)',
          fontSize:'0.85rem',fontWeight:600,
          zIndex:200,animation:'fadeIn .2s ease',
        }}>
          <CheckCircle size={16}/> Relatório salvo com sucesso!
        </div>
      )}

      <style>{`
        @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
