# COEPDC – Sistema de Relatórios de Percepção de Riscos

Sistema web para preenchimento e geração de **Relatórios de Percepção de Riscos** da Coordenadoria Municipal de Proteção e Defesa Civil de Fortaleza (COEPDC / SESEC).

## ✨ Funcionalidades

- Formulário completo em 5 etapas (abas):
  1. **Identificação da Ocorrência** – Dados do solicitante, endereço (com link Google Maps), tipologia COBRADE
  2. **Características da Edificação** – Uso, construção, situação geográfica, Matriz de Danos
  3. **Riscos e Impacto Social** – Análise ambiental, população atingida
  4. **Medidas e Encaminhamentos** – Ações adotadas, nexo causal, despachos para órgãos da prefeitura
  5. **Fotos e Despacho** – Upload de até 4 fotos com legenda, assinaturas
- Geração de **PDF profissional** (via html2pdf.js) ou impressão direta
- Layout responsivo com sidebar de navegação
- Regional preenchida automaticamente pelo bairro selecionado

## 🚀 Deploy no Vercel

1. Suba a pasta `frontend/` para um repositório GitHub
2. Importe o repositório no [Vercel](https://vercel.com)
3. Configure:
   - **Framework**: Vite
   - **Build command**: `npm run build`
   - **Output directory**: `dist`
4. Clique em **Deploy**

## 🛠️ Desenvolvimento Local

```bash
cd frontend
npm install
npm run dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

## 📦 Tecnologias

- React 19 + TypeScript
- Vite 6
- Lucide React (ícones)
- CSS puro + variáveis CSS (sem dependência de Tailwind em runtime)
- html2pdf.js para geração de PDF

---

*COEPDC / SESEC – Prefeitura Municipal de Fortaleza*
