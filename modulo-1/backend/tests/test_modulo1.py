import time

import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from tests.conftest import ANA, BIA, criar_token, entrar


def test_api01_inicio_continua_funcionando(api):
    assert api.get("/").status_code == 200


def test_api02_saude_confere_o_banco(api):
    resposta = api.get("/saude")
    assert resposta.status_code == 200
    assert resposta.json() == {"api": "ok", "banco": "ok"}


def test_api03_eu_devolve_quem_fez_login(api):
    assert api.get("/eu", headers=entrar(ANA)).json() == {"id": ANA}
    assert api.get("/eu", headers=entrar(BIA)).json() == {"id": BIA}


def test_api04_eu_sem_login_e_recusado(api):
    assert api.get("/eu").status_code == 401


@pytest.mark.parametrize(
    "token",
    [
        "texto-qualquer",
        criar_token(ANA, exp=time.time() - 1),
        criar_token(ANA, aud="outro"),
        criar_token(ANA, iss="https://outro-site"),
        criar_token(ANA, chave=ec.generate_private_key(ec.SECP256R1())),
    ],
    ids=["invalido", "vencido", "outro-publico", "outro-emissor", "assinatura-falsa"],
)
def test_api05_token_errado_e_recusado(api, token):
    resposta = api.get("/eu", headers={"Authorization": "Bearer " + token})
    assert resposta.status_code == 401


def test_api06_so_o_site_pode_chamar(api):
    def origem(site):
        resposta = api.get("/", headers={"Origin": site})
        return resposta.headers.get("access-control-allow-origin")

    assert origem("https://starkidss.vercel.app") == "https://starkidss.vercel.app"
    assert origem("https://outro-site.com") is None
