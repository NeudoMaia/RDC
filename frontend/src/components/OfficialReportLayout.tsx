import React, { useState } from 'react';
import { 
  Printer, X, CheckCircle, AlertTriangle, Shield, MapPin, 
  Calendar, Clock, User, FileText, Home, Layers, Eye, Sliders,
  CheckSquare, ArrowRight
} from 'lucide-react';
import { FormData, PatologiaKey, PATOLOGIA_LABELS } from '../types';
import logoDefesaCivil from './logo-defesa-civil.png';
import { FortalezaHeaderLogo } from './OfficialLogos';

interface OfficialReportLayoutProps {
  data: FormData;
  onClose: () => void;
  onSave?: () => void;
  reportId?: string | null;
  savedAt?: string | null;
  updatedAt?: string | null;
  isSaving?: boolean;
}

export const OfficialReportLayout: React.FC<OfficialReportLayoutProps> = ({
  data,
  onClose,
  onSave,
  reportId,
  savedAt,
  updatedAt,
  isSaving = false
}) => {
  const [isConcise, setIsConcise] = useState(false);

  const fmtDate = (s: string) => {
    if (!s) return 'Não informada';
    try {
      const [y, m, d] = s.split('-');
      if (y && m && d) return `${d}/${m}/${y}`;
      return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');
    } catch {
      return s;
    }
  };

  const handlePrint = () => {
    // Define título temporário para nomear o arquivo PDF automaticamente
    const previousTitle = document.title;
    const safeNumero = (data.numero || 'SN').replace(/[^a-zA-Z0-9_-]/g, '');
    const safeAno = (data.ano || '').replace(/[^0-9]/g, '');
    const safeBairro = data.bairro
      ? '_' + data.bairro.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '')
      : '';
    document.title = `RPR_${safeNumero}_${safeAno}${safeBairro}`;

    const restore = () => {
      document.title = previousTitle;
    };
    window.addEventListener('afterprint', restore, { once: true });
    setTimeout(restore, 1500);

    // Aciona a API nativa de impressão/PDF do navegador
    window.print();
  };

  const hasInterdicaoTotal = Array.isArray(data.medidas) && data.medidas.includes('Interdição TOTAL');
  const hasInterdicaoParcial = Array.isArray(data.medidas) && data.medidas.includes('Interdição PARCIAL');
  const hasObitos = Number(data.obitos) > 0;
  const hasAlertStrip = hasInterdicaoTotal || hasInterdicaoParcial || hasObitos;

  const fmtDateTime = (iso: string) => {
    try {
      const dt = new Date(iso);
      return `${dt.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })} às ${dt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    } catch {
      return iso;
    }
  };

  // Verifica quais patologias estão assinaladas
  const activePatologias = (Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).filter(key => {
    const p = data.patologias[key];
    return p.F || p.S || p.Q || p.C || p.B || p.L || (p.obs && p.obs.trim() !== '');
  });

  const locLabels: Record<string, string> = {
    F: 'Fachada', S: 'Sala', Q: 'Quarto', C: 'Cozinha', B: 'Banheiro', L: 'Laje/Teto'
  };

  const hasPhotos = Boolean(data.foto1 || data.foto2 || data.foto3 || data.foto4);
  const extraPhotos = Array.isArray(data.fotosExtras) ? data.fotosExtras.filter(f => f && f.src) : [];
  const annexPages: typeof extraPhotos[] = [];
  for (let i = 0; i < extraPhotos.length; i += 4) {
    annexPages.push(extraPhotos.slice(i, i + 4));
  }

  return (
    <div className="preview-modal-overlay">
      {/* ============================================================
          TOOLBAR DE EMISSÃO (Oculto na Impressão / PDF)
          ============================================================ */}
      <div className="modal-toolbar print-hide">
        <div className="modal-toolbar-left">
          <div className="modal-badge">
            <Shield size={14} /> COEPDC · SESEC
          </div>
          <div>
            <h2 className="modal-title">Emissão Oficial de Relatório (RPR)</h2>
            <p className="modal-subtitle">
              Pré-visualização de alta fidelidade · Geração de PDF 100% vetorial via API do Navegador
            </p>
          </div>
        </div>

        <div className="modal-toolbar-right">
          {/* Controle de Modo de Estrutura */}
          <div className="mode-selector">
            <button
              className={`mode-btn ${!isConcise ? 'active' : ''}`}
              onClick={() => setIsConcise(false)}
              title="Exibe todas as tabelas e seções completas"
            >
              <FileText size={14} /> Padrão Completo
            </button>
            <button
              className={`mode-btn ${isConcise ? 'active' : ''}`}
              onClick={() => setIsConcise(true)}
              title="Omite itens em branco ou não selecionados para um relatório super conciso"
            >
              <Sliders size={14} /> Modo Conciso (Eficiente)
            </button>
          </div>

          {onSave && (
            <button
              className="btn btn-secondary"
              onClick={onSave}
              disabled={isSaving}
              title="Salvar relatório atual"
            >
              <CheckCircle size={15} /> {isSaving ? 'Salvando...' : 'Salvar Dados'}
            </button>
          )}

          <button className="btn btn-print" onClick={handlePrint}>
            <Printer size={16} /> Imprimir / Gerar PDF
          </button>

          <button className="btn-close-modal" onClick={onClose} title="Fechar pré-visualização">
            <X size={20} />
          </button>
        </div>
      </div>

      {/* ============================================================
          CONTAINER DO DOCUMENTO A4 (Oficial Defesa Civil)
          ============================================================ */}
      <div className="preview-modal-scroll">
        <div className={`official-document-a4 ${isConcise ? 'mode-concise' : 'mode-full'}`}>
          
          {/* --- CABEÇALHO OFICIAL INSTITUCIONAL (COM LOGOS DA DEFESA CIVIL E PREFEITURA) --- */}
          <div className="doc-logos-top-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16, borderBottom: '2px solid #CBD5E0', marginBottom: 16 }}>
            <img src={logoDefesaCivil} alt="Defesa Civil" style={{ height: 72, width: 'auto', display: 'block' }} />
            <FortalezaHeaderLogo size={48} />
          </div>

          <header className="doc-header report-section">
            <div className="doc-header-left">
              <div className="doc-shield-box">
                <Shield size={32} className="doc-shield-icon" />
              </div>
              <div className="doc-org-info">
                <div className="doc-org-tier1">PREFEITURA MUNICIPAL DE FORTALEZA</div>
                <div className="doc-org-tier2">SECRETARIA DA SEGURANÇA CIDADÃ – SESEC</div>
                <div className="doc-org-tier3">COORDENADORIA MUNICIPAL DE PROTEÇÃO E DEFESA CIVIL</div>
                <div className="doc-org-tier4">NÚCLEO EMERGENCIAL – NUEME</div>
              </div>
            </div>

            <div className="doc-header-right">
              <div className="doc-report-badge">RELATÓRIO DE PERCEPÇÃO DE RISCOS</div>
              <div className="doc-protocol-number">
                RPR Nº <span>{data.numero || '____'}</span> / <span>{data.ano}</span>
              </div>
              <div className="doc-header-date">
                <Calendar size={11} style={{ display: 'inline', marginRight: 4 }} />
                Data: {fmtDate(data.data)} {data.hora && `às ${data.hora}`}
              </div>
            </div>
          </header>

          <div className="doc-divider" />

          {/* --- FAIXA DE ALERTA INSTITUCIONAL (SOMENTE QUANDO APLICÁVEL) --- */}
          {hasAlertStrip && (
            <div className="doc-alert-strip">
              {hasInterdicaoTotal && (
                <span className="doc-alert-pill pill-critical">
                  <AlertTriangle size={12} /> INTERDIÇÃO TOTAL
                </span>
              )}
              {hasInterdicaoParcial && (
                <span className="doc-alert-pill pill-warning">
                  <AlertTriangle size={12} /> INTERDIÇÃO PARCIAL
                </span>
              )}
              {hasObitos && (
                <span className="doc-alert-pill pill-critical">
                  <AlertTriangle size={12} /> OCORRÊNCIA COM ÓBITO ({data.obitos})
                </span>
              )}
            </div>
          )}

          {/* --- SEÇÃO I: IDENTIFICAÇÃO DA OCORRÊNCIA --- */}
          <section className="report-section">
            <div className="section-title-bar">
              <span className="section-number">I</span>
              <h3>IDENTIFICAÇÃO DA OCORRÊNCIA E SOLICITANTE</h3>
            </div>
            
            <div className="doc-grid doc-grid-3">
              <div className="doc-field wide-2">
                <label>Solicitante / Comunicante</label>
                <div className="doc-value strong">{data.solicitante || 'Não informado'}</div>
              </div>
              <div className="doc-field">
                <label>CPF / RG</label>
                <div className="doc-value">{data.cpfRg || '–'}</div>
              </div>
              <div className="doc-field wide-2">
                <label>Endereço da Ocorrência</label>
                <div className="doc-value strong">{data.endereco || 'Não informado'}</div>
              </div>
              <div className="doc-field">
                <label>Bairro / Regional</label>
                <div className="doc-value">
                  {data.bairro || '–'} {data.regional && `(${data.regional})`}
                </div>
              </div>
              {(!isConcise || data.pontoRef) && (
                <div className="doc-field">
                  <label>Ponto de Referência</label>
                  <div className="doc-value">{data.pontoRef || '–'}</div>
                </div>
              )}
              {(!isConcise || data.proprietario) && (
                <div className="doc-field">
                  <label>Proprietário / Responsável</label>
                  <div className="doc-value">{data.proprietario || '–'}</div>
                </div>
              )}
              <div className="doc-field">
                <label>Vínculo com o Imóvel</label>
                <div className="doc-value">
                  {data.vinculo === 'Outro' ? data.vinculoOutro : data.vinculo || '–'}
                </div>
              </div>
              {(!isConcise || data.protocolo) && (
                <div className="doc-field">
                  <label>Origem / Protocolo</label>
                  <div className="doc-value">{data.protocolo || '–'}</div>
                </div>
              )}
              {(!isConcise || data.telefoneFixo) && (
                <div className="doc-field">
                  <label>Telefone Fixo</label>
                  <div className="doc-value">{data.telefoneFixo || '–'}</div>
                </div>
              )}
              {(!isConcise || data.celular) && (
                <div className="doc-field">
                  <label>Celular / WhatsApp</label>
                  <div className="doc-value">
                    {data.celular || '–'} {data.celular && data.whatsapp && <span className="text-muted" style={{ fontSize: '7.5pt' }}>(WhatsApp)</span>}
                  </div>
                </div>
              )}
              {(!isConcise || data.email) && (
                <div className="doc-field">
                  <label>E-mail</label>
                  <div className="doc-value">{data.email || '–'}</div>
                </div>
              )}
              {data.coordenadas && (
                <div className="doc-field">
                  <label>Coordenadas GPS (Lat / Lng)</label>
                  <div className="doc-value">{data.coordenadas}</div>
                </div>
              )}
            </div>
          </section>

          {/* --- SEÇÃO II: TIPOLOGIA E CLASSIFICAÇÃO COBRADE --- */}
          <section className="report-section">
            <div className="section-title-bar">
              <span className="section-number">II</span>
              <h3>CLASSIFICAÇÃO COBRADE E TIPOLOGIA DO EVENTO</h3>
            </div>
            
            <div className="doc-cobrade-box">
              <div className="doc-grid doc-grid-2">
                <div className="doc-field">
                  <label>Categoria Principal (COBRADE)</label>
                  <div className="doc-value highlight-orange">
                    {data.eventoCat || 'Não classificada'}
                  </div>
                </div>
                <div className="doc-field">
                  <label>Subcategoria Específica</label>
                  <div className="doc-value strong">
                    {data.eventoSub || '–'}
                  </div>
                </div>
                {data.eventoObs && (
                  <div className="doc-field wide-full">
                    <label>Observações / Especificação do Evento</label>
                    <div className="doc-value">{data.eventoObs}</div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* --- SEÇÃO III: CARACTERÍSTICAS DA EDIFICAÇÃO --- */}
          <section className="report-section">
            <div className="section-title-bar">
              <span className="section-number">III</span>
              <h3>CARACTERÍSTICAS DA EDIFICAÇÃO</h3>
            </div>
            
            <div className="doc-grid doc-grid-4">
              <div className="doc-field">
                <label>Uso do Imóvel</label>
                <div className="doc-value strong">{data.uso || '–'}</div>
              </div>
              <div className="doc-field wide-2">
                <label>Tipo de Construção</label>
                <div className="doc-value">
                  {data.construcao || '–'}
                  {(data.construcao === 'Mista (Madeira, Plástico e/ou Papelão)' || data.construcao === 'Não se aplica') && data.construcaoObs ? ` (${data.construcaoObs})` : ''}
                </div>
              </div>
              <div className="doc-field">
                <label>Nº de Pavimentos / Idade</label>
                <div className="doc-value">
                  {data.pavimentos ? `${data.pavimentos} pav.` : '–'} 
                  {data.idade ? ` · Aprox. ${data.idade} anos` : ''}
                </div>
              </div>
              <div className="doc-field wide-full">
                <label>Situação Geográfica / Implantação do Imóvel</label>
                <div className="doc-value strong">{data.situacaoGeo || '–'}</div>
              </div>
            </div>
          </section>

          {/* --- SEÇÃO IV: MATRIZ DE DANOS E VÍCIOS CONSTRUTIVOS --- */}
          <section className="report-section">
            <div className="section-title-bar">
              <span className="section-number">IV</span>
              <h3>MATRIZ DE PATOLOGIAS E VÍCIOS CONSTRUTIVOS</h3>
            </div>

            {isConcise && activePatologias.length === 0 ? (
              <div className="doc-empty-notice">
                <CheckCircle size={15} className="icon-success" />
                <span>Nenhuma patologia estrutural ou vício construtivo assinalado no momento da vistoria técnica.</span>
              </div>
            ) : isConcise ? (
              <div className="concise-patologia-list">
                {activePatologias.map(key => {
                  const p = data.patologias[key];
                  const checkedLocs = (['F','S','Q','C','B','L'] as const)
                    .filter(loc => p[loc])
                    .map(loc => locLabels[loc]);

                  return (
                    <div key={key} className="concise-patologia-card">
                      <div className="c-pat-header">
                        <AlertTriangle size={13} className="icon-warn" />
                        <strong>{PATOLOGIA_LABELS[key]}</strong>
                      </div>
                      <div className="c-pat-body">
                        {checkedLocs.length > 0 && (
                          <div className="c-pat-locs">
                            <span>Locais Afetados:</span>
                            {checkedLocs.map(l => (
                              <span key={l} className="doc-tag tag-red">{l}</span>
                            ))}
                          </div>
                        )}
                        {p.obs && (
                          <div className="c-pat-obs">
                            <strong>Obs:</strong> {p.obs}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <table className="doc-table">
                <thead>
                  <tr>
                    <th style={{ width: '38%' }}>Patologia / Dano Estrutural</th>
                    {['F','S','Q','C','B','L'].map(l => (
                      <th key={l} className="center" title={locLabels[l]} style={{ width: '6%' }}>{l}</th>
                    ))}
                    <th>Observações Técnicas</th>
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).map(key => {
                    const p = data.patologias[key];
                    const isRowActive = p.F || p.S || p.Q || p.C || p.B || p.L || p.obs;
                    return (
                      <tr key={key} className={isRowActive ? 'tr-active' : ''}>
                        <td className="td-label">{PATOLOGIA_LABELS[key]}</td>
                        {(['F','S','Q','C','B','L'] as const).map(loc => (
                          <td key={loc} className="center">
                            {p[loc] ? <span className="doc-check-yes">✓</span> : <span className="doc-check-no">·</span>}
                          </td>
                        ))}
                        <td className="td-obs">{p.obs || '–'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {!isConcise && (
              <div className="doc-table-legend">
                Legenda de Locais: <strong>F</strong> = Fachada · <strong>S</strong> = Sala · <strong>Q</strong> = Quarto · <strong>C</strong> = Cozinha · <strong>B</strong> = Banheiro · <strong>L</strong> = Laje/Teto
              </div>
            )}
          </section>

          {/* --- SEÇÃO V: RISCO EXTERNO E AMBIENTAL --- */}
          {(!isConcise || data.solo.length > 0 || data.drenagem.length > 0 || data.vizinhanca.length > 0) && (
            <section className="report-section">
              <div className="section-title-bar">
                <span className="section-number">V</span>
                <h3>AVALIAÇÃO DE RISCO EXTERNO E AMBIENTAL</h3>
              </div>
              
              <div className="doc-grid doc-grid-3">
                <div className="doc-field">
                  <label>Solo / Terreno</label>
                  <div className="doc-value-list">
                    {data.solo.length > 0 ? (
                      data.solo.map((item, idx) => <div key={idx} className="list-item">▪ {item}</div>)
                    ) : (
                      <span className="text-muted">Sem apontamentos</span>
                    )}
                  </div>
                </div>
                <div className="doc-field">
                  <label>Sistema de Drenagem</label>
                  <div className="doc-value-list">
                    {data.drenagem.length > 0 ? (
                      data.drenagem.map((item, idx) => <div key={idx} className="list-item">▪ {item}</div>)
                    ) : (
                      <span className="text-muted">Sem apontamentos</span>
                    )}
                  </div>
                </div>
                <div className="doc-field">
                  <label>Riscos na Vizinhança</label>
                  <div className="doc-value-list">
                    {data.vizinhanca.length > 0 ? (
                      data.vizinhanca.map((item, idx) => <div key={idx} className="list-item">▪ {item}</div>)
                    ) : (
                      <span className="text-muted">Sem apontamentos</span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* --- SEÇÃO VI: POPULAÇÃO ATINGIDA E IMPACTO SOCIAL --- */}
          <section className="report-section">
            <div className="section-title-bar">
              <span className="section-number">VI</span>
              <h3>POPULAÇÃO ATINGIDA E IMPACTO SOCIAL</h3>
            </div>
            
            <div className="doc-stats-grid">
              <div className="stat-box">
                <div className="stat-label">Famílias</div>
                <div className="stat-val">{data.familias || '0'}</div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Adultos</div>
                <div className="stat-val">{data.adultos || '0'}</div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Crianças</div>
                <div className="stat-val">{data.criancas || '0'}</div>
              </div>
              <div className="stat-box">
                <div className="stat-label">Idosos / PCD</div>
                <div className="stat-val">{data.idosos || '0'}</div>
              </div>
              <div className={`stat-box ${Number(data.obitos) > 0 ? 'stat-danger' : ''}`}>
                <div className="stat-label">Óbitos</div>
                <div className="stat-val">{data.obitos || '0'}</div>
              </div>
            </div>

            <div className="doc-grid doc-grid-2" style={{ marginTop: 12 }}>
              <div className="doc-field">
                <label>Situação das Vítimas</label>
                <div className="doc-tags-wrap">
                  {data.vitimas.length > 0 ? (
                    data.vitimas.map(v => <span key={v} className="doc-tag tag-dark">{v}</span>)
                  ) : (
                    <span className="text-muted">Não houve vítimas / sem alteração</span>
                  )}
                </div>
              </div>
              <div className="doc-field">
                <label>Destino das Famílias</label>
                <div className="doc-tags-wrap">
                  {data.destino.length > 0 ? (
                    data.destino.map(d => <span key={d} className="doc-tag tag-blue">{d}</span>)
                  ) : (
                    <span className="text-muted">Permanece no local ou não informado</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* --- SEÇÃO VII: MEDIDAS OPERACIONAIS --- */}
          {(!isConcise || data.medidas.length > 0 || data.assistencia.length > 0) && (
            <section className="report-section">
              <div className="section-title-bar">
                <span className="section-number">VII</span>
                <h3>MEDIDAS OPERACIONAIS E ASSISTÊNCIA HUMANITÁRIA</h3>
              </div>
              
              <div className="doc-grid doc-grid-2">
                <div className="doc-field">
                  <label>Medidas Administrativas / Operacionais Adotadas</label>
                  <div className="doc-value-list">
                    {data.medidas.length > 0 ? (
                      data.medidas.map(m => (
                        <div key={m} className={`list-item strong ${m.includes('Interdição') ? 'text-danger' : ''}`}>
                          ▪ {m}
                          {m === 'Interdição PARCIAL' && data.comodosAfetados ? ` (${data.comodosAfetados})` : ''}
                        </div>
                      ))
                    ) : (
                      <span className="text-muted">Nenhuma medida restritiva ou de interdição aplicada</span>
                    )}
                  </div>
                </div>
                <div className="doc-field">
                  <label>Assistência Humanitária Fornecida</label>
                  <div className="doc-tags-wrap">
                    {data.assistencia.length > 0 ? (
                      data.assistencia.map(a => {
                        const qtd = data.assistenciaQtd?.[a];
                        return (
                          <span key={a} className="doc-tag tag-green">
                            <strong>{a}</strong>{qtd ? ` (${qtd})` : ''}
                          </span>
                        );
                      })
                    ) : (
                      <span className="text-muted">Nenhum item de assistência humanitária entregue no ato</span>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* --- SEÇÃO VIII: PARECER TÉCNICO / NEXO CAUSAL (DESTAQUE) --- */}
          <section className="report-section doc-section-highlight">
            <div className="section-title-bar">
              <span className="section-number">VIII</span>
              <h3>PARECER TÉCNICO / ORIENTAÇÕES E NEXO CAUSAL</h3>
            </div>
            
            <div className="doc-parecer-box">
              {data.parecer ? (
                <div className="parecer-text">{data.parecer}</div>
              ) : (
                <div className="parecer-empty">
                  Sem parecer técnico ou descrição de nexo causal registrada para este relatório.
                </div>
              )}
            </div>
          </section>

          {/* --- SEÇÃO IX: ENCAMINHAMENTOS --- */}
          {(!isConcise || data.encaminhamento.length > 0) && (
            <section className="report-section">
              <div className="section-title-bar">
                <span className="section-number">IX</span>
                <h3>DESTINO E ENCAMINHAMENTOS INSTITUCIONAIS</h3>
              </div>
              
              <div className="doc-grid doc-grid-2">
                <div className="doc-field">
                  <label>Encaminhado para (Setor / Órgão / Secretaria)</label>
                  <div className="doc-tags-wrap">
                    {data.encaminhamento.length > 0 ? (
                      data.encaminhamento.map(enc => (
                        <span key={enc} className="doc-tag tag-orange">
                          {enc === 'OUTROS' ? (data.orgaoOutros === 'NAO_LISTADO' ? data.orgaoOutrosTexto : data.orgaoOutros) : enc}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted">Sem encaminhamentos externos registrados</span>
                    )}
                  </div>
                </div>
                {data.encOutrosIdentificacao && (
                  <div className="doc-field">
                    <label>Responsável / Destinatário</label>
                    <div className="doc-value strong">{data.encOutrosIdentificacao}</div>
                  </div>
                )}
                {data.detalhesEncaminhamento && (
                  <div className="doc-field wide-full">
                    <label>Detalhes do Encaminhamento</label>
                    <div className="doc-value">{data.detalhesEncaminhamento}</div>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* --- SEÇÃO X: ANEXO FOTOGRÁFICO DE CAMPO --- */}
          {(hasPhotos || extraPhotos.length > 0) && (
            <section className="report-section photo-section">
              <div className="section-title-bar">
                <span className="section-number">X</span>
                <h3>ANEXO FOTOGRÁFICO DE CAMPO</h3>
              </div>

              {hasPhotos && (
                <div className="doc-photo-grid">
                  {([1, 2, 3, 4] as const).map(num => {
                    const fk = `foto${num}` as 'foto1'|'foto2'|'foto3'|'foto4';
                    const lk = `legenda${num}` as 'legenda1'|'legenda2'|'legenda3'|'legenda4';
                    const src = data[fk];
                    const legend = data[lk];

                    if (!src && isConcise) return null;

                    return (
                      <div key={num} className="doc-photo-card">
                        <div className="photo-card-header">
                          FOTO {String(num).padStart(2, '0')}
                        </div>
                        <div className="photo-card-img-wrap">
                          {src ? (
                            <img src={src} alt={`Foto ${num}`} />
                          ) : (
                            <div className="photo-card-placeholder">Sem registro fotográfico</div>
                          )}
                        </div>
                        <div className="photo-card-legend">
                          <strong>Legenda:</strong> {legend || 'Sem descrição informada'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {extraPhotos.length > 0 && (
                <div className="doc-extra-photos-note">
                  + {extraPhotos.length} foto(s) complementar(es) apresentada(s) no <strong>Anexo Fotográfico Complementar</strong> ao final deste relatório ({annexPages.length} {annexPages.length === 1 ? 'folha anexa' : 'folhas anexas'}).
                </div>
              )}
            </section>
          )}

          {/* --- SEÇÃO XI: FLUXO DE DESPACHO E ASSINATURAS --- */}
          <section className="report-section signature-section">
            <div className="section-title-bar">
              <span className="section-number">XI</span>
              <h3>FLUXO DE DESPACHOS E VALIDAÇÃO TÉCNICA</h3>
            </div>

            <div className="doc-grid doc-grid-3" style={{ marginBottom: 28 }}>
              <div className="doc-field">
                <label>Equipe Técnica de Campo</label>
                <div className="doc-value strong">{data.equipe || '–'}</div>
              </div>
              <div className="doc-field">
                <label>Data do Despacho</label>
                <div className="doc-value">{fmtDate(data.dataDespacho) || '–'}</div>
              </div>
              <div className="doc-field">
                <label>Parecer da Supervisão</label>
                <div className="doc-value strong">{data.parecerSupervisao || 'Em análise técnica'}</div>
              </div>
            </div>

            <div className="doc-signatures-grid">
              <div className="signature-box">
                <div className="signature-line" />
                <div className="signature-title">Equipe Responsável</div>
                <div className="signature-sub">{data.equipe || 'Nome / Matrícula do Agente COEPDC'}</div>
              </div>
              <div className="signature-box">
                <div className="signature-line" />
                <div className="signature-title">Supervisão</div>
                <div className="signature-sub">Supervisão de Defesa Civil</div>
              </div>
              <div className="signature-box" style={{ gridColumn: '1 / -1', maxWidth: '340px', margin: '20px auto 0 auto' }}>
                <div className="signature-line" />
                <div className="signature-title">Chefe do NUEME</div>
                <div className="signature-sub">Núcleo Emergencial</div>
              </div>
            </div>
          </section>

          {/* --- RODAPÉ LEGAL INSTITUCIONAL --- */}
          <div className="doc-legal-note" style={{ padding: '12px 16px', background: '#F8FAFC', borderRadius: 4, border: '1px solid #E2E8F0', fontSize: 11, color: '#64748B', marginBottom: 24 }}>
            <p style={{ margin: '0 0 4px 0', lineHeight: 1.4 }}>
              Documento emitido em observância à <strong>Lei Federal nº 12.608/2012</strong> (Política Nacional de Proteção e Defesa Civil), à legislação pertinente ao <strong>Sistema Municipal de Proteção e Defesa Civil de Fortaleza</strong> e <strong>CONFORME O CÓDIGO DA CIDADE DO MUNICÍPIO DE FORTALEZA (LEI COMPLEMENTAR Nº 270 DE 02 DE AGOSTO DE 2019)</strong>.
            </p>
            <p style={{ margin: 0, fontSize: 10, opacity: 0.85 }}>
              NUEME · Núcleo Emergencial
              {savedAt && (
                <> &nbsp;|&nbsp; Registro: {fmtDateTime(savedAt)}</>
              )}
              {updatedAt && savedAt && updatedAt !== savedAt && (
                <> &nbsp;|&nbsp; Atualizado: {fmtDateTime(updatedAt)}</>
              )}
              &nbsp;|&nbsp; Impressão: {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })} às {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              {reportId && (
                <> &nbsp;|&nbsp; Cód. Verificador: <strong>{reportId.slice(0, 8).toUpperCase()}</strong></>
              )}
            </p>
          </div>

          {/* --- RODAPÉ OFICIAL DA DEFESA CIVIL (EXATAMENTE COMO NO DOCUMENTO INSTITUCIONAL) --- */}
          <footer className="doc-official-footer" style={{ marginTop: 'auto', paddingTop: 16 }}>
            <div className="doc-footer-text" style={{ marginBottom: 10 }}>
              <div style={{ fontWeight: 900, fontSize: 12, color: '#18386B', letterSpacing: '0.3px', marginBottom: 3 }}>
                COORDENADORIA EXECUTIVA DE PROTEÇÃO E DEFESA CIVIL
              </div>
              <div style={{ fontSize: 10, color: '#334155', lineHeight: 1.4, fontWeight: 500 }}>
                RUA GUILHERME ROCHA, nº 1342 • CENTRO • 60030-140 • FORTALEZA - CEARÁ, BRASIL.<br />
                <strong>Fone:</strong> (85) 3270-4052 &nbsp;|&nbsp; <strong>Emergência:</strong> 190 / 193 / 156
              </div>
            </div>
            
            {/* Faixa Colorida de 5 cores da Defesa Civil / Segurança Cidadã */}
            <div className="doc-footer-color-stripe" style={{ display: 'flex', width: '100%', height: 8, borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ width: '16%', background: '#008C82' }} />
              <div style={{ width: '30%', background: '#F26522' }} />
              <div style={{ width: '10%', background: '#29A8E0' }} />
              <div style={{ width: '16%', background: '#F26522' }} />
              <div style={{ width: '28%', background: '#008C82' }} />
            </div>
          </footer>

          {/* --- PÁGINA(S) DE ANEXO FOTOGRÁFICO COMPLEMENTAR (SOMENTE QUANDO HOUVER FOTOS EXTRAS) --- */}
          {annexPages.map((pagePhotos, pageIdx) => (
            <div key={pageIdx} className="doc-annex-page">
              <div className="doc-annex-header">
                <div>
                  <div className="doc-annex-kicker">COEPDC · SESEC · NUEME</div>
                  <h3 className="doc-annex-title">
                    ANEXO FOTOGRÁFICO COMPLEMENTAR
                  </h3>
                </div>
                <div className="doc-annex-protocol">
                  <div className="doc-annex-rpr">RPR Nº {data.numero || '____'} / {data.ano}</div>
                  <div className="doc-annex-sheet">
                    Folha {pageIdx + 1} de {annexPages.length} · {fmtDate(data.data)}
                  </div>
                </div>
              </div>

              <div className="doc-annex-meta">
                <span><strong>Solicitante:</strong> {data.solicitante || 'Não informado'}</span>
                <span><strong>Local:</strong> {[data.endereco, data.bairro].filter(Boolean).join(' – ') || 'Não informado'}</span>
              </div>

              <div className="doc-photo-grid doc-annex-grid">
                {pagePhotos.map((foto, idx) => {
                  const photoNumber = 5 + pageIdx * 4 + idx;
                  return (
                    <div key={foto.id || photoNumber} className="doc-photo-card">
                      <div className="photo-card-header">
                        FOTO {String(photoNumber).padStart(2, '0')} (ANEXO)
                      </div>
                      <div className="photo-card-img-wrap doc-annex-img-wrap">
                        <img src={foto.src} alt={`Foto ${photoNumber}`} />
                      </div>
                      <div className="photo-card-legend">
                        <strong>Legenda:</strong> {foto.legenda || 'Sem descrição informada'}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="doc-annex-footer">
                <div>
                  Documento anexo ao <strong>RPR Nº {data.numero || '____'}/{data.ano}</strong>
                  {reportId && <> &nbsp;·&nbsp; Cód. Verificador: <strong>{reportId.slice(0, 8).toUpperCase()}</strong></>}
                </div>
                <div className="doc-annex-rubrica">
                  Visto / Rubrica da Equipe: ___________________________
                </div>
              </div>
            </div>
          ))}

        </div>
      </div>
    </div>
  );
};
