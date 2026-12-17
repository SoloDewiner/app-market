// Global validation manager to prevent multiple simultaneous validation requests

let hasInitialValidationRun = false;
let isValidationInProgress = false;
let validationPromise = null;

/**
 * Ensures only one initial validation happens on app startup
 * @param {Function} validationFunction - The actual validation function to call
 * @returns {Promise} - Promise that resolves with validation result
 */
export const executeInitialValidation = async (validationFunction) => {
  console.log('executeInitialValidation called. hasInitialValidationRun:', hasInitialValidationRun);
  
  // If initial validation has already run, skip it
  if (hasInitialValidationRun) {
    console.log('Initial validation already completed, skipping');
    return null;
  }
  
  // If validation is already in progress, return the existing promise
  if (isValidationInProgress && validationPromise) {
    console.log('Initial validation already in progress, returning existing promise');
    return validationPromise;
  }
  
  // Mark that we're starting initial validation
  hasInitialValidationRun = true;
  isValidationInProgress = true;
  
  try {
    console.log('Starting initial validation request');
    validationPromise = validationFunction();
    const result = await validationPromise;
    console.log('Initial validation completed');
    return result;
  } finally {
    // Reset progress flag but keep the "has run" flag
    isValidationInProgress = false;
    validationPromise = null;
  }
};

/**
 * Ensures only one validation request is in progress at a time (for manual validations)
 * @param {Function} validationFunction - The actual validation function to call
 * @returns {Promise} - Promise that resolves with validation result
 */
export const executeValidation = async (validationFunction) => {
  // If validation is already in progress, return the existing promise
  if (isValidationInProgress && validationPromise) {
    console.log('Validation already in progress, returning existing promise');
    return validationPromise;
  }
  
  // Set flag and create new promise
  isValidationInProgress = true;
  
  try {
    validationPromise = validationFunction();
    const result = await validationPromise;
    return result;
  } finally {
    // Reset flags when validation completes
    isValidationInProgress = false;
    validationPromise = null;
  }
};

/**
 * Resets the initial validation flag (for testing or logout)
 */
export const resetValidationState = () => {
  hasInitialValidationRun = false;
  isValidationInProgress = false;
  validationPromise = null;
};

/**
 * Checks if validation is currently in progress
 * @returns {boolean} - True if validation is in progress
 */
export const isValidationCurrentlyInProgress = () => {
  return isValidationInProgress;
};
