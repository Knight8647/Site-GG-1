
import "./carrinho-core.js";
import { supabase } from "./supabase.js";

let itensSelecionados = obterItensSelecionados();
let pedidoAtual = null;
let cobrancaGerada = false;

function formatarBRL(valor) {
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function obterTotal() {
  return itensSelecionados.reduce(
    (total, item) => total + Number(item.preco),
    0
  );
}

function renderCarrinho() {
  const resumo = document.getElementById("resumoPix");
  if (!resumo) return;

  resumo.innerHTML = "<h2>Resumo do presente</h2>";

  itensSelecionados.forEach(item => {
    resumo.innerHTML += `
      <p>
        <strong>${item.nome}</strong><br>
        ${formatarBRL(item.preco)}
      </p>
    `;
  });

  resumo.innerHTML += `
    <hr>
    <h3>Total: ${formatarBRL(obterTotal())}</h3>
  `;
}

function atualizarStatus(mensagem) {
  const elemento = document.getElementById("statusPagamento");
  if (elemento) elemento.textContent = mensagem;
}

function atualizarBotao(texto, desabilitado = false) {
  const botao = document.getElementById("btnGerarPix");
  if (!botao) return;

  botao.textContent = texto;
  botao.disabled = desabilitado;
}

function exibirQRCode(dados) {
  const qrContainer = document.getElementById("qrcode");
  const pixKey = document.getElementById("pixKey");
  const botaoCopiar = document.querySelector(".btn-copy");

  if (!qrContainer || !pixKey) return;

  qrContainer.innerHTML = "";

  const imagem = document.createElement("img");
  imagem.src = `data:image/png;base64,${dados.pix_qr_code_base64}`;
  imagem.alt = "QR Code para pagamento Pix";
  imagem.style.width = "220px";
  imagem.style.maxWidth = "100%";

  qrContainer.appendChild(imagem);

  pixKey.textContent = dados.pix_copy_paste;

  if (botaoCopiar) botaoCopiar.disabled = false;

  atualizarBotao("Cobrança Pix gerada", true);
  atualizarStatus("Aguardando confirmação do pagamento...");
}

async function gerarCobranca() {
  if (cobrancaGerada) return;

  const botao = document.getElementById("btnGerarPix");

  try {
    atualizarBotao("Gerando cobrança...", true);
    atualizarStatus("Conectando ao Asaas...");

    const { data: { user }, error: authError } =
      await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Sua sessão expirou. Faça login novamente.");
    }

    // Cria o pedido no banco apenas uma vez
    const mensagem =
      document.getElementById("mensagemNoivos")?.value || "";

    const total = obterTotal();

    const { data: pedido, error: pedidoError } =
      await supabase
        .from("pix_orders")
        .insert({
          user_id: user.id,
          total,
          message: mensagem,
          status: "pending"
        })
        .select()
        .single();

    if (pedidoError) throw pedidoError;

    pedidoAtual = pedido;

    const itens = itensSelecionados.map(item => ({
      order_id: pedido.id,
      gift_id: item.giftId,
      price: item.preco
    }));

    const { error: itensError } = await supabase
      .from("pix_order_items")
      .insert(itens);

    if (itensError) throw itensError;

    // Chama a Edge Function que cria a cobrança no Asaas
    const { data, error } = await supabase.functions.invoke(
      "criar-cobranca-pix",
      {
        body: {
          order_id: pedido.id
        }
      }
    );

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.error || "Erro ao gerar cobrança.");
    }

    cobrancaGerada = true;

    exibirQRCode(data);

    // Remove os itens selecionados do carrinho
    const carrinhoAtual = obterCarrinho();

    const restante = carrinhoAtual.filter(item =>
      !itensSelecionados.some(sel => sel.id === item.id)
    );

    salvarCarrinho(restante);

    const { error: deleteError } = await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", user.id)
      .in("gift_id", itensSelecionados.map(item => item.giftId));

    if (deleteError) {
      console.error("Erro ao sincronizar remoção:", deleteError);
    }

    // Mantém os dados do pedido para consulta
    iniciarVerificacaoPagamento();

  } catch (error) {
    console.error("Erro ao gerar cobrança:", error);

    atualizarStatus(
      error.message || "Não foi possível gerar a cobrança."
    );

    atualizarBotao("Tentar novamente");

    if (botao) botao.disabled = false;
  }
}

async function iniciarVerificacaoPagamento() {
  if (!pedidoAtual) return;

  const intervalo = setInterval(async () => {
    try {
      const { data, error } = await supabase
        .from("pix_orders")
        .select("status")
        .eq("id", pedidoAtual.id)
        .single();

      if (error) throw error;

      if (data.status === "paid") {
        clearInterval(intervalo);

        atualizarStatus("Pagamento confirmado! Obrigado pelo presente.");

        atualizarBotao("Pagamento confirmado", true);
      }
    } catch (error) {
      console.error("Erro ao verificar pagamento:", error);
    }
  }, 5000);
}

function copiarPix() {
  const chave = document.getElementById("pixKey")?.textContent;

  if (!chave || chave.includes("Aguardando")) return;

  navigator.clipboard.writeText(chave).then(() => {
    const botao = document.querySelector(".btn-copy");

    if (!botao) return;

    const original = botao.textContent;
    botao.textContent = "Copiado!";

    setTimeout(() => {
      botao.textContent = original;
    }, 2000);
  }).catch(error => {
    console.error("Erro ao copiar Pix:", error);
    alert("Não foi possível copiar o código Pix.");
  });
}

function removerItem(index) {
  const item = itensSelecionados[index];
  if (!item) return;

  const carrinho = obterCarrinho();

  const atualizado = carrinho.map(i => ({
    ...i,
    selected: i.id === item.id ? false : i.selected
  }));

  salvarCarrinho(atualizado);

  itensSelecionados = obterItensSelecionados();

  renderCarrinho();
}

window.copiarPix = copiarPix;
window.removerItem = removerItem;
window.finalizarPagamento = gerarCobranca;

if (!itensSelecionados.length) {
  window.location.href = "/cart.html";
} else {
  renderCarrinho();
}
