const SUPABASE_URL = "https://nskwesboqlbwtcuflsio.supabase.co";
const SUPABASE_KEY = "sb_publishable_NpQaiDwTSyrY3J3HLjwgDw_X0j5GIAg";

const dadosDoLink = new URLSearchParams(location.hash.slice(1));
const queriaAreaDoAdulto = location.hash === "#adult";

const banco = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { detectSessionInUrl: false }
});
let usuarioLogado = null;
let modo = "entrar";

const MODOS = {
  entrar: { titulo: "Entrar na área do adulto", botao: "Entrar", campos: ["email", "senha"] },
  criar: { titulo: "Criar conta", botao: "Criar conta", campos: ["nome", "email", "senha", "senha2", "termos", "politica", "consentimento"] },
  recuperar: { titulo: "Recuperar senha", botao: "Enviar link", campos: ["email"] },
  novasenha: { titulo: "Criar nova senha", botao: "Salvar nova senha", campos: ["senha", "senha2"] }
};
const TODOS_OS_CAMPOS = ["nome", "email", "senha", "senha2", "termos", "politica", "consentimento"];

function campo(nome) {
  return document.getElementById("login-" + nome);
}

function montarTelaLogin() {
  const tela = document.createElement("div");
  tela.id = "tela-login";
  tela.hidden = true;
  tela.innerHTML = `
    <form id="form-login" class="login-caixa" role="dialog" aria-modal="true" aria-labelledby="login-titulo" novalidate>
      <h2 id="login-titulo"></h2>
      <label>Seu nome
        <input type="text" id="login-nome" maxlength="60" autocomplete="name">
      </label>
      <label>E-mail
        <input type="email" id="login-email" autocomplete="email">
      </label>
      <label>Senha (pelo menos 6 caracteres)
        <input type="password" id="login-senha">
      </label>
      <label>Repita a senha
        <input type="password" id="login-senha2" autocomplete="new-password">
      </label>
      <label class="login-aceite">
        <input type="checkbox" id="login-termos">
        <span>Li e aceito os <a href="termos.html#termos" target="_blank" rel="noopener">termos de uso</a>.</span>
      </label>
      <label class="login-aceite">
        <input type="checkbox" id="login-politica">
        <span>Li e aceito a <a href="termos.html#privacidade" target="_blank" rel="noopener">política de privacidade</a>.</span>
      </label>
      <label class="login-aceite">
        <input type="checkbox" id="login-consentimento">
        <span>Sou responsável pela criança e <a href="termos.html#consentimento" target="_blank" rel="noopener">autorizo o uso dos dados dela</a> no Star Kids.</span>
      </label>
      <p id="login-aviso" class="login-erro" role="status"></p>
      <button type="submit" class="btn-primary" id="login-botao"></button>
      <button type="button" class="text-button" id="login-trocar"></button>
      <button type="button" class="text-button" id="login-esqueci">Esqueci minha senha</button>
      <button type="button" class="text-button" id="login-fechar">Voltar</button>
    </form>`;
  document.body.appendChild(tela);

  document.getElementById("login-trocar").addEventListener("click", function () {
    if (modo === "entrar") {
      abrirLogin("criar");
    } else {
      abrirLogin("entrar");
    }
  });
  document.getElementById("login-esqueci").addEventListener("click", function () {
    abrirLogin("recuperar");
  });
  document.getElementById("login-fechar").addEventListener("click", fecharLogin);
  document.getElementById("form-login").addEventListener("submit", enviarFormulario);
}

function abrirLogin(novoModo, mensagem = "") {
  modo = novoModo;
  const dados = MODOS[modo];
  document.getElementById("login-titulo").textContent = dados.titulo;
  document.getElementById("login-botao").textContent = dados.botao;
  const botaoTrocar = document.getElementById("login-trocar");

  if (modo === "entrar") {
    botaoTrocar.textContent = "Ainda não tenho conta";
  } else {
    botaoTrocar.textContent = "Já tenho conta";
  }
  botaoTrocar.hidden = modo === "novasenha";
  document.getElementById("login-esqueci").hidden = modo !== "entrar";

  for (const nome of TODOS_OS_CAMPOS) {
    const input = campo(nome);
    input.closest("label").hidden = !dados.campos.includes(nome);
    input.removeAttribute("aria-invalid");
  }

  if (modo === "entrar") {
    campo("senha").autocomplete = "current-password";
  } else {
    campo("senha").autocomplete = "new-password";
  }
  campo("senha").value = "";
  campo("senha2").value = "";

  avisar(mensagem);
  document.getElementById("tela-login").hidden = false;
  campo(dados.campos[0]).focus();
}

async function fecharLogin() {
  document.getElementById("tela-login").hidden = true;
  if (modo === "novasenha") {
    await sair();
  }
}

function avisar(texto) {
  document.getElementById("login-aviso").textContent = texto;
}

function validar() {
  const campos = MODOS[modo].campos;
  const vazios = [];

  for (const nome of campos) {
    const input = campo(nome);

    if (input.type === "checkbox") {
      if (!input.checked) {
        vazios.push(nome);
      }
    } else if (input.value.trim() === "") {
      vazios.push(nome);
    }
  }

  let mensagem = "";
  let errados = vazios;

  if (vazios.length > 0) {
    mensagem = "Preencha ou marque os campos destacados.";
  } else if (campos.includes("email") && !campo("email").checkValidity()) {
    mensagem = "Digite um e-mail válido.";
    errados = ["email"];
  } else if (modo !== "entrar" && campos.includes("senha") && campo("senha").value.length < 6) {
    mensagem = "A senha precisa ter pelo menos 6 caracteres.";
    errados = ["senha"];
  } else if (campos.includes("senha2") && campo("senha").value !== campo("senha2").value) {
    mensagem = "As duas senhas estão diferentes.";
    errados = ["senha2"];
  }

  for (const nome of campos) {
    campo(nome).removeAttribute("aria-invalid");
  }

  for (const nome of errados) {
    campo(nome).setAttribute("aria-invalid", "true");
  }

  if (errados.length > 0) {
    campo(errados[0]).focus();
  }

  return mensagem;
}

async function enviarFormulario(e) {
  e.preventDefault();
  const mensagem = validar();
  if (mensagem) {
    avisar(mensagem);
    return;
  }

  const botao = document.getElementById("login-botao");
  botao.disabled = true;
  avisar("Aguarde...");
  try {
    if (modo === "entrar") {
      await entrar();
    } else if (modo === "criar") {
      await criarConta();
    } else if (modo === "recuperar") {
      await pedirNovaSenha();
    } else {
      await salvarNovaSenha();
    }
  } catch (erro) {
    avisar(traduzirErro(erro));
  }
  botao.disabled = false;
}

async function entrar() {
  const { data, error } = await banco.auth.signInWithPassword({
    email: campo("email").value.trim(),
    password: campo("senha").value
  });
  if (error) {
    throw error;
  }
  usuarioLogado = data.user;
  campo("senha").value = "";
  document.getElementById("tela-login").hidden = true;
  mostrarUsuario();
  window.app.irPara("adult");
}

async function criarConta() {
  const { data, error } = await banco.auth.signUp({
    email: campo("email").value.trim(),
    password: campo("senha").value,
    options: {
      data: { nome: campo("nome").value.trim(), aceite: true },
      emailRedirectTo: location.origin + "/"
    }
  });
  if (error) {
    throw error;
  }

  if (data.user && data.user.identities && data.user.identities.length === 0) {
    avisar("Esse e-mail já tem conta. Clique em \"Já tenho conta\" para entrar ou recuperar a senha.");
    return;
  }
  if (data.session) {
    usuarioLogado = data.user;
    document.getElementById("tela-login").hidden = true;
    mostrarUsuario();
    window.app.irPara("adult");
    return;
  }
  abrirLogin("entrar", "Conta criada! Abra o link que enviamos para o seu e-mail e depois entre aqui.");
}

async function pedirNovaSenha() {
  const { error } = await banco.auth.resetPasswordForEmail(campo("email").value.trim(), {
    redirectTo: location.origin + "/"
  });
  if (error) {
    throw error;
  }
  avisar("Se esse e-mail tiver conta, o link para criar uma nova senha chega em alguns minutos.");
}

async function salvarNovaSenha() {
  const { error } = await banco.auth.updateUser({ password: campo("senha").value });
  if (error) {
    throw error;
  }
  await sair();
  abrirLogin("entrar", "Senha alterada! Entre com a nova senha.");
}

function traduzirErro(erro) {
  const mensagens = {
    invalid_credentials: "E-mail ou senha incorretos.",
    email_not_confirmed: "Falta confirmar o e-mail. Abra o link que enviamos para você.",
    user_already_exists: "Esse e-mail já tem conta. Clique em \"Já tenho conta\".",
    email_exists: "Esse e-mail já tem conta. Clique em \"Já tenho conta\".",
    weak_password: "Essa senha é fraca. Use pelo menos 6 caracteres.",
    same_password: "A nova senha precisa ser diferente da antiga.",
    email_address_invalid: "Digite um e-mail válido.",
    email_address_not_authorized: "O serviço de e-mail de teste ainda não envia para esse endereço.",
    over_email_send_rate_limit: "Muitos e-mails enviados. Espere um pouco e tente de novo."
  };
  return mensagens[erro.code] || "Não foi possível concluir. Confira a internet e tente de novo. (" + erro.message + ")";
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
  const email = document.getElementById("usuario-email");
  if (usuarioLogado) {
    email.textContent = usuarioLogado.email;
  } else {
    email.textContent = "";
  }
}

async function sair() {
  await banco.auth.signOut();
  usuarioLogado = null;
  mostrarUsuario();
  window.app.irPara("home");
}

const irParaSemLogin = Aplicativo.prototype.irPara;
Aplicativo.prototype.irPara = function (tela) {
  if (tela === "adult" && !usuarioLogado) {
    tela = "home";
  }
  irParaSemLogin.call(this, tela);
};

document.addEventListener("click", (e) => {
  const botao = e.target.closest('[data-ir="adult"]');
  if (botao && !usuarioLogado) {
    e.stopImmediatePropagation();
    e.preventDefault();
    abrirLogin("entrar");
  }
}, true);

async function tratarLinkDoEmail() {
  if (dadosDoLink.has("error")) {
    abrirLogin("entrar", "Esse link venceu ou já foi usado. Entre ou peça outro em \"Esqueci minha senha\".");
    return;
  }
  const { data, error } = await banco.auth.setSession({
    access_token: dadosDoLink.get("access_token"),
    refresh_token: dadosDoLink.get("refresh_token")
  });
  if (error) {
    abrirLogin("entrar", "Não foi possível usar esse link. Peça outro em \"Esqueci minha senha\".");
    return;
  }
  usuarioLogado = data.user;
  mostrarUsuario();
  if (dadosDoLink.get("type") === "recovery") {
    abrirLogin("novasenha");
  } else {
    window.app.irPara("adult");
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  montarTelaLogin();
  mostrarUsuario();

  if (dadosDoLink.has("access_token") || dadosDoLink.has("error")) {
    await tratarLinkDoEmail();
    return;
  }

  const { data } = await banco.auth.getSession();
  if (data.session) {
    usuarioLogado = data.session.user;
  }
  mostrarUsuario();
  if (queriaAreaDoAdulto) {
    if (usuarioLogado) {
      window.app.irPara("adult");
    } else {
      abrirLogin("entrar");
    }
  }
});
