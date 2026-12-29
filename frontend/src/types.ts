// ============================================================
// TYPES & CONSTANTS - COEPDC RPR SYSTEM
// ============================================================

export type PatologiaKey = 'fissuras'|'rachaduras'|'infiltracao'|'corrosao'|'abaulamento'|'desprendimento'|'exposicao'|'vicio';

export interface PatologiaEntry {
  F: boolean;
  S: boolean;
  Q: boolean;
  C: boolean;
  B: boolean;
  L: boolean;
  obs: string;
}

export interface FotoExtra {
  id: string;
  src: string;
  legenda: string;
}

export const MAX_EXTRA_PHOTOS = 8;

export interface FormData {
  numero: string;
  ano: string;
  solicitante: string;
  endereco: string;
  coordenadas?: string;
  bairro: string;
  proprietario: string;
  data: string;
  hora: string;
  regional: string;
  pontoRef: string;
  cpfRg: string;
  vinculo: string;
  telefoneFixo: string;
  celular: string;
  whatsapp: boolean;
  email: string;
  vinculoOutro: string;
  eventoCat: string;
  eventoSub: string;
  eventoObs: string;
  protocolo: string;
  uso: string;
  pavimentos: string;
  construcao: string;
  construcaoObs: string;
  idade: string;
  situacaoGeo: string;
  patologias: Record<PatologiaKey, PatologiaEntry>;
  solo: string[];
  drenagem: string[];
  vizinhanca: string[];
  familias: string;
  adultos: string;
  criancas: string;
  idosos: string;
  obitos: string;
  vitimas: string[];
  destino: string[];
  medidas: string[];
  comodosAfetados: string;
  assistencia: string[];
  assistenciaQtd?: Record<string, string>;
  encOutrosIdentificacao: string;
  parecer: string;
  foto1: string | null;
  legenda1: string;
  foto2: string | null;
  legenda2: string;
  foto3: string | null;
  legenda3: string;
  foto4: string | null;
  legenda4: string;
  fotosExtras?: FotoExtra[];
  equipe: string;
  dataDespacho: string;
  encaminhamento: string[];
  orgaoOutros: string;
  orgaoOutrosTexto: string;
  detalhesEncaminhamento: string;
  parecerSupervisao: string;
}

export interface SavedReport extends FormData {
  _id: string;
  _savedAt: string;
  _updatedAt?: string;
  _updatedBy?: string | null;
  _isSummary?: boolean;
  hasPhotos?: boolean;
  photosCount?: number;
  userId?: string;
  userName?: string;
  userMatricula?: string;
}

// Lista oficial completa dos 121 bairros de Fortaleza (Decreto nº 14.899 — 12 Regionais)
// Mantém compatibilidade com nomes gravados em relatórios anteriores.
export const BAIRROS: { nome: string; regional: string }[] = [
  { nome: 'Aerolândia', regional: 'Regional VI' },
  { nome: 'Aeroporto', regional: 'Regional IV' },
  { nome: 'Aldeota', regional: 'Regional II' },
  { nome: 'Alto da Balança', regional: 'Regional VI' },
  { nome: 'Álvaro Weyne', regional: 'Regional I' },
  { nome: 'Amadeu Furtado', regional: 'Regional III' },
  { nome: 'Ancuri', regional: 'Regional IX' },
  { nome: 'Antônio Bezerra', regional: 'Regional III' },
  { nome: 'Aracapé', regional: 'Regional X' },
  { nome: 'Autran Nunes', regional: 'Regional XI' },
  { nome: 'Barra do Ceará', regional: 'Regional I' },
  { nome: 'Barroso', regional: 'Regional IX' },
  { nome: 'Bela Vista', regional: 'Regional XI' },
  { nome: 'Benfica', regional: 'Regional IV' },
  { nome: 'Boa Vista / Castelão', regional: 'Regional VIII' },
  { nome: 'Bom Futuro', regional: 'Regional IV' },
  { nome: 'Bom Jardim', regional: 'Regional V' },
  { nome: 'Bonsucesso', regional: 'Regional V' },
  { nome: 'Cais do Porto', regional: 'Regional II' },
  { nome: 'Cajazeiras', regional: 'Regional IX' },
  { nome: 'Cambeba', regional: 'Regional VI' },
  { nome: 'Canindezinho', regional: 'Regional X' },
  { nome: 'Carlito Pamplona', regional: 'Regional I' },
  { nome: 'Centro', regional: 'Regional XII' },
  { nome: 'Cidade 2000', regional: 'Regional VII' },
  { nome: 'Cidade dos Funcionários', regional: 'Regional VI' },
  { nome: 'Coaçu', regional: 'Regional VI' },
  { nome: 'Cocó', regional: 'Regional VII' },
  { nome: 'Conjunto Ceará I', regional: 'Regional XI' },
  { nome: 'Conjunto Ceará II', regional: 'Regional XI' },
  { nome: 'Conjunto Esperança', regional: 'Regional X' },
  { nome: 'Conjunto Palmeiras', regional: 'Regional IX' },
  { nome: 'Couto Fernandes', regional: 'Regional XI' },
  { nome: 'Cristo Redentor', regional: 'Regional I' },
  { nome: 'Curió', regional: 'Regional VI' },
  { nome: 'Damas', regional: 'Regional IV' },
  { nome: 'De Lourdes', regional: 'Regional II' },
  { nome: 'Demócrito Rocha', regional: 'Regional XI' },
  { nome: 'Dendê', regional: 'Regional VIII' },
  { nome: 'Dias Macedo', regional: 'Regional VIII' },
  { nome: 'Dionísio Torres', regional: 'Regional II' },
  { nome: 'Dom Lustosa', regional: 'Regional XI' },
  { nome: 'Edson Queiroz', regional: 'Regional VII' },
  { nome: 'Eng. Luciano Cavalcante', regional: 'Regional VII' },
  { nome: 'Esperança', regional: 'Regional X' },
  { nome: 'Farias Brito', regional: 'Regional III' },
  { nome: 'Fátima', regional: 'Regional IV' },
  { nome: 'Floresta', regional: 'Regional I' },
  { nome: 'Genibaú', regional: 'Regional XI' },
  { nome: 'Granja Lisboa', regional: 'Regional V' },
  { nome: 'Granja Portugal', regional: 'Regional V' },
  { nome: 'Guajeru', regional: 'Regional VI' },
  { nome: 'Guararapes', regional: 'Regional VII' },
  { nome: 'Henrique Jorge', regional: 'Regional XI' },
  { nome: 'Itaóca', regional: 'Regional IV' },
  { nome: 'Itaperi', regional: 'Regional VIII' },
  { nome: 'Jacarecanga', regional: 'Regional I' },
  { nome: 'Jangurussu', regional: 'Regional IX' },
  { nome: 'Jardim América', regional: 'Regional IV' },
  { nome: 'Jardim Cearense', regional: 'Regional X' },
  { nome: 'Jardim das Oliveiras', regional: 'Regional VI' },
  { nome: 'Jardim Guanabara', regional: 'Regional I' },
  { nome: 'Jardim Iracema', regional: 'Regional I' },
  { nome: 'João XXIII', regional: 'Regional XI' },
  { nome: 'Joaquim Távora', regional: 'Regional II' },
  { nome: 'Jóquei Clube', regional: 'Regional XI' },
  { nome: 'José Bonifácio', regional: 'Regional IV' },
  { nome: 'José de Alencar', regional: 'Regional VI' },
  { nome: 'Lagoa Redonda', regional: 'Regional VI' },
  { nome: 'Manoel Dias Branco', regional: 'Regional VII' },
  { nome: 'Manoel Sátiro', regional: 'Regional X' },
  { nome: 'Maraponga', regional: 'Regional X' },
  { nome: 'Meireles', regional: 'Regional II' },
  { nome: 'Messejana', regional: 'Regional VI' },
  { nome: 'Mondubim', regional: 'Regional X' },
  { nome: 'Monte Castelo', regional: 'Regional III' },
  { nome: 'Montese', regional: 'Regional IV' },
  { nome: 'Moura Brasil', regional: 'Regional XII' },
  { nome: 'Mucuripe', regional: 'Regional II' },
  { nome: 'Novo Mondubim', regional: 'Regional X' },
  { nome: 'Olavo Oliveira', regional: 'Regional III' },
  { nome: 'Padre Andrade', regional: 'Regional III' },
  { nome: 'Panamericano', regional: 'Regional XI' },
  { nome: 'Papicu', regional: 'Regional II' },
  { nome: 'Parangaba', regional: 'Regional IV' },
  { nome: 'Parque Araxá', regional: 'Regional III' },
  { nome: 'Parque Dois Irmãos', regional: 'Regional VIII' },
  { nome: 'Parque Iracema', regional: 'Regional VI' },
  { nome: 'Parque Manibura', regional: 'Regional VI' },
  { nome: 'Parque Presidente Vargas', regional: 'Regional X' },
  { nome: 'Parque Santa Maria', regional: 'Regional IX' },
  { nome: 'Parque Santa Rosa', regional: 'Regional X' },
  { nome: 'Parque São José', regional: 'Regional X' },
  { nome: 'Parquelândia', regional: 'Regional III' },
  { nome: 'Parreão', regional: 'Regional IV' },
  { nome: 'Passaré', regional: 'Regional VIII' },
  { nome: 'Paupina', regional: 'Regional VI' },
  { nome: 'Pedras', regional: 'Regional IX' },
  { nome: 'Pici', regional: 'Regional XI' },
  { nome: 'Pirambu', regional: 'Regional I' },
  { nome: 'Planalto Ayrton Senna', regional: 'Regional VIII' },
  { nome: 'Praia de Iracema', regional: 'Regional XII' },
  { nome: 'Praia do Futuro I', regional: 'Regional VII' },
  { nome: 'Praia do Futuro II', regional: 'Regional VII' },
  { nome: 'Prefeito José Walter', regional: 'Regional VIII' },
  { nome: 'Presidente Kennedy', regional: 'Regional III' },
  { nome: 'Quintino Cunha', regional: 'Regional III' },
  { nome: 'Rodolfo Teófilo', regional: 'Regional III' },
  { nome: 'Sabiaguaba', regional: 'Regional VII' },
  { nome: 'Salinas', regional: 'Regional VII' },
  { nome: 'São Bento', regional: 'Regional VI' },
  { nome: 'São Gerardo', regional: 'Regional III' },
  { nome: 'São João do Tauape', regional: 'Regional II' },
  { nome: 'Sapiranga / Coité', regional: 'Regional VII' },
  { nome: 'Serrinha', regional: 'Regional VIII' },
  { nome: 'Siqueira', regional: 'Regional V' },
  { nome: 'Varjota', regional: 'Regional II' },
  { nome: 'Vicente Pinzón', regional: 'Regional II' },
  { nome: 'Vila Ellery', regional: 'Regional III' },
  { nome: 'Vila Peri', regional: 'Regional IV' },
  { nome: 'Vila União', regional: 'Regional IV' },
  { nome: 'Vila Velha', regional: 'Regional I' },
];

export const TIPOLOGIAS: Record<string, string[]> = {
  '1. RISCO GEOLÓGICO': ['Risco de Deslizamento','Deslizamentos','Corridas de Massa','Quedas e Tombamentos','Subsidências','Afundamento Súbito (Solapamento)'],
  '2. RISCO HIDROLÓGICO': ['Inundações','Enxurradas','Alagamentos','Enchente'],
  '3. RISCO METEOROLÓGICO': ['Chuvas Intensas','Vendaval','Ressaca Marinha','Ondas de Calor'],
  '4. RISCO BIOLÓGICO': ['Epidemias','Infestação Animal','Infestação de Algas'],
  '5. RISCO / SUBSTÂNCIA PERIGOSA': ['Liberação de Produtos Químicos','Contaminação de Água/Solo/Ar','Acidentes Radioativos e Nucleares'],
  '6. INCÊNDIO': ['Incêndio (multifamiliar, unifamiliar, comercial, público)','Explosões','Incêndio Florestal'],
  '7. RISCO DE TRANSPORTE': ['Rodoviário','Ferroviário','Aéreo','Marítimo ou Fluvial'],
  '8. RISCO EM EDIFICAÇÕES': ['Análise de Risco Estrutural','Destelhamento','Desabamentos','Rompimento de Barragens/Açudes'],
  '9. RISCOS DIVERSOS': ['Risco de Queda de Árvore','Risco em Estruturas Metálicas','Queda de Galho','Queda de Árvores','Queda de Postes','Queda de Fios Energizados','Obra de Arte (Dano/Tombo)','Rompimento de Adutoras'],
  '10. RISCO DE EROSÃO': ['Marinha','Fluvial','Continental'],
  '11. VISTORIAS': ['Recursos Hídricos','Área de Risco','Pós-Alagamento','Pós-Inundação','Pós-Incêndio'],
  '12. INTERVENÇÕES': ['Limpeza de Canal','Limpeza de Lagoa'],
  '13. APOIO A ÓRGÃO PÚBLICO': ['Apoio a Órgão Público'],
  '14. ATIVIDADES PREVENTIVAS': ['Arboviroses','Ondas de Calor','Baixa Umidade','Campanhas Municipais'],
  '15. ASSISTÊNCIA HUMANITÁRIA': ['Assistência Humanitária'],
};

export const ORGAOS = [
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

export const PATOLOGIA_LABELS: Record<PatologiaKey, string> = {
  fissuras:'01 – Fissuras / Trincas Capilares',
  rachaduras:'02 – Rachaduras / Fendas (>3mm)',
  infiltracao:'03 – Infiltração Severa / Mofo',
  corrosao:'04 – Corrosão de Armadura',
  abaulamento:'05 – Abaulamento / Recalque de Piso',
  desprendimento:'06 – Desprendimento de Reboco',
  exposicao:'07 – Exposição de Tijolos / Vigas',
  vicio:'08 – Vício Construtivo Visível',
};

export const EMPTY_PAT: PatologiaEntry = {F:false,S:false,Q:false,C:false,B:false,L:false,obs:''};

export const initialData: FormData = {
  numero:'', ano:new Date().getFullYear().toString(),
  solicitante:'', endereco:'', coordenadas:'', bairro:'', proprietario:'',
  data:new Date().toISOString().split('T')[0], hora:'', regional:'', pontoRef:'', cpfRg:'',
  telefoneFixo: '', celular: '', whatsapp: false, email: '',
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
  medidas:[], comodosAfetados:'', assistencia:[], assistenciaQtd:{},
  encOutrosIdentificacao:'',
  parecer:'',
  foto1:null, legenda1:'', foto2:null, legenda2:'',
  foto3:null, legenda3:'', foto4:null, legenda4:'',
  fotosExtras: [],
  equipe:'', dataDespacho:'', encaminhamento:[],
  orgaoOutros:'', orgaoOutrosTexto:'', detalhesEncaminhamento:'',
  parecerSupervisao:'',
};

export const LS_KEY = 'coepdc_reports_v2';
export const DRAFT_LS_KEY = 'coepdc_draft_v1';
