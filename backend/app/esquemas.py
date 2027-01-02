from pydantic import BaseModel, ConfigDict, Field


class DadosCrianca(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    apelido: str = Field(min_length=1, max_length=40)
    avatar: str = Field(default="estrela", min_length=1, max_length=20)
    idade: int | None = Field(default=None, ge=3, le=15)
    som: bool = True
    animacao: bool = True
    audio: bool = True
