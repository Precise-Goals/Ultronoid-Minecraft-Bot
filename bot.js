const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("Bot is alive");
});

app.listen(PORT, () => {
  console.log("Keep-alive server running on port", PORT);
});

const mineflayer = require("mineflayer");
require("dotenv").config();

// ================= CONFIG =================

const CONFIG = {
  host: process.env.MC_HOST,
  port: Number(process.env.MC_PORT || 25565),
  username: process.env.BOT_NAME || "Bot",
  version: false,

  LOOK_RADIUS: 8, // blocks
  LOOK_INTERVAL: 400, // ms
  JUMP_MIN_DELAY: 4.5 * 60 * 1000, // 4.5 min
  JUMP_MAX_DELAY: 5.5 * 60 * 1000, // 5.5 min
};

// ================ GEMINI API =================
// async function askGemini(prompt) {
//   try {
//     const res = await fetch(
//       "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=" +
//         process.env.GEMINI_API,
//       {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           contents: [
//             {
//               role: "user",
//               parts: [
//                 {
//                   text:
//                     "Reply very short, simple, and friendly. Max 1 sentence.\nUser: " +
//                     prompt,
//                 },
//               ],
//             },
//           ],
//         }),
//       }
//     );

//     const data = await res.json();

//     // 🔎 Log Gemini errors explicitly
//     if (!res.ok) {
//       console.log("Gemini API error:", data);
//       return "I had a small error.";
//     }

//     return (
//       data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
//       "I don't know."
//     );
//   } catch (err) {
//     console.log("Gemini fetch error:", err.message);
//     return "...";
//   }
// }

// ================= BOT START =================

function startBot() {
  console.log("Starting Mineflayer bot...");

  const bot = mineflayer.createBot({
    host: CONFIG.host,
    port: CONFIG.port,
    username: process.env.BOT_NAME || "Ultronoid", // MUST match Ely.by username
    password: process.env.ELY_PASSWORD || "", // REQUIRED for Ely.by
    // auth: "mojang", // REQUIRED for Ely.by
    sessionServer: "https://authserver.ely.by",
    version: false,
  });

  // ---------------- SPAWN ----------------

  bot.once("spawn", () => {
    console.log("Bot spawned successfully");

    startAntiAfkJump(bot);
    startLookingAround(bot);
    startAutoSleep(bot);
  });

  //   AUTO SLEEP
  function startAutoSleep(bot) {
    let sleeping = false;

    setInterval(async () => {
      if (!bot.time || sleeping) return;

      const time = bot.time.timeOfDay;

      // Night time check
      if (time >= 12541 && time <= 23458) {
        const bed = findNearbyBed(bot);
        if (!bed) return;

        try {
          console.log("Night detected. Sleeping...");
          sleeping = true;
          await bot.sleep(bed);
          bot.chat("Good Night! Sleep tight! :D");
        } catch (err) {
          sleeping = false;
          console.log("Sleep failed:", err.message);
        }
      }
    }, 5000); // check every 5 seconds

    bot.on("wake", () => {
      console.log("Woke up (morning)");
      bot.chat("Good Morning! Rise and shine! :D");
      sleeping = false;
    });
  }

  function findNearbyBed(bot) {
    const beds = bot.findBlocks({
      matching: (block) => block.name.endsWith("_bed"),
      maxDistance: 4,
      count: 1,
    });

    if (beds.length === 0) return null;
    return bot.blockAt(beds[0]);
  }

  // ---------------- CHAT ----------------
  //   let lastReply = 0;
  //   const CHAT_COOLDOWN = 5000;

  //   bot.on("chat", async (username, message) => {
  //     if (username === bot.username) return;
  //     if (bot.isSleeping) return;

  //     const now = Date.now();
  //     if (now - lastReply < CHAT_COOLDOWN) return;

  //     // Simple ping test
  //     if (message.toLowerCase() === "ping") {
  //       bot.chat("pong");
  //       lastReply = now;
  //       return;
  //     }

  //     // Ignore long spam
  //     if (message.length > 100) return;

  //     lastReply = now;

  //     const reply = await askGemini(message);
  //     if (!reply || reply.length > 100) return;

  //     bot.chat(reply);
  //   });

  // ---------------- RECONNECT ----------------

  bot.on("end", () => {
    console.log("Disconnected. Reconnecting in 10 seconds...");
    setTimeout(startBot, 10000);
  });

  bot.on("kicked", (reason) => {
    console.log("Kicked:", reason);
  });

  bot.on("error", (err) => {
    console.log("Error:", err.message);
  });
}

// ================= LOOK LOGIC =================

function startLookingAround(bot) {
  let lastLookTime = 0;

  setInterval(() => {
    const now = Date.now();
    if (now - lastLookTime < CONFIG.LOOK_INTERVAL) return;

    const target = getClosestEntity(bot);
    if (!target) return;

    const lookPos = target.position.offset(0, target.height, 0);
    bot.lookAt(lookPos, true);
    lastLookTime = now;
  }, CONFIG.LOOK_INTERVAL);
}

function getClosestEntity(bot) {
  let closest = null;
  let minDist = CONFIG.LOOK_RADIUS;

  for (const id in bot.entities) {
    const e = bot.entities[id];

    if (!e || e === bot.entity) continue;
    if (e.type !== "player" && e.type !== "mob") continue;

    const dist = bot.entity.position.distanceTo(e.position);
    if (dist < minDist) {
      minDist = dist;
      closest = e;
    }
  }
  return closest;
}

// ================= ANTI-AFK JUMP =================

function startAntiAfkJump(bot) {
  function jumpOnce() {
    if (!bot.entity) return;

    console.log("Anti-AFK jump");
    bot.setControlState("jump", true);

    setTimeout(() => {
      bot.setControlState("jump", false);
    }, 400);

    scheduleNextJump();
  }

  function scheduleNextJump() {
    const delay =
      CONFIG.JUMP_MIN_DELAY +
      Math.random() * (CONFIG.JUMP_MAX_DELAY - CONFIG.JUMP_MIN_DELAY);

    setTimeout(jumpOnce, delay);
  }

  scheduleNextJump();
}

// ================= START =================

startBot();
