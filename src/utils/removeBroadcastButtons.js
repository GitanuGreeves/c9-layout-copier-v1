/**
 * Removes Group Broadcast buttons from a layout
 * 
 * ====== BUSINESS LOGIC: Broadcast Button Removal ======
 * 
 * Creates a deep copy of the layout with all Group Broadcast buttons removed.
 * Returns both the modified layout and a list of removed buttons for reporting.
 * 
 * @param {Object} layout - Button layout object from API
 * @returns {Object} - { modifiedLayout, removedButtons }
 */
export function removeBroadcastButtons(layout) {
  // Validate input
  if (!layout || typeof layout !== 'object') {
    throw new Error('removeBroadcastButtons requires a valid layout object');
  }

  // Deep copy the layout to avoid mutating the original
  const modifiedLayout = JSON.parse(JSON.stringify(layout));
  const removedButtons = [];

  // ====== Process favoritePage (p0) ======
  if (modifiedLayout.favoritePage && modifiedLayout.favoritePage.buttons) {
    const originalButtons = modifiedLayout.favoritePage.buttons;
    const filteredButtons = [];

    for (const button of originalButtons) {
      if (button.buttonType === 'Group Broadcast') {
        // Add to removed list
        removedButtons.push({
          page: 0,
          pageLabel: 'Favorites',
          position: button.position || null,
          buttonId: button.buttonId,
          buttonLabel: button.buttonLabel,
          buttonType: button.buttonType
        });
      } else {
        // Keep non-broadcast buttons
        filteredButtons.push(button);
      }
    }

    modifiedLayout.favoritePage.buttons = filteredButtons;
  }

  // ====== Process regular pages (p1-p50) ======
  if (modifiedLayout.pages && Array.isArray(modifiedLayout.pages)) {
    for (const page of modifiedLayout.pages) {
      if (page.buttons && Array.isArray(page.buttons)) {
        const originalButtons = page.buttons;
        const filteredButtons = [];

        for (const button of originalButtons) {
          if (button.buttonType === 'Group Broadcast') {
            // Add to removed list
            removedButtons.push({
              page: page.pageNumber,
              pageLabel: page.pageLabel || `Page ${page.pageNumber}`,
              position: button.position || null,
              buttonId: button.buttonId,
              buttonLabel: button.buttonLabel,
              buttonType: button.buttonType
            });
          } else {
            // Keep non-broadcast buttons
            filteredButtons.push(button);
          }
        }

        page.buttons = filteredButtons;
      }
    }
  }

  return {
    modifiedLayout,
    removedButtons
  };
}

/**
 * ====== END BUSINESS LOGIC ======
 */

export default removeBroadcastButtons;
