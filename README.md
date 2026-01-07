# Trading212 Portfolio Dashboard for Google Sheets

A Google Sheets dashboard that connects to your Trading212 accounts via API to display your portfolio net worth, performance metrics, and dividend summary.

## Features

- **Combined Net Worth** - Total value across all accounts
- **Individual Account Breakdown** - Separate cards for Invest and ISA accounts
- **Portfolio Metrics** - Position counts, profitable/losing split
- **Top/Bottom Performers** - Best and worst performing holdings
- **Dividend Summary** - Total dividends, recent payments, averages
- **Auto-refresh** - Update with one click

## Prerequisites

- A Google account
- Trading212 account(s) with API access enabled
- API keys for each account you want to track (Invest and/or ISA)

## Setup Instructions

### Step 1: Create a New Google Sheet

1. Go to [Google Sheets](https://sheets.google.com)
2. Click **Blank** to create a new spreadsheet
3. Name it something like "Trading212 Dashboard"

### Step 2: Open Apps Script Editor

1. In your new spreadsheet, click **Extensions** → **Apps Script**
2. This opens the Apps Script editor in a new tab
3. Delete any existing code in the editor (usually `function myFunction() { }`)

### Step 3: Add the Dashboard Code

1. Copy the entire contents of `Code.gs`
2. Paste it into the Apps Script editor (replacing everything)
3. Click the **Save** icon (💾) or press `Ctrl+S`
4. Name the project "Trading212 Dashboard" when prompted

### Step 4: Get Your Trading212 API Keys

You need **separate API keys** for each account type (Invest and ISA).

#### For your Invest account:
1. Open the Trading212 app
2. Make sure you're viewing your **Invest** account (not ISA)
3. Go to **Settings** → **API (Beta)**
4. Tap **Generate API Key**
5. Copy both the **API Key** and **API Secret** somewhere safe

#### For your ISA account:
1. Switch to your **ISA** account in the app
2. Go to **Settings** → **API (Beta)**
3. Tap **Generate API Key**
4. Copy both the **API Key** and **API Secret**

> ⚠️ **Important**: Keep your API keys secret! Anyone with these keys can view your account data.

### Step 5: Run Initial Setup

1. Go back to your Google Sheet
2. Refresh the page (F5) to load the new menu
3. You should see a new menu called **📈 Trading212**
4. Click **📈 Trading212** → **⚙️ Setup Config**
5. Google will ask you to authorise the script:
   - Click **Continue**
   - Choose your Google account
   - Click **Advanced** → **Go to Trading212 Dashboard (unsafe)**
   - Click **Allow**
6. Run **⚙️ Setup Config** again after authorising

### Step 6: Enter Your API Credentials

1. A new sheet called **Config** will be created
2. Enter your credentials:

| Account | Setting    | Value                  |
|---------|------------|------------------------|
| INVEST  | API Key    | *your invest API key*  |
| INVEST  | API Secret | *your invest secret*   |
| INVEST  | Enabled    | TRUE                   |
|         |            |                        |
| ISA     | API Key    | *your ISA API key*     |
| ISA     | API Secret | *your ISA secret*      |
| ISA     | Enabled    | TRUE                   |

- Set **Enabled** to `FALSE` for any account you don't want to include
- If you only have one account type, just leave the other credentials blank and set Enabled to FALSE

### Step 7: Test the Connection

1. Click **📈 Trading212** → **🔌 Test Connection**
2. You should see a success message for each enabled account:
   ```
   ✅ INVEST: Connected (ID: xxxxxxxx)
   ✅ ISA: Connected (ID: xxxxxxxx)
   ```
3. If you see errors, double-check your API keys are correct

### Step 8: Update Dashboard

1. Click **📈 Trading212** → **🔄 Update Dashboard**
2. Wait a few seconds while data is fetched
3. The **Dashboard** sheet will be created with your portfolio data

## Usage

### Refreshing Data

Click **📈 Trading212** → **🔄 Update Dashboard** to refresh all data.

### Dashboard Layout

The dashboard shows:

| Section | Description |
|---------|-------------|
| **Net Worth Banner** | Total portfolio value with P/L indicator |
| **Combined Totals** | Aggregated metrics across all accounts |
| **Account Cards** | Individual breakdown for Invest and ISA |
| **Portfolio Metrics** | Position counts and profitability |
| **Dividend Summary** | Dividend totals and recent activity |
| **Top 5 Performers** | Best performing positions by P/L |
| **Bottom 5 Performers** | Worst performing positions |
| **Recent Dividends** | Last 10 dividend payments |

### Net Worth Calculation

```
Net Worth = Invested Amount + Profit/Loss + Free Cash + PIE Cash
```

- **Invested**: Amount currently invested in positions
- **P/L**: Unrealised profit/loss on positions
- **Free Cash**: Uninvested cash available
- **PIE Cash**: Cash sitting in PIEs waiting to be invested

## Troubleshooting

### "No enabled accounts with credentials found"
- Check the Config sheet has API keys entered
- Make sure Enabled is set to `TRUE` (not true or True)

### "Invalid credentials" error
- Re-check your API Key and Secret are correct
- Make sure there are no extra spaces
- Try generating new API keys in Trading212

### "Access denied" error
- Your API key may not have the required permissions
- Generate a new key with all permissions enabled

### Menu not appearing
- Refresh the page (F5)
- Close and reopen the spreadsheet
- Check the Apps Script is saved

### Dashboard shows £0 values
- Run Test Connection to verify API access
- Check the Trading212 app to confirm you have positions

## API Rate Limits

Trading212 has API rate limits. The dashboard is optimised to minimise calls:
- 3 API calls per account per refresh
- Built-in delays between requests

If you see rate limit errors, wait a minute and try again.

## Security Notes

- API keys are stored in your Google Sheet's Config tab
- Only you (and anyone you share the sheet with) can see them
- The script only **reads** data - it cannot place trades or withdraw funds
- Consider protecting the Config sheet: **Right-click tab** → **Protect sheet**

## Limitations

- **Read-only**: Cannot place trades or modify your account
- **Unrealised P/L**: Shows current position gains, not realised/taxable gains
- **No historical tracking**: Refreshes current snapshot only
- **UK stocks**: Prices shown may be in pence (GBX) for UK-listed stocks

---

*This is an unofficial tool and is not affiliated with Trading212.*
