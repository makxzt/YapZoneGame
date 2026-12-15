let myPlayer = getPlayerInfo();
let myStats = { totalTime: 0, gamesPlayed: 0, totalScore: 0, silver: 0, games: {}, usedPromos: {}, inventory: {} };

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

// --- ФОРМАТИРОВАНИЕ И АНИМАЦИЯ ---
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function animateValue(element, start, end, duration = 800) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(easeOut * (end - start) + start);
        element.innerText = formatNumber(current);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            element.innerText = formatNumber(end);
        }
    };
    window.requestAnimationFrame(step);
}

// Загрузка данных
document.addEventListener('DOMContentLoaded', async () => {
    const data = await loadPlayerData(myPlayer.id);
    if (data) {
        myStats = { ...myStats, ...data };
    }
    if (!myStats.usedPromos) myStats.usedPromos = {};
    if (!myStats.inventory) myStats.inventory = {};
    
    updateBalanceUI(true); 
});

function updateBalanceUI(instant = false) {
    const scoreEl = document.getElementById('score-display');
    const silverEl = document.getElementById('silver-display');
    
    let currentScore = Number(scoreEl.innerText.replace(/\./g, '')) || 0;
    let currentSilver = Number(silverEl.innerText.replace(/\./g, '')) || 0;
    
    let targetScore = Number(myStats.totalScore) || 0;
    let targetSilver = Number(myStats.silver) || 0;

    if (instant) {
        scoreEl.innerText = formatNumber(targetScore);
        silverEl.innerText = formatNumber(targetSilver);
    } else {
        animateValue(scoreEl, currentScore, targetScore);
        animateValue(silverEl, currentSilver, targetSilver);
    }
}

// --- ОБМЕН ВАЛЮТ ---
let currentExchangeMode = 'toSilver';

function openExchangeModal(mode) {
    currentExchangeMode = mode;
    const title = document.getElementById('exchange-modal-title');
    const input = document.getElementById('exchange-input');
    
    if (mode === 'toSilver') {
        title.innerText = 'Купить Серебро';
        input.placeholder = 'Сколько купить?';
    } else {
        title.innerText = 'Продать Серебро';
        input.placeholder = 'Сколько продать?';
    }
    
    input.value = '1';
    document.getElementById('exchange-modal').classList.add('open');
}

function closeExchangeModal() {
    document.getElementById('exchange-modal').classList.remove('open');
}

async function confirmExchange() {
    const amount = parseInt(document.getElementById('exchange-input').value);
    if (isNaN(amount) || amount <= 0) {
        showToast('Введи корректное количество!', false);
        return;
    }

    if (currentExchangeMode === 'toSilver') {
        const cost = amount * 1000;
        let currentScore = Number(myStats.totalScore) || 0;
        
        if (currentScore < cost) {
            showToast(`Недостаточно очков! Нужно ${formatNumber(cost)}`, false);
            return;
        }
        
        myStats.totalScore = currentScore - cost;
        myStats.silver = (Number(myStats.silver) || 0) + amount;
        showToast(`Куплено ${formatNumber(amount)} серебра!`, true);
    } else {
        let currentSilver = Number(myStats.silver) || 0;
        if (currentSilver < amount) {
            showToast(`Недостаточно серебра! У тебя только ${formatNumber(currentSilver)}`, false);
            return;
        }
        
        myStats.silver = currentSilver - amount;
        myStats.totalScore = (Number(myStats.totalScore) || 0) + (amount * 1000);
        showToast(`Продано ${formatNumber(amount)} серебра за ${formatNumber(amount * 1000)} очков!`, true);
    }
    
    await savePlayerData(myPlayer.id, myPlayer.name, myStats);
    updateBalanceUI();
    closeExchangeModal();
}

// --- ПРОМОКОД ---
function openPromoModal() {
    document.getElementById('promo-modal').classList.add('open');
    document.getElementById('promo-input').focus();
}

function closePromoModal() {
    document.getElementById('promo-modal').classList.remove('open');
    document.getElementById('promo-input').value = '';
}

async function checkPromo() {
    const input = document.getElementById('promo-input').value.trim().toUpperCase();
    
    if (input === 'YAPZONE') {
        if (myStats.usedPromos[input]) {
            closePromoModal();
            showToast('Ты уже использовал этот промокод!', false);
            return;
        }

        myStats.usedPromos[input] = true;
        myStats.totalScore = Number(myStats.totalScore || 0) + 10000;
        
        await savePlayerData(myPlayer.id, myPlayer.name, myStats);
        
        updateBalanceUI();
        closePromoModal();
        showToast('+10.000 Очков успешно начислено!', true);
    } 
    else if (input === 'SILVER5M') {
        if (myStats.usedPromos[input]) {
            closePromoModal();
            showToast('Ты уже использовал этот промокод!', false);
            return;
        }

        myStats.usedPromos[input] = true;
        myStats.silver = Number(myStats.silver || 0) + 5000000;
        
        await savePlayerData(myPlayer.id, myPlayer.name, myStats);
        
        updateBalanceUI();
        closePromoModal();
        showToast('+5.000.000 Серебра успешно начислено!', true);
    }
    else {
        closePromoModal();
        showToast('НЕВЕРНЫЙ ПРОМОКОД', false);
    }
}

// --- КЕЙСЫ (ТОЛЬКО ПОКУПКА) ---
function openCaseBuyModal() {
    document.getElementById('case-buy-modal').classList.add('open');
}

function closeCaseBuyModal() {
    document.getElementById('case-buy-modal').classList.remove('open');
}

async function buyCase() {
    let currentSilver = Number(myStats.silver) || 0;
    
    if (currentSilver < 100) {
        showToast('Недостаточно серебра! Нужно 100', false);
        return;
    }

    // Списываем 100
    myStats.silver = currentSilver - 100;
    
    // Добавляем кейс в инвентарь
    myStats.inventory['silver_case'] = (myStats.inventory['silver_case'] || 0) + 1;
    
    await savePlayerData(myPlayer.id, myPlayer.name, myStats);
    updateBalanceUI();
    
    closeCaseBuyModal();
    showToast('Кейс добавлен в инвентарь!', true);
}

// --- ТОСТЫ ---
function showToast(text, isSuccess) {
    const toast = document.getElementById('toast');
    toast.innerText = text;
    toast.className = isSuccess ? 'show success' : 'show';
    setTimeout(() => { toast.classList.remove('show'); }, 3000);
}