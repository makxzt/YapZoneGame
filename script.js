const DB_USERS_URL = "https://yapzonegame-default-rtdb.europe-west1.firebasedatabase.app/users";

function getPlayerInfo() {
    let player = { id: null, name: "Гость" };

    if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe.user) {
        const tgUser = window.Telegram.WebApp.initDataUnsafe.user;
        player.id = tgUser.id.toString();
        player.name = tgUser.username || tgUser.first_name;
    } else {
        let storedId = localStorage.getItem('player_id');
        let storedName = localStorage.getItem('player_name');
        
        if (!storedId) {
            storedId = "guest_" + Math.floor(Math.random() * 10000);
            storedName = prompt("Введи свой никнейм:", "Игрок") || "Игрок";
            localStorage.setItem('player_id', storedId);
            localStorage.setItem('player_name', storedName);
        }
        player.id = storedId;
        player.name = storedName;
    }
    return player;
}

async function loadPlayerData(playerId) {
    try {
        const res = await fetch(`${DB_USERS_URL}/${playerId}.json`);
        const data = await res.json();
        // Возвращаем все поля, если их нет - ставим базовые
        return data || { totalTime: 0, gamesPlayed: 0, totalScore: 0, games: {}, color: 'silver' };
    } catch (e) {
        console.error("Ошибка загрузки:", e);
        return { totalTime: 0, gamesPlayed: 0, totalScore: 0, games: {}, color: 'silver' };
    }
}

async function savePlayerData(playerId, name, data) {
    // Собираем ВСЁ, что есть в data (включая totalScore, games, color)
    const payload = { name: name, ...data };
    try {
        await fetch(`${DB_USERS_URL}/${playerId}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
    } catch (e) {
        console.error("Ошибка сохранения:", e);
    }
}