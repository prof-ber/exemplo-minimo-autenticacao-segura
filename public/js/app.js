// Função para gerar hash da senha (PBKDF2 com salt fixo)
function hashSenha(senha) {
  return CryptoJS.PBKDF2(senha, "saltFixo123", {
    keySize: 512 / 32,
    iterations: 1000,
  }).toString();
}

// Função para manipular autenticação
async function manipularAuth(registrar = false) {
  const usuario = document.getElementById("usuario").value;
  const senha = document.getElementById("senha").value;
  const erroEl = document.getElementById("erro");
  erroEl.textContent = "";

  // Validação básica
  if (!usuario || !senha) {
    erroEl.textContent = "Usuário e senha são obrigatórios";
    return;
  }

  try {
    const hashCliente = hashSenha(senha);

    const endpoint = registrar ? "/registrar" : "/login";
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario, hashCliente }),
      credentials: "include",
    });

    const dados = await response.json();

    if (!response.ok) {
      erroEl.textContent = dados.mensagem || "Falha na autenticação";
      return;
    }

    // OPCIONAL: Sucesso - redireciona para dashboard
    window.location.href = "/dashboard.html";
  } catch (erro) {
    erroEl.textContent = "Erro na comunicação com o servidor";
    console.error("Erro de autenticação:", erro);
  }
}

// Adiciona eventos aos botões
document
  .getElementById("loginBtn")
  .addEventListener("click", () => manipularAuth(false));
document
  .getElementById("registrarBtn")
  .addEventListener("click", () => manipularAuth(true));

// Opcional: Permite submit com Enter
document.addEventListener("keypress", (e) => {
  if (e.key === "Enter") {
    manipularAuth(false);
  }
});
