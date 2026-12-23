#tela-login {
  position: fixed;
  inset: 0;
  background: rgba(30, 30, 60, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

#tela-login[hidden] {
  display: none;
}

.login-caixa {
  background: #fff;
  border-radius: 16px;
  padding: 28px;
  width: 340px;
  max-width: 90%;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.login-caixa label {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-weight: 600;
}

.login-caixa input {
  padding: 10px;
  border: 1px solid #ccc;
  border-radius: 8px;
  font-size: 16px;
}

.login-erro {
  color: #c0392b;
  min-height: 1em;
  margin: 0;
}

#usuario-logado {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}
