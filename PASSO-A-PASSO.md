# 🌸 Nayara Beauty — Guia Completo de Configuração

## Visão geral
Você vai usar 3 serviços gratuitos:
- **Supabase** → banco de dados na nuvem
- **GitHub** → guarda o código
- **Vercel** → publica o sistema online

---

## PARTE 1 — Supabase (banco de dados)

### 1.1 Criar conta
1. Acesse https://supabase.com → clique em **Start your project**
2. Entre com sua conta Google ou crie uma nova
3. Clique em **New Project**
4. Preencha:
   - Name: `nayara-beauty`
   - Database Password: anote essa senha!
   - Region: **South America (São Paulo)**
5. Clique em **Create new project** e aguarde ~2 minutos

### 1.2 Criar as tabelas
1. No menu lateral clique em **SQL Editor**
2. Clique em **New query**
3. Abra o arquivo `supabase-schema.sql` (que está na pasta do projeto)
4. Copie TODO o conteúdo e cole no editor
5. Clique em **Run** (botão verde)
6. Deve aparecer "Success" — as tabelas foram criadas ✅

### 1.3 Pegar as chaves
1. No menu lateral clique em **Project Settings** (ícone de engrenagem)
2. Clique em **API**
3. Copie os dois valores:
   - **Project URL** → ex: `https://abcdefgh.supabase.co`
   - **anon public** (em Project API Keys) → chave longa começando com `eyJ...`
4. Guarde esses dois valores — vai precisar deles daqui a pouco

---

## PARTE 2 — GitHub (código)

### 2.1 Criar conta
1. Acesse https://github.com → **Sign up** (gratuito)

### 2.2 Criar repositório
1. Clique no **+** no canto superior direito → **New repository**
2. Repository name: `nayara-beauty`
3. Deixe como **Public**
4. Clique em **Create repository**

### 2.3 Instalar o Git no Windows
1. Acesse https://git-scm.com/download/win
2. Baixe e instale (pode deixar todas as opções padrão)

### 2.4 Enviar os arquivos
1. Abra o **Git Bash** (aparece no menu iniciar após instalar o Git)
2. Navegue até a pasta do projeto:
   ```
   cd "C:\Users\SeuNome\Downloads\nayara-beauty-app"
   ```
3. Execute os comandos um a um:
   ```
   git init
   git add .
   git commit -m "Nayara Beauty SaaS"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/nayara-beauty.git
   git push -u origin main
   ```
   (Substitua SEU-USUARIO pelo seu usuário do GitHub)

4. O GitHub vai pedir login — entre com sua conta ✅

---

## PARTE 3 — Vercel (publicar online)

### 3.1 Criar conta
1. Acesse https://vercel.com → **Sign up with GitHub**
2. Autorize a conexão com o GitHub

### 3.2 Importar o projeto
1. Clique em **Add New Project**
2. Encontre o repositório `nayara-beauty` e clique em **Import**
3. Em **Framework Preset** selecione **Vite**
4. **IMPORTANTE** — antes de clicar em Deploy, clique em **Environment Variables** e adicione:

   | Name | Value |
   |------|-------|
   | `VITE_SUPABASE_URL` | (URL do Supabase que você copiou) |
   | `VITE_SUPABASE_ANON_KEY` | (chave anon do Supabase que você copiou) |

5. Clique em **Deploy**
6. Aguarde ~1 minuto

### 3.3 Acessar o sistema
Após o deploy, o Vercel vai te dar um link como:
```
https://nayara-beauty.vercel.app
```

Acesse esse link no celular, tablet ou PC — funciona em qualquer lugar! 🌸

---

## Resumo dos custos

| Serviço | Custo |
|---------|-------|
| Supabase (gratuito até 500MB) | R$ 0 |
| GitHub | R$ 0 |
| Vercel | R$ 0 |
| **Total** | **R$ 0** 🎉 |

---

## Problemas comuns

**"Command not found" ao rodar git:**
→ Feche e reabra o Git Bash após instalar o Git

**Página em branco no Vercel:**
→ Verifique se as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY foram adicionadas corretamente

**Dados não aparecem:**
→ Verifique se o SQL foi executado com sucesso no Supabase (SQL Editor → deve mostrar "Success")

---

Dúvidas? Pergunte para o Claude! 🌸
