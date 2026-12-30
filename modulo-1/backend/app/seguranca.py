import jwt
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import SUPABASE_URL

EMISSOR = SUPABASE_URL + "/auth/v1"
chaves_do_supabase = jwt.PyJWKClient(EMISSOR + "/.well-known/jwks.json")
cabecalho = HTTPBearer(auto_error=False)


def usuario_logado(credenciais: HTTPAuthorizationCredentials | None = Depends(cabecalho)):
    """Confere o token do login e devolve o id do responsável."""
    if credenciais is None:
        raise HTTPException(401, "Entre na sua conta para continuar.")

    token = credenciais.credentials
    try:
        chave = chaves_do_supabase.get_signing_key_from_jwt(token)
        dados = jwt.decode(
            token,
            chave.key,
            algorithms=["ES256", "RS256"],
            audience="authenticated",
            issuer=EMISSOR,
            options={"require": ["exp", "sub"]},
        )
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Não foi possível conferir o login. Tente de novo.")
    except jwt.PyJWTError:
        raise HTTPException(401, "Sua sessão venceu. Entre de novo.")

    return dados["sub"]
