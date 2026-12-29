
import { supabase } from "./supabase.js";

const CART_KEY = "carrinho";

// ================================
// FUNÇÕES BÁSICAS
// ================================

function obterCarrinho() {
  return JSON.parse(localStorage.getItem(CART_KEY)) || [];
}

function salvarCarrinho(carrinho) {
  localStorage.setItem(CART_KEY, JSON.stringify(carrinho));
  atualizarBadgeCarrinho();
}

function obterItensSelecionados() {
  return obterCarrinho().filter(item => item.selected);
}

async function obterUsuarioId() {
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) return null;

  return user.id;
}

function buscarPresente(giftId) {
  return window.gifts?.find(
    presente => Number(presente.id) === Number(giftId)
  );
}

// ================================
// ADICIONAR AO CARRINHO
// ================================

async function adicionarAoCarrinho(nome, preco, imagem, giftId) {
  const carrinho = obterCarrinho();

  const item = {
    id: Date.now() + Math.random(),
    nome,
    preco,
    imagem,
    giftId: Number(giftId),
    selected: true
  };

  carrinho.push(item);
  salvarCarrinho(carrinho);

  const userId = await obterUsuarioId();

  if (userId) {
    const { error } = await supabase
      .from("cart_items")
      .insert({
        user_id: userId,
        gift_id: Number(giftId)
      });

    if (error) {
      console.error("Erro ao salvar carrinho:", error);
    }
  }
}

// ================================
// REMOVER DO CARRINHO
// ================================

async function removerDoCarrinho(id, giftId) {
  const carrinho = obterCarrinho();

  const item = carrinho.find(item => item.id === id);

  salvarCarrinho(
    carrinho.filter(item => item.id !== id)
  );

  const userId = await obterUsuarioId();

  if (!userId || !item) return;

  const { data, error } = await supabase
    .from("cart_items")
    .select("id")
    .eq("user_id", userId)
    .eq("gift_id", Number(giftId))
    .limit(1);

  if (error) {
    console.error("Erro ao localizar item:", error);
    return;
  }

  if (data?.length) {
    const { error: deleteError } = await supabase
      .from("cart_items")
      .delete()
      .eq("id", data[0].id);

    if (deleteError) {
      console.error("Erro ao remover item:", deleteError);
    }
  }
}

// ================================
// SINCRONIZAR COM SUPABASE
// ================================

async function sincronizarCarrinho() {
  const userId = await obterUsuarioId();

  if (!userId) return;

  const carrinhoLocal = obterCarrinho();

  const { data: itensRemotos, error } = await supabase
    .from("cart_items")
    .select("id, gift_id")
    .eq("user_id", userId);

  if (error) {
    console.error("Erro ao buscar carrinho:", error);
    return;
  }

  // Contar quantidades locais e remotas
  const quantidadesLocais = {};
  const quantidadesRemotas = {};

  carrinhoLocal.forEach(item => {
    const id = Number(item.giftId);
    quantidadesLocais[id] = (quantidadesLocais[id] || 0) + 1;
  });

  itensRemotos.forEach(item => {
    const id = Number(item.gift_id);
    quantidadesRemotas[id] = (quantidadesRemotas[id] || 0) + 1;
  });

  // Enviar somente os itens que ainda não estão no banco
  const novosItens = [];

  for (const giftId in quantidadesLocais) {
    const diferenca =
      quantidadesLocais[giftId] -
      (quantidadesRemotas[giftId] || 0);

    for (let i = 0; i < diferenca; i++) {
      novosItens.push({
        user_id: userId,
        gift_id: Number(giftId)
      });
    }
  }

  if (novosItens.length > 0) {
    const { error: insertError } = await supabase
      .from("cart_items")
      .insert(novosItens);

    if (insertError) {
      console.error("Erro ao sincronizar itens:", insertError);
      return;
    }
  }

  // Buscar novamente os itens atualizados
  const { data: itensAtualizados, error: fetchError } = await supabase
    .from("cart_items")
    .select("id, gift_id")
    .eq("user_id", userId);

  if (fetchError) {
    console.error("Erro ao atualizar carrinho:", fetchError);
    return;
  }

 
// Recuperar a seleção mais recente do navegador
const carrinhoLocalAtual = obterCarrinho();

const carrinhoAtualizado = itensAtualizados
  .map(item => {
    const giftId = Number(item.gift_id);
    const presente = buscarPresente(giftId);

    if (!presente) return null;

    const itemLocal = carrinhoLocalAtual.find(
      local => Number(local.giftId) === giftId
    );

    return {
      id: item.id,
      giftId,
      nome: presente.name,
      preco: presente.price,
      imagem: presente.image,
      selected: itemLocal?.selected ?? true
    };
  })
  .filter(Boolean);

salvarCarrinho(carrinhoAtualizado);

}

// ================================
// BADGE DO CARRINHO
// ================================

function atualizarBadgeCarrinho() {
  const badge = document.querySelector("#badgeCarrinho");

  if (!badge) return;

  const carrinho = obterCarrinho();

  badge.textContent = carrinho.length;
  badge.style.display = carrinho.length > 0
    ? "inline-flex"
    : "none";
}

// ================================
// AUTENTICAÇÃO
// ================================

supabase.auth.onAuthStateChange((event, session) => {
  if (session?.user) {
    queueMicrotask(() => sincronizarCarrinho());
  }

  if (event === "SIGNED_OUT") {
    salvarCarrinho([]);
  }
});

// ================================
// INICIALIZAÇÃO
// ================================

document.addEventListener(
  "DOMContentLoaded",
  atualizarBadgeCarrinho
);

atualizarBadgeCarrinho();

// ================================
// DISPONIBILIZAR FUNÇÕES
// ================================

window.adicionarAoCarrinho = adicionarAoCarrinho;
window.removerDoCarrinho = removerDoCarrinho;
window.atualizarBadgeCarrinho = atualizarBadgeCarrinho;
window.obterCarrinho = obterCarrinho;
window.obterItensSelecionados = obterItensSelecionados;
window.salvarCarrinho = salvarCarrinho;
window.sincronizarCarrinho = sincronizarCarrinho;
