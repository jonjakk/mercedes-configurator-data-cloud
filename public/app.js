/**
 * Mercedes-Benz Configurator - Core Application Logic
 * Handles page interactions, Data Cloud events, and UI behavior
 */

// Wait for DOM to be fully loaded
window.addEventListener('DOMContentLoaded', function() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🚗 Mercedes Configurator App Initialized');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  // Get current page name from URL (decode to handle spaces in filenames)
  const pageName = decodeURIComponent(window.location.pathname);
  console.log('📄 Current page:', pageName);
  console.log('🌐 Full URL:', window.location.href);

  // ============================================
  // GLOBAL LOGIC - Runs on all pages
  // ============================================

  /**
   * Cookie Banner Management
   * Handles the cookie consent banner display and dismissal
   */
  const cookieBanner = document.getElementById('cookie-banner');
  const cookieAcceptBtn = document.getElementById('cookie-accept');
  const cookieRejectBtn = document.getElementById('cookie-reject');

  // Check if cookie consent has already been given
  const cookieConsent = localStorage.getItem('cookieConsent');

  if (cookieConsent) {
    // Hide banner if consent was already provided
    if (cookieBanner) {
      cookieBanner.style.display = 'none';
    }
  }

  // Handle Accept button
  if (cookieAcceptBtn) {
    cookieAcceptBtn.addEventListener('click', function() {
      console.log('Cookie consent accepted');
      localStorage.setItem('cookieConsent', 'accepted');

      if (cookieBanner) {
        cookieBanner.style.display = 'none';
      }

      // Send consent to Data Cloud if SDK is available
      if (typeof SalesforceInteractions !== 'undefined' && SalesforceInteractions.updateConsents) {
        try {
          SalesforceInteractions.updateConsents({
            purpose: SalesforceInteractions.ConsentPurpose.Tracking,
            provider: 'Mercedes Configurator Demo',
            status: SalesforceInteractions.ConsentStatus.OptIn
          });
          console.log('✓ Consent sent to Data Cloud');
        } catch (error) {
          console.error('Error sending consent to Data Cloud:', error);
        }
      } else {
        console.warn('Data Cloud SDK not ready for consent update');
      }
    });
  }

  // Handle Reject button
  if (cookieRejectBtn) {
    cookieRejectBtn.addEventListener('click', function() {
      console.log('Cookie consent rejected');
      localStorage.setItem('cookieConsent', 'rejected');

      if (cookieBanner) {
        cookieBanner.style.display = 'none';
      }

      // Send opt-out consent to Data Cloud if SDK is available
      if (typeof SalesforceInteractions !== 'undefined' && SalesforceInteractions.updateConsents) {
        try {
          SalesforceInteractions.updateConsents({
            purpose: SalesforceInteractions.ConsentPurpose.Tracking,
            provider: 'Mercedes Configurator Demo',
            status: SalesforceInteractions.ConsentStatus.OptOut
          });
          console.log('✓ Opt-out consent sent to Data Cloud');
        } catch (error) {
          console.error('Error sending opt-out consent to Data Cloud:', error);
        }
      }
    });
  }

  // ============================================
  // PAGE-SPECIFIC LOGIC
  // ============================================

  /**
   * INDEX PAGE - Phone Intake Form
   * Handles phone number submission and Data Cloud identification
   */
  if (pageName === '/' || pageName === '/index.html') {
    console.log('Initializing index page logic');

    const phoneForm = document.getElementById('phone-intake-form');
    const phoneInput = document.getElementById('phone');

    if (phoneForm && phoneInput) {
      phoneForm.addEventListener('submit', function(event) {
        event.preventDefault();
        console.log('Phone form submitted');

        const phoneNumber = phoneInput.value.trim();

        if (!phoneNumber) {
          alert('Please enter a valid phone number');
          return;
        }

        console.log('Identifying user with phone:', phoneNumber);

        // Send identification to Data Cloud
        // Wait for SalesforceInteractions to be available
        if (typeof SalesforceInteractions !== 'undefined') {
          try {
            // Send identity event with phone number
            SalesforceInteractions.sendEvent({
              user: {
                attributes: {
                  eventType: 'contactPointPhone',
                  phoneNumber: phoneNumber
                }
              }
            });

            console.log('Data Cloud identification sent successfully');
          } catch (error) {
            console.error('Error sending identification to Data Cloud:', error);
          }
        } else {
          console.warn('SalesforceInteractions not available');
        }

        // Redirect to main configurator page
        console.log('Redirecting to main configurator page');
        window.location.href = '/mercedes-configurator-main-page.html';
      });
    }
  }

  /**
   * MAIN CONFIGURATOR PAGE - Vehicle Selection
   * Updates car links to point to local HTML files
   */
  if (pageName.includes('mercedes-configurator-main-page.html')) {
    console.log('Initializing main configurator page logic');

    // Define whitelist of cars with their local file paths
    const carWhitelist = {
      'EQE 300': '/mercedes-configurator-EQE 300.html',
      'G 580 mit EQ Technologie': '/mercedes-configurator-G580mitEQTechnologie.html',
      'AMG EQE 53 4MATIC+ SUV': '/mercedes-configurator-AMG EQE 53 4MATIC+ SUV.html',
      'Maybach GLS 600': '/mercedes-configurator-maybachGLS600.html'
    };

    // Find all car cards
    const carCards = document.querySelectorAll('[data-test-id="model-line-item"]');
    console.log('Found', carCards.length, 'car cards');

    carCards.forEach(function(card) {
      // Find the car name within the card
      const carNameElement = card.querySelector('.car-name-class-selector');

      if (!carNameElement) {
        console.warn('Car name element not found in card');
        return;
      }

      const carName = carNameElement.textContent.trim();
      console.log('Processing car:', carName);

      // Find the link within the card
      const linkElement = card.querySelector('a');

      if (!linkElement) {
        console.warn('Link element not found in card for:', carName);
        return;
      }

      // Update the link if car is in whitelist
      if (carWhitelist[carName]) {
        linkElement.href = carWhitelist[carName];
        linkElement.setAttribute('data-car-name', carName);
        console.log('Updated link for', carName, 'to', carWhitelist[carName]);
      } else {
        console.warn('Car not in whitelist:', carName);
      }
    });
  }

  /**
   * INDIVIDUAL CAR CONFIGURATOR PAGES
   * Modifies the finish button and handles configuration completion
   */
  const configuratorPages = [
    'EQE 300',
    'G580mitEQTechnologie',
    'AMG EQE 53 4MATIC+ SUV',
    'maybachGLS600'
  ];

  const isConfiguratorPage = configuratorPages.some(function(page) {
    return pageName.includes(page);
  });

  if (isConfiguratorPage) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🎯 Initializing configurator page logic');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // Find the primary footer button (Continue Configuration)
    const primaryButton = document.querySelector('[data-test-id="configurator-footer-primary-button"]');

    // Find the secondary button (Save Configuration)
    const secondaryButton = document.querySelector('.configurator-footer .btn-secondary');

    console.log('Primary button found:', !!primaryButton);
    console.log('Secondary button found:', !!secondaryButton);

    if (primaryButton) {
      // Get the car name from data attribute
      const carName = primaryButton.getAttribute('data-car-name');
      console.log('Car name:', carName);

      // Add click listener for Continue Configuration
      primaryButton.addEventListener('click', function(event) {
        event.preventDefault(); // Prevent default action
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🔄 Continue Configuration Button Clicked');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🚗 Vehicle:', carName);

        // Send Vehicle Interest event to Data Cloud
        if (typeof SalesforceInteractions !== 'undefined') {
          try {
            const eventData = {
              interaction: {
                name: 'VehicleInterest',
                eventType: 'VehicleInterest',
                catalogObject: {
                  type: 'Vehicle',
                  id: carName.replace(/\s+/g, '-').toLowerCase(),
                  attributes: {
                    vehicleId: carName.replace(/\s+/g, '-').toLowerCase(),
                    vehicleName: carName,
                    vehicleCategory: 'Mercedes-Benz',
                    interactionName: 'VehicleInterest'
                  }
                }
              }
            };
            console.log('📤 Sending Vehicle Interest event:', eventData);
            SalesforceInteractions.sendEvent(eventData);
            console.log('✓ Vehicle Interest event sent to Data Cloud');
          } catch (error) {
            console.error('❌ Error sending Vehicle Interest event:', error);
          }
        } else {
          console.warn('⚠️  Data Cloud SDK not available');
        }

        // Show success message
        showSuccessPopup('Interest registered for ' + carName);

        // Redirect to main vehicle page after a short delay
        setTimeout(function() {
          console.log('🔀 Redirecting to main vehicle page...');
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
          window.location.href = '/mercedes-configurator-main-page.html';
        }, 1500); // 1.5 second delay to show the popup
      });
      console.log('✓ Continue Configuration button listener attached');
    } else {
      console.error('❌ Primary button not found on configurator page');
    }

    if (secondaryButton) {
      // Get the car name from primary button data attribute
      const carName = primaryButton ? primaryButton.getAttribute('data-car-name') : 'Mercedes-Benz Vehicle';
      console.log('Save Configuration button found for:', carName);

      // Add click listener for Save Configuration
      secondaryButton.addEventListener('click', function(event) {
        event.preventDefault(); // Prevent default action
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('💾 Save Configuration Button Clicked');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('🚗 Vehicle:', carName);

        // Send Vehicle Purchase Intent event to Data Cloud
        if (typeof SalesforceInteractions !== 'undefined') {
          try {
            // Determine vehicle price based on car name
            let vehiclePrice = '0';
            let vehicleType = 'Luxury Vehicle';

            if (carName.includes('EQE 300')) {
              vehiclePrice = '69990';
              vehicleType = 'Electric Saloon';
            } else if (carName.includes('G 580')) {
              vehiclePrice = '142621';
              vehicleType = 'Electric SUV';
            } else if (carName.includes('AMG EQE 53')) {
              vehiclePrice = '111502';
              vehicleType = 'Electric Performance SUV';
            } else if (carName.includes('Maybach GLS 600')) {
              vehiclePrice = '175641';
              vehicleType = 'Ultra Luxury SUV';
            }

            console.log('💰 Vehicle Price:', vehiclePrice, 'EUR');
            console.log('🏷️  Vehicle Type:', vehicleType);

            const eventData = {
              interaction: {
                name: 'VehiclePurchaseIntent',
                eventType: 'VehiclePurchaseIntent',
                catalogObject: {
                  type: 'Vehicle',
                  id: carName.replace(/\s+/g, '-').toLowerCase(),
                  attributes: {
                    vehicleId: carName.replace(/\s+/g, '-').toLowerCase(),
                    vehicleName: carName,
                    vehicleCategory: 'Mercedes-Benz',
                    vehicleType: vehicleType,
                    vehiclePrice: vehiclePrice,
                    interactionName: 'VehiclePurchaseIntent'
                  }
                }
              }
            };

            console.log('📤 Sending Vehicle Purchase Intent event:', eventData);
            SalesforceInteractions.sendEvent(eventData);
            console.log('✓ Vehicle Purchase Intent event sent to Data Cloud');
          } catch (error) {
            console.error('❌ Error sending Vehicle Purchase Intent event:', error);
          }
        } else {
          console.warn('⚠️  Data Cloud SDK not available');
        }

        // Show success message
        showSuccessPopup('Configuration saved for ' + carName);

        // Redirect to final thank you page after a short delay
        setTimeout(function() {
          const vehicleName = carName || 'Mercedes-Benz Vehicle';
          const redirectUrl = '/final-thank-you.html?vehicle=' + encodeURIComponent(vehicleName);
          console.log('🔀 Redirecting to:', redirectUrl);
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
          window.location.href = redirectUrl;
        }, 1500); // 1.5 second delay to show the popup
      });
      console.log('✓ Save Configuration button listener attached');
    } else {
      console.error('❌ Secondary button (Save Configuration) not found on configurator page');
    }
  } else {
    console.log('ℹ️  Not a configurator page, skipping button initialization');
  }

  /**
   * Show Success Popup
   * Displays a success message when configuration is finished
   */
  function showSuccessPopup(carName) {
    console.log('Showing success popup for:', carName);

    // Create popup element
    const popup = document.createElement('div');
    popup.className = 'success-popup';
    popup.innerText = 'Successfully finished a complete configuration of the ' + carName;

    // Add to body
    document.body.appendChild(popup);

    // Fade out after 2.5 seconds
    setTimeout(function() {
      popup.classList.add('fade-out');
    }, 2500);

    // Remove from DOM after animation completes
    setTimeout(function() {
      popup.remove();
    }, 3000);
  }

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================

  /**
   * Check if Data Cloud SDK is loaded
   */
  function checkDataCloudSDK() {
    if (typeof SalesforceInteractions !== 'undefined') {
      console.log('✓ Data Cloud SDK loaded successfully');
      return true;
    } else {
      console.warn('⚠ Data Cloud SDK not loaded');
      return false;
    }
  }

  // Check SDK status
  setTimeout(checkDataCloudSDK, 1000);

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('✅ App initialization complete');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});
