CREATE TABLE responsavel (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome VARCHAR(60),
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE crianca (
  id SERIAL PRIMARY KEY,
  responsavel_id UUID NOT NULL DEFAULT auth.uid() REFERENCES responsavel(id) ON DELETE CASCADE,
  nome VARCHAR(40) NOT NULL,
  data_nascimento DATE,
  ano_escolar INT,
  avatar VARCHAR(20) DEFAULT 'estrela'
);

CREATE TABLE atividade (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  nome VARCHAR(40) NOT NULL,
  icone VARCHAR(20) DEFAULT 'estrela',
  categoria VARCHAR(12) DEFAULT 'rotina',
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  periodo VARCHAR(10) DEFAULT 'morning',
  dificuldade VARCHAR(6) DEFAULT 'easy',
  dica VARCHAR(120),
  status VARCHAR(5) DEFAULT 'todo',
  participa_recompensa BOOLEAN DEFAULT TRUE,
  estrelas INT DEFAULT 0
);

CREATE TABLE etapa (
  id SERIAL PRIMARY KEY,
  atividade_id INT NOT NULL REFERENCES atividade(id) ON DELETE CASCADE,
  ordem INT NOT NULL,
  texto VARCHAR(60) NOT NULL,
  feita BOOLEAN DEFAULT FALSE
);

CREATE TABLE exercicio (
  id SERIAL PRIMARY KEY,
  area VARCHAR(10) NOT NULL,
  nivel INT DEFAULT 1,
  enunciado TEXT NOT NULL,
  opcoes TEXT NOT NULL,
  resposta_correta VARCHAR(60) NOT NULL,
  explicacao TEXT
);

CREATE TABLE resposta (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  exercicio_id INT NOT NULL REFERENCES exercicio(id),
  resposta_dada VARCHAR(60),
  acertou BOOLEAN,
  respondida_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE jogo (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(40) NOT NULL,
  area VARCHAR(10),
  estrelas_necessarias INT DEFAULT 5,
  arquivo VARCHAR(80)
);

CREATE TABLE credito (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  quantidade INT NOT NULL,
  motivo VARCHAR(80),
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE premio (
  id SERIAL PRIMARY KEY,
  crianca_id INT NOT NULL REFERENCES crianca(id) ON DELETE CASCADE,
  descricao VARCHAR(80) NOT NULL,
  creditos_necessarios INT NOT NULL,
  entregue BOOLEAN DEFAULT FALSE
);


CREATE FUNCTION novo_responsavel()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.responsavel (id, nome)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'nome');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_novo_responsavel
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION novo_responsavel();


CREATE FUNCTION calcular_estrelas()
RETURNS TRIGGER AS $$
DECLARE
  total INT;
  feitas INT;
BEGIN
  SELECT COUNT(*) INTO total FROM etapa WHERE atividade_id = NEW.id;
  SELECT COUNT(*) INTO feitas FROM etapa WHERE atividade_id = NEW.id AND feita = TRUE;

  IF total = 0 AND NEW.status = 'done' THEN
    NEW.estrelas := 5;
  ELSIF total = 0 THEN
    NEW.estrelas := 0;
  ELSIF feitas = total THEN
    NEW.estrelas := 5;
  ELSE
    NEW.estrelas := LEAST(4, CEIL(feitas * 5.0 / total));
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_estrelas
BEFORE INSERT OR UPDATE ON atividade
FOR EACH ROW EXECUTE FUNCTION calcular_estrelas();


ALTER TABLE responsavel ENABLE ROW LEVEL SECURITY;
ALTER TABLE crianca ENABLE ROW LEVEL SECURITY;
ALTER TABLE atividade ENABLE ROW LEVEL SECURITY;
ALTER TABLE etapa ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercicio ENABLE ROW LEVEL SECURITY;
ALTER TABLE resposta ENABLE ROW LEVEL SECURITY;
ALTER TABLE jogo ENABLE ROW LEVEL SECURITY;
ALTER TABLE credito ENABLE ROW LEVEL SECURITY;
ALTER TABLE premio ENABLE ROW LEVEL SECURITY;

CREATE POLICY responsavel_policy ON responsavel
FOR ALL USING (id = auth.uid());

CREATE POLICY crianca_policy ON crianca
FOR ALL USING (responsavel_id = auth.uid());

CREATE POLICY atividade_policy ON atividade
FOR ALL USING (crianca_id IN (SELECT id FROM crianca));

CREATE POLICY etapa_policy ON etapa
FOR ALL USING (atividade_id IN (SELECT id FROM atividade));

CREATE POLICY resposta_policy ON resposta
FOR ALL USING (crianca_id IN (SELECT id FROM crianca));

CREATE POLICY credito_policy ON credito
FOR ALL USING (crianca_id IN (SELECT id FROM crianca));

CREATE POLICY premio_policy ON premio
FOR ALL USING (crianca_id IN (SELECT id FROM crianca));

CREATE POLICY exercicio_policy ON exercicio
FOR SELECT USING (true);

CREATE POLICY jogo_policy ON jogo
FOR SELECT USING (true);


INSERT INTO jogo (nome, area, estrelas_necessarias, arquivo) VALUES
('Conta Estrelas', 'matematica', 5, 'jogos/conta-estrelas.html'),
('Sequência Mágica', 'logica', 10, 'jogos/sequencia-magica.html'),
('Monta Palavras', 'leitura', 15, 'jogos/monta-palavras.html');

INSERT INTO exercicio (area, nivel, enunciado, opcoes, resposta_correta, explicacao) VALUES
('matematica', 1, 'Quanto é 2 + 3?', '4;5;6', '5', '2 mais 3 dá 5.'),
('matematica', 1, 'Quanto é 7 - 2?', '5;4;9', '5', 'Tirando 2 de 7 sobram 5.'),
('matematica', 1, 'Qual número vem depois do 9?', '8;10;11', '10', 'Depois do 9 vem o 10.'),
('matematica', 2, 'Quanto é 12 + 9?', '21;20;22', '21', '12 + 9 = 21.'),
('leitura', 1, 'Qual palavra começa com B?', 'Bola;Casa;Dado', 'Bola', 'Bola começa com B.'),
('leitura', 1, 'Quantas sílabas tem GATO?', '1;2;3', '2', 'GA-TO tem 2 sílabas.'),
('leitura', 1, 'Qual é a vogal de PÉ?', 'P;É', 'É', 'As vogais são A, E, I, O, U.'),
('leitura', 2, 'Na frase "O gato dormiu no sofá", quem dormiu?', 'O sofá;O gato', 'O gato', 'Quem dormiu foi o gato.'),
('logica', 1, 'Complete: 2, 4, 6, ...', '7;8;10', '8', 'Vai somando 2.'),
('logica', 1, 'Qual não é uma fruta?', 'Maçã;Banana;Cadeira', 'Cadeira', 'Cadeira é um móvel.'),
('logica', 1, 'Complete: A, B, C, ...', 'D;E;F', 'D', 'Depois do C vem o D.'),
('logica', 2, 'Complete: 1, 3, 5, 7, ...', '8;9;10', '9', 'Vai somando 2.');
