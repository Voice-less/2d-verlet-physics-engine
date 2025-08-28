class TimeSystem {
    constructor(defaultTimeScale = 1.0) {
        this.timeScale = defaultTimeScale;
        this.minTimeScale = 0.1;
        this.maxTimeScale = 5.0;
        this.isPaused = false;
    }
    
    setTimeScale(scale) {
        this.timeScale = Math.max(this.minTimeScale, Math.min(this.maxTimeScale, scale));
        return this.timeScale;
    }
    
    adjustTimeScale(delta) {
        return this.setTimeScale(this.timeScale + delta);
    }
    
    pause() {
        this.isPaused = true;
    }
    
    resume() {
        this.isPaused = false;
    }
    
    togglePause() {
        this.isPaused = !this.isPaused;
        return this.isPaused;
    }
    
    getTimeScale() {
        return this.isPaused ? 0 : this.timeScale;
    }
}