import psycopg
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.banco import banco_responde
from app.config import SITES_PERMITIDOS
from app.rotas import criancas
from app.seguranca import usuario_logado

app = FastAPI(title="Star Kids")

app.add_middleware(
    CORSMiddleware,
    allow_origins=SITES_PERMITIDOS,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(psycopg.OperationalError)
def banco_fora_do_ar(pedido, erro):
    return JSONResponse({"detail": "O banco de dados não respondeu. Tente de novo."}, 503)


@app.get("/")
def inicio():
    return {"mensagem": "API do Star Kids funcionando!"}


@app.get("/saude")
def checar_banco():
    banco_responde()
    return {"api": "ok", "banco": "ok"}


@app.get("/eu")
def quem_sou_eu(usuario_id=Depends(usuario_logado)):
    return {"id": usuario_id}


app.include_router(criancas.rotas)
