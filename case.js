const CASE_DROPS = [
    { amount: 25,  img: 'drop1.png' },
    { amount: 50,  img: 'drop2.png' },
    { amount: 100, img: 'drop3.png' },
    { amount: 250, img: 'drop4.png' },
    { amount: 500, img: 'drop5.png' }
];

const ITEM_WIDTH = 90;
const GAP = 12;

async function openCase(itemId) {
    const modal = document.getElementById('case-open-modal');
    const roll = document.getElementById('case-roll');
    const title = document.getElementById('case-modal-title');
    const closeBtn = document.getElementById('case-close-btn');

    modal.classList.add('open');
    closeBtn.style.display = 'none';
    title.innerText = 'Открываем...';

    roll.style.transition = 'none';
    roll.style.transform = 'translateX(0)';
    roll.innerHTML = '';

    const prize = CASE_DROPS[Math.floor(Math.random() * CASE_DROPS.length)];

    const totalItems = 60;
    const winIndex = 52;

    for (let i = 0; i < totalItems; i++) {
        const div = document.createElement('div');
        div.className = 'roll-item';
        div.dataset.index = i;
        
        if (i === winIndex) {
            div.innerHTML = `<img src="${prize.img}">`;
            div.dataset.win = 'true';
        } else {
            const rand = CASE_DROPS[Math.floor(Math.random() * CASE_DROPS.length)];
            div.innerHTML = `<img src="${rand.img}">`;
        }
        roll.appendChild(div);
    }

    setTimeout(() => {
        roll.style.transition = 'transform 5s cubic-bezier(0.1, 0.75, 0.1, 1)';

        const containerWidth = roll.parentElement.clientWidth;
        const centerOffset = (containerWidth / 2) - (ITEM_WIDTH / 2);
        const winPos = winIndex * (ITEM_WIDTH + GAP);
        const scrollDistance = winPos - centerOffset;

        roll.style.transform = `translateX(-${scrollDistance}px)`;

        setTimeout(async () => {
            const winEl = roll.querySelector('[data-win="true"]');
            if (winEl) winEl.classList.add('roll-item-win');

            title.innerText = `Выпало: ${prize.amount} серебра!`;
            closeBtn.style.display = 'block';

            if (currentInventory[itemId] > 0) currentInventory[itemId] -= 1;

            const data = await loadPlayerData(myPlayer.id);
            data.silver = (Number(data.silver) || 0) + prize.amount;
            data.inventory = currentInventory;

            await savePlayerData(myPlayer.id, myPlayer.name, data);
            if (typeof renderInventory === 'function') renderInventory();
        }, 5200);
    }, 100);
}

function closeCaseModal() {
    document.getElementById('case-open-modal').classList.remove('open');
}