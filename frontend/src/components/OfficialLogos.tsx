import React from 'react';
import brasaoPrefeitura from './brasao-prefeitura.png';

// ============================================================
// LOGOS OFICIAIS VETORIAIS (SVG PURE) - COEPDC / SESEC
// ============================================================

/**
 * Logo Oficial: DEFESA CIVIL FORTALEZA
 * Geometria simétrica, proporção exata e acabamento vetorial profissional.
 */
export const DefesaCivilLogo: React.FC<{ width?: number; height?: number }> = ({ 
  width = 95, 
  height = 95 
}) => {
  return (
    <svg 
      width={width} 
      height={height} 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
    >
      {/* Borda / Fundo Institucional */}
      <rect x="1" y="1" width="98" height="98" rx="4" fill="white" stroke="#CBD5E0" strokeWidth="1.5" />
      
      {/* Faixa Superior Azul */}
      <path d="M 1 5 C 1 2.5 2.5 1 5 1 L 95 1 C 97.5 1 99 2.5 99 5 L 99 22 L 1 22 Z" fill="#0F2C59" />
      <text 
        x="50" 
        y="15" 
        fill="white" 
        fontSize="11.5" 
        fontWeight="900" 
        fontFamily="Arial, sans-serif" 
        textAnchor="middle" 
        letterSpacing="0.8"
      >
        DEFESA CIVIL
      </text>

      {/* Faixa Inferior Azul */}
      <path d="M 1 78 L 99 78 L 99 95 C 99 97.5 97.5 99 95 99 L 5 99 C 2.5 99 1 97.5 1 95 Z" fill="#0F2C59" />
      <text 
        x="50" 
        y="92" 
        fill="white" 
        fontSize="11.5" 
        fontWeight="900" 
        fontFamily="Arial, sans-serif" 
        textAnchor="middle" 
        letterSpacing="0.8"
      >
        FORTALEZA
      </text>

      {/* Mão / Teto Protetor Superior (Laranja) - Esquadro Simétrico */}
      <path 
        d="M 44 26 L 85 26 A 4 4 0 0 1 89 30 L 89 55 L 75 55 L 75 40 L 52 40 Z" 
        fill="#F26522" 
      />

      {/* Mão / Base Protetora Inferior (Laranja) - Esquadro Simétrico */}
      <path 
        d="M 56 74 L 15 74 A 4 4 0 0 1 11 70 L 11 45 L 25 45 L 25 60 L 48 60 Z" 
        fill="#F26522" 
      />

      {/* Triângulo Central Azul da Defesa Civil */}
      <polygon points="50,30 33,64 67,64" fill="#0F2C59" />
      {/* Relevo Branco Interno */}
      <polygon points="50,37 40,60 60,60" fill="white" />
      {/* Triângulo Interno Azul */}
      <polygon points="50,42 45,57 55,57" fill="#0F2C59" />
    </svg>
  );
};

/**
 * Brasão Municipal de Fortaleza (Vetor Sólido de Alta Definição)
 */
const BrasaoFortaleza: React.FC<{ size?: number }> = ({ size = 52 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
    {/* Escudo Base */}
    <path d="M 22 15 L 78 15 C 80 15 82 17 82 19 L 82 55 C 82 75 50 90 50 90 C 50 90 18 75 18 55 L 18 19 C 18 17 20 15 22 15 Z" fill="#F8FAFC" stroke="#0F2C59" strokeWidth="3" />
    
    {/* Sol nascente no topo do escudo */}
    <circle cx="50" cy="28" r="8" fill="#F59E0B" />
    <path d="M 50 14 L 50 18 M 38 20 L 41 23 M 62 20 L 59 23" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />

    {/* Forte Dourado e Alaranjado */}
    <path d="M 30 62 L 36 38 L 42 38 L 42 33 L 47 33 L 47 38 L 53 38 L 53 33 L 58 33 L 58 38 L 64 38 L 70 62 Z" fill="#D97706" stroke="#92400E" strokeWidth="1.5" strokeLinejoin="round" />
    {/* Portal e Janelas do Forte */}
    <path d="M 45 62 L 45 48 C 45 46 55 46 55 48 L 55 62 Z" fill="#0F2C59" />
    <rect x="37" y="44" width="5" height="6" rx="1" fill="#0F2C59" />
    <rect x="58" y="44" width="5" height="6" rx="1" fill="#0F2C59" />

    {/* Mar / Ondas no rodapé do escudo */}
    <path d="M 19 64 Q 35 58 50 64 Q 65 70 81 64 L 81 72 Q 65 80 50 74 Q 35 68 19 76 Z" fill="#0284C7" />
    <path d="M 20 76 Q 35 70 50 76 Q 65 82 80 75 L 77 82 C 68 87 55 89 50 89 C 45 89 32 87 23 82 Z" fill="#0369A1" />

    {/* Ramos verdes externos ladeando o escudo */}
    <path d="M 12 70 C 4 50 8 28 20 18" stroke="#15803D" strokeWidth="4" strokeLinecap="round" fill="none" />
    <path d="M 88 70 C 96 50 92 28 80 18" stroke="#15803D" strokeWidth="4" strokeLinecap="round" fill="none" />
    <circle cx="10" cy="50" r="3" fill="#DC2626" />
    <circle cx="90" cy="50" r="3" fill="#DC2626" />
    <circle cx="14" cy="32" r="2.5" fill="#DC2626" />
    <circle cx="86" cy="32" r="2.5" fill="#DC2626" />

    {/* Listel / Faixa inferior */}
    <rect x="15" y="88" width="70" height="10" rx="3" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
    <text x="50" y="95.5" fill="#0F2C59" fontSize="6" fontWeight="900" fontFamily="Arial, sans-serif" textAnchor="middle" letterSpacing="0.5">
      FORTALITVDINE
    </text>
  </svg>
);

/**
 * Logo Oficial: FORTALEZA PREFEITURA | SEGURANÇA CIDADÃ
 */
export const FortalezaHeaderLogo: React.FC<{ size?: number }> = ({ size = 56 }) => {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontFamily: 'Arial, sans-serif', userSelect: 'none' }}>
      <img src={brasaoPrefeitura} alt="Brasão de Fortaleza" style={{ height: size, width: 'auto', display: 'block', flexShrink: 0 }} />
      
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ fontSize: 24, fontWeight: 900, color: '#0F2C59', letterSpacing: '-0.5px', lineHeight: 0.95 }}>
          FORTALEZA
        </div>
        <div style={{ fontSize: 11, fontWeight: 700, color: '#475569', letterSpacing: '3px', marginTop: 3 }}>
          PREFEITURA
        </div>
      </div>

      <div style={{ width: 2, height: 38, background: '#CBD5E0', alignSelf: 'center', margin: '0 6px' }} />

      <div style={{ fontSize: 14.5, fontWeight: 800, color: '#1E293B', letterSpacing: '0.5px' }}>
        SEGURANÇA CIDADÃ
      </div>
    </div>
  );
};
