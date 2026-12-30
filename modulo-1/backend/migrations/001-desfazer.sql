-- Volta ao estado anterior a 001-acesso-da-api.sql. Nenhum dado é apagado.

GRANT ALL ON crianca, responsavel, exercicio, resposta TO anon, authenticated;
DROP OWNED BY api_starkids;
DROP ROLE api_starkids;
