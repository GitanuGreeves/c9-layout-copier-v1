# C9 Layout Copier

A Node.js tool for copying complete button layouts from one user to multiple users in Symphony Communication's Cloud9 Financial Markets Voice SaaS platform. The tool utilizes the C9 Management API.

## ⚠️ Important Prerequisites

It is assumed that:
- You are an existing client of Symphony Communications
- You have an active API subscription
- You possess a valid API Key and Secret Key
- You have correctly whitelisted your API client's egress public IP(s)
- **CRITICAL**: Target users have been granted permission to access ALL connections referenced in the source layout

## Overview

The C9 Layout Copier helps administrators replicate complete button layouts from one user to multiple other users. This is useful for onboarding new team members, standardizing layouts across teams, or disaster recovery.

**Primary Features:**
- Copy complete button layouts from one source user to multiple target users
- Support for both username and group ID input for target users
- Automatic detection and handling of Group Broadcast buttons
- Optional backup of target user layouts before copying
- Comprehensive error handling for permission issues
- Detailed success/failure reporting

**Key Safety Features:**
- Validates page structure and fills gaps to prevent renumbering
- Detects Group Broadcast buttons (which cannot be copied via API)
- Optional backup functionality for all target users
- Graceful handling of permission errors (continues with other users)
- Early credential validation
- Rate limiting support (3s delay for 20+ users)

## Prerequisites

- **Node.js**: v14.0 or higher (v18+ recommended)
- **Management API Credentials**: `API_KEY` and `SECRET_KEY` from your platform administrator
- **Network Access**: Access to `managementapi.xhoot.com:443`
- **User Permissions**: Target users MUST have permission to access ALL connections in the source layout

## Installation

1. Clone or download this repository
2. Install dependencies:

```bash
npm install
```

3. Create a `.env` file in the project root:

```bash
cp .env.example .env
```

4. Edit `.env` and add your credentials:

```
API_KEY=your_api_key_here
SECRET_KEY=your_secret_key_here
```

## Configuration

The tool requires two environment variables in the `.env` file:

| Variable | Description |
|----------|-------------|
| `API_KEY` | Your Management API key (provided by administrator) |
| `SECRET_KEY` | Your Management API secret key (used for HMAC authentication) |

**Security Note**: Never commit the `.env` file to version control. It's already included in `.gitignore`.

## Usage

Run the tool:

```bash
npm start
```

### Interactive Workflow

The tool will guide you through the following steps:

#### Step 1: Source User Input and Analysis

1. **Enter source username**: Single username to copy layout from
2. **Broadcast button handling**: If detected, choose to abort or continue without them
3. **Layout analysis**: View summary of source layout (buttons, pages, blank pages)

Example output:
```
Source Layout Summary:

| Metric        | Value |
|---------------|-------|
| Total Buttons | 145   |
| Total Pages   | 10    |
| Blank Pages   | 2     |
```

#### Step 2: Target Users Input

Choose how to specify target users:

**Option 1: Enter usernames**
```
Enter comma-separated target usernames: alice, bob, charlie
```
- Usernames must be lowercase alphanumeric starting with a letter
- Invalid usernames will be flagged with an option to retry

**Option 2: Enter group IDs**
```
Enter comma-separated group IDs: 8039, 8040
```
- Group IDs must be positive integers
- Multiple groups supported (users automatically deduplicated)
- Displays group names and member counts
- For 20+ users, 3-second delay between operations for rate limiting

#### Step 3: Backup & Copy Options

**⚠️ Critical Permission Warning Displayed**

Choose backup strategy:
- **Option 1**: Copy layout without backup (faster, but no recovery)
- **Option 2**: Backup target layouts first, then copy (recommended)

If Option 2 selected, backups are saved to `backups/{userId}_{timestamp}.json`

#### Step 4-5: Execution & Summary

The tool will:
1. Copy the source layout to each target user
2. Display real-time progress
3. Handle errors gracefully (permission issues skip user, continue with others)
4. Show comprehensive summary:
   - Success count and list
   - Failure count with specific error messages
   - Broadcast buttons removed (if any)
   - Backup location (if created)

## Example Session

```
=================================
C9 Layout Copier
=================================

====== Step 1: Source User ======

Enter source username: john_smith

Fetching user ID for: john_smith
✓ Found user: john_smith (ID: 12345)

Fetching source user's button layout...
✓ Layout fetched successfully

Source Layout Summary:

| Metric        | Value |
|---------------|-------|
| Total Buttons | 43    |
| Total Pages   | 50    |
| Blank Pages   | 44    |

✓ Source user analysis complete.

====== Step 2: Target Users ======

Choose input method:
  1. Enter usernames
  2. Enter group IDs

Enter choice (1 or 2): 1

Enter comma-separated target usernames: alice, bob

Processing 2 username(s): alice, bob

Fetching user IDs...
✓ Found 2 valid user(s)

✓ Target users identified.

====== Step 3: Backup & Copy ======

⚠️  IMPORTANT: Connection Permissions Required

Before copying layouts, ensure that ALL target users have been granted
permission to access every connection referenced in the source layout.
If a user lacks permission to a connection, the copy will FAIL for that user.

Choose an option:
  1. Copy layout to all target users (no backup)
  2. Backup target layouts first, then copy

Enter choice (1 or 2): 2

Creating backups of target user layouts...

  alice... ✓
  bob... ✓

✓ Created 2 backup(s)

Copying layout to target users...

  alice... ✓
  bob... ✓

=================================
Copy Operation Complete
=================================

✓ Successfully copied layout to 2 user(s):

  - alice
  - bob

Backups saved to: backups/ directory
(2 file(s) created)

=================================
```

## Troubleshooting

### Configuration Errors

**Error**: `Missing API credentials`

**Solution**: Ensure your `.env` file exists and contains valid `API_KEY` and `SECRET_KEY` values.

```bash
# Check if .env exists
ls -la .env

# Verify format
cat .env
```

### Authentication Errors

**Error**: `Authentication failed (401): ...`

**Solution**: 
- Verify your API credentials are correct
- Check that credentials haven't expired
- Contact your administrator to regenerate credentials if needed

### Network Errors

**Error**: `Network error: Could not connect to the API`

**Solution**:
- Check your internet connection
- Verify you can reach `managementapi.xhoot.com:443`
- Check for firewall or proxy restrictions

**Error**: `Request timeout (30s exceeded)`

**Solution**:
- The API is taking too long to respond
- This may indicate network issues or API overload
- Wait a few minutes and try again

### User Lookup Issues

**Error**: `Invalid username detected: xyz123`

**Solution**: Usernames must:
- Be lowercase
- Contain only letters and numbers
- Start with a letter

**Error**: `User not found (404)`

**Solution**:
- Verify the username is correct
- Check that the user exists in the system
- Note: usernames are case-sensitive (use lowercase)

### Permission Errors (MOST COMMON)

**Error**: `Permission denied (missing connection permissions)`

**Explanation**: This is the most common error. It means the target user does not have permission to access one or more connections (buttons) in the source layout.

**Solution**:
1. **Before running the tool**: Ensure all target users have been granted access to every connection in the source layout
2. **After the error**: 
   - Review which users failed in the summary
   - Grant the missing permissions via the C9 UI
   - Re-run the tool for the failed users only

**Important**: The tool will skip users with permission errors and continue processing other users. This allows you to fix permissions and re-run for specific users.

### Group Broadcast Button Limitation

**Warning**: `⚠️ WARNING: Group Broadcast Buttons Detected`

**Explanation**: Group Broadcast buttons cannot be copied via the Management API due to an API limitation.

**Options**:
1. **Abort**: Exit the program without copying
2. **Continue**: Copy layout WITHOUT broadcast buttons (removed buttons will be shown in final summary)

**Solution**: If broadcast buttons are critical, you must manually add them through the UI after the layout copy completes.

## Known Limitations

1. **Group Broadcast Buttons**: Cannot be copied via API - must be added manually
2. **Permission Validation**: Tool cannot pre-validate if users have correct permissions - copies are attempted and failures are reported
3. **Rate Limiting**: For 20+ users, 3-second delay between operations (API limit: 20 requests/minute)
4. **Authentication Errors**: Any 401 error will stop the entire operation (not user-specific like permission errors)

## Technical Details

### API Endpoints Used

1. **Get User IDs**: `POST /v1.1/external/apis/users`
2. **Get Group Members**: `POST /v1.1/external/apis/groups`
3. **Get Button Layout**: `POST /external/apis/users/{userId}/traderLayout` (rate limit: 20 requests/minute)
4. **Update Button Layout**: `PATCH /external/apis/users/{userId}/traderLayout`

### Authentication

All API requests use HMAC SHA512 authentication with:
- Nonce (UUID v4)
- UTC timestamp
- Request signature

### Button Layout Structure

- **favoritePage** (p0): Special page with pageNumber = max(pages) + 1
- **pages** (p1-p50): Array of page objects with buttons
- **PATCH behavior**: Full replacement - must send ALL existing structure

### Safety Mechanisms

The tool includes extensive safety checks:
- Page gap filling to prevent renumbering
- favoritePage.pageNumber recalculation
- Complete structure validation before PATCH
- Error isolation (one user's failure doesn't affect others)

## Project Structure

```
c9-layout-copier/
├── src/
│   ├── index.js                    # Main orchestration script
│   ├── modules/                    # Core API modules
│   │   ├── getUserIds.js           # Fetch user IDs from usernames
│   │   ├── getGroupUsers.js        # Fetch user IDs from group IDs
│   │   ├── getButtonLayout.js      # Fetch button layout for user
│   │   ├── updateLayout.js         # PATCH complete layout
│   │   └── backupLayout.js         # Save layout to disk
│   └── utils/                      # Utility functions
│       ├── auth.js                 # HMAC authentication
│       ├── analyzeLayout.js        # Count buttons, pages, blanks
│       ├── detectBroadcastButtons.js  # Find broadcast buttons
│       ├── removeBroadcastButtons.js  # Remove broadcasts from layout
│       ├── formatBroadcastTable.js    # ASCII table formatter
│       ├── parseUsernameInput.js   # Parse and validate usernames
│       └── parseGroupIdInput.js    # Parse and validate group IDs
├── backups/                        # Backup files (gitignored)
├── .env                            # Environment variables (gitignored)
├── .env.example                    # Environment template
├── .gitignore                      # Git ignore rules
├── package.json                    # Project dependencies
└── README.md                       # This file
```

## Development

This project uses ES6 modules (`import`/`export`). The `package.json` includes `"type": "module"`.

### Code Style
- **Naming**: camelCase for variables and functions
- **Comments**: Business logic sections clearly marked
- **Error Handling**: Comprehensive try-catch with specific error messages
- **Safety**: Multiple validation checks before API modifications

### Dependencies

- `axios` - HTTP client for API requests
- `dotenv` - Environment variable management
- `uuid` - Generate nonces for authentication
- `moment` - Timestamp generation (inherited from base project)
- `crypto-js` - HMAC SHA512 signature generation
- `readline-sync` - Interactive CLI prompts

## Safety Considerations

⚠️ **IMPORTANT**: This tool modifies user button layouts. Always:

1. **Verify permissions BEFORE running** - Ensure all target users have access to ALL connections in source layout
2. **Test on pre-production/test tenants first**
3. **Use the backup option** - Option 2 in Step 3 creates recoverable backups
4. **Review the source layout** - Understand what you're copying before executing
5. **Monitor for errors** - Check the summary after operations and address failures

The tool includes extensive safety checks, but production use should still be approached with caution.

## Support

For issues or questions:

1. Check the [Troubleshooting](#troubleshooting) section
2. Review the error message in the final summary
3. Check backup files in `backups/` directory if recovery needed
4. Contact your platform administrator for API access or permission issues

## License

This tool is provided as-is for internal use with the Management API.

## Version History

- **v1.0.0** (2025-12-07): Initial release
  - Complete layout copying from one user to multiple users
  - Support for username and group ID input methods
  - Broadcast button detection and removal
  - Optional backup functionality
  - Graceful permission error handling
  - Comprehensive success/failure reporting
