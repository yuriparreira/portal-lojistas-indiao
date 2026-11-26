# Portal Lojistas Indião Store (v1)

Área do Lojista em `lojistas.indiaostore.com.br`: conteúdo pronto para as redes dos lojistas parceiros (fotos, vídeos e legendas por SKU), destaque do que o lojista já comprou e painel do Marketing para alimentar.

- Front-end estático (GitHub Pages), sem build: `index.html`, `style.css`, `app.js`. Bibliotecas por CDN: `@supabase/supabase-js` 2.45.4 e JSZip 3.10.1.
- Dados no Supabase do CRM ("CRM IS"): tabelas `portal_*`, bucket privado `portal`. SQL em `sql/`.
- Papéis: `gestor` (Yuri, aprova e libera), `marketing` (tabela `portal_equipe`: sobe e envia para aprovo), `vendas` (Pedro: libera acessos e vê relatório), `lojista` (tabela `portal_acessos`, só clientes do pós-venda).
- Regras no banco: só o gestor libera; edição do Marketing em conteúdo liberado volta para o aprovo; vídeo com música não é liberado; "Repor" e "Quero" viram interação no CRM.
- A chave no código é a publicável; os dados são protegidos por login e RLS.
- Pendências: sincronizar `portal_compras` pela API do Tiny (Edge Function); importar posts do Instagram (API da Meta).
