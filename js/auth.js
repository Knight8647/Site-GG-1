
import { supabase } from "./supabase.js";

function validarCPF(cpf) {
    cpf = cpf.replace(/\D/g, "");

    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
        return false;
    }

    let soma = 0;

    for (let i = 0; i < 9; i++) {
        soma += Number(cpf[i]) * (10 - i);
    }

    let digito = (soma * 10) % 11;
    if (digito === 10) digito = 0;

    if (digito !== Number(cpf[9])) return false;

    soma = 0;

    for (let i = 0; i < 10; i++) {
        soma += Number(cpf[i]) * (11 - i);
    }

    digito = (soma * 10) % 11;
    if (digito === 10) digito = 0;

    return digito === Number(cpf[10]);
}

// =====================================
// ESTADO DA AUTENTICAÇÃO
// =====================================

let sessaoAtual = null;

function obterConvidado() {
    try {
        return JSON.parse(localStorage.getItem("convidado")) || null;
    } catch {
        return null;
    }
}

function salvarCacheUsuario(user) {
    if (!user) {
        localStorage.removeItem("convidado");
        return;
    }

    const convidado = {
        id: user.id,
        nome: user.user_metadata?.nome || "Convidado",
        telefone: user.user_metadata?.telefone || "",
        email: user.email
    };

    localStorage.setItem("convidado", JSON.stringify(convidado));
}

function usuarioLogado() {
    return !!sessaoAtual?.user;
}

window.usuarioLogado = usuarioLogado;
window.obterConvidado = obterConvidado;

// =====================================
// CONTROLE DAS TELAS DO MODAL
// =====================================

function mostrarTela(tela) {
    const telas = [
        "loginView",
        "cadastroView",
        "recuperacaoView",
        "confirmacaoView",
         "novaSenhaView"

    ];

    telas.forEach(id => {
        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.hidden = id !== tela;
        }
    });

    limparErros();
}

function mostrarLogin() {
    mostrarTela("loginView");
}

function mostrarCadastro() {
    mostrarTela("cadastroView");
}

function mostrarRecuperacao() {
    mostrarTela("recuperacaoView");
}

function limparErros() {
    [
        "erroLogin",
        "erroCadastro",
        "erroRecuperacao",
        "erroNovaSenha"
    ].forEach(id => {
        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.textContent = "";
        }
    });
}

function mostrarErro(id, mensagem) {
    const elemento = document.getElementById(id);

    if (elemento) {
        elemento.textContent = mensagem;
    }
}

// =====================================
// ABRIR E FECHAR MODAL
// =====================================

function abrirModalLogin() {
    mostrarLogin();

    document
        .getElementById("loginModal")
        ?.classList.add("active");
}

function fecharModalLogin() {
    document
        .getElementById("loginModal")
        ?.classList.remove("active");
}

// =====================================
// CADASTRO
// =====================================

async function criarConta() {
    const nome = document
        .getElementById("nomeConvidado")
        .value.trim();

    const email = document
        .getElementById("emailConvidado")
        .value.trim();

    const telefone = document
        .getElementById("telefoneConvidado")
        .value.replace(/\D/g, "");
    
    const cpf = document
    .getElementById("cpfConvidado")
    .value.replace(/\D/g, "");

    const senha = document
        .getElementById("senhaCadastro")
        .value;

    const confirmarSenha = document
        .getElementById("confirmarSenha")
        .value;

    limparErros();

    if (!nome) {
        mostrarErro("erroCadastro", "Informe seu nome completo.");
        return;
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        mostrarErro("erroCadastro", "Informe um e-mail válido.");
        return;
    }

    if (telefone && telefone.length < 10) {
        mostrarErro("erroCadastro", "Informe um telefone válido.");
        return;
    }
if (!validarCPF(cpf)) {
    mostrarErro("erroCadastro", "Informe um CPF válido.");
    return;
}
    if (senha.length < 8) {
        mostrarErro("erroCadastro", "A senha deve ter pelo menos 8 caracteres.");
        return;
    }

    if (senha !== confirmarSenha) {
        mostrarErro("erroCadastro", "As senhas não coincidem.");
        return;
    }

    const botao = document.querySelector(
        "#cadastroView button.btn"
    );

    if (botao) botao.disabled = true;

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password: senha,
            options: {
                data: {
                    nome,
                    telefone,
                    cpf
                },
                emailRedirectTo: window.location.origin + "/"
            }
        });

        if (error) throw error;

        if (data.session) {
            sessaoAtual = data.session;
            salvarCacheUsuario(data.user);
            atualizarAreaLogin();
            fecharModalLogin();

            alert("Conta criada com sucesso!");
        } else {
            document.getElementById("emailConfirmacao").textContent = email;
            mostrarTela("confirmacaoView");
        }

    } catch (error) {
        console.error("Erro no cadastro:", error);

        mostrarErro(
            "erroCadastro",
            error.message || "Não foi possível criar sua conta."
        );

    } finally {
        if (botao) botao.disabled = false;
    }
}

// =====================================
// LOGIN
// =====================================

async function entrarUsuario() {
    const email = document
        .getElementById("loginEmail")
        .value.trim();

    const senha = document
        .getElementById("loginSenha")
        .value;

    limparErros();

    if (!email || !senha) {
        mostrarErro("erroLogin", "Preencha o e-mail e a senha.");
        return;
    }

    const botao = document.querySelector(
        "#loginView button.btn"
    );

    if (botao) botao.disabled = true;

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password: senha
        });

        if (error) throw error;

        sessaoAtual = data.session;

        salvarCacheUsuario(data.user);
        atualizarAreaLogin();
        fecharModalLogin();

    } catch (error) {
        console.error("Erro no login:", error);

        mostrarErro(
            "erroLogin",
            "E-mail ou senha incorretos. Verifique seus dados."
        );

    } finally {
        if (botao) botao.disabled = false;
    }
}

// =====================================
// RECUPERAÇÃO DE SENHA
// =====================================

async function recuperarSenha() {
    const email = document
        .getElementById("recuperacaoEmail")
        .value.trim();

    limparErros();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        mostrarErro("erroRecuperacao", "Informe um e-mail válido.");
        return;
    }

    try {
        const { error } = await supabase.auth.resetPasswordForEmail(
            email,
            {
                redirectTo: window.location.origin + "/"
            }
        );

        if (error) throw error;

        alert("Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.");

        mostrarLogin();

    } catch (error) {
        console.error("Erro na recuperação:", error);

        mostrarErro(
            "erroRecuperacao",
            error.message || "Não foi possível enviar o e-mail."
        );
    }
}

async function salvarNovaSenha() {
    const senha = document
        .getElementById("novaSenha")
        .value;

    const confirmarSenha = document
        .getElementById("confirmarNovaSenha")
        .value;

    limparErros();

    if (senha.length < 8) {
        mostrarErro(
            "erroNovaSenha",
            "A senha deve ter pelo menos 8 caracteres."
        );
        return;
    }

    if (senha !== confirmarSenha) {
        mostrarErro(
            "erroNovaSenha",
            "As senhas não coincidem."
        );
        return;
    }

    try {
        const { error } = await supabase.auth.updateUser({
            password: senha
        });

        if (error) throw error;

        alert("Senha alterada com sucesso!");

        document.getElementById("novaSenha").value = "";
        document.getElementById("confirmarNovaSenha").value = "";

        atualizarAreaLogin();
        fecharModalLogin();

    } catch (error) {
        console.error("Erro ao alterar senha:", error);

        mostrarErro(
            "erroNovaSenha",
            error.message || "Não foi possível alterar sua senha."
        );
    }
}

// =====================================
// REENVIAR CONFIRMAÇÃO
// =====================================

async function reenviarConfirmacao() {
    const email = document
        .getElementById("emailConfirmacao")
        .textContent.trim();

    if (!email) return;

    try {
        const { error } = await supabase.auth.resend({
            type: "signup",
            email
        });

        if (error) throw error;

        alert("E-mail de confirmação reenviado!");

    } catch (error) {
        console.error("Erro ao reenviar:", error);
        alert(error.message || "Não foi possível reenviar o e-mail.");
    }
}

// =====================================
// ÁREA DO USUÁRIO
// =====================================

function atualizarAreaLogin() {
    const area = document.getElementById("loginArea");

    if (!area) return;

    const convidado = obterConvidado();

    if (!usuarioLogado() || !convidado) {
        area.innerHTML = `
            <button class="btn btn-login"
                onclick="abrirModalLogin()">
                Fazer login
            </button>
        `;

        return;
    }

    const nomeSeguro = convidado.nome.replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);

    area.innerHTML = `
        <div class="usuario-menu">
            <button class="btn btn-login"
                onclick="toggleMenuUsuario()">
                Olá, ${nomeSeguro}
            </button>

            <div class="dropdown-usuario" id="dropdownUsuario">
                <button onclick="logoutUsuario()">
                    Sair
                </button>
            </div>
        </div>
    `;
}

function toggleMenuUsuario() {
    document
        .getElementById("dropdownUsuario")
        ?.classList.toggle("active");
}

// =====================================
// LOGOUT
// =====================================

async function logoutUsuario() {
    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error("Erro ao sair:", error);
        alert("Não foi possível encerrar sua sessão.");
        return;
    }

    sessaoAtual = null;
    salvarCacheUsuario(null);

    atualizarAreaLogin();
    fecharModalLogin();
}

async function trocarUsuario() {
    await logoutUsuario();
    abrirModalLogin();
}

// =====================================
// ACESSO AO CARRINHO
// =====================================

// O carrinho permanece público.
// O login será exigido na finalização.

function acessarCarrinho() {
    window.location.href = "/cart.html";
}

// =====================================
// AÇÕES QUE EXIGEM LOGIN
// =====================================

function acaoProtegida(acao) {
    if (!usuarioLogado()) {
        abrirModalLogin();
        return;
    }

    acao();
}

function comprarNoSite(link, nomePresente) {
    if (!usuarioLogado()) {
        abrirModalLogin();
        return;
    }

    const confirmar = confirm(
        "Você será redirecionado para comprar no site. Deseja continuar?"
    );

    if (!confirmar) return;

    window.open(link, "_blank");
}

// =====================================
// INICIALIZAÇÃO DA SESSÃO
// =====================================

async function inicializarAutenticacao() {
    const { data, error } = await supabase.auth.getSession();

    if (error) {
        console.error("Erro ao recuperar sessão:", error);
    }

    sessaoAtual = data?.session || null;

    salvarCacheUsuario(sessaoAtual?.user || null);
    atualizarAreaLogin();

supabase.auth.onAuthStateChange((evento, session) => {
    sessaoAtual = session;

    salvarCacheUsuario(session?.user || null);
    atualizarAreaLogin();

    if (evento === "PASSWORD_RECOVERY") {
        abrirModalLogin();
        mostrarTela("novaSenhaView");
    }
});
}

// =====================================
// EXPOR FUNÇÕES PARA O HTML
// =====================================

window.abrirModalLogin = abrirModalLogin;
window.fecharModalLogin = fecharModalLogin;

window.mostrarLogin = mostrarLogin;
window.mostrarCadastro = mostrarCadastro;
window.mostrarRecuperacao = mostrarRecuperacao;

window.criarConta = criarConta;
window.entrarUsuario = entrarUsuario;
window.recuperarSenha = recuperarSenha;
window.reenviarConfirmacao = reenviarConfirmacao;
window.salvarNovaSenha = salvarNovaSenha;
window.atualizarAreaLogin = atualizarAreaLogin;
window.toggleMenuUsuario = toggleMenuUsuario;
window.trocarUsuario = trocarUsuario;
window.logoutUsuario = logoutUsuario;

window.acessarCarrinho = acessarCarrinho;
window.acaoProtegida = acaoProtegida;
window.comprarNoSite = comprarNoSite;

// =====================================
// EVENTOS
// =====================================

document.addEventListener("DOMContentLoaded", () => {
    inicializarAutenticacao();

    const telefone = document.getElementById("telefoneConvidado");

    if (telefone) {
        telefone.addEventListener("input", () => {
            telefone.value = telefone.value.replace(/\D/g, "");
        });
    }

    document.addEventListener("click", (evento) => {
        const menu = document.getElementById("dropdownUsuario");
        const area = document.querySelector(".usuario-menu");

        if (menu && area && !area.contains(evento.target)) {
            menu.classList.remove("active");
        }
    });
});
