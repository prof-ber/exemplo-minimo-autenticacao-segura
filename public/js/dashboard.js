// Este método faz fetch de uma rota autenticada
async function carregarDashboard() {
  try {
    const res = await fetch("/dashboard-data", { credentials: "include" });
    if (!res.ok) throw new Error("Não autorizado");
    const dados = await res.json();
    document.getElementById("usuario").textContent =
      "Usuário: " + dados.usuario;
  } catch (e) {
    alert(e.message);
    window.location.href = "/index.html";
  }
}

// Exemplo de evento que carrega o dashboard ao iniciar
// e adiciona um botão de logout
document.addEventListener("DOMContentLoaded", () => {
  // Adicionar evento de logout
  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await fetch("/logout", { credentials: "include" });
    window.location.href = "/index.html";
  });
  // Carregar dados do dashboard usando a rota autenticada
  carregarDashboard();
});
