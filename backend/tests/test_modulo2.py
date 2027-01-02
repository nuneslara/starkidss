import psycopg
import pytest

from tests.conftest import ANA, BIA, entrar


def cadastrar(api, usuario_id=ANA, **dados):
    return api.post("/criancas", json={"apelido": "Miguel", **dados}, headers=entrar(usuario_id))


def listar(api, usuario_id=ANA):
    return api.get("/criancas", headers=entrar(usuario_id)).json()


def test_api07_todas_as_rotas_exigem_login(api):
    respostas = [
        api.get("/criancas"),
        api.post("/criancas", json={"apelido": "Miguel"}),
        api.put("/criancas/1", json={"apelido": "Miguel"}),
        api.delete("/criancas/1"),
    ]
    assert [r.status_code for r in respostas] == [401, 401, 401, 401]


def test_api08_conta_nova_comeca_sem_perfis(api):
    resposta = api.get("/criancas", headers=entrar(ANA))
    assert resposta.status_code == 200
    assert resposta.json() == []


def test_api09_cadastra_so_com_apelido(api):
    """CA14"""
    resposta = cadastrar(api)
    assert resposta.status_code == 201
    crianca = resposta.json()
    assert crianca.pop("id") > 0
    assert crianca == {
        "apelido": "Miguel",
        "avatar": "estrela",
        "idade": None,
        "som": True,
        "animacao": True,
        "audio": True,
    }


def test_api10_o_dono_e_quem_fez_login(api, banco):
    cadastrar(api, BIA)
    dono = banco.execute("SELECT responsavel_id::text FROM crianca").fetchone()[0]
    assert dono == BIA


@pytest.mark.parametrize(
    "dados",
    [
        {"apelido": ""},
        {"apelido": "   "},
        {"apelido": "x" * 41},
        {"idade": 2},
        {"idade": 16},
        {"diagnostico": "TDAH"},
        {"responsavel_id": BIA},
    ],
    ids=["vazio", "so-espacos", "longo", "idade-2", "idade-16", "campo-extra", "outro-dono"],
)
def test_api11_dados_invalidos_sao_recusados(api, banco, dados):
    """CA14 e RNF03"""
    assert cadastrar(api, **dados).status_code == 422
    assert banco.execute("SELECT count(*) FROM crianca").fetchone()[0] == 0


def test_api12_cada_conta_ve_so_os_seus_perfis(api):
    """RNF01"""
    cadastrar(api, ANA)
    cadastrar(api, ANA, apelido="Lia")
    cadastrar(api, BIA, apelido="Theo")
    assert [c["apelido"] for c in listar(api, ANA)] == ["Miguel", "Lia"]
    assert [c["apelido"] for c in listar(api, BIA)] == ["Theo"]


def test_api13_altera_so_o_perfil_escolhido(api):
    """CA15 e CA17"""
    miguel = cadastrar(api).json()["id"]
    cadastrar(api, apelido="Lia")
    novos = {"apelido": "Miguel", "avatar": "foguete", "som": False, "animacao": False}
    resposta = api.put(f"/criancas/{miguel}", json=novos, headers=entrar(ANA))
    assert resposta.status_code == 200

    depois = {c["apelido"]: c for c in listar(api)}
    assert depois["Miguel"]["avatar"] == "foguete"
    assert depois["Miguel"]["som"] is False
    assert depois["Lia"]["avatar"] == "estrela"
    assert depois["Lia"]["som"] is True


def test_api14_exclui_o_perfil_com_a_rotina(api, banco):
    """CA15"""
    miguel = cadastrar(api).json()["id"]
    cadastrar(api, apelido="Lia")
    banco.execute("INSERT INTO atividade (crianca_id, titulo) VALUES (%s, 'Banho')", [miguel])
    assert api.delete(f"/criancas/{miguel}", headers=entrar(ANA)).status_code == 204
    assert [c["apelido"] for c in listar(api)] == ["Lia"]
    assert banco.execute("SELECT count(*) FROM atividade").fetchone()[0] == 0


def test_api15_outra_conta_nao_altera_nem_exclui(api):
    """RNF01"""
    miguel = cadastrar(api, ANA).json()["id"]
    alterar = api.put(f"/criancas/{miguel}", json={"apelido": "X"}, headers=entrar(BIA))
    excluir = api.delete(f"/criancas/{miguel}", headers=entrar(BIA))
    assert (alterar.status_code, excluir.status_code) == (404, 404)
    assert listar(api, ANA)[0]["apelido"] == "Miguel"


@pytest.mark.parametrize(
    "comando",
    [
        "INSERT INTO crianca (apelido) VALUES ('X')",
        "UPDATE crianca SET apelido = 'X'",
        "DELETE FROM crianca",
        "UPDATE responsavel SET aceite_termos = false",
    ],
)
def test_api16_navegador_nao_grava_direto_no_banco(banco, comando):
    with pytest.raises(psycopg.errors.InsufficientPrivilege), banco.transaction():
        banco.execute("SET LOCAL ROLE authenticated")
        banco.execute("SELECT set_config('request.jwt.claims', %s, true)", [f'{{"sub":"{ANA}"}}'])
        banco.execute(comando)
