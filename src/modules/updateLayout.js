import axios from 'axios';
import { generateDigest } from '../utils/auth.js';

/**
 * Updates a user's complete button layout via PATCH request
 * 
 * ⚠️ CRITICAL SAFETY REQUIREMENT: PATCH performs FULL REPLACEMENT.
 * This function sends a complete layout to replace the user's current layout.
 * 
 * ====== BUSINESS LOGIC: Layout Update ======
 * 
 * Based on the addButton.js safety patterns:
 * - Fills page gaps to prevent page renumbering
 * - Recalculates favoritePage.pageNumber
 * - Handles permission errors (403) gracefully
 * - Returns structured result for reporting
 * 
 * @param {number|string} userId - Target user ID
 * @param {Object} newLayout - Complete layout to apply
 * @returns {Promise<Object>} - { success: boolean, error: string|null, userId }
 */
export async function updateLayout(userId, newLayout) {
  try {
    // ====== SAFETY CHECK: Validate inputs ======
    if (!userId) {
      throw new Error('updateLayout requires a userId');
    }

    if (!newLayout || typeof newLayout !== 'object') {
      throw new Error(
        'SAFETY ERROR: newLayout is required and must be a valid object.'
      );
    }

    // ====== SAFETY CHECK: Validate layout has expected structure ======
    const hasPages = Array.isArray(newLayout.pages);
    const hasFavoritePage = newLayout.favoritePage && typeof newLayout.favoritePage === 'object';
    
    if (!hasPages && !hasFavoritePage) {
      throw new Error(
        'SAFETY ERROR: newLayout appears malformed. ' +
        'Expected \"pages\" array or \"favoritePage\" object. ' +
        'Cannot safely proceed with PATCH.'
      );
    }

    // ====== BUSINESS LOGIC: Construct request body ======
    // ⚠️ CRITICAL: PATCH requires COMPLETE layout - both pages AND favoritePage
    // Sending only one will DELETE the other!
    
    const requestBody = {};
    
    // Always include pages array if it exists in new layout
    if (newLayout.pages && Array.isArray(newLayout.pages)) {
      // ====== CRITICAL: Fill gaps with empty pages to preserve page numbering ======
      // The API will renumber/collapse gaps if we don't send ALL pages sequentially
      const existingPageNumbers = newLayout.pages.map(p => p.pageNumber);
      const highestPageNumber = Math.max(...existingPageNumbers);
      
      // Create a complete pages array with empty pages filling gaps
      const completePagesArray = [];
      
      for (let i = 1; i <= highestPageNumber; i++) {
        const existingPage = newLayout.pages.find(p => p.pageNumber === i);
        
        if (existingPage) {
          // Use existing page
          completePagesArray.push(existingPage);
        } else {
          // Create empty page to fill gap
          completePagesArray.push({
            pageNumber: i,
            pageLabel: `Page ${i}`,
            buttons: []
          });
        }
      }
      
      requestBody.pages = completePagesArray;
      console.log(`[SAFETY] Sending ${completePagesArray.length} pages (filled gaps from 1 to ${highestPageNumber})`);
    }
    
    // Always include favoritePage if it exists in new layout
    if (newLayout.favoritePage) {
      // ====== CRITICAL: Recalculate favoritePage.pageNumber ======
      // favoritePage.pageNumber must be highest regular page + 1
      const highestPageNumber = requestBody.pages && requestBody.pages.length > 0
        ? Math.max(...requestBody.pages.map(p => p.pageNumber))
        : 0;
      
      requestBody.favoritePage = {
        ...newLayout.favoritePage,
        pageNumber: highestPageNumber + 1
      };
      
      console.log(`[SAFETY] favoritePage number set to ${requestBody.favoritePage.pageNumber}`);
    }
    
    // Validate we have at least something to send
    if (!requestBody.pages && !requestBody.favoritePage) {
      throw new Error('SAFETY ERROR: No pages or favoritePage to send in PATCH request');
    }

    // ====== BUSINESS LOGIC: Generate authentication ======
    const requestMethod = 'PATCH';
    const protocol = 'https';
    const requestURI = 'managementapi.xhoot.com:443';
    const pathUrl = `/external/apis/users/${userId}/traderLayout`;
    const contentType = 'application/json';

    const digest = generateDigest(
      requestMethod,
      protocol,
      requestURI,
      pathUrl,
      contentType,
      requestBody
    );

    // ====== BUSINESS LOGIC: Make PATCH request ======
    const url = `${protocol}://${requestURI}${pathUrl}`;
    
    console.log(`[PATCH] Updating layout for user ${userId}...`);
    
    await axios.patch(url, requestBody, {
      headers: {
        'Content-Type': contentType,
        'Authorization': digest.digest,
        'Date': digest.timestamp
      },
      timeout: 30000 // 30 second timeout
    });

    console.log(`[SUCCESS] Layout updated for user ${userId}`);

    return {
      success: true,
      error: null,
      userId
    };

  } catch (error) {
    // ====== ERROR HANDLING ======
    let errorMessage;
    
    if (error.response) {
      // API returned an error
      const status = error.response.status;
      const apiMessage = error.response.data?.message || error.response.statusText;
      
      if (status === 403) {
        // Permission error - user lacks access to connections in layout
        errorMessage = 'Permission denied (missing connection permissions)';
      } else if (status === 401) {
        // Authentication error - fail fast
        throw new Error(
          `Authentication failed (401): ${apiMessage}\\n` +
          'Please check your API_KEY and SECRET_KEY in the .env file'
        );
      } else {
        errorMessage = apiMessage || `API error (${status})`;
      }
    } else if (error.request) {
      // Network error or timeout
      if (error.code === 'ECONNABORTED') {
        errorMessage = 'Request timeout (30s exceeded)';
      } else {
        errorMessage = 'Network error';
      }
    } else {
      // Other error (validation, etc)
      errorMessage = error.message || 'Unknown error';
    }
    
    console.error(`[ERROR] Failed to update layout for user ${userId}: ${errorMessage}`);

    return {
      success: false,
      error: errorMessage,
      userId
    };
  }
}

/**
 * ====== END BUSINESS LOGIC ======
 */

export default updateLayout;
