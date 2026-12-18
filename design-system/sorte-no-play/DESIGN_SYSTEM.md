# Sorte no Play — Direção Artística, Sistema de Ilustrações e Design System

> **Status:** Fase 2 & 3 (Ambiente Privado de Desenvolvimento — Branch `redesign/premium-esmeralda`)
> **Conformidade:** Alinhado à MP nº 1.394/2026 (operação demonstrativa/simulada; depósitos, saques e apostas reais desativados; sem promoção comercial de apostas).

---

## 1. Exploração de Direção Artística (3 Conceitos Originais)

| Critério | Conceito A — **Esmeralda Editorial Brasileira** *(Selecionado)* | Conceito B — Arena Tática Minimalista | Conceito C — Clube Noturno Dourado |
| :--- | :--- | :--- | :--- |
| **Identidade** | Superfícies em ardósia profunda (`#0B1117` → `#14212B`), acento cirúrgico em verde-esmeralda (`#35E3A0`), calor pontual em dourado moderado (`#F4C568`), geometria autoral baseada no trevo de 4 pétalas e objetos em 2.5D com granulação tátil. | Estética fria de terminal esportivo, alta densidade tabular, acentos ciano/esmeralda técnicos. | Dourado como cor dominante, contrastes dramáticos, clima noturno ornamental. |
| **Simplicidade** | Excelente: hierarquia por planos de superfície, sem bordas pesadas, sem neon difuso, fácil para iniciantes. | Média: intimida usuários com pouca familiaridade tecnológica. | Média-baixa: maior peso visual e risco de parecer template comercial genérico. |
| **Acessibilidade (WCAG 2.2 AA/AAA)** | Texto `#F4F7FA` sobre `#0B1117` (**17,6:1**) e `#14212B` (**14,9:1**); texto `#071A12` sobre `#35E3A0` (**10,9:1**). | Alto contraste, porém menor diferenciação entre áreas de leitura e ação. | Dourado em fundos médios exige cuidados constantes de contraste em estados hover. |
| **Personalidade Brasileira** | Acolhedora, clara, contemporânea e confiável — sem clichês de cassino neon nem cópia de concorrentes. | Fria/internacional demais (perfil "SaaS financeiro"). | Associada a casas promocionais tradicionais. |

**Decisão:** **Conceito A — Esmeralda Editorial Brasileira**, unindo clareza para iniciantes, disciplina visual de produto digital de alto padrão e sistema ilustrativo proprietário.

---

## 2. Manual Simplificado do Sistema de Ilustrações Exclusivo

Baseado metodologicamente nos princípios estruturais de **desenho vetorial em perspectiva, objetos sem personagens, movimento visual e textura granulada seletiva** (aplicados em linguagem 100% original da Sorte no Play):

1. **Geometria Base:** Objetos construídos sobre planos em perspectiva suave (~18°–24°), chanfros limpos e alusões geométricas ao **trevo de 4 pétalas** da marca (`public/favicon.svg`).
2. **Sem Personagens / Sem Banco Genérico:** Comunicar ideias complexas (esportes, carteira, verificação, segurança, ajuda, limites, estado vazio, sucesso/erro) usando **metáforas de objetos e instrumentos gráficos**.
3. **Disciplina Cromática:** Máximo de **2 cores de acento** (`#35E3A0` e `#F4C568`) sobre escada neutra de ardósia (`#0B1117`, `#14212B`, `#1C2F3E`, `#273E4F`) e branco-gelo (`#EEF4F8`) para leitura imediata.
4. **Granulação Seletiva (*Noise*):** Aplicar filtro SVG `feTurbulence` + `feComposite` (`operator="in"` sobre `SourceAlpha`) em opacidade baixa (`0.08–0.12`) **somente dentro dos sólidos**, evitando halos retangulares.
5. **Movimento Sem Animação Pesada:** Linhas cinéticas curtas, faíscas losangulares e inclinação dinâmica transmitem energia mantendo `0` custo de CPU/GPU e respeito integral a `prefers-reduced-motion`.
6. **Regras de Criação Futura:**
   - Sempre usar `useId()` para prefixar `<defs>` (`id` / `clipPath` / `filter`) evitando colisões no DOM.
   - Sempre marcar ilustrações puramente decorativas com `aria-hidden="true"` e `focusable="false"`.
   - Usar `viewBox` fixo proporcional (`160×120` para cartões/estados, `540×240` para banners) para evitar CLS (`0`).

### Inventário de Ilustrações Implementadas (`src/illustrations/BrandIllustrations.jsx` & `src/casino/CasinoBannerArt.jsx`)
1. **Esportes (`SportsIllustration`)** — Bola geométrica facetada + arco de campo + marcador de tempo.
2. **Catálogo de Jogos (`CatalogIllustration` / `CasinoBannerArt`)** — Roleta em perspectiva + ficha trevo + carta inclinada.
3. **Carteira (`WalletIllustration`)** — Carteira estruturada + moedas chanfradas em esmeralda e dourado.
4. **Preferências / Controles (`ControlsIllustration`)** — Trilhos e seletores geométricos alinhados.
5. **Segurança (`SecurityIllustration`)** — Escudo facetado + selo trevo de proteção.
6. **Verificação de Identidade (`VerificationIllustration`)** — Cartão de identidade geométrico + feixe de leitura limpo.
7. **Central de Ajuda (`HelpIllustration`)** — Bússola/balão de orientação com indicador esmeralda.
8. **Estados Vazios (`EmptyStateIllustration`)** — Lupa inclinada sobre ficha de catálogo em repouso.
9. **Confirmação & Erro (`StatusIllustration` `variant="success" | "error"`)** — Selo de confirmação trevo vs elo partido/alerta geométrico.
10. **Jogo Responsável (`ResponsibleGamingIllustration`)** — Ampulheta equilibrada + escudo de limite.

---

## 3. Tokens Centrais (`src/styles/tokens.css`)

- **Fundos & Superfícies:** `--bg-app: #080d12`, `--bg-main: #0B1117`, `--surface-1: #14212B`, `--surface-2: #1A2A36`, `--surface-3: #213443`, `--surface-hover: #273E4F`
- **Marca & Acentos:** `--primary: #35E3A0`, `--on-primary: #071A12`, `--primary-hover: #5CEAB4`, `--gold: #F4C568`, `--cyan: #48C4F8`, `--danger: #FF7B8A`
- **Texto:** `--text-primary: #F4F7FA`, `--text-secondary: #C4D2DE`, `--text-muted: #9DB1C2`
- **Tipografia:** `Manrope Variable` (títulos, display, tabular-nums quando numérico) + `Inter Variable` (interface e leitura longa).
- **Raios & Escala:** `--radius-sm: 6px`, `--radius-md: 10px`, `--radius-lg: 14px`, `--radius-xl: 18px`, grade de `4px`.
