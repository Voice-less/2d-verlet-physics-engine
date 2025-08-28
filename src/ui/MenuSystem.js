class MenuSystem {
    constructor() {
        this.advancedMenu = document.getElementById('advancedMenu');
        this.closeMenu = document.getElementById('closeMenu');
        this.menuPinBtn = document.getElementById('menuPinBtn');
        this.isMenuPinned = false;
        
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        // Setup menu pin button
        this.menuPinBtn.addEventListener('click', () => {
            this.toggleMenuPin();
        });
        
        this.closeMenu.addEventListener('click', () => {
            if (!this.isMenuPinned) {
                this.advancedMenu.classList.remove('active');
            }
        });
        
        // Close menu when clicking outside (respect pinning)
        document.addEventListener('click', (e) => {
            if (!this.isMenuPinned && !this.advancedMenu.contains(e.target) && e.target !== document.getElementById('advancedBtn')) {
                this.advancedMenu.classList.remove('active');
            }
        });
    }
    
    toggleAdvancedMenu() {
        this.advancedMenu.classList.toggle('active');
    }
    
    toggleMenuPin() {
        this.isMenuPinned = !this.isMenuPinned;
        
        if (this.isMenuPinned) {
            this.menuPinBtn.textContent = '📌';
            this.menuPinBtn.style.background = '#e74c3c';
            this.menuPinBtn.title = 'Unpin Menu';
        } else {
            this.menuPinBtn.textContent = '📌';
            this.menuPinBtn.style.background = '#333';
            this.menuPinBtn.title = 'Pin Menu';
        }
    }
}