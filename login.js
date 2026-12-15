const SUPABASE_URL = "https://nskwesboqlbwtcuflsio.supabase.co";
const SUPABASE_KEY = "sb_publishable_NpQaiDwTSyrY3J3HLjwgDw_X0j5GIAg";

const banco = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
let usuarioLogado = null;

function montarTelaLogin() {
  const tela = document.createElement("div");
  tela.id = "tela-login";
  tela.hidden = true;
  tela.innerHTML = `
    <form id="form-login" class="login-caixa">
      <h2 id="login-titulo">Entrar na área do adulto</h2>
      <label id="campo-nome" hidden>Seu nome
        <input type="text" id="login-nome" maxlength="60">
      </label>
      <label>E-mail
        <input type="email" id="login-email" required>
      </label>
      <label>Senha
        <input type="password" id="login-senha" minlength="6" required>
      </label>
      <p id="login-erro" class="login-erro"></p>
      <button type="submit" class="btn-primary" id="login-botao">Entrar</button>
      <button type="button" class="text-button" id="login-trocar">Ainda não tenho conta</button>
      <button type="button" class="text-button" id="login-fechar">Voltar</button>
    </form>`;
  document.body.appendChild(tela);

  let criandoConta = false;

  document.getElementById("login-trocar").addEventListener("click", () => {
    criandoConta = !criandoConta;
    document.getElementById("campo-nome").hidden = !criandoConta;
    document.getElementById("login-titulo").textContent = criandoConta ? "Criar conta" : "Entrar na área do adulto";
    document.getElementById("login-botao").textContent = criandoConta ? "Criar conta" : "Entrar";
    document.getElementById("login-trocar").textContent = criandoConta ? "Já tenho conta" : "Ainda não tenho conta";
    document.getElementById("login-erro").textContent = "";
  });

  document.getElementById("login-fechar").addEventListener("click", () => {
    tela.hidden = true;
  });

  document.getElementById("form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const senha = document.getElementById("login-senha").value;
    const nome = document.getElementById("login-nome").value.trim();
    const erro = document.getElementById("login-erro");
    erro.textContent = "Aguarde...";

    let resultado;
    if (criandoConta) {
      resultado = await banco.auth.signUp({ email: email, password: senha, options: { data: { nome: nome } } });
    } else {
      resultado = await banco.auth.signInWithPassword({ email: email, password: senha });
    }

    if (resultado.error) {
      erro.textContent = traduzirErro(resultado.error.message);
      return;
    }
    if (!resultado.data.session) {
      erro.textContent = "Conta criada! Confirme pelo link enviado ao seu e-mail e depois entre.";
      return;
    }

    usuarioLogado = resultado.data.user;
    erro.textContent = "";
    document.getElementById("login-senha").value = "";
    tela.hidden = true;
    mostrarUsuario();
    window.app.irPara("adult");
  });
}

function traduzirErro(msg) {
  if (msg.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
  if (msg.includes("already registered")) return "Esse e-mail já tem conta. Clique em \"Já tenho conta\".";
  if (msg.includes("Password should be")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (msg.includes("valid email") || msg.includes("invalid")) return "Digite um e-mail válido.";
  return "Não foi possível entrar: " + msg;
}

function mostrarUsuario() {
  const topo = document.querySelector("#adult .topbar");
  let caixa = document.getElementById("usuario-logado");
  if (!caixa) {
    caixa = document.createElement("div");
    caixa.id = "usuario-logado";
    caixa.innerHTML = `<span id="usuario-email"></span> <button type="button" class="text-button" id="botao-sair">Sair</button>`;
    topo.appendChild(caixa);
    document.getElementById("botao-sair").addEventListener("click", sair);
  }
  caixa.hidden = !usuarioLogado;
  if (usuarioLogado) document.getElementById("usuario-email").textContent = usuarioLogado.email;
}

async function sair() {
  await banco.auth.signOut();
  usuarioLogado = null;
  mostrarUsuario();
  window.app.irPara("home");
}

document.addEventListener("click", (e) => {
  const botao = e.target.closest('[data-ir="adult"]');
  if (botao && !usuarioLogado) {
    e.stopImmediatePropagation();
    e.preventDefault();
    document.getElementById("tela-login").hidden = false;
    document.getElementById("login-email").focus();
  }
}, true);

document.addEventListener("DOMContentLoaded", async () => {
  montarTelaLogin();
  const { data } = await banco.auth.getSession();
  if (data.session) usuarioLogado = data.session.user;
  mostrarUsuario();
});
