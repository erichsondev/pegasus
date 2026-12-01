# Implantação

Gere `dist/` com `npm run build` e configure o servidor estático para responder com `index.html` nas rotas do cliente. O arquivo `vercel.json` contém o fallback da SPA. A API Express exige um processo Node e um PostgreSQL provisionado. Aponte `VITE_API_URL` para a origem da API antes de gerar o frontend.

Antes de publicar, registre build, lint e a validação funcional, atualize o changelog e escolha a próxima versão SemVer. Solicite aprovação para publicação e envio da tag.
