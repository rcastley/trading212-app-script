const CONFIG = {
  CONFIG_SHEET: 'Config',
  DASHBOARD_SHEET: 'Dashboard'
};

// ============================================
// MENU
// ============================================

function onOpen() {
  SpreadsheetApp.getUi().createMenu('📈 Trading212')
    .addItem('🔄 Update Dashboard', 'updateDashboard')
    .addSeparator()
    .addItem('⚙️ Setup Config', 'setupConfigSheet')
    .addItem('🔌 Test Connection', 'testConnection')
    .addToUi();
}

// ============================================
// CONFIGURATION
// ============================================

function setupConfigSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.CONFIG_SHEET) || ss.insertSheet(CONFIG.CONFIG_SHEET);
  sheet.clear();
  
  sheet.getRange('A1:C1').setValues([['Account', 'Setting', 'Value']]);
  sheet.getRange('A1:C1').setFontWeight('bold').setBackground('#4285f4').setFontColor('white');
  
  sheet.getRange('A2:C8').setValues([
    ['INVEST', 'API Key', ''],
    ['INVEST', 'API Secret', ''],
    ['INVEST', 'Enabled', 'TRUE'],
    ['', '', ''],
    ['ISA', 'API Key', ''],
    ['ISA', 'API Secret', ''],
    ['ISA', 'Enabled', 'TRUE']
  ]);
  
  sheet.setColumnWidths(1, 3, [100, 120, 300]);
  SpreadsheetApp.getUi().alert('✅ Config created! Enter your API credentials.');
}

function getConfig() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONFIG.CONFIG_SHEET);
  if (!sheet) throw new Error('Run "Setup Config" first.');
  
  const data = sheet.getDataRange().getValues();
  const accounts = [];
  let current = null;
  
  for (const [account, setting, value] of data) {
    if (account === 'INVEST' || account === 'ISA') {
      if (!current || current.name !== account) {
        if (current) accounts.push(current);
        current = { name: account, apiKey: '', apiSecret: '', enabled: false };
      }
      if (setting === 'API Key') current.apiKey = value;
      if (setting === 'API Secret') current.apiSecret = value;
      if (setting === 'Enabled') current.enabled = String(value).toUpperCase() === 'TRUE';
    }
  }
  if (current) accounts.push(current);
  
  const enabled = accounts.filter(a => a.enabled && a.apiKey && a.apiSecret);
  if (!enabled.length) throw new Error('No enabled accounts with credentials found.');
  
  enabled.forEach(a => a.baseUrl = 'https://live.trading212.com/api/v0');
  return enabled;
}

// ============================================
// API
// ============================================

function apiCall(endpoint, account) {
  const response = UrlFetchApp.fetch(account.baseUrl + endpoint, {
    method: 'GET',
    headers: {
      'Authorization': 'Basic ' + Utilities.base64Encode(account.apiKey + ':' + account.apiSecret),
      'Content-Type': 'application/json'
    },
    muteHttpExceptions: true
  });
  
  const code = response.getResponseCode();
  if (code === 401) throw new Error(account.name + ': Invalid credentials');
  if (code === 403) throw new Error(account.name + ': Access denied');
  if (code >= 400) throw new Error(account.name + ': API error ' + code);
  
  return JSON.parse(response.getContentText());
}

function fetchDividends(account, limit = 50) {
  // Fetch just enough dividends for dashboard display
  let all = [];
  let path = '/history/dividends?limit=' + limit;
  
  try {
    const response = apiCall(path, account);
    all = response.items || [];
    
    // Get one more page if needed for 30-day calculation
    if (response.nextPagePath && all.length < limit) {
      Utilities.sleep(300);
      const next = apiCall(response.nextPagePath.replace('/api/v0', ''), account);
      all = all.concat(next.items || []);
    }
  } catch (e) {
    // Dividends might not be available, continue without
  }
  
  return all;
}

// ============================================
// TEST CONNECTION
// ============================================

function testConnection() {
  const ui = SpreadsheetApp.getUi();
  try {
    const accounts = getConfig();
    const results = accounts.map(a => {
      try {
        const info = apiCall('/equity/account/info', a);
        return '✅ ' + a.name + ': Connected (ID: ' + info.id + ')';
      } catch (e) {
        return '❌ ' + a.name + ': ' + e.message;
      }
    });
    ui.alert('Connection Test', results.join('\n'), ui.ButtonSet.OK);
  } catch (e) {
    ui.alert('❌ Error: ' + e.message);
  }
}

// ============================================
// DASHBOARD
// ============================================

function updateDashboard() {
  const ui = SpreadsheetApp.getUi();
  
  try {
    const accounts = getConfig();
    const data = [];
    const errors = [];
    
    for (const account of accounts) {
      const accountData = { name: account.name, cash: {}, positions: [], dividends: [] };
      
      // Essential: Cash info (for net worth calculation)
      try {
        accountData.cash = apiCall('/equity/account/cash', account);
      } catch (e) {
        errors.push(account.name + ' cash: ' + e.message);
      }
      
      // Portfolio positions (for metrics and top/bottom performers)
      try {
        accountData.positions = apiCall('/equity/portfolio', account) || [];
      } catch (e) {
        errors.push(account.name + ' portfolio: ' + e.message);
      }
      
      // Recent dividends (limited fetch for dashboard)
      accountData.dividends = fetchDividends(account, 50);
      
      data.push(accountData);
      Utilities.sleep(200);
    }
    
    createDashboard(data);
    
    if (errors.length) {
      ui.alert('⚠️ Updated with errors:\n\n' + errors.join('\n'));
    } else {
      ui.alert('✅ Dashboard updated!');
    }
  } catch (e) {
    ui.alert('❌ Error: ' + e.message);
  }
}

function createDashboard(accountsData) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.DASHBOARD_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(CONFIG.DASHBOARD_SHEET, 0);
  } else {
    ss.setActiveSheet(sheet);
    ss.moveActiveSheet(1);
  }
  sheet.clear();
  
  // Calculate metrics
  const metrics = calculateMetrics(accountsData);
  
  // Column widths
  [30, 180, 140, 30, 180, 140, 30, 180, 140].forEach((w, i) => sheet.setColumnWidth(i + 1, w));
  
  // Header
  sheet.getRange('B1').setValue('📊 Trading212 Portfolio Dashboard').setFontSize(20).setFontWeight('bold').setFontColor('#1a73e8');
  sheet.getRange('B2').setValue('Last updated: ' + new Date().toLocaleString()).setFontSize(10).setFontColor('#666666');
  
  // Net Worth Banner
  sheet.getRange(4, 2, 1, 7).merge();
  sheet.getRange(4, 2).setValue('💎 NET WORTH: ' + fmt(metrics.netWorth))
    .setFontSize(24).setFontWeight('bold').setHorizontalAlignment('center')
    .setBackground('#1a73e8').setFontColor('white');
  
  sheet.getRange(5, 2, 1, 7).merge();
  sheet.getRange(5, 2).setValue((metrics.totalPL >= 0 ? '▲ ' : '▼ ') + fmt(Math.abs(metrics.totalPL)) + ' (' + pct(metrics.plPercent) + ')')
    .setFontSize(14).setFontWeight('bold').setHorizontalAlignment('center')
    .setFontColor(metrics.totalPL >= 0 ? '#34a853' : '#ea4335');
  
  // Combined Totals
  createCard(sheet, 7, 2, '💰 Combined Totals', [
    ['Total Invested', fmt(metrics.totalInvested)],
    ['Current Value', fmt(metrics.totalValue)],
    ['Total P/L', fmt(metrics.totalPL)],
    ['P/L %', pct(metrics.plPercent)],
    ['Free Cash', fmt(metrics.freeCash)],
    ['PIE Cash', fmt(metrics.pieCash)]
  ], metrics.totalPL >= 0 ? '#34a853' : '#ea4335');
  
  // Individual Account Cards
  let col = 5;
  for (const acc of accountsData) {
    const value = (acc.cash.invested || 0) + (acc.cash.ppl || 0);
    const netWorth = value + (acc.cash.free || 0) + (acc.cash.pieCash || 0);
    
    createCard(sheet, 7, col, '📈 ' + acc.name, [
      ['Net Worth', fmt(netWorth)],
      ['Invested', fmt(acc.cash.invested)],
      ['Value', fmt(value)],
      ['P/L', fmt(acc.cash.ppl)],
      ['Free Cash', fmt(acc.cash.free)],
      ['PIE Cash', fmt(acc.cash.pieCash)]
    ], acc.name === 'ISA' ? '#9c27b0' : '#1a73e8');
    col += 3;
  }
  
  // Portfolio Metrics
  createCard(sheet, 16, 2, '📊 Portfolio Metrics', [
    ['Total Positions', metrics.totalPositions],
    ['Profitable', metrics.profitable + ' (' + pct(metrics.profitablePercent) + ')'],
    ['Loss-Making', metrics.losing],
    ['Unique Tickers', metrics.uniqueTickers]
  ], '#fbbc04');
  
  // Dividend Summary
  createCard(sheet, 16, 5, '💵 Dividend Summary', [
    ['Total Dividends', fmt(metrics.totalDividends)],
    ['Dividend Count', metrics.dividendCount],
    ['Last 30 Days', fmt(metrics.recentDividends)],
    ['Avg per Dividend', fmt(metrics.avgDividend)]
  ], '#4caf50');
  
  // Top Performers
  let row = 24;
  sheet.getRange(row, 2).setValue('🏆 Top 5 Performers').setFontSize(14).setFontWeight('bold').setFontColor('#34a853');
  if (metrics.topPerformers.length) {
    sheet.getRange(row + 1, 2, 1, 4).setValues([['Ticker', 'Account', 'P/L', 'P/L %']]).setFontWeight('bold').setBackground('#e8f5e9');
    sheet.getRange(row + 2, 2, metrics.topPerformers.length, 4).setValues(
      metrics.topPerformers.map(p => [p.ticker, p.account, fmt(p.ppl), pct(p.pplPercent)])
    );
  } else {
    sheet.getRange(row + 1, 2).setValue('No profitable positions');
  }
  
  // Bottom Performers
  sheet.getRange(row, 7).setValue('📉 Bottom 5 Performers').setFontSize(14).setFontWeight('bold').setFontColor('#ea4335');
  if (metrics.worstPerformers.length) {
    sheet.getRange(row + 1, 7, 1, 4).setValues([['Ticker', 'Account', 'P/L', 'P/L %']]).setFontWeight('bold').setBackground('#ffebee');
    sheet.getRange(row + 2, 7, metrics.worstPerformers.length, 4).setValues(
      metrics.worstPerformers.map(p => [p.ticker, p.account, fmt(p.ppl), pct(p.pplPercent)])
    );
  } else {
    sheet.getRange(row + 1, 7).setValue('No losing positions');
  }
  
  // Recent Dividends
  row = 32;
  sheet.getRange(row, 2).setValue('💰 Recent Dividends').setFontSize(14).setFontWeight('bold').setFontColor('#4caf50');
  if (metrics.recentDividendList.length) {
    sheet.getRange(row + 1, 2, 1, 4).setValues([['Ticker', 'Account', 'Amount', 'Date']]).setFontWeight('bold').setBackground('#e8f5e9');
    sheet.getRange(row + 2, 2, metrics.recentDividendList.length, 4).setValues(
      metrics.recentDividendList.map(d => [d.ticker, d.account, fmt(d.amount), fmtDate(d.paidOn)])
    );
  } else {
    sheet.getRange(row + 1, 2).setValue('No dividends yet');
  }
  
  ss.setActiveSheet(sheet);
}

function calculateMetrics(accountsData) {
  let totalInvested = 0, totalPL = 0, freeCash = 0, pieCash = 0;
  let totalPositions = 0, profitable = 0, losing = 0;
  let totalDividends = 0, dividendCount = 0;
  const tickers = new Set();
  const allPositions = [];
  const allDividends = [];
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  for (const acc of accountsData) {
    totalInvested += acc.cash.invested || 0;
    totalPL += acc.cash.ppl || 0;
    freeCash += acc.cash.free || 0;
    pieCash += acc.cash.pieCash || 0;
    
    for (const p of acc.positions || []) {
      totalPositions++;
      tickers.add(p.ticker);
      (p.ppl || 0) >= 0 ? profitable++ : losing++;
      allPositions.push({ ...p, account: acc.name });
    }
    
    for (const d of acc.dividends || []) {
      totalDividends += d.amount || 0;
      dividendCount++;
      allDividends.push({ ...d, account: acc.name });
    }
  }
  
  const sorted = [...allPositions].sort((a, b) => (b.ppl || 0) - (a.ppl || 0));
  const sortedDivs = [...allDividends].sort((a, b) => new Date(b.paidOn || 0) - new Date(a.paidOn || 0));
  const recentDividends = allDividends
    .filter(d => d.paidOn && new Date(d.paidOn) > thirtyDaysAgo)
    .reduce((sum, d) => sum + (d.amount || 0), 0);
  
  return {
    totalInvested,
    totalValue: totalInvested + totalPL,
    totalPL,
    plPercent: totalInvested > 0 ? (totalPL / totalInvested) * 100 : 0,
    freeCash,
    pieCash,
    netWorth: totalInvested + totalPL + freeCash + pieCash,
    totalPositions,
    profitable,
    losing,
    profitablePercent: totalPositions > 0 ? (profitable / totalPositions) * 100 : 0,
    uniqueTickers: tickers.size,
    totalDividends,
    dividendCount,
    recentDividends,
    avgDividend: dividendCount > 0 ? totalDividends / dividendCount : 0,
    topPerformers: sorted.slice(0, 5).filter(p => (p.ppl || 0) > 0),
    worstPerformers: sorted.slice(-5).reverse().filter(p => (p.ppl || 0) < 0),
    recentDividendList: sortedDivs.slice(0, 10)
  };
}

function createCard(sheet, row, col, title, data, color) {
  sheet.getRange(row, col, 1, 2).merge();
  sheet.getRange(row, col).setValue(title).setFontSize(12).setFontWeight('bold').setBackground(color).setFontColor('white');
  
  for (let i = 0; i < data.length; i++) {
    sheet.getRange(row + 1 + i, col).setValue(data[i][0]).setFontColor('#666666');
    sheet.getRange(row + 1 + i, col + 1).setValue(data[i][1]).setFontWeight('bold');
    
    // Color P/L values
    const val = String(data[i][1]);
    if (data[i][0].includes('P/L') || val.startsWith('-') || val.startsWith('▼')) {
      sheet.getRange(row + 1 + i, col + 1).setFontColor(val.includes('-') ? '#ea4335' : '#34a853');
    }
  }
  
  sheet.getRange(row, col, data.length + 1, 2).setBorder(true, true, true, true, false, false, '#cccccc', SpreadsheetApp.BorderStyle.SOLID);
}

// Formatters
function fmt(v) {
  const n = parseFloat(v) || 0;
  return (n < 0 ? '-' : '') + '£' + Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function pct(v) {
  const n = parseFloat(v) || 0;
  return (n >= 0 ? '+' : '') + n.toFixed(2) + '%';
}

function fmtDate(d) {
  if (!d) return '';
  try { return new Date(d).toLocaleDateString('en-GB'); } catch { return d; }
}
