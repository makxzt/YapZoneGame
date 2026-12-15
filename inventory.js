// inventory.js — отвечает за отображение инвентаря

let myPlayer = getPlayerInfo();
let currentInventory = {};

const ITEMS_DB = {
    'silver_case': { name: 'Серебряный кейс', icon: 'images/case.png' }, 
    'crystal': { name: 'Серебряный кристалл', icon: 'images/crystal.png' },
    'rocket': { name: 'Космическая ракета', icon: 'images/rocket.png' },
    'crown': { name: 'Золотая корона', icon: 'images/crown.png' },
    'dragon': { name: 'Дракон', icon: 'images/dragon.png' }
};

// Фон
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
        const itemInfo = ITEMS_DB[itemId] || { name: 'Неизвестный предмет', icon: '❓' };

        const card = document.createElement('div');
        card.className = 'inv-card';
        card.innerHTML = `
            <img src="${itemInfo.icon}" class="inv-icon" onerror="this.style.display='none'">
            <div class="inv-name">${itemInfo.name}</div>
            <div class="inv-count">x${count}</div>
        `;
        
        if (itemId === 'silver_case') {
            card.onclick = () => openCase(itemId);
        }
        
        grid.appendChild(card);
    });
}