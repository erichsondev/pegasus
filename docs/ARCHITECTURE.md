# Arquitetura

O frontend React e TypeScript é empacotado com Vite. [App.tsx](../src/App.tsx) declara as rotas.

`/` e `/acesso` são públicos. `/menu`, `/acompanhamento`, `/matriz` e `/graficos` exigem sessão. `/login` e `/cadastro` redirecionam para `/acesso`.

```mermaid
flowchart LR
  Navegador --> Interface[Frontend React]
  Interface --> Supabase[Supabase]
  Interface --> API[API Express]
  API --> PG[PostgreSQL]
```
