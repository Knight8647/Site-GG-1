
/* ========================================
   PRODUTO - IDENTIFICAÇÃO
======================================== */

const parametros = new URLSearchParams(window.location.search);
const produtoId = Number(parametros.get("id"));

const produto = gifts.find(gift => gift.id === produtoId);


/* ========================================
   ELEMENTOS
======================================== */

const imagemEl = document.getElementById("produtoImagem");
const nomeEl = document.getElementById("produtoNome");
const precoEl = document.getElementById("produtoPreco");
const categoriaEl = document.getElementById("produtoCategoria");
const breadcrumbNomeEl = document.getElementById("produtoBreadcrumbNome");
const btnAdicionar = document.getElementById("btnAdicionarCarrinho");
const relacionadosEl = document.getElementById("produtosRelacionados");


/* ========================================
   FORMATAÇÃO
======================================== */

function formatarPreco(valor) {
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}


/* ========================================
   INICIALIZAÇÃO
======================================== */

// Aguarda o módulo do carrinho carregar
document.addEventListener("DOMContentLoaded", () => {

  if (!produto) {
    document.querySelector(".produto-container").innerHTML = `
      <div style="text-align:center; padding:80px 20px;">
        <h2>Produto não encontrado</h2>
        <p>Não conseguimos localizar esse presente.</p>
        <a href="index.html">Voltar para a lista</a>
      </div>
    `;
    return;
  }

  carregarProduto();

});


/* ========================================
   CARREGAR PRODUTO
======================================== */

function carregarProduto() {

  document.title = `${produto.name} | Guilherme & Gabriela`;

  imagemEl.src = produto.image;
  imagemEl.alt = produto.name;

  nomeEl.textContent = produto.name;
  precoEl.textContent = formatarPreco(produto.price);

  const categoria = categorias.find(
    cat => cat.id === produto.category
  );

  categoriaEl.textContent = categoria
    ? categoria.nome
    : produto.category;

  breadcrumbNomeEl.textContent = produto.name;

  // Atualiza o contador do carrinho
  if (window.atualizarBadgeCarrinho) {
    window.atualizarBadgeCarrinho();
  }

  verificarCarrinho();
  carregarRelacionados();

}


/* ========================================
   VERIFICAR CARRINHO
======================================== */

function verificarCarrinho() {

  if (!window.obterCarrinho) return;

  const carrinho = window.obterCarrinho();

  const jaAdicionado = carrinho.some(
    item => Number(item.giftId) === produto.id
  );

  if (jaAdicionado) {

    btnAdicionar.textContent = "Presente já adicionado";
    btnAdicionar.disabled = true;
    btnAdicionar.style.opacity = "0.6";
    btnAdicionar.style.cursor = "not-allowed";

  }

}


/* ========================================
   ADICIONAR AO CARRINHO
======================================== */

btnAdicionar.addEventListener("click", async () => {

  if (typeof window.adicionarAoCarrinho !== "function") {
    alert("Não foi possível acessar o carrinho. Tente novamente.");
    return;
  }

  const carrinho = window.obterCarrinho
    ? window.obterCarrinho()
    : [];

  const jaAdicionado = carrinho.some(
    item => Number(item.giftId) === produto.id
  );

  if (jaAdicionado) {
    alert("Este presente já está no seu carrinho.");
    verificarCarrinho();
    return;
  }

  btnAdicionar.disabled = true;
  btnAdicionar.textContent = "Adicionando...";

  try {

    await window.adicionarAoCarrinho(
      produto.name,
      produto.price,
      produto.image,
      produto.id
    );

    btnAdicionar.textContent = "Adicionado ao carrinho!";
    btnAdicionar.style.background = "#16a34a";

    if (window.atualizarBadgeCarrinho) {
      window.atualizarBadgeCarrinho();
    }

  } catch (erro) {

    console.error("Erro ao adicionar presente:", erro);

    btnAdicionar.disabled = false;
    btnAdicionar.textContent = "Adicionar ao carrinho";

    alert("Não foi possível adicionar o presente.");

  }

});


/* ========================================
   PRODUTOS RELACIONADOS
======================================== */

function carregarRelacionados() {

  relacionadosEl.innerHTML = "";

  const relacionados = gifts.filter(gift =>
    gift.category === produto.category &&
    gift.id !== produto.id
  );

  if (relacionados.length === 0) {

    relacionadosEl.innerHTML = `
      <p>Não existem outros presentes nesta categoria.</p>
    `;

    return;
  }

  relacionados.forEach(gift => {

    const card = document.createElement("div");

    card.className = "produto-relacionado-card";

    card.innerHTML = `
      <img
        src="${gift.image}"
        alt="${gift.name}"
        class="produto-relacionado-imagem"
      >

      <div class="produto-relacionado-info">
        <h3>${gift.name}</h3>
        <p>${formatarPreco(gift.price)}</p>

        <a
          href="produto.html?id=${gift.id}"
          class="produto-relacionado-botao"
        >
          Ver presente
        </a>
      </div>
    `;

    relacionadosEl.appendChild(card);

  });

}
