let myPlayer = getPlayerInfo();
let currentInventory = {};
let sellMode = false;

const ITEMS_DB = {
    'silver_case': { name: 'Серебряный кейс', icon: 'case.png', category: 'case', rarity: 'common' }, 
    'crystal': { name: 'Серебряный кристалл', icon: 'crystal.png', category: 'gift', rarity: 'rare' },
    'rocket': { name: 'Космическая ракета', icon: 'rocket.png', category: 'gift', rarity: 'epic' },
    'crown': { name: 'Золотая корона', icon: 'crown.png', category: 'gift', rarity: 'legendary' },
    'dragon': { name: 'Дракон', icon: 'dragon.png', category: 'gift', rarity: 'mythic' }
};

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
for (let i = 0; i < 50; i++) particles.push(new Particle());
function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animateParticles);
}
animateParticles();

document.addEventListener('DOMContentLoaded', async () => {
    const urlParams = new URLSearchParams(window.location.search);
    sellMode = urlParams.get('sell') === '1';

    if (sellMode) {
        document.getElementById('inv-title').innerText = 'ВЫБЕРИ ПРЕДМЕТ';
        document.getElementById('inv-subtitle').innerText = 'НАЖМИ НА ПРЕДМЕТ, ЧТОБЫ ВЫСТАВИТЬ';
    }

    const data = await loadPlayerData(myPlayer.id);
    currentInventory = data.inventory || {};
    renderInventory();
});

function renderInventory() {
    const grid = document.getElementById('inventory-grid');
    grid.innerHTML = '';
    
    const ownedItems = Object.keys(currentInventory).filter(key => currentInventory[key] > 0);

    if (ownedItems.length === 0) {
        grid.innerHTML = `<div class="empty-inventory"><div class="empty-icon">📦</div>У вас пока нет предметов. Купите их в магазине!</div>`;
        return;
    }

    ownedItems.forEach(itemId => {
        const count = currentInventory[itemId];
        const itemInfo = ITEMS_DB[itemId] || { name: 'Неизвестный предмет', icon: '❓', category: 'gift', rarity: 'common' };

        const card = document.createElement('div');
        card.className = 'inv-card';
        card.innerHTML = `
            <img src="${itemInfo.icon}" class="inv-icon" onerror="this.style.display='none'">
            <div class="inv-name">${itemInfo.name}</div>
            <div class="inv-count">x${count}</div>
        `;

        if (sellMode) {
            card.onclick = (e) => {
                e.stopPropagation();
                openSellItemModal(itemId, itemInfo.name, itemInfo.category, itemInfo.rarity);
            };
        } else {
            if (itemId === 'silver_case') {
                card.onclick = (e) => {
                    e.stopPropagation();
                    openCase(itemId);
                };
            } else {
                card.innerHTML += `<button class="sell-item-btn" onclick="event.stopPropagation(); openSellItemModal('${itemId}', '${itemInfo.name}', '${itemInfo.category}', '${itemInfo.rarity}')">Продать</button>`;
            }
        }
        
        grid.appendChild(card);
    });
}

function openSellItemModal(itemId, itemName, category, rarity) {
    document.getElementById('sell-item-id').value = itemId;
    document.getElementById('sell-item-name').innerText = itemName;
    document.getElementById('sell-item-category').value = category || 'gift';
    document.getElementById('sell-item-rarity').value = rarity || 'common';
    document.getElementById('sell-item-price').value = '';
    document.getElementById('sell-item-modal').classList.add('open');
}

function closeSellItemModal() {
    document.getElementById('sell-item-modal').classList.remove('open');
}

async function confirmSellItem() {
    const itemId = document.getElementById('sell-item-id').value;
    const itemName = document.getElementById('sell-item-name').innerText;
    const category = document.getElementById('sell-item-category').value;
    const rarity = document.getElementById('sell-item-rarity').value;
    const price = parseInt(document.getElementById('sell-item-price').value);

    if (isNaN(price) || price <= 0) {
        showToast('Введи корректную цену', false);
        return;
    }

    if ((currentInventory[itemId] || 0) <= 0) {
        showToast('У тебя нет этого предмета', false);
        return;
    }

    const DB_MARKET_URL = "https://yapzonegame-default-rtdb.europe-west1.firebasedatabase.app/market.json";
    
    try {
        await fetch(DB_MARKET_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sellerId: myPlayer.id,
                sellerName: myPlayer.name,
                itemId: itemId,
                name: itemName,
                rarity: rarity,
                price: price,
                category: category,
                createdAt: Date.now()
            })
        });

        currentInventory[itemId] -= 1;
        const data = await loadPlayerData(myPlayer.id);
        data.inventory = currentInventory;
        await savePlayerData(myPlayer.id, myPlayer.name, data);

        closeSellItemModal();
        renderInventory();
        showToast('Товар выставлен на маркет!', true);
    } catch(e) {
        showToast('Ошибка сохранения', false);
    }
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