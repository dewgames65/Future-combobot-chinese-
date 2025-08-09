/*CMD
  command: /addBalanceAmount
  help: 
  need_reply: true
  auto_retry_time: 
  folder: 
  answer: please enter amount

  <<KEYBOARD

  KEYBOARD
  aliases: 
  group: 
CMD*/

// /*command: /addBalanceAmount */
var admin = Bot.getProperty("admin");
var users = user.telegramid;
var botLink = "@" + bot.name;

if (users === admin) {
  function isNumeric(n) { return !isNaN(parseFloat(n)) && isFinite(n); }
  var amount = message;
  if (!isNumeric(amount)) {
    Api.sendMessage({ text: "<i>⚠️ Send only a valid amount.</i>", parse_mode: "html" });
    return;
  }
  
  var addID = Bot.getProperty("addID");
  var action = Bot.getProperty("balanceAction");
  var currency = "USDT";
  if (!action || !addID) {
    Api.sendMessage({ text: "<i>⚠️ Action or user ID not defined. Please start over with /addBalance.</i>", parse_mode: "html" });
    return;
  }
  
  var addAmount = parseFloat(amount);
  
  if (action === "balance") {
    Bot.setProperty("addAmount", addAmount, "number");
    Api.sendMessage({
      text: "Please send the transaction hash (or 'skip' to skip).",
      parse_mode: "html"
    });
    Bot.runCommand("/addBalanceInput", { force: true, wait: true });
    return;
  }
  
  // —— Existing Add-Balance Logic for profit ——
  if (action === "profit") {
    Libs.ResourcesLib.anotherUserRes("minerProfitBalance", addID).add(addAmount);
    Libs.ResourcesLib.anotherUserRes("balance", addID).add(addAmount);
  } else {
    Libs.ResourcesLib.anotherUserRes("balance", addID).add(addAmount);
  }
  
  if (action !== "profit") {
    var total = Number(Bot.getProperty("totalDeposits_" + addID) || 0) + addAmount;
    Bot.setProperty("totalDeposits_" + addID, total, "number");
  }

  if (action !== "profit") {
    // —— New Deposit Messages for User ——
    Api.sendMessage({
      chat_id: addID,
      text: "<b>⁉️ Your payment is processing....</b>\n\n" +
            `💸 Amount: <code>${addAmount.toFixed(10)} USDT</code>`,
      parse_mode: "html"
    });

    var firstName = Bot.getProperty("firstName_" + addID) || "User";
    Api.sendMessage({
      chat_id: addID,
      text: "<b>✅ New deposit successful</b>\n\n" +
            `🧑 User: ${firstName}\n` +
            `💸 Amount: <code>${addAmount.toFixed(2)} USDT</code>\n\n` +
            `<b>Share Your Experience With Others Get Bonus $$ 👉 <a href="https://t.me/futurecombobotgroup">Group Chat</a></b>`,
      parse_mode: "html",
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [
          [{ text: "Check Your Transaction Receipt 👉", url: "https://t.me/futurecombobot_stats" }],
          [{ text: "🔙 Back To Main Menu", callback_data: "/mainMenu" }]
        ]
      }
    });
  } else {
    // New message for profit add
    Api.sendMessage({
      chat_id: addID,
      text: `<b>💸 Amount ${addAmount.toFixed(2)} USDT has been credited to profit balance by system.</b>`,
      parse_mode: "html"
    });
  }

  if (action !== "profit") {
    // —— Save to Deposit History ——
    var ts = new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" });
    var hist = Bot.getProperty("depositHistory_" + addID) || "";
    Bot.setProperty("depositHistory_" + addID, ts + " - Deposited " + addAmount.toFixed(2) + " USDT" + (hist ? "\n" + hist : ""), "string");
  }

  // —— Admin and User Alerts ——
  Api.sendMessage({
    text: `<b>💸 Amount</b> <code>${amount} USDT</code> has been added to user <code>${addID}</code> by admin.`,
    parse_mode: "html"
  });

  // —— Enhanced Deposit Alert for @FutureComboBot_Stats — Skipped for profit ——
  if (action === "balance") {
    var first = Bot.getProperty("firstName_" + addID) || "";
    var last = Bot.getProperty("lastName_" + addID) || "";
    var fullName = (first + " " + last).trim() || ("User " + addID);

    var miningHistoryRaw = Bot.getProperty("miningHistory_" + addID) || "[]";
    var miningHistory = [];
    try {
      miningHistory = JSON.parse(miningHistoryRaw);
    } catch (e) {
      miningHistory = [];
    }

    var withdrawalHistory = Bot.getProperty("withdrawalHistory_" + addID) || [];
    var manualW = 0, autoW = 0;
    if (Array.isArray(withdrawalHistory)) {
      withdrawalHistory.forEach(r => {
        const a = parseFloat(r.amount) || 0;
        if (r.type === "manual") manualW += a;
        else if (r.type === "auto") autoW += a;
      });
    }
    var totalWithdrawn = (manualW + autoW).toFixed(2);

    var vipPlansData = {
      "VIP 1": { dailyProfit: 1.2 },
      "VIP 2": { dailyProfit: 7.5 },
      "VIP 3": { dailyProfit: 39 },
      "VIP 4": { dailyProfit: 270 },
      "VIP 5": { dailyProfit: 960 },
      "VIP 6": { dailyProfit: 2880 }
    };

    var nowTS = Date.now();
    var groups = { "VIP 1": [], "VIP 2": [], "VIP 3": [], "VIP 4": [], "VIP 5": [], "VIP 6": [] };
    miningHistory.forEach(rec => {
      var m = (rec.planName || "").match(/VIP\s*\d+/);
      var key = m ? m[0].trim() : null;
      if (key && groups[key]) {
        var days = Math.floor((nowTS - rec.purchaseTimestamp) / 86400000) || 1;
        if (rec.expirationDays && days > rec.expirationDays) days = rec.expirationDays;
        rec.currentDay = days;
        rec.profitEarned = (vipPlansData[key]?.dailyProfit || 0) * days;
        groups[key].push(rec);
      }
    });

    var vipOrder = ["VIP 1", "VIP 2", "VIP 3", "VIP 4", "VIP 5", "VIP 6"];
    var vipDetail = "<b>⚡ Active VIP Plans:</b>\n\n";
    vipOrder.forEach(plan => {
      let arr = groups[plan], cnt = arr.length;
      if (cnt === 0) {
        vipDetail += `<b>🔹 ${plan}:</b> <i>0 running</i>\n`;
      } else if (cnt === 1) {
        let r = arr[0];
        vipDetail += `<b>🔹 ${plan}:</b> 1 running <b>(Day ${r.currentDay})</b> ~ $${r.profitEarned.toFixed(2)}\n`;
      } else {
        vipDetail += `<b>🔹 ${plan}:</b> ${cnt} running\n`;
        arr.forEach((r, i) => {
          vipDetail += `    <i>Plan ${i + 1} (Day ${r.currentDay})</i> ~ $${r.profitEarned.toFixed(2)}\n`;
        });
      }
    });

    var depositAlert = `<b>✅ Deposit Confirmed Successfully!</b>\n\n` +
                      `👤 User: ${fullName}\n` +
                      `💳 Payment Method: USDT (BEP20)\n` +
                      `💸 Deposited Amount: <b>${addAmount.toFixed(2)} USDT</b>\n\n` +
                      `${vipDetail}\n` +
                      `<b>📊 Wallet Overview:</b>\n` +
                      `📩 Total Deposited: <b>${total.toFixed(2)} USDT</b>\n` +
                      `📤 Total Withdrawn: <b>${totalWithdrawn} USDT</b>`;

    var keyboard = [
      [{ text: "📊 Start Future Combo Bot", url: "https://t.me/futurecombobot" }],
      [{ text: "🎯 Watch Live Trades", url: "https://t.me/+3vdtmbItQ4AwMGM1" }]
    ];

    Api.sendMessage({
      chat_id: "@FutureComboBot_Stats",
      text: depositAlert,
      parse_mode: "html",
      reply_markup: { inline_keyboard: keyboard },
      disable_web_page_preview: true
    });
  }
  
  // —— Cleanup ——
  Bot.setProperty("balanceAction", "", "string");
  Bot.setProperty("addID", "", "string");
  
  if (action !== "profit") {
    // Bonus Credit Logic
    var targetUserId = addID;
    var active = Bot.getProperty("bonus_active_session_" + targetUserId);
    if (active) {
      var type = Bot.getProperty("bonus_type_" + targetUserId);
      var slabs = [];
      if (type === "vip1") {
        slabs = [
          {dep: 30, bonus: 4},
          {dep: 150, bonus: 15},
          {dep: 600, bonus: 72},
          {dep: 1000, bonus: 140},
          {dep: 3000, bonus: 480}
        ];
      } else {
        slabs = [
          {dep: 150, bonus: 15},
          {dep: 600, bonus: 70},
          {dep: 1000, bonus: 130},
          {dep: 3000, bonus: 450},
          {dep: 6000, bonus: 800},
          {dep: 10000, bonus: 1500},
          {dep: 20000, bonus: 3200},
          {dep: 30000, bonus: 4800}
        ];
      }

      var p = 0;
      var exactMatch = false;
      for (var j = 0; j < slabs.length; j++) {
        if (amount == slabs[j].dep) {
          p = slabs[j].bonus / slabs[j].dep;
          exactMatch = true;
          break;
        }
      }
      if (!exactMatch) {
        if (amount < slabs[0].dep) {
          p = slabs[0].bonus / slabs[0].dep;
        } else if (amount >= slabs[slabs.length - 1].dep) {
          p = slabs[slabs.length - 1].bonus / slabs[slabs.length - 1].dep;
        } else {
          for (var i = 1; i < slabs.length; i++) {
            if (amount < slabs[i].dep) {
              var p1 = slabs[i - 1].bonus / slabs[i - 1].dep;
              var p2 = slabs[i].bonus / slabs[i].dep;
              p = (p1 + p2) / 2;
              break;
            }
          }
        }
      }

      var bonus = amount * p;
      if (bonus > 0) {
        Libs.ResourcesLib.anotherUserRes("balance", targetUserId).add(bonus);
        var percent = p * 100;
        var percentStr = percent % 1 === 0 ? percent.toFixed(0) : percent.toFixed(2);
        var newBalance = Libs.ResourcesLib.anotherUserRes("balance", targetUserId).value().toFixed(2);
        var bonusMsg = "<b>✅ Bonus auto-credited! You’ve unlocked extra funds 💰</b>\n" +
                       "📥 Deposit Amount: " + parseFloat(amount).toFixed(2) + " USDT\n" +
                       "🎁 Bonus % Applied: " + percentStr + "%\n" +
                       "💸 Bonus Received: " + bonus.toFixed(2) + " USDT\n" +
                       "💼 New Balance: " + newBalance + " USDT";
        Api.sendMessage({ chat_id: targetUserId, text: bonusMsg, parse_mode: "html" });
        Bot.setProperty("claimed_in_window_" + targetUserId, true, "boolean");
        var totalBonusReceived = Number(Bot.getProperty("total_bonus_received_" + targetUserId) || 0) + bonus;
        Bot.setProperty("total_bonus_received_" + targetUserId, totalBonusReceived, "number");
      }
    }
  }
  
} else {
  Api.sendMessage({ text: `<i>⚠️ You're not the admin of ${botLink}.</i>`, parse_mode: "html" });
}
