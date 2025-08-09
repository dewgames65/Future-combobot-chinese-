/*CMD
  command: /alertcombo
  help: 
  need_reply: false
  auto_retry_time: 
  folder: 

  <<ANSWER

  ANSWER

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

// /*––––––[ /alertcombo ]––––––*/
var targetUserId = options.targetUserId;
var gross = options.gross;
var net = options.net;
var totalDeposits = options.totalDeposits;
var totalWithdrawn = options.totalWithdrawn;
var txid = options.txid || "";
var miningHistory = options.miningHistory || [];

// Get user name
var first = Bot.getProperty("firstName_" + targetUserId) || "";
var last = Bot.getProperty("lastName_" + targetUserId) || "";
var fullName = (first + " " + last).trim() || ("User " + targetUserId);

// Fetch VIP plans data (reusing logic from /confirm)
var vipPlansData = {
  "VIP 1": { dailyProfit: 1.2 },
  "VIP 2": { dailyProfit: 7.5 },
  "VIP 3": { dailyProfit: 39 },
  "VIP 4": { dailyProfit: 270 },
  "VIP 5": { dailyProfit: 960 },
  "VIP 6": { dailyProfit: 2880 }
};

// Process miningHistory to calculate active VIP plans
var arr = miningHistory;
var groups = { "VIP 1": [], "VIP 2": [], "VIP 3": [], "VIP 4": [], "VIP 5": [], "VIP 6": [] };
var now = Date.now();
arr.forEach(rec => {
  var m = rec.planName.match(/VIP\s*\d+/);
  if (!m) return;
  var key = m[0];
  // Only include active plans (within expiration period)
  if (groups[key] && (now - rec.purchaseTimestamp < rec.expirationDays * 86400000)) {
    var dayCount = Math.floor((now - rec.purchaseTimestamp) / 86400000) || 1;
    rec.currentDay = dayCount;
    rec.profitEarned = vipPlansData[key].dailyProfit * dayCount;
    groups[key].push(rec);
  }
});

var vipOrder = ["VIP 1", "VIP 2", "VIP 3", "VIP 4", "VIP 5", "VIP 6"];
var vipDetails = "<b>⚡ Active VIP Plans:</b>\n\n";
vipOrder.forEach(plan => {
  var list = groups[plan];
  if (list.length === 0) {
    vipDetails += "<b>🔹 " + plan + ":</b> <i>0 running</i>\n";
  } else if (list.length === 1) {
    // Show single plan inline without "Plan 1" label
    vipDetails += "<b>🔹 " + plan + ":</b> 1 running <b>(Day " + list[0].currentDay + ")</b> ~ $" + list[0].profitEarned.toFixed(2) + "\n";
  } else {
    // Keep detailed listing for multiple plans
    vipDetails += "<b>🔹 " + plan + ":</b> " + list.length + " running\n";
    list.forEach((r, i) => {
      vipDetails += "    <i>Plan " + (i + 1) + "</i> <b>(Day " + r.currentDay + ")</b> ~ $" + r.profitEarned.toFixed(2) + "\n";
    });
  }
});

// Compose the detailed alert message for @FutureComboBot_Stats
var alertText =
  "<b>✅ Withdrawal Completed Successfully!</b>\n\n" +
  "👤 User: " + fullName + "\n" +
  "💳 Payment Method: USDT (BEP20)\n" +
  "💸 Withdrawn Amount: <b>" + net + " USDT</b>\n" +
  "🔗 <b>Transaction ID:</b> <a href=\"https://bscscan.com/tx/" + txid + "\"><b>" + txid + "</b></a>\n\n" +
  vipDetails + "\n" +
  "<b>📊 Wallet Overview:</b>\n" +
  "📩 Total Deposited: <b>" + totalDeposits + " USDT</b>\n" +
  "📤 Total Withdrawn: <b>" + totalWithdrawn + " USDT</b>";

var keyboard = [
  [ { text: "📊 Start Future Combo Bot", url: "https://t.me/FutureComboBot" } ],
  [ { text: "🎯 Watch Live Trades", url: "https://t.me/+3vdtmbItQ4AwMGM1" } ]
];
Api.sendMessage({
  chat_id: "@FutureComboBot_Stats",
  text: alertText,
  parse_mode: "html",
  disable_web_page_preview: true,
  reply_markup: { inline_keyboard: keyboard }
});
