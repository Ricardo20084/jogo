const elements = [
    { color: '#e74c3c', icon: '🔥', name: 'Fogo' },
    { color: '#2ecc71', icon: '💚', name: 'Cura' },
    { color: '#3498db', icon: '❄️', name: 'Gelo' },
    { color: '#f1c40f', icon: '⚡', name: 'Raio' }
];
const values = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

let deck = [];
let discardPileArray = [];
let playerHand = [];
let botHand = [];
let topCard = null;

const MAX_HP = 50;
let playerHP = MAX_HP;
let botHP = MAX_HP;
let isPlayerTurn = true;
let botFrozen = false;
let playerFrozen = false;
let isGameOver = false;

const playerArea = document.getElementById('player-area');
const botArea = document.getElementById('bot-hand');
const discardPile = document.getElementById('discard-pile');
const statusMsg = document.getElementById('status-msg');
const gameOverModal = document.getElementById('game-over-modal');
const winnerMsg = document.getElementById('winner-msg');
const btn38 = document.getElementById('btn-38'); // Pegamos o botão da 38 aqui

function initDeck() {
    deck = [];
    discardPileArray = [];
    for (let element of elements) {
        for (let value of values) {
            deck.push({ ...element, value });
            deck.push({ ...element, value });
        }
    }
    deck.sort(() => Math.random() - 0.5);
}

function checkDeckEmpty() {
    if (deck.length === 0) {
        deck = discardPileArray;
        deck.sort(() => Math.random() - 0.5);
        discardPileArray = [];
        statusMsg.innerText = "🔄 O Baralho foi reembaralhado!";
    }
}

function dealCards() {
    playerHand = [];
    botHand = [];
    for (let i = 0; i < 7; i++) {
        playerHand.push(deck.pop());
        botHand.push(deck.pop());
    }
    topCard = deck.pop();
    updateUI();
}

function updateUI() {
    document.getElementById('player-hp-text').innerText = `${playerHP} / ${MAX_HP} HP`;
    document.getElementById('player-hp-bar').style.width = `${(Math.max(0, playerHP) / MAX_HP) * 100}%`;
    document.getElementById('bot-hp-text').innerText = `${botHP} / ${MAX_HP} HP`;
    document.getElementById('bot-hp-bar').style.width = `${(Math.max(0, botHP) / MAX_HP) * 100}%`;

    discardPile.style.backgroundColor = topCard.color;
    discardPile.innerHTML = `<div class="card-icon">${topCard.icon}</div><span style="color: ${topCard.color}">${topCard.value}</span>`;

    botArea.innerHTML = '';
    for (let i = 0; i < botHand.length; i++) {
        let div = document.createElement('div');
        div.className = 'bot-card';
        botArea.appendChild(div);
    }

    playerArea.innerHTML = '';
    playerHand.forEach((card, index) => {
        let div = document.createElement('div');
        div.className = 'card';
        div.style.backgroundColor = card.color;
        div.innerHTML = `<div class="card-icon">${card.icon}</div><span style="color: ${card.color}">${card.value}</span>`;
        
        div.onclick = () => playCard(index);

        if (isPlayerTurn && isValidPlay(card) && !isGameOver) {
            div.style.transform = 'translateY(-10px)';
            div.style.boxShadow = '0 10px 20px rgba(0,0,0,0.8)';
        }
        playerArea.appendChild(div);
    });

    if (!isPlayerTurn || isGameOver) playerArea.classList.add('disabled');
    else playerArea.classList.remove('disabled');
}

function isValidPlay(card) {
    return card.color === topCard.color || card.value === topCard.value;
}

function applyCardEffect(card, isPlayerAttack) {
    let baseDamage = parseInt(card.value);
    let msg = "";
    let targetAvatar = document.getElementById(isPlayerAttack ? 'bot-avatar' : 'player-avatar');
    let casterAvatar = document.getElementById(isPlayerAttack ? 'player-avatar' : 'bot-avatar');

    if (card.color === '#e74c3c') { 
        let dmg = baseDamage * 2;
        if (isPlayerAttack) botHP -= dmg; else playerHP -= dmg;
        msg = `🔥 Dano Duplo! Causou ${dmg} de dano!`;
        triggerAnimation(targetAvatar, 'take-damage');
    } 
    else if (card.color === '#2ecc71') { 
        if (isPlayerAttack) playerHP = Math.min(MAX_HP, playerHP + baseDamage);
        else botHP = Math.min(MAX_HP, botHP + baseDamage);
        msg = `💚 Curou ${baseDamage} pontos de vida!`;
        triggerAnimation(casterAvatar, 'take-heal');
    }
    else if (card.color === '#3498db') { 
        if (isPlayerAttack) { botHP -= baseDamage; botFrozen = true; } 
        else { playerHP -= baseDamage; playerFrozen = true; }
        msg = `❄️ Congelou! Causou ${baseDamage} de dano!`;
        triggerAnimation(targetAvatar, 'take-damage');
    }
    else if (card.color === '#f1c40f') { 
        if (isPlayerAttack) { botHP -= baseDamage; if(botHand.length > 0) botHand.splice(Math.floor(Math.random() * botHand.length), 1); } 
        else { playerHP -= baseDamage; if(playerHand.length > 0) playerHand.splice(Math.floor(Math.random() * playerHand.length), 1); }
        msg = `⚡ Raio! Causou dano e destruiu uma carta!`;
        triggerAnimation(targetAvatar, 'take-damage');
    }

    if(playerHP < 0) playerHP = 0;
    if(botHP < 0) botHP = 0;
    statusMsg.innerText = msg;
}

function triggerAnimation(element, animationClass) {
    element.classList.add(animationClass);
    setTimeout(() => { element.classList.remove(animationClass); }, 500);
}

function playCard(index) {
    if (!isPlayerTurn || isGameOver) return;
    let card = playerHand[index];
    if (isValidPlay(card)) {
        playerHand.splice(index, 1);
        discardPileArray.push(topCard);
        topCard = card;
        
        applyCardEffect(card, true);
        
        if (!checkWin()) {
            isPlayerTurn = false;
            updateUI();
            
            if (botFrozen) {
                setTimeout(() => {
                    botFrozen = false;
                    isPlayerTurn = true;
                    statusMsg.innerText = "❄️ O Bot está congelado! Sua vez de novo!";
                    updateUI();
                }, 1500);
            } else {
                setTimeout(botTurn, 1500);
            }
        }
    }
}

function drawCardPlayer() {
    if (!isPlayerTurn || isGameOver) return;
    checkDeckEmpty();
    playerHand.push(deck.pop());
    isPlayerTurn = false;
    statusMsg.innerText = "Você não atacou. Vez do Bot...";
    updateUI();
    setTimeout(botTurn, 1500);
}

function botTurn() {
    if (isGameOver) return;
    let played = false;
    for (let i = 0; i < botHand.length; i++) {
        if (isValidPlay(botHand[i])) {
            let card = botHand[i];
            botHand.splice(i, 1);
            discardPileArray.push(topCard);
            topCard = card;
            played = true;
            applyCardEffect(card, false);
            break;
        }
    }
    if (!played) {
        checkDeckEmpty();
        botHand.push(deck.pop());
        statusMsg.innerText = "O Bot não tem ataques e comprou uma carta.";
    }

    if (!checkWin()) {
        if (playerFrozen) {
            setTimeout(() => {
                playerFrozen = false;
                statusMsg.innerText = "❄️ Você está congelado! O Bot ataca de novo!";
                updateUI();
                setTimeout(botTurn, 1500);
            }, 1500);
        } else {
            setTimeout(() => {
                isPlayerTurn = true;
                if(!statusMsg.innerText.includes("Raio")) statusMsg.innerText = "Sua vez! Escolha seu ataque.";
                updateUI();
            }, 1500);
        }
    }
    updateUI();
}

function checkWin() {
    if (botHP <= 0) {
        isGameOver = true;
        updateUI();
        winnerMsg.innerText = "🏆 VITÓRIA! O Bot foi derrotado!";
        winnerMsg.style.color = "#2ecc71";
        btn38.classList.add('hidden'); // Esconde o botão se você ganhar
        gameOverModal.classList.remove('hidden');
        return true;
    } else if (playerHP <= 0) {
        isGameOver = true;
        updateUI();
        winnerMsg.innerText = "💀 DERROTA! Seu HP chegou a zero.";
        winnerMsg.style.color = "#e74c3c";
        btn38.classList.remove('hidden'); // MOSTRA O BOTÃO DA 38 SE VOCÊ PERDER!
        gameOverModal.classList.remove('hidden');
        return true;
    }
    return false;
}

// A FUNÇÃO DA .38!
function shoot38() {
    const botAvatar = document.getElementById('bot-avatar');
    
    // Animação de tiro e clarão na tela
    document.body.classList.add('screen-flash');
    triggerAnimation(botAvatar, 'take-damage');
    
    setTimeout(() => {
        document.body.classList.remove('screen-flash');
    }, 100); // O flash some rápido

    // Muda a mensagem do jogo
    winnerMsg.innerText = "💥 BANG! Magia não resolveu, mas a .38 sim! Você atirou no Bot de raiva!";
    winnerMsg.style.color = "#f1c40f"; // Amarelo fogo

    // Esconde o botão para não dar vários tiros
    btn38.classList.add('hidden');
}

function restartGame() {
    isGameOver = false;
    playerHP = MAX_HP;
    botHP = MAX_HP;
    botFrozen = false;
    playerFrozen = false;
    gameOverModal.classList.add('hidden');
    initDeck();
    dealCards();
    isPlayerTurn = true;
    statusMsg.innerText = "A Batalha Começou! Sua vez.";
    updateUI();
}

initDeck();
dealCards();