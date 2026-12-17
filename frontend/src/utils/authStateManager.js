// Global authentication state manager to prevent race conditions
// between multiple session checks

class AuthStateManager {
  constructor() {
    this.state = 'authenticated'; // 'authenticated', 'expired', 'unauthenticated'
    this.callbacks = [];
    this.isProcessing = false;
  }

  // Subscribe to state changes
  subscribe(callback) {
    this.callbacks.push(callback);
    return () => {
      this.callbacks = this.callbacks.filter(cb => cb !== callback);
    };
  }

  // Get current authentication state
  getState() {
    return this.state;
  }

  // Set authentication state and notify subscribers
  setState(newState) {
    if (this.state !== newState) {
      console.log(`Auth state changing from ${this.state} to ${newState}`);
      this.state = newState;
      this.notifySubscribers();
    }
  }

  // Notify all subscribers of state change
  notifySubscribers() {
    this.callbacks.forEach(callback => {
      try {
        callback(this.state);
      } catch (error) {
        console.error('Error in auth state callback:', error);
      }
    });
  }

  // Check if we're currently processing an authentication check
  isCurrentlyProcessing() {
    return this.isProcessing;
  }

  // Set processing state
  setProcessing(processing) {
    this.isProcessing = processing;
  }

  // Check if user is authenticated
  isAuthenticated() {
    return this.state === 'authenticated';
  }

  // Check if session has expired
  isSessionExpired() {
    return this.state === 'expired';
  }

  // Check if user is completely unauthenticated
  isUnauthenticated() {
    return this.state === 'unauthenticated';
  }

  // Reset to initial state
  reset() {
    this.state = 'authenticated';
    this.isProcessing = false;
  }
}

// Create a single instance to be used throughout the app
const authStateManager = new AuthStateManager();

export default authStateManager;
