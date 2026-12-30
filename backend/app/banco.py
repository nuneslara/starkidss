import json
from contextlib import contextmanager

import psycopg
from psycopg.rows import dict_row

from app.config import DATABASE_URL


@contextmanager
def transacao(usuario_id):
    """Grava tudo no fim ou, se houver erro, desfaz tudo."""
    # O pooler do Supabase não aceita comandos preparados; por isso prepare_threshold=None.
    with psycopg.connect(DATABASE_URL, row_factory=dict_row, prepare_threshold=None) as conexao:
        # Informa ao banco quem fez o pedido. As políticas RLS leem este valor em auth.uid().
        conexao.execute(
            "SELECT set_config('request.jwt.claims', %s, true)",
            [json.dumps({"sub": usuario_id})],
        )
        yield conexao


def banco_responde():
    with psycopg.connect(DATABASE_URL, prepare_threshold=None) as conexao:
        conexao.execute("SELECT 1")
