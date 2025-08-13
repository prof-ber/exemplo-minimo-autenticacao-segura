require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const bodyParser = require("body-parser");
//Adicionar essas três dependências
// bcrypt é uma biblioteca de criptografia, vamos usar ela
// para proteção de senhas
const bcrypt = require("bcryptjs");
// express-session é uma biblioteca para gerenciar sessões
const session = require("express-session");
// helmet é uma biblioteca de segurança que ajuda
// a proteger o aplicativo de várias maneiras:
// adicionando cabeçalhos HTTP de segurança
// e prevenindo ataques comuns como XSS e clickjacking
const helmet = require("helmet");

const app = express();

// Middleware de segurança
app.use(helmet());
app.use(
  cors({
    origin: `http://localhost:${process.env.PORT || 4000}`,
    credentials: true,
  })
);
app.use(bodyParser.json());

// Configuração de sessão
app.use(
  session({
    secret: process.env.SESSION_SECRET || "segredo",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "strict",
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);

// Serve arquivos estáticos
app.use(express.static("public"));

// Pool de conexão MySQL
const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_DATABASE || "test",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Teste de conexão
(async () => {
  try {
    const conn = await pool.getConnection();
    console.log("Conexão com o banco de dados estabelecida!");
    conn.release();
  } catch (err) {
    console.error("Erro ao conectar ao banco de dados:", err);
    process.exit(1);
  }
})();

// Registrar usuário
app.post("/registrar", async (req, res) => {
  try {
    const { usuario, hashCliente } = req.body;
    // Verifica se os campos obrigatórios estão presentes
    if (!usuario || !hashCliente)
      return res.status(400).json({ mensagem: "Campos obrigatórios" });

    //Prática para impedir usuários duplicados
    const [existente] = await pool.query(
      "SELECT id FROM usuarios WHERE usuario = ?",
      [usuario]
    );
    if (existente.length > 0)
      return res.status(409).json({ mensagem: "Usuário já existe" });
    // Aqui usamos bcrypt para hashear a senha recebida do cliente
    const hashFinal = await bcrypt.hash(hashCliente, 12);
    const [result] = await pool.query(
      "INSERT INTO usuarios (usuario, hash_senha) VALUES (?, ?)",
      [usuario, hashFinal]
    );
    //Opcional: logar o usuário após o registro
    // Isso pode ser removido se você quiser que o usuário faça login manualmente
    req.session.usuarioId = result.insertId;
    req.session.usuarioNome = usuario;
    req.session.autenticado = true;
    // Retorna uma resposta de sucesso
    res.status(201).json({ mensagem: "Usuário registrado com sucesso" });
  } catch (erro) {
    console.error("Erro no /registrar:", erro);
    res.status(500).json({ mensagem: "Erro interno do servidor" });
  }
});

// Login
app.post("/login", async (req, res) => {
  try {
    const { usuario, hashCliente } = req.body;
    // Verifica se os campos obrigatórios estão presentes
    if (!usuario || !hashCliente)
      return res.status(400).json({ mensagem: "Campos obrigatórios" });
    // Busca o usuário no banco de dados
    const [usuarios] = await pool.query(
      "SELECT id, usuario, hash_senha FROM usuarios WHERE usuario = ?",
      [usuario]
    );
    // Caso o usuário não exista, retorna erro
    if (usuarios.length === 0)
      return res.status(401).json({ mensagem: "Credenciais inválidas" });
    // Verifica a senha usando bcrypt
    const valido = await bcrypt.compare(hashCliente, usuarios[0].hash_senha);
    if (!valido)
      return res.status(401).json({ mensagem: "Credenciais inválidas" });
    // Se as credenciais forem válidas, cria a sessão pelo express-session
    req.session.usuarioId = usuarios[0].id;
    req.session.usuarioNome = usuarios[0].usuario;
    req.session.autenticado = true;
    // Retorna uma resposta de sucesso
    res.json({ mensagem: "Login bem-sucedido" });
  } catch (erro) {
    console.error("Erro no /login:", erro);
    res.status(500).json({ mensagem: "Erro interno do servidor" });
  }
});

// Logout
app.get("/logout", (req, res) => {
  // Destroi a sessão do usuário no express-session
  req.session.destroy((erro) => {
    if (erro) return res.status(500).json({ mensagem: "Falha ao sair" });
    // Limpa o cookie de sessão
    res.clearCookie("connect.sid");
    res.json({ mensagem: "Sessão encerrada com sucesso" });
  });
});

// Dados do dashboard
app.get("/dashboard-data", (req, res) => {
  // Para verificar se o usuário está autenticado
  // usamos a sessão criada pelo express-session
  // é só adicionar as duas seguintes linhas
  if (!req.session.autenticado)
    return res.status(401).json({ mensagem: "Não autorizado" });

  res.json({ usuario: req.session.usuarioNome });
});

// Inicia servidor
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
