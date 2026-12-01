# Banco de dados

O backend `index.cjs` consulta as tabelas PostgreSQL `usuarios`, `transacoes`, `categorias`, `cartoes` e `lancamentos_fixos`. O frontend também inclui um cliente Supabase usado no contexto de autenticação e em módulos de armazenamento. O checkout não apresenta migrações SQL para reproduzir o esquema.
