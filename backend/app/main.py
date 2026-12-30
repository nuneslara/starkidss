from fastapi import FastAPI

app = FastAPI(title="Star Kids")

@app.get("/")
def inicio():
    return {"mensagem": "API do Star Kids funcionando!"}
