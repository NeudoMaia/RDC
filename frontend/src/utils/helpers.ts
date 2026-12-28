import { SavedReport } from '../types';

/**
 * Formata telefone fixo (10 dígitos) ou celular (11 dígitos) progressivamente.
 * Se o valor contiver letras ou exceder 11 dígitos, preserva o texto original.
 */
export function formatPhone(value: string, isMobile: boolean): string {
  if (!value) return '';
  if (/[a-zA-Z]/.test(value)) return value;

  const digits = value.replace(/\D/g, '').slice(0, isMobile ? 11 : 10);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (isMobile) {
    if (digits.length <= 10) {
      return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    }
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6, 10)}`;
}

/**
 * Formata CPF progressivamente (até 11 dígitos).
 * Caso contenha letras ou mais caracteres (ex: RG/SSP-CE), retorna sem distorcer.
 */
export function formatCpfOrRg(value: string): string {
  if (!value) return '';
  if (/[^0-9.\-\s]/.test(value)) return value;

  const digits = value.replace(/\D/g, '');
  if (digits.length > 11) return value;
  if (digits.length === 0) return value.trim() === '' ? '' : value;
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const cleaned = str.replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${cleaned}"`;
}

/**
 * Exporta relatórios filtrados para arquivo CSV compatível com Microsoft Excel (UTF-8 BOM + ';').
 */
export function exportReportsToCsv(reports: SavedReport[]): void {
  const headers = [
    'RPR',
    'Data',
    'Hora',
    'Solicitante',
    'Endereço',
    'Bairro',
    'Regional',
    'Categoria COBRADE',
    'Subcategoria',
    'Medidas',
    'Famílias',
    'Adultos',
    'Crianças',
    'Idosos/PCD',
    'Óbitos',
    'Encaminhamentos',
    'Equipe',
    'Coordenadas',
    'Elaborado Por',
    'Salvo Em'
  ];

  const rows = reports.map(r => {
    const rpr = `${r.numero || 'S/N'}/${r.ano || ''}`;
    const dataFmt = r.data
      ? (() => {
          const [y, m, d] = r.data.split('-');
          return y && m && d ? `${d}/${m}/${y}` : r.data;
        })()
      : '';
    const elaboradoPor = r.userName
      ? `${r.userName}${r.userMatricula ? ` (${r.userMatricula})` : ''}`
      : '';
    const salvoEm = r._savedAt
      ? new Date(r._savedAt).toLocaleString('pt-BR')
      : '';

    return [
      rpr,
      dataFmt,
      r.hora || '',
      r.solicitante || '',
      r.endereco || '',
      r.bairro || '',
      r.regional || '',
      r.eventoCat || '',
      r.eventoSub || '',
      Array.isArray(r.medidas) ? r.medidas.join(' | ') : '',
      r.familias || '0',
      r.adultos || '0',
      r.criancas || '0',
      r.idosos || '0',
      r.obitos || '0',
      Array.isArray(r.encaminhamento) ? r.encaminhamento.join(' | ') : '',
      r.equipe || '',
      r.coordenadas || '',
      elaboradoPor,
      salvoEm
    ].map(escapeCsvCell).join(';');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(';'), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const today = new Date().toISOString().split('T')[0];
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `relatorios_rpr_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
