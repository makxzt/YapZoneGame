let myPlayer = getPlayerInfo();
let marketItems = [];
const DB_MARKET_URL = "https://yapzonegame-default-rtdb.europe-west1.firebasedatabase.app/market.json";

const canvas = document.getElementById('particles-bg');
const ctx = canvas.getContext('2d');
let particles = [];
function resizeCanvas() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

class Particle {
    constructor() {
        this.x = Math.random() * canvas.width; this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 1; this.speedX = Math.random() * 1 - 0.5;
        this.speedY = Math.random() * 1 - 0.5; this.opacity = Math.random() * 0.5 + 0.1;
    }
    update() {
        this.x += this.speedX; this.y += this.speedY;
        if (this.x > canvas.width) this.x = 0; if (this.x < 0) this.x = canvas.width;
        if (this.y > canvas.height) this.y = 0; if (this.y < 0) this.y = canvas.height;
    }
    draw() {
        ctx.fillStyle = `rgba(200, 200, 200, ${this.opacity})`;
        ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
    }
}
for (let i = 0; i < 60; i++) particles.push(new Particle());
function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animateParticles);
}
animateParticles();

function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

document.addEventListener('DOMContentLoaded', async () => {
    try {
        const data = await loadPlayerData(myPlayer.id);
        const silver = Number(data.silver) || 0;
        document.getElementById('market-silver').innerText = formatNumber(silver);
    } catch(e) {
        document.getElementById('market-silver').innerText = '0';
    }

    await loadMarket();
});

async function loadMarket() {
    try {
        const res = await fetch(DB_MARKET_URL);
        const data = await res.json();
        marketItems = data ? Object.entries(data).map(([id, item]) => ({ id, ...item })) : [];
        renderMarket();
    } catch (e) {
        showToast('Ошибка загрузки маркета', false);
    }
}

function renderMarket() {
    const grid = document.getElementById('market-grid');
    grid.innerHTML = '';

    const category = document.getElementById('category-filter').value;
    const rarity = document.getElementById('rarity-filter').value;
    const priceMin = parseInt(document.getElementById('price-min').value) || 0;
    const priceMax = parseInt(document.getElementById('price-max').value) || Infinity;

    const filtered = marketItems.filter(item => {
        if (category !== 'all' && item.category !== category) return false;
        if (rarity !== 'all' && item.rarity !== rarity) return false;
        if (item.price < priceMin || item.price > priceMax) return false;
        return true;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="empty-market"><div class="empty-icon">🛒</div><div class="empty-text">Пока нет товаров на продаже</div></div>`;
        return;
    }

    filtered.forEach(item => {
        const isOwn = item.sellerId === myPlayer.id;
        const card = document.createElement('div');
        card.className = 'market-item';
        card.innerHTML = `
            <div class="market-item-name">${item.name}</div>
            <div class="market-item-price">${formatNumber(item.price)} <img src="coin.gif" style="width:14px;height:14px;" onerror="this.style.display='none'"></div>
            <div class="market-item-seller">Продавец: ${item.sellerName}</div>
        `;
        
        if (isOwn) {
            card.innerHTML += `
                <button class="market-btn remove" onclick="removeListing('${item.id}')">Снять</button>
                <button class="market-btn edit" onclick="editListing('${item.id}', ${item.price})">Изменить цену</button>
            `;
        } else {
            card.innerHTML += `<button class="market-btn buy" onclick="buyItem('${item.id}')">Купить</button>`;
        }
        grid.appendChild(card);
    });
}

function applyFilters() {
    renderMarket();
}

// Покупка (как было)
async function buyItem(listingId) {
    const item = marketItems.find(i => i.id === listingId);
    if (!item) return;
    if (item.sellerId === myPlayer.id) {
        showToast('Нельзя купить свой товар!', false);
        return;
    }

    const buyerData = await loadPlayerData(myPlayer.id);
    const buyerSilver = Number(buyerData.silver) || 0;

    if (buyerSilver < item.price) {
        showToast('Недостаточно серебра!', false);
        return;
    }

    buyerData.silver = buyerSilver - item.price;
    if (!buyerData.inventory) buyerData.inventory = {};
    buyerData.inventory[item.itemId] = (buyerData.inventory[item.itemId] || 0) + 1;
    await savePlayerData(myPlayer.id, myPlayer.name, buyerData);

    const sellerData = await loadPlayerData(item.sellerId);
    sellerData.silver = (Number(sellerData.silver) || 0) + item.price;
    await savePlayerData(item.sellerId, item.sellerName, sellerData);

    await fetch(`${DB_MARKET_URL.replace('.json', '')}/${listingId}.json`, { method: 'DELETE' });

    showToast('Товар куплен!', true);
    await loadMarket();
}

// СНЯТИЕ С ПРОДАЖИ — теперь возвращает предмет в инвентарь
async function removeListing(listingId) {
    const item = marketItems.find(i => i.id === listingId);
    if (!item) return;
    if (item.sellerId !== myPlayer.id) {
        showToast('Это не твой товар!', false);
        return;
    }

    // Возвращаем предмет в инвентарь продавца
    const sellerData = await loadPlayerData(item.sellerId);
    if (!sellerData.inventory) sellerData.inventory = {};
    sellerData.inventory[item.itemId] = (sellerData.inventory[item.itemId] || 0) + 1;
    await savePlayerData(item.sellerId, item.sellerName, sellerData);

    // Удаляем лот
    await fetch(`${DB_MARKET_URL.replace('.json', '')}/${listingId}.json`, { method: 'DELETE' });

    showToast('Товар снят и возвращён в инвентарь', true);
    await loadMarket();
}

// Изменение цены (как было)
async function editListing(listingId, currentPrice) {
    const newPrice = prompt('Введите новую цену:', currentPrice);
    if (!newPrice || isNaN(newPrice) || Number(newPrice) <= 0) return;

    await fetch(`${DB_MARKET_URL.replace('.json', '')}/${listingId}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ price: Number(newPrice) })
    });
    showToast('Цена изменена', true);
    await loadMarket();
}

function showToast(text, isSuccess) {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        document.body.appendChild(toast);
    }
    toast.innerHTML = `<span style="margin-right:8px;">${isSuccess ? '✅' : '⚠️'}</span>${text}`;
    toast.className = isSuccess ? 'show success' : 'show';
    setTimeout(() => { toast.classList.remove('show'); }, 3000);
}

function goToInventory() {
    window.location.href = 'inventory.html?sell=1';
}