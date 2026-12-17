import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { executeInitialValidation } from '../utils/validationManager';
import authStateManager from '../utils/authStateManager';

const AuthInitializer = ({ children }) => {
  const { validateCurrentToken, isAuthenticated } = useAuth();

  useEffect(() => {
    const performInitialValidation = async () => {
      // Check auth state before validation
      const currentState = authStateManager.getState();
      if (currentState === 'expired' || currentState === 'unauthenticated') {
        console.log('User already expired or unauthenticated, skipping initial validation');
        return;
      }
      
      // Only validate if user appears to be authenticated
      if (isAuthenticated()) {
        console.log('AuthInitializer: Performing initial validation');
        await validateCurrentToken(false); // Don't show notifications for initial validation
      }
    };

    // Use the validation manager to ensure this only runs once
    executeInitialValidation(performInitialValidation);
  }, [validateCurrentToken, isAuthenticated]);

  return children;
};

export default AuthInitializer;
