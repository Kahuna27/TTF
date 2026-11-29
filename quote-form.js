/**
 * Timbertop Fencing - Shared Quote Form Handler
 * Handles AJAX form submission with Google Ads conversion tracking
 */

(function() {
  'use strict';

  /**
   * Handle form submission with AJAX and conversion tracking
   * This function is called by the existing conversion-tracking.js handleFormSubmit
   */
  function handleQuoteFormSubmit(event) {
    event.preventDefault();
    
    const form = event.target;
    
    if (form.dataset.submitting === 'true') {
      return;
    }
    
    form.dataset.submitting = 'true';
    
    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonText = submitButton ? submitButton.textContent : '';
    
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = 'Sending...';
    }
    
    // Remove any existing error messages
    const existingError = form.querySelector('.form-error-message');
    if (existingError) {
      existingError.remove();
    }
    
    const formData = new FormData(form);
    
    // Extract user data for enhanced conversions
    const userData = {
      name: formData.get('name') || '',
      phone: formData.get('phone') || '',
      email: formData.get('email') || '',
      suburb: formData.get('suburb') || ''
    };
    
    fetch(form.action, {
      method: 'POST',
      body: formData,
      headers: {
        'Accept': 'application/json'
      }
    })
    .then(function(response) {
      if (response.ok) {
        // Success - fire conversion and redirect
        // The conversion tracking is handled by conversion-tracking.js
        // which is already integrated via handleFormSubmit
        const nextUrl = '/thank-you';
        
        // Fire the conversion with enhanced data and redirect after callback
        if (typeof window.fireConversion === 'function' && typeof window.prepareEnhancedConversionData === 'function') {
          const enhancedData = window.prepareEnhancedConversionData(userData);
          const FORM_CONVERSION_LABEL = 'IpjiCNmt3r8dEJLfuYBC';
          
          window.fireConversion(FORM_CONVERSION_LABEL, enhancedData, function() {
            window.location.href = nextUrl;
          });
        } else {
          // Fallback if conversion tracking not loaded
          window.location.href = nextUrl;
        }
      } else {
        return response.json().then(function(data) {
          throw new Error(data.error || 'Form submission failed');
        }).catch(function() {
          throw new Error('Form submission failed');
        });
      }
    })
    .catch(function(error) {
      form.dataset.submitting = 'false';
      
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = originalButtonText;
      }
      
      const errorDiv = document.createElement('div');
      errorDiv.className = 'form-error-message';
      errorDiv.style.cssText = 'color: #e74c3c; background: #fee; padding: 1rem; border-radius: 8px; margin-top: 1rem; border-left: 4px solid #e74c3c;';
      errorDiv.textContent = 'Sorry, there was an error submitting your form. Please call us directly at 0402 346 481.';
      
      const submitButtonParent = submitButton ? submitButton.parentElement : form;
      if (submitButton && submitButton.nextSibling) {
        submitButtonParent.insertBefore(errorDiv, submitButton.nextSibling);
      } else {
        submitButtonParent.appendChild(errorDiv);
      }
    });
  }

  // Export for use by conversion-tracking.js
  window.handleQuoteFormSubmit = handleQuoteFormSubmit;
})();
