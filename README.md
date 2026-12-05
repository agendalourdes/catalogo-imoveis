# Catálogo de Imóveis

Projeto inicial de catálogo público com área administrativa protegida por autenticação do Supabase.

## O que já está preparado
- Catálogo público sem login, com busca e visualização dos imóveis.
- Áreas separadas para ativos e inativos.
- Página de detalhes do imóvel.
- Administração com login por e-mail e senha.
- Cadastro e edição de imóveis, foto principal, características, detalhes, condições comerciais e link do Google Drive.
- Arquivar/reativar e excluir cadastros.
- Primeiro registro: Casa no Villas Park 1, Vespasiano/MG, R$ 1.900.000.

## Importante sobre segurança
A tela pública é somente para consulta. As alterações são protegidas por autenticação e políticas RLS do Supabase no banco. Não coloque uma senha fixa no código. Crie contas individuais para os administradores no Supabase.

## Configuração
1. Crie um projeto em https://supabase.com.
2. No Supabase, abra **SQL Editor**, cole e execute o conteúdo atualizado de `supabase/schema.sql`. Se o projeto já foi configurado, execute o script novamente para aplicar as políticas de segurança atualizadas.
3. Em **Authentication > Users**, crie os usuários administradores com e-mail e senha.
4. Copie a URL do projeto e a chave `anon`/publishable em **Project Settings > API**.
5. Faça uma cópia de `.env.example` com o nome `.env` e preencha:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
6. Instale Node.js (versão LTS) e, na pasta do projeto, execute:
   ```bash
   npm install
   npm run dev
   ```
7. Para publicar, envie a pasta para um repositório GitHub e importe o projeto na Vercel. Cadastre as mesmas duas variáveis de ambiente nas configurações do projeto Vercel e publique.

## Foto da casa modelo
Depois de configurar o Supabase e entrar na Administração, abra o Imóvel 001, edite o cadastro e selecione a foto principal que você enviou. A imagem será enviada ao bucket `property-photos`.

## Observações
- Sem as variáveis do Supabase, o catálogo não carrega dados reais nem permite administração. Configure o Supabase para compartilhar os imóveis online.
- Para o catálogo real compartilhado por link, configure o Supabase antes de publicar.
- O link do Drive é opcional e pode ser preenchido depois.
- O bucket de fotos é público para que as imagens apareçam no catálogo público. Não envie documentos particulares ou dados pessoais sensíveis para esse bucket.
