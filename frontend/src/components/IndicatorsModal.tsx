import React, { useMemo, useState } from 'react';
import { X, BarChart3, ShieldAlert, Users, FileText, AlertTriangle } from 'lucide-react';
import { SavedReport } from '../types';

interface IndicatorsModalProps {
  reports: SavedReport[];
  onClose: () => void;
}

export const IndicatorsModal: React.FC<IndicatorsModalProps> = ({ reports, onClose }) => {
  const [selectedYear, setSelectedYear] = useState<string>('ALL');

  const years = useMemo(() => {
    const set = new Set<string>();
    reports.forEach(r => {
      if (r.ano) set.add(String(r.ano));
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [reports]);

  const metrics = useMemo(() => {
    const filtered = selectedYear === 'ALL'
      ? reports
      : reports.filter(r => String(r.ano) === selectedYear);

    let interdicoesTotal = 0;
    let interdicoesParcial = 0;
    let familias = 0;
    let pessoas = 0;
    let obitos = 0;

    const regionalMap: Record<string, number> = {};
    const categoriaMap: Record<string, number> = {};

    filtered.forEach(r => {
      const medidas = Array.isArray(r.medidas) ? r.medidas : [];
      if (medidas.includes('Interdição TOTAL')) interdicoesTotal += 1;
      if (medidas.includes('Interdição PARCIAL')) interdicoesParcial += 1;

      const f = parseInt(String(r.familias || '0'), 10);
      const a = parseInt(String(r.adultos || '0'), 10);
      const c = parseInt(String(r.criancas || '0'), 10);
      const i = parseInt(String(r.idosos || '0'), 10);
      const o = parseInt(String(r.obitos || '0'), 10);

      if (!isNaN(f)) familias += f;
      if (!isNaN(a)) pessoas += a;
      if (!isNaN(c)) pessoas += c;
      if (!isNaN(i)) pessoas += i;
      if (!isNaN(o)) obitos += o;

      const reg = r.regional && r.regional.trim() ? r.regional.trim() : 'Não informada';
      regionalMap[reg] = (regionalMap[reg] || 0) + 1;

      const cat = r.eventoCat && r.eventoCat.trim() ? r.eventoCat.trim() : 'Não classificada';
      categoriaMap[cat] = (categoriaMap[cat] || 0) + 1;
    });

    const topRegionais = Object.entries(regionalMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const topCategorias = Object.entries(categoriaMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return {
      total: filtered.length,
      interdicoes: interdicoesTotal + interdicoesParcial,
      interdicoesTotal,
      interdicoesParcial,
      familias,
      pessoas,
      obitos,
      topRegionais,
      topCategorias
    };
  }, [reports, selectedYear]);

  const maxReg = metrics.topRegionais.length > 0 ? metrics.topRegionais[0][1] : 1;
  const maxCat = metrics.topCategorias.length > 0 ? metrics.topCategorias[0][1] : 1;

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 250,
      background: 'rgba(15, 23, 42, 0.7)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 16
    }}>
      <div style={{
        background: 'white',
        borderRadius: 16,
        width: 'min(880px, 100%)',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 50px rgba(0,0,0,0.35)',
        overflow: 'hidden',
        animation: 'fadeIn 0.2s ease'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
          color: 'white',
          padding: '18px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
          borderBottom: '3px solid var(--brand)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: 'var(--brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <BarChart3 size={20} color="white" />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Indicadores Operacionais</h3>
              <p style={{ margin: 0, fontSize: '0.75rem', color: '#cbd5e1' }}>
                Resumo consolidado dos relatórios visíveis no seu perfil
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <select
              value={selectedYear}
              onChange={e => setSelectedYear(e.target.value)}
              style={{
                background: 'rgba(255,255,255,0.12)',
                color: 'white',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 8,
                padding: '6px 12px',
                fontSize: '0.8rem',
                fontWeight: 600,
                outline: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="ALL" style={{ color: '#0f172a' }}>Todos os anos</option>
              {years.map(y => (
                <option key={y} value={y} style={{ color: '#0f172a' }}>{y}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'rgba(255,255,255,0.1)',
                border: 'none',
                color: 'white',
                width: 34,
                height: 34,
                borderRadius: 8,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
              title="Fechar"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: 24, overflowY: 'auto', flex: 1 }}>
          {/* Summary cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 12,
            marginBottom: 24
          }}>
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                <FileText size={13} color="var(--brand)" /> Total de RPRs
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{metrics.total}</div>
            </div>

            <div style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', fontWeight: 700, color: '#9a3412', textTransform: 'uppercase' }}>
                <ShieldAlert size={13} color="#ea580c" /> Interdições
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#c2410c', marginTop: 4 }}>{metrics.interdicoes}</div>
              <div style={{ fontSize: '0.68rem', color: '#9a3412', marginTop: 2 }}>
                {metrics.interdicoesTotal} total · {metrics.interdicoesParcial} parcial
              </div>
            </div>

            <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', fontWeight: 700, color: '#1e40af', textTransform: 'uppercase' }}>
                <Users size={13} color="#2563eb" /> Famílias
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#1d4ed8', marginTop: 4 }}>{metrics.familias}</div>
            </div>

            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.7rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase' }}>
                <Users size={13} color="#16a34a" /> Pessoas Atingidas
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#15803d', marginTop: 4 }}>{metrics.pessoas}</div>
              <div style={{ fontSize: '0.68rem', color: '#166534', marginTop: 2 }}>
                Adultos, crianças e idosos
              </div>
            </div>

            <div style={{
              background: metrics.obitos > 0 ? '#fef2f2' : '#f8fafc',
              border: `1px solid ${metrics.obitos > 0 ? '#fca5a5' : '#e2e8f0'}`,
              borderRadius: 12,
              padding: '14px 16px'
            }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.7rem',
                fontWeight: 700,
                color: metrics.obitos > 0 ? '#b91c1c' : '#64748b',
                textTransform: 'uppercase'
              }}>
                <AlertTriangle size={13} color={metrics.obitos > 0 ? '#dc2626' : '#64748b'} /> Óbitos
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: metrics.obitos > 0 ? '#dc2626' : '#0f172a', marginTop: 4 }}>
                {metrics.obitos}
              </div>
            </div>
          </div>

          {metrics.total === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--gray-400)', background: '#f8fafc', borderRadius: 12, border: '1px dashed #cbd5e1' }}>
              Nenhum relatório encontrado para o período selecionado.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
              {/* Top Regionais */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
                <h4 style={{ margin: '0 0 14px', fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Top Regionais
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {metrics.topRegionais.map(([label, count]) => (
                    <div key={label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, color: '#334155' }}>{label}</span>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>{count}</span>
                      </div>
                      <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${Math.max(4, Math.round((count / maxReg) * 100))}%`,
                          background: 'linear-gradient(90deg, var(--brand), var(--brand-light))',
                          borderRadius: 999
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Categorias COBRADE */}
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18 }}>
                <h4 style={{ margin: '0 0 14px', fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Top Categorias COBRADE
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {metrics.topCategorias.map(([label, count]) => (
                    <div key={label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: '0.76rem', marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={label}>
                          {label}
                        </span>
                        <span style={{ fontWeight: 700, color: '#0f172a', flexShrink: 0 }}>{count}</span>
                      </div>
                      <div style={{ height: 8, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{
                          height: '100%',
                          width: `${Math.max(4, Math.round((count / maxCat) * 100))}%`,
                          background: 'linear-gradient(90deg, #0f172a, #334155)',
                          borderRadius: 999
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
