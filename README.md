# Pegasus Finance

Aplicação web de finanças pessoais com acompanhamento de receitas e despesas, lançamentos fixos, matriz e gráficos.

O frontend usa React, TypeScript, Vite e Recharts. Os fluxos do frontend usam Supabase para autenticação e persistência. O repositório também inclui uma API Express com PostgreSQL em `index.cjs`.

## Desenvolvimento

Instale as dependências com `npm ci` e configure um ambiente de teste a partir do [exemplo](.env.example). Execute `npm run dev` e acesse `http://localhost:8080`. Use `npm run build` e `npm run lint` para validar alterações.

## Manutenção

- [Instalação](docs/INSTALLATION.md)
- [Arquitetura](docs/ARCHITECTURE.md)
- [Banco de dados](docs/DATABASE.md)
- [Integrações e APIs](docs/INTEGRATIONS.md)
- [Implantação e versionamento](docs/DEPLOYMENT.md)
- [Histórico](CHANGELOG.md)
- [Contribuição](CONTRIBUTING.md)
- [Segurança](SECURITY.md)
- [Diretrizes para agentes](AGENTS.md)
