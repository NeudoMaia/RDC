import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  MapPin, Printer, Camera, FileText, Home, AlertTriangle,
  FileCheck, ChevronRight, ChevronLeft, RotateCcw,
  Shield, Save, List, Trash2, FolderOpen, X, Search, CheckCircle
} from 'lucide-react';

// ============================================================
// TYPES & DATA
// ============================================================
type PatologiaKey = 'fissuras'|'rachaduras'|'infiltracao'|'corrosao'|'abaulamento'|'desprendimento'|'exposicao'|'vicio';
interface PatologiaEntry { F:boolean;S:boolean;Q:boolean;C:boolean;B:boolean;L:boolean;obs:string; }

interface FormData {
  numero:string; ano:string;
  solicitante:string; endereco:string; bairro:string; proprietario:string;
  data:string; hora:string; regional:string; pontoRef:string; cpfRg:string;
  vinculo:string; vinculoOutro:string;
  eventoCat:string; eventoSub:string; eventoObs:string; protocolo:string;
  uso:string; pavimentos:string; construcao:string; construcaoObs:string; idade:string; situacaoGeo:string;
  patologias:Record<PatologiaKey,PatologiaEntry>;
  solo:string[]; drenagem:string[]; vizinhanca:string[];
  familias:string; adultos:string; criancas:string; idosos:string; obitos:string;
  vitimas:string[]; destino:string[];
  medidas:string[]; comodosAfetados:string; assistencia:string[];
  encOutrosIdentificacao:string;
  parecer:string;
  foto1:string|null; legenda1:string; foto2:string|null; legenda2:string;
  foto3:string|null; legenda3:string; foto4:string|null; legenda4:string;
  equipe:string; dataDespacho:string; encaminhamento:string[];
  orgaoOutros:string; orgaoOutrosTexto:string; detalhesEncaminhamento:string;
  parecerSupervisao:string;
}

interface SavedReport extends FormData {
  _id: string;
  _savedAt: string;
}

const BAIRROS = [
  {nome:'Aerolândia',regional:'Regional VI'},{nome:'Aeroporto',regional:'Regional IV'},
  {nome:'Aldeota',regional:'Regional II'},{nome:'Alto da Balança',regional:'Regional VI'},
  {nome:'Álvaro Weyne',regional:'Regional I'},{nome:'Amadeu Furtado',regional:'Regional III'},
  {nome:'Ancuri',regional:'Regional IX'},{nome:'Antônio Bezerra',regional:'Regional III'},
  {nome:'Aracapé',regional:'Regional X'},{nome:'Autran Nunes',regional:'Regional XI'},
  {nome:'Barra do Ceará',regional:'Regional I'},{nome:'Barroso',regional:'Regional IX'},
  {nome:'Bela Vista',regional:'Regional XI'},{nome:'Benfica',regional:'Regional IV'},
  {nome:'Boa Vista / Castelão',regional:'Regional VIII'},{nome:'Bom Futuro',regional:'Regional IV'},
  {nome:'Bom Jardim',regional:'Regional V'},{nome:'Bonsucesso',regional:'Regional V'},
  {nome:'Cais do Porto',regional:'Regional II'},{nome:'Cajazeiras',regional:'Regional VI'},
  {nome:'Cambeba',regional:'Regional VI'},{nome:'Canindezinho',regional:'Regional X'},
  {nome:'Carlito Pamplona',regional:'Regional I'},{nome:'Centro',regional:'Regional XII'},
  {nome:'Cidade 2000',regional:'Regional VII'},{nome:'Cidade dos Funcionários',regional:'Regional VI'},
  {nome:'Coaçu',regional:'Regional VI'},{nome:'Cocó',regional:'Regional VII'},
  {nome:'Conjunto Ceará I',regional:'Regional XI'},{nome:'Conjunto Ceará II',regional:'Regional XI'},
  {nome:'Conjunto Esperança',regional:'Regional X'},{nome:'Conjunto Palmeiras',regional:'Regional IX'},
  {nome:'Couto Fernandes',regional:'Regional XI'},{nome:'Cristo Redentor',regional:'Regional I'},
  {nome:'Curió',regional:'Regional VI'},{nome:'Damas',regional:'Regional IV'},
  {nome:'De Lourdes',regional:'Regional II'},{nome:'Demócrito Rocha',regional:'Regional XI'},
  {nome:'Dendê',regional:'Regional VIII'},{nome:'Dias Macedo',regional:'Regional VIII'},
  {nome:'Dionísio Torres',regional:'Regional II'},{nome:'Dom Lustosa',regional:'Regional XI'},
  {nome:'Edson Queiroz',regional:'Regional VII'},{nome:'Eng. Luciano Cavalcante',regional:'Regional VII'},
  {nome:'Esperança',regional:'Regional X'},{nome:'Farias Brito',regional:'Regional IV'},
  {nome:'Fátima',regional:'Regional IV'},{nome:'Floresta',regional:'Regional I'},
  {nome:'Genibaú',regional:'Regional XI'},{nome:'Granja Lisboa',regional:'Regional V'},
  {nome:'Granja Portugal',regional:'Regional V'},{nome:'Guajeru',regional:'Regional VI'},
  {nome:'Guararapes',regional:'Regional VII'},{nome:'Henrique Jorge',regional:'Regional XI'},
  {nome:'Itaperi',regional:'Regional VIII'},{nome:'Itaóca',regional:'Regional IV'},
  {nome:'Jacarecanga',regional:'Regional I'},{nome:'Jangurussu',regional:'Regional IX'},
  {nome:'Jardim América',regional:'Regional IV'},{nome:'Jardim Cearense',regional:'Regional X'},
  {nome:'Jardim das Oliveiras',regional:'Regional VI'},{nome:'Jardim Guanabara',regional:'Regional I'},
  {nome:'João XXIII',regional:'Regional XI'},{nome:'Joaquim Távora',regional:'Regional II'},
  {nome:'Jóquei Clube',regional:'Regional XI'},{nome:'José Bonifácio',regional:'Regional IV'},
  {nome:'Lagoa Redonda',regional:'Regional VI'},{nome:'Manoel Dias Branco',regional:'Regional VII'},
  {nome:'Manoel Sátiro',regional:'Regional X'},{nome:'Maraponga',regional:'Regional X'},
  {nome:'Meireles',regional:'Regional II'},{nome:'Messejana',regional:'Regional VI'},
  {nome:'Mondubim',regional:'Regional X'},{nome:'Montese',regional:'Regional IV'},
  {nome:'Moura Brasil',regional:'Regional XII'},{nome:'Mucuripe',regional:'Regional II'},
  {nome:'Olavo Oliveira',regional:'Regional III'},{nome:'Padre Andrade',regional:'Regional III'},
  {nome:'Panamericano',regional:'Regional XI'},{nome:'Papicu',regional:'Regional II'},
  {nome:'Parangaba',regional:'Regional IV'},{nome:'Parque Araxá',regional:'Regional III'},
  {nome:'Vila Ellery',regional:'Regional I'},{nome:'Vila União',regional:'Regional IV'},
  {nome:'Vila Velha',regional:'Regional I'},
];

const TIPOLOGIAS: Record<string,string[]> = {
  '1. RISCO GEOLÓGICO':['Risco de Deslizamento','Deslizamentos','Corridas de Massa','Quedas e Tombamentos','Subsidências','Afundamento Súbito (Solapamento)'],
  '2. RISCO HIDROLÓGICO':['Inundações','Enxurradas','Alagamentos','Enchente'],
  '3. RISCO METEOROLÓGICO':['Chuvas Intensas','Vendaval','Ressaca Marinha','Ondas de Calor'],
  '4. RISCO BIOLÓGICO':['Epidemias','Infestação Animal','Infestação de Algas'],
  '5. RISCO / SUBSTÂNCIA PERIGOSA':['Liberação de Produtos Químicos','Contaminação de Água/Solo/Ar','Acidentes Radioativos e Nucleares'],
  '6. INCÊNDIO':['Incêndio (multifamiliar, unifamiliar, comercial, público)','Explosões','Incêndio Florestal'],
  '7. RISCO DE TRANSPORTE':['Rodoviário','Ferroviário','Aéreo','Marítimo ou Fluvial'],
  '8. RISCO EM EDIFICAÇÕES':['Análise de Risco Estrutural','Destelhamento','Desabamentos','Rompimento de Barragens/Açudes'],
  '9. RISCOS DIVERSOS':['Risco de Queda de Árvore','Risco em Estruturas Metálicas','Queda de Galho','Queda de Árvores','Queda de Postes','Queda de Fios Energizados','Obra de Arte (Dano/Tombo)','Rompimento de Adutoras'],
  '10. RISCO DE EROSÃO':['Marinha','Fluvial','Continental'],
  '11. VISTORIAS':['Recursos Hídricos','Área de Risco','Pós-Alagamento','Pós-Inundação','Pós-Incêndio'],
  '12. INTERVENÇÕES':['Limpeza de Canal','Limpeza de Lagoa'],
  '13. APOIO A ÓRGÃO PÚBLICO':['Apoio a Órgão Público'],
  '14. ATIVIDADES PREVENTIVAS':['Arboviroses','Ondas de Calor','Baixa Umidade','Campanhas Municipais'],
  '15. ASSISTÊNCIA HUMANITÁRIA':['Assistência Humanitária'],
};

const ORGAOS = [
  'GABPREF – Gabinete do Prefeito','GABVICEPREF – Gabinete do Vice-Prefeito',
  'SEGOV – Secretaria Municipal de Governo','PGM – Procuradoria Geral do Município',
  'SEPOG – Secretaria de Planejamento, Orçamento e Gestão','SEFIN – Secretaria Municipal das Finanças',
  'SCSP – Secretaria de Conservação e Serviços Públicos','SEINF – Secretaria Municipal da Infraestrutura',
  'SMS – Secretaria Municipal da Saúde','SME – Secretaria Municipal de Educação',
  'SEUMA – Secretaria do Urbanismo e Meio Ambiente','SDHDS – Secretaria dos Direitos Humanos e Desenvolvimento Social',
  'HABITAFOR – Secretaria de Desenvolvimento Habitacional','SESEC – Secretaria da Segurança Cidadã',
  'GMF – Guarda Municipal de Fortaleza','AGEFIS – Agência de Fiscalização de Fortaleza',
  'AMC – Autarquia Municipal de Trânsito e Cidadania','ACFOR – Autarquia de Saneamento Ambiental',
  'ETUFOR – Empresa de Transporte Urbano de Fortaleza','URBFOR – Autarquia de Urbanismo e Paisagismo',
  'SR I – Secretaria Regional I','SR II – Secretaria Regional II','SR III – Secretaria Regional III',
  'SR IV – Secretaria Regional IV','SR V – Secretaria Regional V','SR VI – Secretaria Regional VI',
  'SR VII – Secretaria Regional VII','SR VIII – Secretaria Regional VIII','SR IX – Secretaria Regional IX',
  'SR X – Secretaria Regional X','SR XI – Secretaria Regional XI','SR XII – Secretaria Regional XII',
  'COEPDC – Coordenadoria de Proteção e Defesa Civil / SESEC',
];

const PATOLOGIA_LABELS: Record<PatologiaKey,string> = {
  fissuras:'01 – Fissuras / Trincas Capilares',
  rachaduras:'02 – Rachaduras / Fendas (>3mm)',
  infiltracao:'03 – Infiltração Severa / Mofo',
  corrosao:'04 – Corrosão de Armadura',
  abaulamento:'05 – Abaulamento / Recalque de Piso',
  desprendimento:'06 – Desprendimento de Reboco',
  exposicao:'07 – Exposição de Tijolos / Vigas',
  vicio:'08 – Vício Construtivo Visível',
};

const TABS = [
  {id:1,label:'Identificação',sublabel:'Solicitante e tipologia',icon:FileText},
  {id:2,label:'Edificação',sublabel:'Características e danos',icon:Home},
  {id:3,label:'Riscos e Impacto',sublabel:'Análise e população',icon:AlertTriangle},
  {id:4,label:'Medidas',sublabel:'Ações e encaminhamentos',icon:FileCheck},
  {id:5,label:'Fotos e Despacho',sublabel:'Registro fotográfico',icon:Camera},
];

const EMPTY_PAT: PatologiaEntry = {F:false,S:false,Q:false,C:false,B:false,L:false,obs:''};

const initialData: FormData = {
  numero:'', ano:new Date().getFullYear().toString(),
  solicitante:'', endereco:'', bairro:'', proprietario:'',
  data:new Date().toISOString().split('T')[0], hora:'', regional:'', pontoRef:'', cpfRg:'',
  vinculo:'', vinculoOutro:'',
  eventoCat:'', eventoSub:'', eventoObs:'', protocolo:'',
  uso:'', pavimentos:'', construcao:'', construcaoObs:'', idade:'', situacaoGeo:'',
  patologias:{
    fissuras:{...EMPTY_PAT}, rachaduras:{...EMPTY_PAT}, infiltracao:{...EMPTY_PAT},
    corrosao:{...EMPTY_PAT}, abaulamento:{...EMPTY_PAT}, desprendimento:{...EMPTY_PAT},
    exposicao:{...EMPTY_PAT}, vicio:{...EMPTY_PAT},
  },
  solo:[], drenagem:[], vizinhanca:[],
  familias:'', adultos:'', criancas:'', idosos:'', obitos:'', vitimas:[], destino:[],
  medidas:[], comodosAfetados:'', assistencia:[],
  encOutrosIdentificacao:'',
  parecer:'',
  foto1:null, legenda1:'', foto2:null, legenda2:'',
  foto3:null, legenda3:'', foto4:null, legenda4:'',
  equipe:'', dataDespacho:'', encaminhamento:[],
  orgaoOutros:'', orgaoOutrosTexto:'', detalhesEncaminhamento:'',
  parecerSupervisao:'',
};

const LS_KEY = 'coepdc_reports_v2';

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
// PRINT DOCUMENT (always in DOM, off-screen)
// ============================================================
const PrintDocument = React.memo(({d, printRef}:{d:FormData; printRef:React.RefObject<HTMLDivElement>}) => {
  const fmtDate = (s:string) => {
    if(!s) return '';
    try { return new Date(s+'T12:00').toLocaleDateString('pt-BR'); } catch { return s; }
  };

  const PField = ({label,value,wide=false}:{label:string;value?:string|null;wide?:boolean}) => (
    <div style={{gridColumn:wide?'1 / -1':undefined,marginBottom:6}}>
      <div style={{fontSize:7,fontWeight:700,textTransform:'uppercase',color:'#555',letterSpacing:.05,marginBottom:2}}>{label}</div>
      <div style={{fontSize:9,borderBottom:'0.5px solid #bbb',paddingBottom:3,minHeight:14,color:'#111'}}>{value||'\u00a0'}</div>
    </div>
  );

  const PSection = ({num,title,children}:{num:number;title:string;children:React.ReactNode}) => (
    <div style={{marginBottom:12,pageBreakInside:'avoid'}}>
      <div style={{display:'flex',alignItems:'center',gap:7,borderBottom:'1.5px solid #111',paddingBottom:3,marginBottom:7}}>
        <div style={{width:16,height:16,background:'#111',color:'white',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:7.5,fontWeight:800,flexShrink:0}}>{num}</div>
        <span style={{fontSize:8.5,fontWeight:800,letterSpacing:.06,textTransform:'uppercase'}}>{title}</span>
      </div>
      {children}
    </div>
  );

  const Grid2 = ({children}:{children:React.ReactNode}) => (
    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'4px 16px'}}>{children}</div>
  );

  return (
    <div
      ref={printRef}
      style={{
        width:794, // A4 at 96dpi ~ 794px
        background:'white',
        fontFamily:'Inter, Arial, sans-serif',
        color:'#111',
        padding:'20px 24px',
        fontSize:9,
      }}
    >
      {/* HEADER */}
      <div style={{background:'#111',color:'white',padding:'10px 14px',borderRadius:5,marginBottom:14,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div>
          <div style={{fontWeight:800,fontSize:13,letterSpacing:.5}}>COEPDC – NUEME</div>
          <div style={{fontWeight:500,fontSize:9,opacity:.8,marginTop:2}}>COORDENADORIA MUNICIPAL DE PROTEÇÃO E DEFESA CIVIL – FORTALEZA / CE</div>
        </div>
        <div style={{textAlign:'right'}}>
          <div style={{fontWeight:700,fontSize:9}}>RELATÓRIO DE PERCEPÇÃO DE RISCOS</div>
          <div style={{fontSize:14,fontWeight:800,marginTop:2}}>Nº {d.numero||'____'} / {d.ano}</div>
        </div>
      </div>

      <PSection num={1} title="Identificação da Ocorrência">
        <Grid2>
          <PField label="Solicitante / Comunicante" value={d.solicitante} wide/>
          <PField label="Endereço da Ocorrência" value={d.endereco}/>
          <PField label="Bairro" value={d.bairro}/>
          <PField label="Regional" value={d.regional}/>
          <PField label="Proprietário / Responsável" value={d.proprietario}/>
          <PField label="Ponto de Referência" value={d.pontoRef}/>
          <PField label="Data" value={fmtDate(d.data)}/>
          <PField label="Hora" value={d.hora}/>
          <PField label="CPF / RG" value={d.cpfRg}/>
          <PField label="Vínculo" value={d.vinculo==='Outro'?d.vinculoOutro:d.vinculo}/>
          <PField label="Origem do Chamado" value={d.protocolo}/>
        </Grid2>
      </PSection>

      <PSection num={2} title="Tipologia do Evento (COBRADE)">
        <Grid2>
          <PField label="Categoria" value={d.eventoCat} wide/>
          <PField label="Subcategoria" value={d.eventoSub} wide/>
          <PField label="Observações" value={d.eventoObs} wide/>
        </Grid2>
      </PSection>

      <PSection num={3} title="Características da Edificação">
        <Grid2>
          <PField label="Uso" value={d.uso}/>
          <PField label="Tipo de Construção" value={d.construcao + ((d.construcao === 'Mista (Madeira, Plástico e/ou Papelão)' || d.construcao === 'Não se aplica') && d.construcaoObs ? ` (${d.construcaoObs})` : '')}/>
          <PField label="Nº de Pavimentos" value={d.pavimentos}/>
          <PField label="Idade Aprox. (anos)" value={d.idade}/>
          <PField label="Situação Geográfica" value={d.situacaoGeo} wide/>
        </Grid2>
      </PSection>

      <PSection num={4} title="Matriz de Danos e Vícios Construtivos">
        <table style={{width:'100%',borderCollapse:'collapse',fontSize:8}}>
          <thead>
            <tr style={{background:'#eee'}}>
              <th style={{border:'1px solid #ccc',padding:'3px 6px',textAlign:'left',fontWeight:700}}>Patologia</th>
              {['F','S','Q','C','B','L'].map(l=><th key={l} style={{border:'1px solid #ccc',padding:'3px',width:20,textAlign:'center',fontWeight:700}}>{l}</th>)}
              <th style={{border:'1px solid #ccc',padding:'3px 6px',textAlign:'left',fontWeight:700}}>Observações</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).map(key=>(
              <tr key={key}>
                <td style={{border:'1px solid #ddd',padding:'3px 6px'}}>{PATOLOGIA_LABELS[key]}</td>
                {(['F','S','Q','C','B','L'] as const).map(loc=>(
                  <td key={loc} style={{border:'1px solid #ddd',padding:'3px',textAlign:'center'}}>
                    {d.patologias[key][loc]?'✓':''}
                  </td>
                ))}
                <td style={{border:'1px solid #ddd',padding:'3px 6px'}}>{d.patologias[key].obs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </PSection>

      <PSection num={5} title="Análise de Risco Externo e Ambiental">
        <Grid2>
          <PField label="Solo / Terreno" value={d.solo.join(' · ')||'–'} wide/>
          <PField label="Drenagem" value={d.drenagem.join(' · ')||'–'} wide/>
          <PField label="Vizinhança" value={d.vizinhanca.join(' · ')||'–'} wide/>
        </Grid2>
      </PSection>

      <PSection num={6} title="População Atingida e Impacto Social">
        <Grid2>
          <PField label="Famílias" value={d.familias}/>
          <PField label="Adultos" value={d.adultos}/>
          <PField label="Crianças" value={d.criancas}/>
          <PField label="Idosos / PCD" value={d.idosos}/>
          <PField label="Óbitos" value={d.obitos}/>
          <PField label="Situação das Vítimas" value={d.vitimas.join(', ')||'–'} wide/>
          <PField label="Destino das Famílias" value={d.destino.join(', ')||'–'} wide/>
        </Grid2>
      </PSection>

      <PSection num={7} title="Medidas Administrativas e Operacionais">
        <Grid2>
          <PField label="Medidas Adotadas" value={d.medidas.join(' · ')||'–'} wide/>
          {d.medidas.includes('Interdição PARCIAL')&&<PField label="Cômodos Afetados" value={d.comodosAfetados} wide/>}
          <PField label="Assistência Fornecida" value={d.assistencia.join(' · ')||'–'} wide/>
        </Grid2>
      </PSection>

      <PSection num={8} title="Informações Complementares / Orientações à família/solicitante / Nexo Causal">
        <div style={{padding:'6px 0',fontSize:9,lineHeight:1.7,minHeight:56,borderBottom:'0.5px solid #ccc',whiteSpace:'pre-wrap'}}>
          {d.parecer||'\u00a0'}
        </div>
      </PSection>

      <PSection num={9} title="Destino / Encaminhamentos">
        <Grid2>
          <PField label="Encaminhar para" value={d.encaminhamento.join(', ')||'–'} wide/>
          {d.encaminhamento.includes('OUTROS')&&(
            <>
              <PField label="Órgão / Secretaria" value={d.orgaoOutros==='NAO_LISTADO'?d.orgaoOutrosTexto:d.orgaoOutros} wide/>
              {d.encOutrosIdentificacao&&<PField label="Destinatário / Responsável" value={d.encOutrosIdentificacao} wide/>}
            </>
          )}
          <PField label="Detalhes do Encaminhamento" value={d.detalhesEncaminhamento} wide/>
        </Grid2>
      </PSection>

      {/* Photos */}
      <PSection num={10} title="Anexo Fotográfico de Campo">
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}>
          {([1,2,3,4] as const).map(n=>{
            const fk=`foto${n}` as 'foto1'|'foto2'|'foto3'|'foto4';
            const lk=`legenda${n}` as 'legenda1'|'legenda2'|'legenda3'|'legenda4';
            return (
              <div key={n} style={{border:'1px solid #999',padding:6,borderRadius:4,pageBreakInside:'avoid'}}>
                <div style={{fontWeight:700,fontSize:7.5,marginBottom:4,color:'#444'}}>
                  FOTO {String(n).padStart(2,'0')}{d[lk]?` – ${d[lk]}`:''}
                </div>
                {d[fk]
                  ?<img src={d[fk]!} alt="" style={{width:'100%',maxHeight:120,objectFit:'contain',display:'block'}}/>
                  :<div style={{height:80,background:'#f5f5f5',display:'flex',alignItems:'center',justifyContent:'center',fontSize:8,color:'#aaa',borderRadius:3}}>Sem imagem</div>
                }
              </div>
            );
          })}
        </div>
      </PSection>

      <PSection num={11} title="Fluxo de Despachos – Sistema Integrado">
        <Grid2>
          <PField label="Equipe Responsável" value={d.equipe} wide/>
          <PField label="Data do Despacho" value={fmtDate(d.dataDespacho)}/>
          <PField label="Parecer da Supervisão" value={d.parecerSupervisao} wide/>
        </Grid2>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:40,marginTop:32}}>
          {[['Responsável Técnico','Nome / Matrícula'],['Supervisor','Coordenadoria de Defesa Civil']].map(([t,s],i)=>(
            <div key={i} style={{textAlign:'center'}}>
              <div style={{borderBottom:'1px solid #333',height:32,marginBottom:6}}/>
              <div style={{fontSize:8.5,fontWeight:700}}>{t}</div>
              <div style={{fontSize:7.5,color:'#555',marginTop:2}}>{s}</div>
            </div>
          ))}
        </div>
      </PSection>

      <div style={{textAlign:'center',marginTop:12,fontSize:7,color:'#999',borderTop:'1px solid #eee',paddingTop:6}}>
        COEPDC – Coordenadoria Municipal de Proteção e Defesa Civil de Fortaleza &nbsp;·&nbsp;
        Relatório gerado em {new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'long',year:'numeric'})}
      </div>
    </div>
  );
});

// ============================================================
// SAVED REPORTS PANEL
// ============================================================
const SavedReportsPanel = ({
  reports, onLoad, onDelete, onClose, searchTerm, onSearch
}:{
  reports:SavedReport[];
  onLoad:(r:SavedReport)=>void;
  onDelete:(id:string)=>void;
  onClose:()=>void;
  searchTerm:string;
  onSearch:(v:string)=>void;
}) => {
  const filtered = reports.filter(r =>
    (r.numero||'').includes(searchTerm) ||
    (r.solicitante||'').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (r.bairro||'').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (r.endereco||'').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (r.eventoCat||'').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{
      position:'fixed',inset:0,zIndex:100,display:'flex',alignItems:'stretch',
    }}>
      {/* Overlay */}
      <div style={{flex:1,background:'rgba(0,0,0,.45)',backdropFilter:'blur(4px)'}} onClick={onClose}/>

      {/* Panel */}
      <div style={{
        width:460,background:'white',display:'flex',flexDirection:'column',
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
            <div style={{fontWeight:800,fontSize:'1rem',color:'var(--gray-800)'}}>Relatórios Salvos</div>
            <div style={{fontSize:'0.75rem',color:'var(--gray-400)',marginTop:2}}>{reports.length} relatório(s) encontrado(s)</div>
          </div>
          <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',padding:6,borderRadius:6,color:'var(--gray-500)',display:'flex'}}>
            <X size={20}/>
          </button>
        </div>

        {/* Search */}
        <div style={{padding:'14px 24px',borderBottom:'1px solid var(--gray-100)'}}>
          <div style={{display:'flex',alignItems:'center',gap:8,background:'var(--gray-100)',borderRadius:8,padding:'8px 12px'}}>
            <Search size={15} color="var(--gray-400)"/>
            <input
              value={searchTerm}
              onChange={e=>onSearch(e.target.value)}
              placeholder="Buscar por nº, solicitante, bairro..."
              style={{border:'none',background:'transparent',fontSize:'0.82rem',color:'var(--gray-800)',outline:'none',flex:1}}
            />
          </div>
        </div>

        {/* List */}
        <div style={{flex:1,overflowY:'auto',padding:'8px 0'}}>
          {filtered.length===0?(
            <div style={{textAlign:'center',padding:'48px 24px',color:'var(--gray-400)'}}>
              <FolderOpen size={40} style={{opacity:.3,marginBottom:12}}/>
              <div style={{fontWeight:600,marginBottom:4}}>Nenhum relatório encontrado</div>
              <div style={{fontSize:'0.78rem'}}>Salve um relatório para aparecer aqui</div>
            </div>
          ):filtered.map(r=>(
            <div key={r._id} style={{
              padding:'14px 24px',borderBottom:'1px solid var(--gray-100)',
              display:'flex',justifyContent:'space-between',alignItems:'flex-start',
              transition:'background .12s',cursor:'pointer',
            }}
              onMouseEnter={e=>(e.currentTarget.style.background='var(--gray-50)')}
              onMouseLeave={e=>(e.currentTarget.style.background='white')}
            >
              <div style={{flex:1,minWidth:0}} onClick={()=>onLoad(r)}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
                  <span style={{
                    background:'linear-gradient(135deg,var(--brand),var(--brand-light))',
                    color:'white',borderRadius:5,padding:'2px 8px',
                    fontSize:'0.7rem',fontWeight:700,whiteSpace:'nowrap',
                  }}>
                    RPR {r.numero||'S/N'}/{r.ano}
                  </span>
                  <span style={{fontSize:'0.7rem',color:'var(--gray-400)'}}>
                    {r._savedAt ? new Date(r._savedAt).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}) : ''}
                  </span>
                </div>
                <div style={{fontWeight:600,fontSize:'0.85rem',color:'var(--gray-800)',marginBottom:3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                  {r.solicitante||'Sem solicitante'}
                </div>
                <div style={{fontSize:'0.75rem',color:'var(--gray-500)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>
                  {[r.endereco,r.bairro].filter(Boolean).join(' – ')||'Endereço não informado'}
                </div>
                {r.eventoCat&&(
                  <div style={{fontSize:'0.7rem',color:'var(--brand)',marginTop:4,fontWeight:500}}>{r.eventoCat}</div>
                )}
              </div>

              <div style={{display:'flex',gap:6,marginLeft:12,flexShrink:0}}>
                <button
                  onClick={()=>onLoad(r)}
                  style={{
                    display:'flex',alignItems:'center',gap:4,padding:'5px 10px',
                    background:'var(--gray-100)',border:'1px solid var(--gray-200)',
                    borderRadius:6,cursor:'pointer',fontSize:'0.72rem',fontWeight:600,color:'var(--gray-700)',
                  }}
                  title="Abrir / Editar"
                >
                  <FolderOpen size={12}/> Editar
                </button>
                <button
                  onClick={e=>{e.stopPropagation();onDelete(r._id);}}
                  style={{
                    display:'flex',alignItems:'center',padding:'5px 8px',
                    background:'#fef2f2',border:'1px solid #fecaca',
                    borderRadius:6,cursor:'pointer',color:'#dc2626',
                  }}
                  title="Excluir"
                >
                  <Trash2 size={12}/>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [data, setData] = useState<FormData>(initialData);
  const [activeTab, setActiveTab] = useState(1);
  const [showReports, setShowReports] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [savedReports, setSavedReports] = useState<SavedReport[]>([]);
  const [saveToast, setSaveToast] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const printRef = useRef<HTMLDivElement>(null!);
  const [editingId, setEditingId] = useState<string|null>(null);

  // Load reports from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(LS_KEY);
      if (stored) setSavedReports(JSON.parse(stored));
    } catch {}
  }, []);

  // Load html2pdf
  useEffect(() => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
    s.async = true;
    document.body.appendChild(s);
  }, []);

  const persistReports = (reports: SavedReport[]) => {
    setSavedReports(reports);
    localStorage.setItem(LS_KEY, JSON.stringify(reports));
  };

  const handleSave = () => {
    const reports = [...savedReports];
    if (editingId) {
      // Update existing
      const idx = reports.findIndex(r => r._id === editingId);
      if (idx !== -1) {
        reports[idx] = { ...data, _id: editingId, _savedAt: reports[idx]._savedAt };
        persistReports(reports);
      }
    } else {
      // New save
      const newReport: SavedReport = {
        ...data,
        _id: Date.now().toString(),
        _savedAt: new Date().toISOString(),
      };
      persistReports([newReport, ...reports]);
      setEditingId(newReport._id);
    }
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2500);
  };

  const handleLoadReport = (r: SavedReport) => {
    const { _id, _savedAt, ...formData } = r;
    setData(formData);
    setEditingId(_id);
    setShowReports(false);
    setActiveTab(1);
  };

  const handleDeleteReport = (id: string) => {
    if (!window.confirm('Excluir este relatório permanentemente?')) return;
    const updated = savedReports.filter(r => r._id !== id);
    persistReports(updated);
    if (editingId === id) {
      setEditingId(null);
    }
  };

  const handleNewReport = () => {
    if (!window.confirm('Criar novo relatório? Os dados não salvos serão perdidos.')) return;
    setData(initialData);
    setEditingId(null);
    setActiveTab(1);
  };

  const handlePrint = () => {
    if (!printRef.current) {
      alert('Aguarde o carregamento da página e tente novamente.');
      return;
    }
    setIsGeneratingPdf(true);
    // Aguarda a renderização do React (estado isGeneratingPdf mudar e trazer o div pra tela)
    setTimeout(() => {
      const el = printRef.current;
      if ((window as any).html2pdf) {
        const opt = {
          margin: [8, 8, 8, 8],
          filename: `RPR-${data.numero||'SN'}-${data.ano}.pdf`,
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: { scale: 2, useCORS: true, allowTaint: true, windowWidth: 794 },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
        };
        (window as any).html2pdf().set(opt).from(el).save().then(() => {
          setIsGeneratingPdf(false);
        }).catch(() => {
          setIsGeneratingPdf(false);
        });
      } else {
        window.print();
        setIsGeneratingPdf(false);
      }
    }, 800);
  };

  // ---- Data handlers ----
  const set = useCallback((key:keyof FormData, value:unknown) => {
    setData(prev=>({...prev,[key]:value}));
  },[]);

  const setText = useCallback((e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>) => {
    setData(prev=>({...prev,[e.target.name]:e.target.value}));
  },[]);

  const toggleArr = useCallback((key:keyof FormData, val:string) => {
    setData(prev=>{
      const arr=prev[key] as string[];
      return {...prev,[key]:arr.includes(val)?arr.filter(i=>i!==val):[...arr,val]};
    });
  },[]);

  const togglePat = useCallback((pat:PatologiaKey, loc:string) => {
    setData(prev=>({
      ...prev,
      patologias:{...prev.patologias,[pat]:{...prev.patologias[pat],[loc]:!prev.patologias[pat][loc as keyof PatologiaEntry]}}
    }));
  },[]);

  const setPatObs = useCallback((pat:PatologiaKey, val:string) => {
    setData(prev=>({
      ...prev,
      patologias:{...prev.patologias,[pat]:{...prev.patologias[pat],obs:val}}
    }));
  },[]);

  const handleBairro = (e:React.ChangeEvent<HTMLSelectElement>) => {
    const b = BAIRROS.find(x=>x.nome===e.target.value);
    setData(prev=>({...prev,bairro:e.target.value,regional:b?.regional??''}));
  };

  const handlePhoto = (e:React.ChangeEvent<HTMLInputElement>, key:'foto1'|'foto2'|'foto3'|'foto4') => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const MAX_SIZE = 800; // Redimensionar para no máximo 800px para poupar espaço
        
        if (width > height) {
          if (width > MAX_SIZE) {
            height = Math.round(height * (MAX_SIZE / width));
            width = MAX_SIZE;
          }
        } else {
          if (height > MAX_SIZE) {
            width = Math.round(width * (MAX_SIZE / height));
            height = MAX_SIZE;
          }
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Comprime para JPEG com 70% de qualidade
        const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
        set(key, compressedBase64);
      };
      if (event.target?.result) {
        img.src = event.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  const mapsUrl = data.endereco
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${data.endereco}, ${data.bairro}, Fortaleza, CE`)}`
    : '#';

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
          <label className="form-label">
            Endereço da Ocorrência{' '}
            {data.endereco&&(
              <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-link">
                <MapPin size={10}/> Ver no Google Maps
              </a>
            )}
          </label>
          <input name="endereco" value={data.endereco} onChange={setText} className="form-input" placeholder="Rua, número, complemento"/>
        </div>
        <Field label="Bairro">
          <select name="bairro" value={data.bairro} onChange={handleBairro} className="form-input form-select">
            <option value="">Selecione o bairro...</option>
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
      <p style={{fontSize:'0.78rem',color:'var(--gray-500)',marginBottom:16}}>
        Assinale o(s) local(ais): <strong>F</strong> = Fachada · <strong>S</strong> = Sala · <strong>Q</strong> = Quarto · <strong>C</strong> = Cozinha · <strong>B</strong> = Banheiro · <strong>L</strong> = Laje/Teto
      </p>
      <div style={{overflowX:'auto'}}>
        <table className="patologia-table">
          <thead>
            <tr>
              <th style={{width:'35%'}}>Patologia</th>
              {['F','S','Q','C','B','L'].map(l=><th key={l} className="center" style={{width:40}}>{l}</th>)}
              <th>Observações</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(PATOLOGIA_LABELS) as PatologiaKey[]).map(key=>(
              <tr key={key}>
                <td style={{fontSize:'0.8rem',fontWeight:500}}>{PATOLOGIA_LABELS[key]}</td>
                {(['F','S','Q','C','B','L'] as const).map(loc=>(
                  <td key={loc} className="center">
                    <input type="checkbox" className="pat-checkbox" checked={data.patologias[key][loc]} onChange={()=>togglePat(key,loc)}/>
                  </td>
                ))}
                <td>
                  <input type="text" value={data.patologias[key].obs} onChange={e=>setPatObs(key,e.target.value)} className="form-input" style={{fontSize:'0.78rem',padding:'6px 10px'}} placeholder="Detalhar..."/>
                </td>
              </tr>
            ))}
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

  const renderTab4 = () => (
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
          <label className="form-label">Assistência Fornecida</label>
          <div className="option-group">
            {['Entrega de Lona','Cesta Básica','Kit Higiene','Colchões','Redes','Mantas','Aluguel Social'].map(o=>(
              <CheckChip key={o} label={o} checked={data.assistencia.includes(o)} onChange={()=>toggleArr('assistencia',o)}/>
            ))}
          </div>
        </div>
      </div>
      <div className="form-section-divider"/>
      <SectionHeader num={8} title="Informações Complementares / Orientações à família/solicitante / Nexo Causal"/>
      <Field label="Descrição do nexo causal, conflitos entre partes e demais observações relevantes" fullWidth>
        <textarea name="parecer" value={data.parecer} onChange={setText} className="form-input form-textarea" rows={6} placeholder="Ex: O imóvel apresenta sinais de ausência de manutenção há mais de 10 anos..."/>
      </Field>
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

  const renderTab5 = () => (
    <>
      <SectionHeader num={10} title="Anexo Fotográfico de Campo"/>
      <p style={{fontSize:'0.78rem',color:'var(--gray-500)',marginBottom:20}}>
        Insira até 4 imagens representativas do ponto de vista estrutural e de risco.
      </p>
      <div className="photo-grid" style={{marginBottom:32}}>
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
      <div className="signature-row">
        <div className="signature-field">
          <div className="signature-line"/>
          <p className="signature-label">Assinatura do Responsável Técnico</p>
          <p className="signature-sublabel">Nome / Matrícula</p>
        </div>
        <div className="signature-field">
          <div className="signature-line"/>
          <p className="signature-label">Assinatura do Supervisor</p>
          <p className="signature-sublabel">Coordenadoria de Defesa Civil</p>
        </div>
      </div>
      <div style={{marginTop: 32, fontSize: '0.65rem', color: '#64748b', textAlign: 'center', lineHeight: 1.5, padding: '0 20px'}}>
        <p>Documento emitido com base nas diretrizes do <strong>Sistema Nacional de Proteção e Defesa Civil (Lei Federal nº 12.608/2012)</strong> e na legislação pertinente ao <strong>Sistema Municipal de Proteção e Defesa Civil de Fortaleza</strong>.</p>
      </div>
    </>
  );

  // ================================================================
  // RENDER
  // ================================================================
  return (
    <div className="app-shell">
      {/* ---- SIDEBAR ---- */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="sidebar-logo-badge"><Shield size={11}/> COEPDC</div>
          <h1>Sistema de Relatórios de Percepção de Riscos</h1>
          <p>Fortaleza – CE · NUEME</p>
        </div>

        <div className="sidebar-section-label">Seções do Relatório</div>
        {TABS.map(tab=>(
          <button key={tab.id} className={`nav-item${activeTab===tab.id?' active':''}`} onClick={()=>setActiveTab(tab.id)}>
            <span className="nav-number">{tab.id}</span>
            <div style={{minWidth:0}}>
              <div style={{fontSize:'0.82rem'}}>{tab.label}</div>
              <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>{tab.sublabel}</div>
            </div>
          </button>
        ))}

        <div className="sidebar-section-label" style={{marginTop:8}}>Ações</div>

        <button className="nav-item" onClick={handleSave}>
          <span className="nav-number"><Save size={11}/></span>
          <div>
            <div>{editingId?'Atualizar Relatório':'Salvar Relatório'}</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>{editingId?'Salvar alterações':'Guardar no dispositivo'}</div>
          </div>
        </button>

        <button className="nav-item" onClick={()=>setShowReports(true)}>
          <span className="nav-number"><List size={11}/></span>
          <div>
            <div>Relatórios Salvos</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>{savedReports.length} relatório(s)</div>
          </div>
        </button>

        <button className="nav-item" onClick={handlePrint} disabled={isGeneratingPdf}>
          <span className="nav-number"><Printer size={11}/></span>
          <div>
            <div>{isGeneratingPdf?'Gerando PDF...':'Gerar PDF'}</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Relatório completo</div>
          </div>
        </button>

        <button className="nav-item" onClick={handleNewReport}>
          <span className="nav-number"><RotateCcw size={11}/></span>
          <div>
            <div>Novo Relatório</div>
            <div style={{fontSize:'0.68rem',opacity:.55,marginTop:1}}>Limpar formulário</div>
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
          <div className="top-bar-title">
            <h2>{TABS.find(t=>t.id===activeTab)?.label}</h2>
            <span>{editingId?`Editando RPR ${data.numero||'S/N'}/${data.ano}`:(TABS.find(t=>t.id===activeTab)?.sublabel)}</span>
          </div>
          <div className="top-bar-actions">
            <div className="report-num-input-group" style={{background:'var(--gray-100)',border:'1px solid var(--gray-200)'}}>
              <label style={{fontSize:'0.72rem',fontWeight:600,color:'var(--gray-500)'}}>RPR Nº</label>
              <input name="numero" value={data.numero} onChange={setText} placeholder="____"
                style={{background:'transparent',border:'none',color:'var(--gray-800)',fontWeight:700,fontSize:'1rem',width:52,textAlign:'center',outline:'none'}}/>
              <span style={{color:'var(--gray-400)',fontSize:'0.9rem'}}>/</span>
              <input name="ano" value={data.ano} onChange={setText}
                style={{background:'transparent',border:'none',color:'var(--gray-700)',fontWeight:600,fontSize:'0.9rem',width:48,textAlign:'center',outline:'none'}}/>
            </div>
            <button className="btn btn-secondary" onClick={()=>setShowReports(true)}>
              <List size={14}/> Relatórios
            </button>
            <button className="btn btn-success" onClick={handleSave}>
              <Save size={14}/> {editingId?'Atualizar':'Salvar'}
            </button>
            <button className="btn btn-secondary" onClick={()=>setActiveTab(Math.max(1,activeTab-1))} disabled={activeTab===1}>
              <ChevronLeft size={15}/>
            </button>
            <button className="btn btn-primary" onClick={()=>{
              if(activeTab<TABS.length) setActiveTab(activeTab+1); else handlePrint();
            }}>
              {activeTab<TABS.length?<><ChevronRight size={15}/> Próxima</>:<><Printer size={15}/> Gerar PDF</>}
            </button>
          </div>
        </div>

        {/* Page Content */}
        <div className="page-content">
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
            <button className="btn btn-primary" onClick={()=>{
              if(activeTab<TABS.length) setActiveTab(activeTab+1); else handlePrint();
            }}>
              {activeTab<TABS.length?<><ChevronRight size={15}/> Próxima seção</>:<><Printer size={15}/> Gerar PDF</>}
            </button>
          </div>
        </div>
      </div>

      {/* ---- LOADING OVERLAY ---- */}
      {isGeneratingPdf && (
        <div style={{
          position: 'fixed', left: 0, top: 0, width: '100vw', height: '100vh',
          background: 'rgba(255,255,255,0.95)', zIndex: 99999,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{ width: 40, height: 40, border: '4px solid var(--brand)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: 16 }} />
          <div style={{ fontSize: 18, fontWeight: 'bold', color: 'var(--brand)' }}>Gerando PDF, aguarde...</div>
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {/* ---- PRINT DOCUMENT ---- */}
      <div style={{ 
        position: 'absolute', 
        left: isGeneratingPdf ? 0 : '-9999px', 
        top: 0, 
        zIndex: 99998, 
        opacity: isGeneratingPdf ? 1 : 0 
      }}>
        <PrintDocument d={data} printRef={printRef}/>
      </div>

      {/* ---- SAVED REPORTS PANEL ---- */}
      {showReports&&(
        <SavedReportsPanel
          reports={savedReports}
          onLoad={handleLoadReport}
          onDelete={handleDeleteReport}
          onClose={()=>setShowReports(false)}
          searchTerm={searchTerm}
          onSearch={setSearchTerm}
        />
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
