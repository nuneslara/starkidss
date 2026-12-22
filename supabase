-- =====================================================================
-- Star Kids: ajuste do banco ao Escopo do MVP v3 (21/12/2026)
-- Rodar no Supabase: SQL Editor > New query. Uma parte de cada vez.
-- =====================================================================


-- =====================================================================
-- PARTE 1: ajustar as tabelas que já existem
-- =====================================================================

-- Responsável: guardar o aceite dos termos, da política e do consentimento (RF13)
ALTER TABLE responsavel
  ADD COLUMN aceite_termos BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN aceite_em TIMESTAMP;

-- O gatilho que cria o responsável passa a gravar também o aceite
CREATE OR REPLACE FUNCTION novo_responsavel()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.responsavel (id, nome, aceite_termos, aceite_em)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data ->> 'nome',
    COALESCE((NEW.raw_user_meta_data ->> 'aceite')::BOOLEAN, FALSE),
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Criança: só apelido, avatar e idade opcional (RF14, RNF03) + preferências (RF33)
ALTER TABLE crianca RENAME COLUMN nome TO apelido;
ALTER TABLE crianca
  DROP COLUMN data_nascimento,
  DROP COLUMN ano_escolar,
  ADD COLUMN idade INT CHECK (idade IS NULL OR idade BETWEEN 3 AND 15),
  ADD COLUMN som BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN animacao BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN audio BOOLEAN NOT NULL DEFAULT TRUE;

-- Atividade: campos do RF22 e RF24
ALTER TABLE atividade RENAME COLUMN nome TO titulo;
ALTER TABLE atividade
  DROP COLUMN periodo,
  DROP COLUMN dificuldade,
  DROP COLUMN dica,
  DROP COLUMN participa_recompensa,
  DROP COLUMN estrelas,
  ADD COLUMN horario TIME,
  ADD COLUMN ordem INT NOT NULL DEFAULT 0,
  ADD COLUMN arquivada BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN iniciada_em TIMESTAMP,
  ADD COLUMN concluida_em TIMESTAMP,
  ADD CONSTRAINT atividade_categoria_ok CHECK (categoria IN ('rotina', 'leitura', 'matematica', 'logica')),
  ADD CONSTRAINT atividade_status_ok CHECK (status IN ('todo', 'doing', 'pause', 'done'));

-- O escopo v3 dá 1 estrela por atividade concluída (RF34): o gatilho de 0 a 5 sai
DROP TRIGGER trg_estrelas ON atividade;
DROP FUNCTION calcular_estrelas();

-- Etapa: ícone ou imagem (RF23)
ALTER TABLE etapa ADD COLUMN icone VARCHAR(20);

-- Créditos e prêmio não estão no escopo v3
DROP TABLE credito;
DROP TABLE premio;


-- =====================================================================
-- PARTE 2: criar as tabelas novas
-- =====================================================================

-- Modelos prontos de atividades (RF25)
CREATE TABLE modelo (
  id SERIAL PRIMARY KEY,
  titulo VARCHAR(40) NOT NULL,
  categoria VARCHAR(12) NOT NULL DEFAULT 'rotina',
  icone VARCHAR(20) DEFAULT 'estrela'
);

CREATE TABLE modelo_etapa (
  id SERIAL PRIMARY KEY,
  modelo_id INT NOT NULL REFERENCES modelo(id) ON DELETE CASCADE,
  ordem INT NOT NULL,
  texto VARCHAR(60) NOT NULL,
  icone VARCHAR(20)
);

-- Aviso de mudança na rotina (RF26)
CREATE TABLE aviso_mudanca (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  texto VARCHAR(120) NOT NULL,
  icone VARCHAR(20) DEFAULT 'aviso'
);

-- Pedido de ajuda da criança (RF32, RF38)
CREATE TABLE pedido_ajuda (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  atividade_id INT REFERENCES atividade(id) ON DELETE CASCADE,
  etapa_id INT REFERENCES etapa(id) ON DELETE SET NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  atendido BOOLEAN NOT NULL DEFAULT FALSE,
  atendido_em TIMESTAMP
);

-- Estrela: uma por atividade concluída, sem duplicar (RF34)
CREATE TABLE estrela (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  atividade_id INT NOT NULL UNIQUE REFERENCES atividade(id) ON DELETE CASCADE,
  criada_em TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Partida de jogo com os acertos (RF36)
CREATE TABLE partida (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  jogo_id INT NOT NULL REFERENCES jogo(id),
  acertos INT NOT NULL DEFAULT 0,
  total INT NOT NULL DEFAULT 0,
  jogada_em TIMESTAMP NOT NULL DEFAULT NOW()
);


-- =====================================================================
-- PARTE 3: segurança (RLS e policies) nas tabelas novas (RNF01)
-- =====================================================================

ALTER TABLE modelo ENABLE ROW LEVEL SECURITY;
ALTER TABLE modelo_etapa ENABLE ROW LEVEL SECURITY;
ALTER TABLE aviso_mudanca ENABLE ROW LEVEL SECURITY;
ALTER TABLE pedido_ajuda ENABLE ROW LEVEL SECURITY;
ALTER TABLE estrela ENABLE ROW LEVEL SECURITY;
ALTER TABLE partida ENABLE ROW LEVEL SECURITY;

-- Modelos prontos: qualquer pessoa logada pode ler
CREATE POLICY modelo_policy ON modelo
FOR SELECT USING (true);

CREATE POLICY modelo_etapa_policy ON modelo_etapa
FOR SELECT USING (true);

-- Dados ligados a uma criança: só o responsável dela
CREATE POLICY aviso_mudanca_policy ON aviso_mudanca
FOR ALL USING (crianca_id IN (SELECT id FROM crianca));

CREATE POLICY pedido_ajuda_policy ON pedido_ajuda
FOR ALL USING (crianca_id IN (SELECT id FROM crianca));

CREATE POLICY partida_policy ON partida
FOR ALL USING (crianca_id IN (SELECT id FROM crianca));

-- Estrela: o navegador só pode ler; quem cria estrela é a função concluir_atividade (30/12 e 03/01)
CREATE POLICY estrela_policy ON estrela
FOR SELECT USING (crianca_id IN (SELECT id FROM crianca));
