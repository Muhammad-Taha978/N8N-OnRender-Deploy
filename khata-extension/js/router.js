// ============================================================
// ROUTER.JS — Simple Screen Router
// ============================================================

const Router = {
  currentScreen: 'dashboard',
  currentTab: 'dashboard',
  history: [],
  params: {},

  /**
   * Navigate to a screen
   * @param {string} screen - screen name
   * @param {object} params - optional params (e.g., { contactId: '...' })
   */
  navigate(screen, params = {}) {
    this.history.push({ screen: this.currentScreen, params: this.params });
    this.currentScreen = screen;
    this.params = params;
    App.renderScreen(screen, params);
  },

  /**
   * Go back to previous screen
   */
  back() {
    if (this.history.length > 0) {
      const prev = this.history.pop();
      this.currentScreen = prev.screen;
      this.params = prev.params;
      App.renderScreen(prev.screen, prev.params);
    } else {
      this.navigate(this.currentTab);
    }
  },

  /**
   * Switch tab (resets history)
   */
  switchTab(tab) {
    this.currentTab = tab;
    this.history = [];
    this.currentScreen = tab;
    this.params = {};
    App.renderScreen(tab, {});
    App.updateNavBar(tab);
  },

  canGoBack() {
    return this.history.length > 0;
  }
};
