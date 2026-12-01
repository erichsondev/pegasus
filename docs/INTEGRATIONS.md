# Integrações e APIs

O frontend usa Supabase nos fluxos atuais. O [cliente HTTP](../src/lib/api.ts) usa `VITE_API_URL` e está disponível para uma integração com a API Express. [index.cjs](../index.cjs) declara rotas de cadastro e login em `/api/usuarios`, além de resumo, transações, categorias, cartões, lançamentos fixos, sincronização de agenda e gráficos. Os handlers protegidos validam o token antes de consultar dados.
