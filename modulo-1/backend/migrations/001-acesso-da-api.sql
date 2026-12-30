-- Star Kids: a API em Python passa a ser o único caminho para gravar perfis infantis.
-- Rodar no Supabase: SQL Editor > New query > colar tudo > Run.
-- A senha do usuário api_starkids é definida à parte e nunca entra no GitHub.

-- Usuário próprio da API. Ele não ignora o RLS, ao contrário do usuário postgres.
CREATE ROLE api_starkids LOGIN;
GRANT USAGE ON SCHEMA public TO api_starkids;
GRANT SELECT, INSERT, UPDATE, DELETE ON crianca TO api_starkids;
GRANT USAGE ON SEQUENCE crianca_id_seq TO api_starkids;

-- O navegador continua lendo os perfis, mas não grava mais direto no banco.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON crianca FROM anon, authenticated;

-- A própria conta só pode mudar o nome: o registro do aceite não pode ser alterado (RF13).
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON responsavel FROM anon, authenticated;
GRANT UPDATE (nome) ON responsavel TO authenticated;

-- Tabelas de um plano antigo, com as respostas dos exercícios: ninguém lê pelo navegador.
REVOKE ALL ON exercicio, resposta FROM anon, authenticated;
