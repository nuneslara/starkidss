"""Os testes apagam e recriam o banco: use só um PostgreSQL de teste, nunca o do Supabase."""
import os
import time
from pathlib import Path

import jwt
import psycopg
import psycopg.conninfo
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

BANCO_DE_TESTE = os.environ["BANCO_DE_TESTE"]
if "supabase" in BANCO_DE_TESTE:
    raise SystemExit("Pare: os testes não podem rodar no banco do Supabase.")

os.environ["DATABASE_URL"] = psycopg.conninfo.make_conninfo(
    BANCO_DE_TESTE, user="api_starkids", password="teste"
)
os.environ["SUPABASE_URL"] = "https://teste.local"
os.environ["SITES_PERMITIDOS"] = "https://starkidss.vercel.app"

from fastapi.testclient import TestClient  # noqa: E402

from app import seguranca  # noqa: E402
from app.main import app  # noqa: E402

BACKEND = Path(__file__).parent.parent
SCRIPTS = [
    BACKEND / "tests/preparar_banco.sql",
    BACKEND.parent / "starkids-supabase.sql",
    BACKEND.parent / "supabase",
    BACKEND / "migrations/001-acesso-da-api.sql",
]
ANA = "11111111-1111-1111-1111-111111111111"
BIA = "22222222-2222-2222-2222-222222222222"
CHAVE = ec.generate_private_key(ec.SECP256R1())


class ChaveDeTeste:
    key = CHAVE.public_key()


def criar_token(usuario_id, chave=CHAVE, **mudancas):
    dados = {
        "sub": usuario_id,
        "aud": "authenticated",
        "iss": seguranca.EMISSOR,
        "exp": time.time() + 60,
        **mudancas,
    }
    return jwt.encode(dados, chave, algorithm="ES256")


def entrar(usuario_id):
    return {"Authorization": "Bearer " + criar_token(usuario_id)}


@pytest.fixture
def banco():
    with psycopg.connect(BANCO_DE_TESTE, autocommit=True) as conexao:
        for script in SCRIPTS:
            conexao.execute(script.read_text(encoding="utf-8"))
        conexao.execute("ALTER ROLE api_starkids PASSWORD 'teste'")
        for usuario_id, nome in [(ANA, "Ana"), (BIA, "Bia")]:
            conexao.execute(
                """
                INSERT INTO auth.users (id, email, raw_user_meta_data)
                VALUES (%s, %s, jsonb_build_object('nome', %s::text, 'aceite', true))
                """,
                [usuario_id, nome + "@exemplo.com", nome],
            )
        yield conexao


@pytest.fixture
def api(banco, monkeypatch):
    monkeypatch.setattr(
        seguranca.chaves_do_supabase, "get_signing_key_from_jwt", lambda token: ChaveDeTeste
    )
    return TestClient(app)
