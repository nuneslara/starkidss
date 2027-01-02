from fastapi import APIRouter, Depends, HTTPException, status

from app.banco import transacao
from app.esquemas import DadosCrianca
from app.seguranca import usuario_logado

rotas = APIRouter(prefix="/criancas", tags=["Perfis infantis"])

CAMPOS = "id, apelido, avatar, idade, som, animacao, audio"


@rotas.get("")
def listar(usuario_id: str = Depends(usuario_logado)):
    with transacao(usuario_id) as banco:
        linhas = banco.execute(f"SELECT {CAMPOS} FROM crianca ORDER BY id").fetchall()
    return linhas


@rotas.post("", status_code=status.HTTP_201_CREATED)
def cadastrar(dados: DadosCrianca, usuario_id: str = Depends(usuario_logado)):
    valores = [dados.apelido, dados.avatar, dados.idade, dados.som, dados.animacao, dados.audio]
    with transacao(usuario_id) as banco:
        crianca = banco.execute(
            f"""
            INSERT INTO crianca (apelido, avatar, idade, som, animacao, audio)
            VALUES (%s, %s, %s, %s, %s, %s)
            RETURNING {CAMPOS}
            """,
            valores,
        ).fetchone()
    return crianca


@rotas.put("/{crianca_id}")
def editar(crianca_id: int, dados: DadosCrianca, usuario_id: str = Depends(usuario_logado)):
    valores = [dados.apelido, dados.avatar, dados.idade, dados.som, dados.animacao, dados.audio]
    with transacao(usuario_id) as banco:
        crianca = banco.execute(
            f"""
            UPDATE crianca
            SET apelido = %s, avatar = %s, idade = %s, som = %s, animacao = %s, audio = %s
            WHERE id = %s
            RETURNING {CAMPOS}
            """,
            [*valores, crianca_id],
        ).fetchone()

    if crianca is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Perfil não encontrado.")

    return crianca


@rotas.delete("/{crianca_id}", status_code=204)
def excluir(crianca_id: int, usuario_id: str = Depends(usuario_logado)):
    with transacao(usuario_id) as banco:
        crianca = banco.execute(
            "DELETE FROM crianca WHERE id = %s RETURNING id",
            [crianca_id],
        ).fetchone()

    if crianca is None:
        raise HTTPException(status_code=404, detail="Perfil não encontrado.")
