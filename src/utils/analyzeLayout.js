/**
 * Analyzes a button layout and returns statistics
 * 
 * ====== BUSINESS LOGIC: Layout Analysis ======
 * 
 * This function analyzes a button layout object and provides:
 * - Total button count across all pages
 * - Total page count (excluding favorites page p0)
 * - Count of blank pages (pages with no buttons)
 * 
 * @param {Object} layout - Button layout object from API
 * @returns {Object} - Analysis result with totalButtons, totalPages, blankPages
 */
export function analyzeLayout(layout) {
  // Validate input
  if (!layout || typeof layout !== 'object') {
    throw new Error('analyzeLayout requires a valid layout object');
  }

  let totalButtons = 0;
  let totalPages = 0;
  let blankPages = 0;

  // ====== Count favoritePage buttons (p0) ======
  if (layout.favoritePage && layout.favoritePage.buttons) {
    totalButtons += layout.favoritePage.buttons.length;
  }

  // ====== Count regular pages and their buttons (p1-p50) ======
  if (layout.pages && Array.isArray(layout.pages)) {
    totalPages = layout.pages.length;

    for (const page of layout.pages) {
      if (page.buttons && Array.isArray(page.buttons)) {
        const buttonCount = page.buttons.length;
        totalButtons += buttonCount;

        // Count as blank if no buttons
        if (buttonCount === 0) {
          blankPages++;
        }
      } else {
        // Page exists but has no buttons array - count as blank
        blankPages++;
      }
    }
  }

  return {
    totalButtons,
    totalPages,
    blankPages
  };
}

/**
 * ====== END BUSINESS LOGIC ======
 */

export default analyzeLayout;
