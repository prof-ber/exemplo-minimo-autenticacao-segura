CREATE DATABASE autenticacao;

USE autenticacao;

CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario VARCHAR(50) NOT NULL UNIQUE,
    hash_senha VARCHAR(255) NOT NULL
);
