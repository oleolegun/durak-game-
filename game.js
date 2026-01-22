// Инициализация Telegram Web App
let tg = window.Telegram?.WebApp;
if (tg) {
    tg.ready();
    tg.expand();
}

// Константы
const SUITS = ['♠', '♥', '♦', '♣'];
const VALUES = ['6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUIT_COLORS = {
    '♠': 'black',
    '♣': 'black',
    '♥': 'red',
    '♦': 'red'
};

// Состояние игры
let gameState = {
    deck: [],
    player1Cards: [],
    player2Cards: [],
    attackCards: [],
    defenseCards: [],
    trumpSuit: null,
    currentPlayer: 1, // 1 или 2
    isAttacking: true,
    selectedCards: [],
    deckCount: 36
};

// Инициализация игры
function initGame() {
    createDeck();
    shuffleDeck();
    dealCards();
    updateDisplay();
    setupEventListeners();
}

// Создание колоды
function createDeck() {
    gameState.deck = [];
    for (let suit of SUITS) {
        for (let value of VALUES) {
            gameState.deck.push({ suit, value, id: `${value}${suit}` });
        }
    }
}

// Перемешивание колоды
function shuffleDeck() {
    for (let i = gameState.deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [gameState.deck[i], gameState.deck[j]] = [gameState.deck[j], gameState.deck[i]];
    }
}

// Раздача карт
function dealCards() {
    // Определяем козырь
    gameState.trumpSuit = gameState.deck[0].suit;
    
    // Раздаем по 6 карт каждому игроку
    gameState.player1Cards = gameState.deck.slice(1, 7);
    gameState.player2Cards = gameState.deck.slice(7, 13);
    gameState.deck = gameState.deck.slice(13);
    gameState.deckCount = gameState.deck.length;
    
    // Сортируем карты игроков
    sortCards(gameState.player1Cards);
    sortCards(gameState.player2Cards);
}

// Сортировка карт
function sortCards(cards) {
    cards.sort((a, b) => {
        const valueA = VALUES.indexOf(a.value);
        const valueB = VALUES.indexOf(b.value);
        if (valueA !== valueB) return valueA - valueB;
        return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
    });
}

// Обновление отображения
function updateDisplay() {
    updatePlayerCards();
    updateOpponentCards();
    updateTable();
    updateButtons();
    updateInfo();
    updateMessage();
}

// Обновление карт игрока
function updatePlayerCards() {
    const container = document.getElementById('player-cards');
    container.innerHTML = '';
    
    const isPlayerTurn = gameState.currentPlayer === 1;
    
    gameState.player1Cards.forEach((card, index) => {
        const cardEl = createCardElement(card, index, isPlayerTurn);
        container.appendChild(cardEl);
    });
}

// Обновление карт противника
function updateOpponentCards() {
    const container = document.getElementById('opponent-cards');
    container.innerHTML = '';
    
    gameState.player2Cards.forEach(() => {
        const cardEl = document.createElement('div');
        cardEl.className = 'card opponent-card';
        container.appendChild(cardEl);
    });
}

// Создание элемента карты
function createCardElement(card, index, clickable) {
    const cardEl = document.createElement('div');
    const isTrump = card.suit === gameState.trumpSuit;
    const color = SUIT_COLORS[card.suit];
    
    cardEl.className = `card ${color} ${isTrump ? 'trump' : ''}`;
    if (!clickable) cardEl.classList.add('disabled');
    cardEl.dataset.index = index;
    
    cardEl.innerHTML = `
        <div class="card-value">${card.value}</div>
        <div class="card-suit">${card.suit}</div>
    `;
    
    if (clickable) {
        cardEl.addEventListener('click', () => selectCard(index));
    }
    
    if (gameState.selectedCards.includes(index)) {
        cardEl.classList.add('selected');
    }
    
    return cardEl;
}

// Выбор карты
function selectCard(index) {
    if (gameState.currentPlayer !== 1) return;
    
    const card = gameState.player1Cards[index];
    
    if (gameState.isAttacking) {
        // Атака
        if (gameState.attackCards.length === 0) {
            // Первая карта атаки
            gameState.selectedCards = [index];
        } else if (gameState.attackCards.length < 6) {
            // Можно подкинуть карту того же достоинства
            const canAdd = gameState.attackCards.some(ac => 
                ac.value === card.value || 
                gameState.defenseCards.some(dc => dc.value === card.value)
            );
            if (canAdd) {
                if (gameState.selectedCards.includes(index)) {
                    gameState.selectedCards = gameState.selectedCards.filter(i => i !== index);
                } else {
                    gameState.selectedCards.push(index);
                }
            }
        }
    } else {
        // Защита
        if (gameState.defenseCards.length < gameState.attackCards.length) {
            const attackCard = gameState.attackCards[gameState.defenseCards.length];
            if (canBeat(attackCard, card)) {
                gameState.selectedCards = [index];
            }
        }
    }
    
    updateDisplay();
}

// Проверка, может ли карта побить другую
function canBeat(attackCard, defenseCard) {
    const attackValue = VALUES.indexOf(attackCard.value);
    const defenseValue = VALUES.indexOf(defenseCard.value);
    const attackIsTrump = attackCard.suit === gameState.trumpSuit;
    const defenseIsTrump = defenseCard.suit === gameState.trumpSuit;
    
    // Козырь бьет некозырную карту
    if (defenseIsTrump && !attackIsTrump) return true;
    if (attackIsTrump && !defenseIsTrump) return false;
    
    // Одинаковая масть - большее значение
    if (attackCard.suit === defenseCard.suit) {
        return defenseValue > attackValue;
    }
    
    // Разные масти, обе некозырные - нельзя бить
    if (!attackIsTrump && !defenseIsTrump) {
        return false;
    }
    
    return false;
}

// Обновление стола
function updateTable() {
    const attackContainer = document.getElementById('attack-cards');
    const defenseContainer = document.getElementById('defense-cards');
    
    attackContainer.innerHTML = '';
    defenseContainer.innerHTML = '';
    
    gameState.attackCards.forEach(card => {
        const cardEl = createTableCard(card);
        attackContainer.appendChild(cardEl);
    });
    
    gameState.defenseCards.forEach(card => {
        const cardEl = createTableCard(card);
        defenseContainer.appendChild(cardEl);
    });
}

// Создание карты на столе
function createTableCard(card) {
    const cardEl = document.createElement('div');
    const isTrump = card.suit === gameState.trumpSuit;
    const color = SUIT_COLORS[card.suit];
    
    cardEl.className = `card ${color} ${isTrump ? 'trump' : ''}`;
    cardEl.innerHTML = `
        <div class="card-value">${card.value}</div>
        <div class="card-suit">${card.suit}</div>
    `;
    
    return cardEl;
}

// Обновление кнопок
function updateButtons() {
    const passBtn = document.getElementById('pass-btn');
    const takeBtn = document.getElementById('take-btn');
    const beatBtn = document.getElementById('beat-btn');
    const attackBtn = document.getElementById('attack-btn');
    
    const isPlayerTurn = gameState.currentPlayer === 1;
    const hasSelected = gameState.selectedCards.length > 0;
    
    if (gameState.isAttacking) {
        passBtn.disabled = !isPlayerTurn || gameState.attackCards.length === 0;
        takeBtn.disabled = true;
        beatBtn.disabled = true;
        attackBtn.disabled = !isPlayerTurn || !hasSelected || gameState.attackCards.length === 0;
    } else {
        passBtn.disabled = true;
        takeBtn.disabled = !isPlayerTurn;
        beatBtn.disabled = !isPlayerTurn || !hasSelected || 
                          gameState.defenseCards.length >= gameState.attackCards.length;
        attackBtn.disabled = true;
    }
}

// Обновление информации
function updateInfo() {
    document.getElementById('player1-cards').textContent = `Карт: ${gameState.player1Cards.length}`;
    document.getElementById('player2-cards').textContent = `Карт: ${gameState.player2Cards.length}`;
    document.getElementById('deck-count').textContent = gameState.deckCount;
    document.getElementById('trump-display').textContent = gameState.trumpSuit;
}

// Обновление сообщений
function updateMessage() {
    const messageEl = document.getElementById('message');
    messageEl.className = 'message';
    
    if (gameState.player1Cards.length === 0) {
        messageEl.textContent = '🎉 Вы выиграли!';
        messageEl.classList.add('win');
        return;
    }
    
    if (gameState.player2Cards.length === 0) {
        messageEl.textContent = '😢 Вы проиграли!';
        messageEl.classList.add('lose');
        return;
    }
    
    if (gameState.currentPlayer === 1) {
        messageEl.textContent = gameState.isAttacking ? 'Ваш ход: Атакуйте!' : 'Ваш ход: Отбивайтесь!';
    } else {
        messageEl.textContent = gameState.isAttacking ? 'Ход противника: Атака' : 'Ход противника: Защита';
    }
}

// Обработчики событий
function setupEventListeners() {
    document.getElementById('pass-btn').addEventListener('click', handlePass);
    document.getElementById('take-btn').addEventListener('click', handleTake);
    document.getElementById('beat-btn').addEventListener('click', handleBeat);
    document.getElementById('attack-btn').addEventListener('click', handleAttack);
}

// Обработка "Бито"
function handlePass() {
    if (gameState.currentPlayer !== 1 || gameState.attackCards.length === 0) return;
    
    // Убираем карты со стола
    gameState.attackCards = [];
    gameState.defenseCards = [];
    gameState.selectedCards = [];
    
    // Добираем карты
    drawCards();
    
    // Переход хода
    gameState.currentPlayer = gameState.currentPlayer === 1 ? 2 : 1;
    gameState.isAttacking = true;
    
    updateDisplay();
    
    // Ход противника (простая логика)
    setTimeout(() => {
        if (gameState.currentPlayer === 2) {
            computerTurn();
        }
    }, 1000);
}

// Обработка "Взять"
function handleTake() {
    if (gameState.currentPlayer !== 1 || gameState.isAttacking) return;
    
    // Игрок берет все карты
    gameState.player1Cards = [...gameState.player1Cards, ...gameState.attackCards, ...gameState.defenseCards];
    sortCards(gameState.player1Cards);
    
    gameState.attackCards = [];
    gameState.defenseCards = [];
    gameState.selectedCards = [];
    
    // Добираем карты
    drawCards();
    
    // Переход хода
    gameState.currentPlayer = 2;
    gameState.isAttacking = true;
    
    updateDisplay();
    
    setTimeout(() => {
        computerTurn();
    }, 1000);
}

// Обработка "Отбить"
function handleBeat() {
    if (gameState.currentPlayer !== 1 || gameState.isAttacking || gameState.selectedCards.length === 0) return;
    
    const selectedIndex = gameState.selectedCards[0];
    const defenseCard = gameState.player1Cards[selectedIndex];
    const attackCard = gameState.attackCards[gameState.defenseCards.length];
    
    if (!canBeat(attackCard, defenseCard)) return;
    
    // Перемещаем карту на стол
    gameState.defenseCards.push(defenseCard);
    gameState.player1Cards.splice(selectedIndex, 1);
    gameState.selectedCards = [];
    
    // Если все карты отбиты
    if (gameState.defenseCards.length >= gameState.attackCards.length) {
        // Убираем карты со стола
        gameState.attackCards = [];
        gameState.defenseCards = [];
        
        // Добираем карты
        drawCards();
        
        // Переход хода
        gameState.currentPlayer = 2;
        gameState.isAttacking = true;
    }
    
    updateDisplay();
    
    if (gameState.currentPlayer === 2) {
        setTimeout(() => {
            computerTurn();
        }, 1000);
    }
}

// Обработка "Подкинуть"
function handleAttack() {
    if (gameState.currentPlayer !== 1 || !gameState.isAttacking || gameState.selectedCards.length === 0) return;
    
    // Перемещаем выбранные карты на стол
    const cardsToAttack = gameState.selectedCards
        .sort((a, b) => b - a)
        .map(index => gameState.player1Cards[index]);
    
    gameState.attackCards = [...gameState.attackCards, ...cardsToAttack];
    
    // Удаляем карты из руки
    gameState.selectedCards
        .sort((a, b) => b - a)
        .forEach(index => gameState.player1Cards.splice(index, 1));
    
    gameState.selectedCards = [];
    gameState.isAttacking = false;
    
    updateDisplay();
}

// Добор карт
function drawCards() {
    // Добираем до 6 карт
    while (gameState.player1Cards.length < 6 && gameState.deck.length > 0) {
        gameState.player1Cards.push(gameState.deck.shift());
        gameState.deckCount--;
    }
    
    while (gameState.player2Cards.length < 6 && gameState.deck.length > 0) {
        gameState.player2Cards.push(gameState.deck.shift());
        gameState.deckCount--;
    }
    
    sortCards(gameState.player1Cards);
    sortCards(gameState.player2Cards);
}

// Ход компьютера (простая логика)
function computerTurn() {
    if (gameState.player2Cards.length === 0 || gameState.player1Cards.length === 0) {
        updateDisplay();
        return;
    }
    
    if (gameState.isAttacking) {
        // Компьютер атакует
        if (gameState.attackCards.length === 0) {
            // Первая карта атаки - выбираем минимальную
            const minCard = gameState.player2Cards[0];
            gameState.attackCards.push(minCard);
            gameState.player2Cards.shift();
            gameState.isAttacking = false;
        }
    } else {
        // Компьютер защищается
        const attackCard = gameState.attackCards[gameState.defenseCards.length];
        const defenseCard = gameState.player2Cards.find(card => canBeat(attackCard, card));
        
        if (defenseCard) {
            const index = gameState.player2Cards.indexOf(defenseCard);
            gameState.defenseCards.push(defenseCard);
            gameState.player2Cards.splice(index, 1);
            
            // Если все отбито
            if (gameState.defenseCards.length >= gameState.attackCards.length) {
                gameState.attackCards = [];
                gameState.defenseCards = [];
                drawCards();
                gameState.currentPlayer = 1;
                gameState.isAttacking = true;
            }
        } else {
            // Компьютер берет карты
            gameState.player2Cards = [...gameState.player2Cards, ...gameState.attackCards, ...gameState.defenseCards];
            sortCards(gameState.player2Cards);
            gameState.attackCards = [];
            gameState.defenseCards = [];
            drawCards();
            gameState.currentPlayer = 1;
            gameState.isAttacking = true;
        }
    }
    
    updateDisplay();
}

// Запуск игры
initGame();