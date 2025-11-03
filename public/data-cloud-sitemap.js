/**
 * Mercedes-Benz Configurator - Data Cloud Sitemap Configuration
 * Unified event tracking using single behavioral event stream: MercedesConfiguratorBehavioralEvents
 */

console.log('Loading Data Cloud Sitemap Configuration');

// Wait for SDK to be available with timeout
(function waitForSDK() {
  let retryCount = 0;
  const maxRetries = 50; // 5 seconds total (50 * 100ms)

  function checkSDK() {
    retryCount++;

    // Check if SDK is loaded
    if (typeof SalesforceInteractions === 'undefined') {
      if (retryCount < maxRetries) {
        setTimeout(checkSDK, 100);
        return;
      } else {
        console.error('SalesforceInteractions SDK failed to load after 5 seconds');
        return;
      }
    }

    console.log('✓ SalesforceInteractions SDK detected');

    // Initialize the SDK with consent promise
    SalesforceInteractions.init({
      cookieDomain: window.location.hostname,
      consents: new Promise(function(resolve) {
        // Check if consent was already provided
        const cookieConsent = localStorage.getItem('cookieConsent');

        if (cookieConsent === 'accepted') {
          console.log('Using stored cookie consent: accepted');
          resolve([{
            provider: 'Mercedes Configurator Demo',
            purpose: SalesforceInteractions.ConsentPurpose.Tracking,
            status: SalesforceInteractions.ConsentStatus.OptIn
          }]);
        } else if (cookieConsent === 'rejected') {
          console.log('Using stored cookie consent: rejected');
          resolve([{
            provider: 'Mercedes Configurator Demo',
            purpose: SalesforceInteractions.ConsentPurpose.Tracking,
            status: SalesforceInteractions.ConsentStatus.OptOut
          }]);
        } else {
          // No consent yet, wait for user action
          console.log('No stored consent, waiting for user action');
          resolve([]);
        }
      })
    }).then(function() {
      console.log('✓ Data Cloud SDK initialized successfully');

      // Enable debug logging for development
      SalesforceInteractions.setLoggingLevel('debug');
      console.log('✓ Debug logging enabled');

      // Send anonymous identity event when new anonymous ID is set
      const { OnSetAnonymousId } = SalesforceInteractions.CustomEvents;
      document.addEventListener(OnSetAnonymousId, function() {
        console.log('New anonymous ID detected, sending identity event');
        SalesforceInteractions.sendEvent({
          user: {
            attributes: {
              eventType: 'identity',
              isAnonymous: 1,
              firstName: '',
              lastName: ''
            }
          }
        });
        console.log('✓ Anonymous identity event sent');
      });

      // ============================================
      // SITEMAP CONFIGURATION
      // ============================================

      const {
        listener,
        resolvers,
        sendEvent,
        ConsentStatus,
        ConsentPurpose
      } = SalesforceInteractions;

      // ============================================
      // GLOBAL CONFIGURATION
      // ============================================
      const global = {
        locale: 'en_US',

        onActionEvent: function(actionEvent) {
          // Attach phone number from localStorage to all behavioral events
          if (actionEvent.interaction) {
            const phoneNumber = localStorage.getItem('userPhone');
            if (phoneNumber) {
              actionEvent.interaction.phoneNumber = phoneNumber;
              console.log('✓ Attached phone number to event:', phoneNumber);
            }
          }

          // Log detailed event information
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log('📤 Sending Event to Data Cloud');
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

          if (actionEvent.interaction) {
            console.log('🎯 Interaction:', actionEvent.interaction.name);
            console.log('📦 Event Type:', actionEvent.interaction.eventType);
            if (actionEvent.interaction.phoneNumber) {
              console.log('📞 Phone:', actionEvent.interaction.phoneNumber);
            }
            if (actionEvent.interaction.vehicleName) {
              console.log('🚗 Vehicle:', actionEvent.interaction.vehicleName);
            }
          }

          if (actionEvent.source) {
            console.log('📍 Source:', {
              url: actionEvent.source.url,
              pageType: actionEvent.source.pageType
            });
          }

          if (actionEvent.user) {
            console.log('👤 User:', actionEvent.user);
          }

          console.log('📋 Full Event:', actionEvent);
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

          return actionEvent;
        },

        // Global listeners that apply to all pages
        listeners: [
          // Cookie consent accept button
          listener('click', '[data-test-id="cookie-accept-button"]', function() {
            console.log('Cookie consent accepted - sending consent event');

            // Update consent status in Data Cloud
            SalesforceInteractions.updateConsents({
              purpose: ConsentPurpose.Tracking,
              provider: 'Mercedes Configurator Demo',
              status: ConsentStatus.OptIn
            });

            console.log('✓ Consent opt-in event sent to Data Cloud');
          }),

          // Cookie consent reject button
          listener('click', '#cookie-reject', function() {
            console.log('Cookie consent rejected - sending opt-out event');

            // Update consent status in Data Cloud
            SalesforceInteractions.updateConsents({
              purpose: ConsentPurpose.Tracking,
              provider: 'Mercedes Configurator Demo',
              status: ConsentStatus.OptOut
            });

            console.log('✓ Consent opt-out event sent to Data Cloud');
          })
        ]
      };

      // ============================================
      // PAGE TYPE CONFIGURATIONS
      // ============================================

      /**
       * Home Page / Intake Form
       */
      const homePage = {
        name: 'homepage',
        isMatch: function() {
          const path = window.location.pathname;
          return path === '/' || path === '/index.html';
        },
        interaction: {
          name: 'ViewHomePage',
          eventType: 'MercedesConfiguratorBehavioralEvents'
        }
      };

      /**
       * Main Vehicle Selection Page
       */
      const vehicleListingPage = {
        name: 'vehicle_listing',
        isMatch: function() {
          return window.location.pathname.includes('mercedes-configurator-main-page.html');
        },

        // Track page view
        interaction: {
          name: 'ViewVehicleListing',
          eventType: 'MercedesConfiguratorBehavioralEvents'
        },

        // Track clicks on car cards
        listeners: [
          listener('click', '[data-test-id="model-line-item"] a', function(event) {
            const link = event.target.closest('a');
            if (!link) return;

            const carName = link.getAttribute('data-car-name');
            if (!carName) {
              console.warn('Car name not found on link');
              return;
            }

            console.log('Car detail view clicked:', carName);

            // Send unified behavioral event
            sendEvent({
              interaction: {
                name: 'ViewVehicleDetail',
                eventType: 'MercedesConfiguratorBehavioralEvents',
                vehicleId: carName.replace(/\s+/g, '-').toLowerCase(),
                vehicleName: carName,
                vehicleCategory: 'Mercedes-Benz',
                vehicleType: 'Luxury Vehicle'
              }
            });

            console.log('✓ View Vehicle Detail event sent for:', carName);
          })
        ]
      };

      /**
       * EQE 300 Configurator Page
       */
      const eqe300Page = {
        name: 'configurator_eqe_300',
        isMatch: function() {
          return window.location.pathname.includes('EQE 300');
        },

        // Track page view
        interaction: {
          name: 'ViewVehicleConfigurator',
          eventType: 'MercedesConfiguratorBehavioralEvents',
          vehicleId: 'eqe-300',
          vehicleName: 'EQE 300',
          vehicleCategory: 'Mercedes-Benz',
          vehicleType: 'Electric Saloon',
          vehiclePrice: '69990',
          currency: 'EUR'
        },

        // Track finish configuration button
        listeners: [
          listener('click', '[data-test-id="configurator-footer-primary-button"]', function(event) {
            const button = event.target.closest('button');
            const carName = button ? button.getAttribute('data-car-name') : 'EQE 300';

            console.log('Finish Configuration clicked for:', carName);

            // Send unified behavioral event
            sendEvent({
              interaction: {
                name: 'FinishConfiguration',
                eventType: 'MercedesConfiguratorBehavioralEvents',
                vehicleId: 'eqe-300',
                vehicleName: carName,
                vehicleCategory: 'Mercedes-Benz',
                vehicleType: 'Electric Saloon',
                vehiclePrice: '69990',
                currency: 'EUR',
                configurationComplete: true
              }
            });

            console.log('✓ Finish Configuration event sent for:', carName);
          })
        ]
      };

      /**
       * G 580 Configurator Page
       */
      const g580Page = {
        name: 'configurator_g580',
        isMatch: function() {
          return window.location.pathname.includes('G580mitEQTechnologie');
        },

        interaction: {
          name: 'ViewVehicleConfigurator',
          eventType: 'MercedesConfiguratorBehavioralEvents',
          vehicleId: 'g-580-eq',
          vehicleName: 'G 580 mit EQ Technologie',
          vehicleCategory: 'Mercedes-Benz',
          vehicleType: 'Electric SUV',
          vehiclePrice: '142621',
          currency: 'EUR'
        },

        listeners: [
          listener('click', '[data-test-id="configurator-footer-primary-button"]', function(event) {
            const button = event.target.closest('button');
            const carName = button ? button.getAttribute('data-car-name') : 'G 580 mit EQ Technologie';

            console.log('Finish Configuration clicked for:', carName);

            sendEvent({
              interaction: {
                name: 'FinishConfiguration',
                eventType: 'MercedesConfiguratorBehavioralEvents',
                vehicleId: 'g-580-eq',
                vehicleName: carName,
                vehicleCategory: 'Mercedes-Benz',
                vehicleType: 'Electric SUV',
                vehiclePrice: '142621',
                currency: 'EUR',
                configurationComplete: true
              }
            });

            console.log('✓ Finish Configuration event sent for:', carName);
          })
        ]
      };

      /**
       * AMG EQE 53 Configurator Page
       */
      const amgEqe53Page = {
        name: 'configurator_amg_eqe_53',
        isMatch: function() {
          return window.location.pathname.includes('AMG EQE 53 4MATIC+ SUV');
        },

        interaction: {
          name: 'ViewVehicleConfigurator',
          eventType: 'MercedesConfiguratorBehavioralEvents',
          vehicleId: 'amg-eqe-53',
          vehicleName: 'AMG EQE 53 4MATIC+ SUV',
          vehicleCategory: 'Mercedes-AMG',
          vehicleType: 'Electric Performance SUV',
          vehiclePrice: '111502',
          currency: 'EUR'
        },

        listeners: [
          listener('click', '[data-test-id="configurator-footer-primary-button"]', function(event) {
            const button = event.target.closest('button');
            const carName = button ? button.getAttribute('data-car-name') : 'AMG EQE 53 4MATIC+ SUV';

            console.log('Finish Configuration clicked for:', carName);

            sendEvent({
              interaction: {
                name: 'FinishConfiguration',
                eventType: 'MercedesConfiguratorBehavioralEvents',
                vehicleId: 'amg-eqe-53',
                vehicleName: carName,
                vehicleCategory: 'Mercedes-AMG',
                vehicleType: 'Electric Performance SUV',
                vehiclePrice: '111502',
                currency: 'EUR',
                configurationComplete: true
              }
            });

            console.log('✓ Finish Configuration event sent for:', carName);
          })
        ]
      };

      /**
       * Maybach GLS 600 Configurator Page
       */
      const maybachGls600Page = {
        name: 'configurator_maybach_gls_600',
        isMatch: function() {
          return window.location.pathname.includes('maybachGLS600');
        },

        interaction: {
          name: 'ViewVehicleConfigurator',
          eventType: 'MercedesConfiguratorBehavioralEvents',
          vehicleId: 'maybach-gls-600',
          vehicleName: 'Maybach GLS 600',
          vehicleCategory: 'Mercedes-Maybach',
          vehicleType: 'Ultra Luxury SUV',
          vehiclePrice: '175641',
          currency: 'EUR'
        },

        listeners: [
          listener('click', '[data-test-id="configurator-footer-primary-button"]', function(event) {
            const button = event.target.closest('button');
            const carName = button ? button.getAttribute('data-car-name') : 'Maybach GLS 600';

            console.log('Finish Configuration clicked for:', carName);

            sendEvent({
              interaction: {
                name: 'FinishConfiguration',
                eventType: 'MercedesConfiguratorBehavioralEvents',
                vehicleId: 'maybach-gls-600',
                vehicleName: carName,
                vehicleCategory: 'Mercedes-Maybach',
                vehicleType: 'Ultra Luxury SUV',
                vehiclePrice: '175641',
                currency: 'EUR',
                configurationComplete: true
              }
            });

            console.log('✓ Finish Configuration event sent for:', carName);
          })
        ]
      };

      /**
       * Configuration Complete Page
       */
      const completionPage = {
        name: 'configuration_complete',
        isMatch: function() {
          return window.location.pathname.includes('configuration-complete.html');
        },

        // Track page view as conversion/completion
        interaction: {
          name: 'ConfigurationJourneyComplete',
          eventType: 'MercedesConfiguratorBehavioralEvents'
        }
      };

      /**
       * Thank You Page (after Save Configuration)
       */
      const thankYouPage = {
        name: 'thank_you',
        isMatch: function() {
          return window.location.pathname.includes('thank-you.html');
        },

        // Track page view as purchase completion
        interaction: {
          name: 'ThankYouPageView',
          eventType: 'MercedesConfiguratorBehavioralEvents'
        }
      };

      /**
       * Default Page Configuration
       */
      const pageTypeDefault = {
        name: 'default'
      };

      // ============================================
      // INITIALIZE SITEMAP
      // ============================================

      const sitemapConfig = {
        global: global,
        pageTypeDefault: pageTypeDefault,
        pageTypes: [
          homePage,
          vehicleListingPage,
          eqe300Page,
          g580Page,
          amgEqe53Page,
          maybachGls600Page,
          completionPage,
          thankYouPage
        ]
      };

      // Initialize the sitemap
      const sitemapInitialized = SalesforceInteractions.initSitemap(sitemapConfig);

      if (sitemapInitialized) {
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('✓ Data Cloud Sitemap initialized successfully');
        console.log('✓ All event tracking is now active');
        console.log('📊 Configured Page Types:', sitemapConfig.pageTypes.map(p => p.name).join(', '));
        console.log('🎯 Unified Event Stream: MercedesConfiguratorBehavioralEvents');
        console.log('📞 Phone numbers will be attached to all behavioral events');
        console.log('🔍 Debug logging level: DEBUG');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
      } else {
        console.error('✗ Failed to initialize Data Cloud Sitemap');
      }

    }).catch(function(error) {
      console.error('Error initializing Data Cloud SDK:', error);
    });

  } // End of checkSDK function

  // Start checking for SDK
  checkSDK();
})();
