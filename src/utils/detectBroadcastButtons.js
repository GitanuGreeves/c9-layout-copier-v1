/**
 * Detects Group Broadcast buttons in a layout
 * 
 * ====== BUSINESS LOGIC: Broadcast Button Detection ======
 * 
 * Group Broadcast buttons cannot be updated via the Management API due to
 * an API limitation. This function scans a layout and returns all broadcast
 * buttons with their metadata for reporting purposes.
 * 
 * @param {Object} layout - Button layout object from API
 * @returns {Array<Object>} - Array of broadcast button objects with page info
 */
export function detectBroadcastButtons(layout) {
  // Validate input
  if (!layout || typeof layout !== 'object') {
    throw new Error('detectBroadcastButtons requires a valid layout object');
  }

  const broadcastButtons = [];

  // ====== Check favoritePage (p0) ======
  if (layout.favoritePage && layout.favoritePage.buttons) {
    for (const button of layout.favoritePage.buttons) {
      if (button.buttonType === 'Group Broadcast') {
        broadcastButtons.push({
          page: 0,
          pageLabel: 'Favorites',
          position: button.position || null,
          buttonId: button.buttonId,
          buttonLabel: button.buttonLabel,
          buttonType: button.buttonType
        });
      }
    }
  }

  // ====== Check regular pages (p1-p50) ======
  if (layout.pages && Array.isArray(layout.pages)) {
    for (const page of layout.pages) {
      if (page.buttons && Array.isArray(page.buttons)) {
        for (const button of page.buttons) {
          if (button.buttonType === 'Group Broadcast') {
            broadcastButtons.push({
              page: page.pageNumber,
              pageLabel: page.pageLabel || `Page ${page.pageNumber}`,
              position: button.position || null,
              buttonId: button.buttonId,
              buttonLabel: button.buttonLabel,
              buttonType: button.buttonType
            });
          }
        }
      }
    }
  }

  return broadcastButtons;
}

/**
 * ====== END BUSINESS LOGIC ======
 */

export default detectBroadcastButtons;
