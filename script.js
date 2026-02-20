class SkinSystem {
    constructor() {
        this.skins = [
            {
                id: 'classic',
                name: 'Classic Orange',
                price: 0,
                class: 'orange-classic',
                owned: true,
                equipped: true
            },
            {
                id: 'lime',
                name: 'Lime',
                price: 200,
                class: 'orange-lime',
                owned: false,
                equipped: false
            },
            {
                id: 'blood',
                name: 'Blood Orange',
                price: 300,
                class: 'orange-blood',
                owned: false,
                equipped: false
            },
        ];
        
        this.loadSkinData();
    }

    loadSkinData() {
        const saved = localStorage.getItem('orangeGameSkins');
        if (saved) {
            const savedSkins = JSON.parse(saved);
            this.skins.forEach(skin => {
                const savedSkin = savedSkins.find(s => s.id === skin.id);
                if (savedSkin) {
                    skin.owned = savedSkin.owned;
                    skin.equipped = savedSkin.equipped;
                }
            });
        }
    }

    saveSkinData() {
        localStorage.setItem('orangeGameSkins', JSON.stringify(this.skins));
    }

    getAvailablePoints() {
        const stats = JSON.parse(localStorage.getItem('orangeGameStats') || '{}');
        return stats.totalPoints || 0;
    }

    purchaseSkin(skinId, points) {
        const skin = this.skins.find(s => s.id === skinId);
        if (!skin || skin.owned || points < skin.price) {
            return false;
        }

        // Deduct points
        const stats = JSON.parse(localStorage.getItem('orangeGameStats') || '{}');
        stats.totalPoints = Math.max(0, stats.totalPoints - skin.price);
        localStorage.setItem('orangeGameStats', JSON.stringify(stats));

        // Mark as owned
        skin.owned = true;
        this.saveSkinData();
        
        return true;
    }

    equipSkin(skinId) {
        // Unequip all skins
        this.skins.forEach(skin => {
            skin.equipped = false;
        });

        // Equip selected skin
        const skin = this.skins.find(s => s.id === skinId);
        if (skin && skin.owned) {
            skin.equipped = true;
            this.saveSkinData();
            return true;
        }
        
        return false;
    }

    getEquippedSkin() {
        return this.skins.find(skin => skin.equipped) || this.skins[0];
    }

    getSkinStatus(skin, availablePoints) {
        if (skin.equipped) return 'equipped';
        if (skin.owned) return 'owned';
        if (availablePoints >= skin.price) return 'affordable';
        return 'locked';
    }
}

class GameStats {
    constructor() {
        this.stats = this.loadStats();
        this.startTime = Date.now();
        this.currentSessionTime = 0;
    }

    loadStats() {
        const defaultStats = {
            totalClicks: 0,
            gamesCompleted: 0,
            totalPlayTime: 0,
            bestCombo: 1,
            totalPoints: 0,
            currentStreak: 0,
            lastPlayed: null
        };
        
        const saved = localStorage.getItem('orangeGameStats');
        return saved ? { ...defaultStats, ...JSON.parse(saved) } : defaultStats;
    }

    saveStats() {
        localStorage.setItem('orangeGameStats', JSON.stringify(this.stats));
    }

    updatePlayTime() {
        const now = Date.now();
        this.currentSessionTime = Math.floor((now - this.startTime) / 1000);
        this.stats.totalPlayTime += 1;
        this.saveStats();
    }

    addClick() {
        this.stats.totalClicks++;
        this.saveStats();
    }

    completeGame(points) {
        this.stats.gamesCompleted++;
        this.stats.totalPoints += points;
        this.stats.currentStreak++;
        this.saveStats();
    }

    updateBestCombo(combo) {
        if (combo > this.stats.bestCombo) {
            this.stats.bestCombo = combo;
            this.saveStats();
        }
    }

    getAveragePoints() {
        return this.stats.gamesCompleted > 0 ? 
            Math.floor(this.stats.totalPoints / this.stats.gamesCompleted) : 0;
    }

    resetStats() {
        this.stats = {
            totalClicks: 0,
            gamesCompleted: 0,
            totalPlayTime: 0,
            bestCombo: 1,
            totalPoints: 0,
            currentStreak: 0,
            lastPlayed: null
        };
        this.saveStats();
    }

    formatTime(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    }
}

class OrangeGame {
    constructor() {
        this.juiceLevel = 0;
        this.maxJuiceLevel = 10000;
        this.juicePerClick = 1;
        this.currentPoints = 0;
        this.combo = 1;
        this.comboTimer = null;
        this.lastClickTime = 0;
        this.stats = new GameStats();
        
        this.initElements();
        this.initEventListeners();
        this.updateDisplay();
        this.startPlayTimeTracker();
    }

    initElements() {
        this.orange = document.getElementById('orange');
        this.juiceContainer = document.getElementById('juiceContainer');
        this.juiceLevelDisplay = document.getElementById('juiceLevel');
        this.currentPointsDisplay = document.getElementById('currentPoints');
        this.comboDisplay = document.getElementById('combo');
        this.totalPointsDisplay = document.getElementById('totalPoints');
        
        this.availablePointsDisplay = document.getElementById('availablePoints');
        this.skinsGrid = document.getElementById('skinsGrid');
        this.skinSystem = new SkinSystem();
        
        // Stats elements
        this.totalClicksDisplay = document.getElementById('totalClicks');
        this.gamesCompletedDisplay = document.getElementById('gamesCompleted');
        this.totalPlayTimeDisplay = document.getElementById('totalPlayTime');
        this.bestComboDisplay = document.getElementById('bestCombo');
        this.avgPointsDisplay = document.getElementById('avgPoints');
        this.currentStreakDisplay = document.getElementById('currentStreak');
    }

    initEventListeners() {
        this.orange.addEventListener('click', (e) => this.handleOrangeClick(e));
        
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });
        
        // Reset stats button
        document.getElementById('resetStats').addEventListener('click', () => {
            if (confirm('Are you sure you want to reset all statistics?')) {
                this.stats.resetStats();
                this.updateStatsDisplay();
                this.updateDisplay();
            }
        });
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === tabName);
        });
        
        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === `${tabName}-tab`);
        });
        
        // Update stats display when switching to stats tab
        if (tabName === 'stats') {
            this.updateStatsDisplay();
        } else if (tabName === 'skins') {
            this.updateSkinsDisplay();
        }
    }

    handleOrangeClick(e) {
        if (this.juiceLevel >= this.maxJuiceLevel) {
            return;
        }
        
        const now = Date.now();
        const timeSinceLastClick = now - this.lastClickTime;
        
        // Update combo (clicks within 1 second maintain combo)
        if (timeSinceLastClick < 1000) {
            this.combo = Math.min(this.combo + 0.5, 10);
        } else {
            this.combo = 1;
        }
        
        this.lastClickTime = now;
        this.stats.addClick();
        
        // Calculate points with combo multiplier
        const basePoints = 10;
        const points = Math.floor(basePoints * this.combo);
        this.currentPoints += points;
        
        // Update juice level
        this.juiceLevel = Math.min(this.juiceLevel + this.juicePerClick, this.maxJuiceLevel);
        
        // Update displays
        this.updateDisplay();
        this.createJuiceDrop(e);
        this.createPointPopup(e, points);
        
        // Update best combo
        this.stats.updateBestCombo(Math.floor(this.combo));
        
        // Reset combo timer
        clearTimeout(this.comboTimer);
        this.comboTimer = setTimeout(() => {
            this.combo = 1;
            this.updateDisplay();
        }, 1500);
        
        // Check for game completion
        if (this.juiceLevel >= this.maxJuiceLevel) {
            this.completeGame();
        }
    }

    updateDisplay() {
        this.juiceContainer.style.height = (this.juiceLevel / this.maxJuiceLevel * 100) + '%';
        this.juiceLevelDisplay.textContent = ((this.juiceLevel / this.maxJuiceLevel * 100).toFixed(2) + '%');
        this.currentPointsDisplay.textContent = this.currentPoints;
        this.comboDisplay.textContent = Math.floor(this.combo);
        this.totalPointsDisplay.textContent = this.stats.stats.totalPoints + this.currentPoints;
        
        // Apply equipped skin
        this.applyEquippedSkin();
        
        // Float orange as juice rises
        if (this.juiceLevel > this.maxJuiceLevel * 0.5) {
            this.orange.style.transform = `translateY(-${((this.juiceLevel / this.maxJuiceLevel * 100) - 50) * 0.8}px)`;
        }
    }

    updateStatsDisplay() {
        this.totalClicksDisplay.textContent = this.stats.stats.totalClicks;
        this.gamesCompletedDisplay.textContent = this.stats.stats.gamesCompleted;
        this.totalPlayTimeDisplay.textContent = this.stats.formatTime(this.stats.stats.totalPlayTime);
        this.bestComboDisplay.textContent = `x${this.stats.stats.bestCombo}`;
        this.avgPointsDisplay.textContent = this.stats.getAveragePoints();
        this.currentStreakDisplay.textContent = this.stats.stats.currentStreak;
    }

    createJuiceDrop(e) {
        const drop = document.createElement('div');
        drop.className = 'juice-drop';
        
        const rect = this.orange.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height;
        
        drop.style.left = x + 'px';
        drop.style.top = y + 'px';
        
        document.body.appendChild(drop);
        
        setTimeout(() => {
            drop.remove();
        }, 1000);
    }

    createPointPopup(e, points) {
        const popup = document.createElement('div');
        popup.className = 'point-popup';
        popup.textContent = `+${points}`;
        
        const rect = this.orange.getBoundingClientRect();
        popup.style.left = (rect.left + rect.width / 2) + 'px';
        popup.style.top = (rect.top) + 'px';
        
        document.body.appendChild(popup);
        
        setTimeout(() => {
            popup.remove();
        }, 1000);
    }

    completeGame() {
        this.stats.completeGame(this.currentPoints);
        
        // Celebration
        this.orange.innerHTML = '<div class="orange-text">Full! 🎉</div>';
        this.orange.style.background = 'radial-gradient(circle at 30% 30%, #4caf50, #2e7d32)';
        
        // Create confetti
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                this.createConfetti();
            }, i * 100);
        }
        
        // Reset game after delay
        setTimeout(() => {
            this.resetGame();
        }, 3000);
    }

    createConfetti() {
        const confetti = document.createElement('div');
        confetti.style.position = 'absolute';
        confetti.style.width = '10px';
        confetti.style.height = '10px';
        confetti.style.background = `hsl(${Math.random() * 360}, 100%, 50%)`;
        confetti.style.left = Math.random() * window.innerWidth + 'px';
        confetti.style.top = '-10px';
        confetti.style.borderRadius = '50%';
        confetti.style.zIndex = '100';
        confetti.style.animation = 'fall 2s ease-in forwards';
        
        document.body.appendChild(confetti);
        
        setTimeout(() => {
            confetti.remove();
        }, 2000);
    }

    resetGame() {
        this.juiceLevel = 0;
        this.currentPoints = 0;
        this.combo = 1;
        this.orange.innerHTML = '<div class="orange-text">Click Me!</div>';
        this.orange.style.transform = 'translateY(0)';
        this.applyEquippedSkin();
        this.updateDisplay();
    }

    applyEquippedSkin() {
        const equippedSkin = this.skinSystem.getEquippedSkin();
        
        // Remove all skin classes
        this.skinSystem.skins.forEach(skin => {
            this.orange.classList.remove(skin.class);
        });
        
        // Add equipped skin class
        this.orange.classList.add(equippedSkin.class);
    }

    updateSkinsDisplay() {
        const availablePoints = this.stats.stats.totalPoints + this.currentPoints;
        this.availablePointsDisplay.textContent = availablePoints;
        
        this.skinsGrid.innerHTML = '';
        
        this.skinSystem.skins.forEach(skin => {
            const status = this.skinSystem.getSkinStatus(skin, availablePoints);
            const skinCard = this.createSkinCard(skin, status, availablePoints);
            this.skinsGrid.appendChild(skinCard);
        });
    }

    createSkinCard(skin, status, availablePoints) {
        const card = document.createElement('div');
        card.className = `skin-card ${status}`;
        
        card.innerHTML = `
            <div class="skin-preview ${skin.class}"></div>
            <div class="skin-name">${skin.name}</div>
            <div class="skin-price">${skin.price === 0 ? 'FREE' : skin.price + ' pts'}</div>
            <div class="skin-status ${status}">${this.getStatusText(status)}</div>
            <button class="skin-btn ${this.getButtonClass(status)}" data-skin-id="${skin.id}">
                ${this.getButtonText(status)}
            </button>
        `;
        
        // Add event listener to button
        const button = card.querySelector('.skin-btn');
        if (status === 'affordable') {
            button.addEventListener('click', () => this.purchaseSkin(skin.id));
        } else if (status === 'owned') {
            button.addEventListener('click', () => this.equipSkin(skin.id));
        }
        
        return card;
    }

    getStatusText(status) {
        switch (status) {
            case 'equipped': return 'Equipped';
            case 'owned': return 'Owned';
            case 'affordable': return 'Available';
            case 'locked': return 'Locked';
            default: return 'Unknown';
        }
    }

    getButtonClass(status) {
        switch (status) {
            case 'equipped': return 'equipped';
            case 'owned': return 'equip';
            case 'affordable': return 'buy';
            case 'locked': return 'locked';
            default: return 'locked';
        }
    }

    getButtonText(status) {
        switch (status) {
            case 'equipped': return 'Equipped';
            case 'owned': return 'Equip';
            case 'affordable': return 'Buy';
            case 'locked': return 'Locked';
            default: return 'Locked';
        }
    }

    purchaseSkin(skinId) {
        const availablePoints = this.stats.stats.totalPoints + this.currentPoints;
        
        if (this.skinSystem.purchaseSkin(skinId, availablePoints)) {
            // Update local stats to reflect the purchase
            this.stats.loadStats(); // Reload stats after purchase
            
            // Show purchase success animation
            this.showPurchaseAnimation();
            
            // Update displays
            this.updateDisplay();
            this.updateSkinsDisplay();
        }
    }

    equipSkin(skinId) {
        if (this.skinSystem.equipSkin(skinId)) {
            // Apply skin immediately
            this.applyEquippedSkin();
            
            // Update skins display
            this.updateSkinsDisplay();
        }
    }

    showPurchaseAnimation() {
        // Create a simple purchase success effect
        const popup = document.createElement('div');
        popup.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: linear-gradient(135deg, #4caf50, #45a049);
            color: white;
            padding: 20px 40px;
            border-radius: 25px;
            font-size: 1.5em;
            font-weight: bold;
            z-index: 10000;
            animation: purchasePop 0.5s ease;
        `;
        popup.textContent = '🎉 Purchase Successful!';
        
        document.body.appendChild(popup);
        
        setTimeout(() => {
            popup.remove();
        }, 2000);
    }

    startPlayTimeTracker() {
        setInterval(() => {
            this.stats.updatePlayTime();
        }, 1000);
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    const game = new OrangeGame();
});
