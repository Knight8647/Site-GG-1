
const giftList = document.getElementById("gift-list");


function renderGifts(category) {
  if (!giftList) return;

  giftList.innerHTML = "";

  const filtered = gifts.filter(g => g.category === category);
  filtered.forEach(gift => {
    const card = document.createElement("div");
    card.className = "gift-card";

 card.innerHTML = `
  <img src="${gift.image}" alt="${gift.name}">
  <h3>${gift.name}</h3>
  <p class="price">R$ ${gift.price.toLocaleString("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})}
  </p>
  <button
    class="btn btn-ver-item"
    data-id="${gift.id}"
  >
    Ver item
  </button>
`;

    giftList.appendChild(card);
  });
}
document.addEventListener("click", function (e) {

  const btn = e.target.closest(".btn-ver-item");

  if (!btn) return;

  const id = Number(btn.dataset.id);

  const gift = gifts.find(g => g.id === id);

  if (!gift) {
    console.error("Presente não encontrado:", id);
    return;
  }

  // Abre a página individual do presente
  window.location.href = `produto.html?id=${id}`;

});