# Instalação

1. Instale as dependências com `npm ci`.
2. Copie [o exemplo](../.env.example) para `.env` e use apenas configuração de desenvolvimento.
3. Execute `npm run dev` e acesse `http://localhost:8080`.
4. Use `npm run build` para gerar `dist/` e `npm run lint` para análise estática.

Execute `node index.cjs` para iniciar a API Express quando o fluxo exigir o backend. Configure as credenciais da API no ambiente desse processo.
