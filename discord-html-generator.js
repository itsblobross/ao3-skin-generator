document.addEventListener("DOMContentLoaded", () => {
  // =========================
  // Tabs
  // =========================
  const tabButtons = document.querySelectorAll(".tab-button");
  const tabContents = document.querySelectorAll(".tab-content");

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const tabName = button.dataset.tab;
      tabButtons.forEach((btn) => btn.classList.remove("active"));
      tabContents.forEach((content) => content.classList.remove("active"));
      button.classList.add("active");
      document.getElementById(tabName).classList.add("active");
    });
  });

  // =========================
  // Texting tab
  // =========================
  const form = document.getElementById("texting-form");
  const output = document.getElementById("output");

  const senderInput = document.getElementById("sender");
  const receiverInput = document.getElementById("receiver");
  const helpText = document.getElementById("message-format-help");

  // =========================
  // Texting helpers / constants
  // =========================
  const emojiOnlyRegex =
    /^[\p{Emoji}\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+$/u;
  const imageRegex =
    /^\[\s*image\s+url\s*:\s*(?:"([^"]+)"|'([^']+)'|([^\]]+))\s*\]$/i;
  const typingRegex = /^\[\s*typing\s*\]$/i;

  function updateExampleText() {
    if (!helpText) return;
    const sender = senderInput.value.trim() || "SenderName";
    const receiver = receiverInput.value.trim() || "ReceiverName";
    helpText.innerHTML = `
      Use this format for each line:<br />
      <code>${sender}: message</code> or <code>${receiver}: message</code><br /><br />
      To include an image, write:<br />
      <code>${sender}: [image url: "https://example.com/image.jpg"]</code><br />
      or<br />
      <code>${receiver}: [image url: "https://example.com/image.jpg"]</code><br /><br />
      To include a reaction, write:<br />
      <code>reaction: Nesta reacted ♥️ to a message</code>
    `;
  }

  if (senderInput && receiverInput) {
    senderInput.addEventListener("input", updateExampleText);
    receiverInput.addEventListener("input", updateExampleText);
    updateExampleText();
  }

  const lc = (s) => (s || "").toLowerCase();

  function splitLine(line) {
    const idx = line.indexOf(":");
    if (idx === -1) return [null, null];
    const role = line.slice(0, idx).trim();
    const text = line.slice(idx + 1).trim();
    return [role, text];
  }

  function isRole(role, ...names) {
    const r = lc(role);
    return names.some((n) => r === lc(n));
  }

  form?.addEventListener("submit", (event) => {
    event.preventDefault();

    const contactName = document.getElementById("contactName").value.trim();
    const senderName = document.getElementById("sender").value.trim();
    const sender2Name = (document.getElementById("sender2")?.value || "").trim();
    const receiverName = document.getElementById("receiver").value.trim();
    const date = document.getElementById("date").value.trim();
    const messageColor = document.getElementById("messageColor").value;
    const messagesRaw = document.getElementById("messages").value.trim();

    if (!contactName || !senderName || !receiverName) {
      output.textContent =
        "❌ Please fill out Contact Name, Sender Name, and Receiver Name.";
      return;
    }

    const isGroupChat = !!sender2Name;
    // Receiver (right side) colored bubble; left sender(s) use 'text'
    const rightBubbleClass = messageColor === "blue" ? "breply" : "greply";

    const lines = messagesRaw.split("\n").filter((l) => l.trim() !== "");
    let messageHTML = "";

    for (let i = 0; i < lines.length; i++) {
      const [rawRole, messageText] = splitLine(lines[i]);
      if (!rawRole || !messageText) continue;

      // Reactions (bypass name matching)
      if (lc(rawRole) === "reaction") {
        messageHTML += `<span class="reactions">${messageText}</span><br />`;
        continue;
      }

      const role = rawRole.trim();
      const rLower = lc(role);

      const isSender1 =
        isRole(rLower, senderName, "sender") && !!senderName;
      const isSender2 =
        sender2Name && isRole(rLower, sender2Name, "sender2");
      const isReceiver =
        isRole(rLower, receiverName, "receiver", "reciever") && !!receiverName;

      if (!isSender1 && !isSender2 && !isReceiver) {
        const valid =
          sender2Name
            ? `sender (${senderName}), second sender (${sender2Name}), or receiver (${receiverName})`
            : `sender (${senderName}) or receiver (${receiverName})`;
        output.textContent = `❌ Error on line ${
          i + 1
        }: "${role}" does not match ${valid}, and is not a valid 'reaction:'.`;
        return;
      }

      // Typing indicator
      if (typingRegex.test(messageText)) {
        const whoName = isSender1
          ? senderName
          : isSender2
          ? sender2Name
          : receiverName;
        messageHTML += `<span class="hide">${whoName} is typing...</span><span class="typing-indicator"><span></span><span></span><span></span></span><br /><br />`;
        continue;
      }

      const imgMatch = messageText.match(imageRegex);
      const isEmojiOnly = imgMatch ? false : emojiOnlyRegex.test(messageText);

      // Image
      if (imgMatch) {
        const url = (imgMatch[1] || imgMatch[2] || imgMatch[3] || "").trim();
        if (!url) {
          output.textContent = `❌ Error on line ${i + 1}: Image URL is empty.`;
          return;
        }

        if (isSender1 || isSender2) {
          const labelName = isSender1 ? senderName : sender2Name;
          if (isGroupChat) {
            messageHTML += `<span class="grouptext grp-txt-img">${labelName}</span><br />`;
          }
          messageHTML +=
            `<span class="hide"><b>${receiverName}: </b></span>\n` +
            `<img class="image-left" src="${url}" />` +
            `<br /><br />`;
        } else if (isReceiver) {
          messageHTML +=
            `<span class="hide"><b>${senderName}: </b></span>\n` +
            `<img class="image" src="${url}" />` +
            `<br /><br />`;
        }
        continue;
      }

      // Text / Emoji
      if (isSender1 || isSender2) {
        const labelName = isSender1 ? senderName : sender2Name;
        if (isGroupChat) {
          messageHTML += `<span class="grouptext">${labelName}</span><br />`;
        }
        const className = isEmojiOnly ? "emoji-only" : "text";
        messageHTML += `<span class="${className}"><span class="hide"><b>${labelName}: </b></span>${messageText}</span><br /><br />`;
      } else if (isReceiver) {
        const className = isEmojiOnly ? "emoji-only-right" : rightBubbleClass;
        messageHTML += `<span class="${className}"><span class="hide"><b>${receiverName}: </b></span>${messageText}</span><br /><br />`;
      }
    }

    const generatedHTML = `
<div class="phone">
  <div class="text-thread-container">
    <p class="header-container">
      <span class="header">${contactName}</span>
    </p>
    <p class="messagebody">
      <span class="time"><b>${date}</b></span><br />
      ${messageHTML}
    </p>
  </div>
</div>`.trim();

    output.textContent = generatedHTML;
  });


  // =========================
  // Copy to Clipboard
  // =========================
  const copyButton = document.getElementById("copyButton");
  const copyMessage = document.getElementById("copyMessage");

  copyButton?.addEventListener("click", () => {
    const textToCopy = output.textContent.trim();
    if (!textToCopy) {
      copyMessage.textContent = "Nothing to copy!";
      copyMessage.style.color = "#aa0000";
      copyMessage.classList.add("visible");
      setTimeout(() => copyMessage.classList.remove("visible"), 2000);
      return;
    }
    navigator.clipboard
      .writeText(textToCopy)
      .then(() => {
        copyMessage.textContent = "Copied!";
        copyMessage.style.color = "#007700";
        copyMessage.classList.add("visible");
        setTimeout(() => copyMessage.classList.remove("visible"), 2000);
      })
      .catch(() => {
        copyMessage.textContent = "❌ Copy failed.";
        copyMessage.style.color = "#aa0000";
        copyMessage.classList.add("visible");
        setTimeout(() => copyMessage.classList.remove("visible"), 2000);
      });
  });

  // =========================
  // Discord tab
  // =========================
  const dcForm = document.getElementById("discord-form");
  const dcOutput = document.getElementById("discord-output");
  const dcCharactersContainer = document.getElementById("dcCharacters");
  const addCharBtn = document.getElementById("addCharacterButton");

  const JUST_ARRIVED_RE = /^just showed up!$/i;
  const NEW_USER_ICON_URL =
    "https://64.media.tumblr.com/707aa91fdb0c8d8bb6366723769ef126/20ba954334fd6b1e-53/s400x600/f2942b44c5a4892d46c5006775e99a9d155e5913.pnj";
  const dcImageRegex =
    /^\[\s*image\s+url\s*:\s*(?:"([^"]+)"|'([^']+)'|([^\]]+))\s*\]$/i;

  let dcCharCount = 0;

  function addCharacter(prefill = { name: "", avatar: "", role: "" }) {
    dcCharCount += 1;
    const fs = document.createElement("fieldset");
    fs.className = "dc-character";
    fs.dataset.index = String(dcCharCount);
    fs.innerHTML = `
      <legend>Character ${dcCharCount}</legend>
      <label>
        Name:<br />
        <input type="text" class="dc-name" required />
      </label>
      <br /><br />
      <label>
        Profile Pic URL:<br />
        <input type="text" class="dc-avatar" placeholder="https://…" />
      </label>
      <br /><br />
      <label>
        Role(valid values: mod or user | leave blank for DMs):<br />
        <input type="text" class="dc-role" placeholder="mod or user" />
      </label>
      <br /><br />
      <label>
        <input type="checkbox" class="dc-new-user" />
        New user
      </label>
    `;
    fs.querySelector(".dc-name").value = prefill.name;
    fs.querySelector(".dc-avatar").value = prefill.avatar;
    fs.querySelector(".dc-role").value = prefill.role;
    dcCharactersContainer.appendChild(fs);
  }

  if (addCharBtn && dcCharactersContainer) {
    if (dcCharactersContainer.querySelectorAll(".dc-character").length === 0) {
      addCharacter();
      addCharacter();
    }
    addCharBtn.addEventListener("click", () => addCharacter());
  }

  
  // =========================
  // Discord helpers
  // =========================
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function applyPingsToText(text, characters, lineIndexForError, target) {
    if (!text.includes("@")) return text;

    const names = characters.map((c) => c.name);
    const alternation = names
      .slice()
      .sort((a, b) => b.length - a.length)
      .map(escapeRegex)
      .join("|");

    // Validate: every @something must match a known name prefix exactly
    const rawMentionRe = /@([^\n<]+)/g;
    let m;
    while ((m = rawMentionRe.exec(text)) !== null) {
      const tail = m[1];
      const candidate = tail.replace(/\s+$/, "").replace(/[.,!?:;)\]]+$/, "");
      let matched = false;
      for (const n of names) {
        const re = new RegExp("^\\s*" + escapeRegex(n) + "(\\s|$)", "i");
        if (re.test(candidate)) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        const snippet = "@" + candidate.trim().split(/\s{2,}|\n/)[0];
        target.textContent = `❌ Error on line ${lineIndexForError}: Unknown @mention "${snippet}". Make sure it matches a character name exactly.`;
        throw new Error("Unknown ping");
      }
    }

    // Replace valid mentions (preserve user spacing/case)
    const mentionRe = new RegExp(
      "@\\s*(" + alternation + ")(?=\\s|$|[.,!?:;\\)\\]\\-])",
      "gi"
    );
    return text.replace(mentionRe, (full) => `<span class="ping">${full}</span>`);
  }

  function parseStartTimeToDate(startTimeStr) {
    const s = startTimeStr.trim();
    if (!s) return null;

    const now = new Date();
    let hours, minutes;

    const ampmMatch = s.match(/^(\d{1,2}):(\d{2})\s*([AaPp][Mm])$/);
    if (ampmMatch) {
      hours = parseInt(ampmMatch[1], 10);
      minutes = parseInt(ampmMatch[2], 10);
      const ampm = ampmMatch[3].toUpperCase();
      if (hours === 12) hours = 0;
      if (ampm === "PM") hours += 12;
    } else {
      const hm = s.match(/^(\d{1,2}):(\d{2})$/);
      if (!hm) return null;
      hours = parseInt(hm[1], 10);
      minutes = parseInt(hm[2], 10);
    }

    if (
      isNaN(hours) ||
      isNaN(minutes) ||
      minutes < 0 ||
      minutes > 59 ||
      hours < 0 ||
      hours > 23
    ) {
      return null;
    }

    return new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      hours,
      minutes,
      0,
      0
    );
  }

  function formatTimeAMPM(dateObj) {
    let h = dateObj.getHours();
    const m = dateObj.getMinutes();
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    const mm = m < 10 ? "0" + m : "" + m;
    return `${h}:${mm} ${ampm}`;
  }

  const roleClass = (role) =>
    role ? `role-${role.replace(/\s+/g, "-").toLowerCase()}` : "";

  function renderBlock(char, items, timestampStr, justArrived) {
    const iconHTML = char.newUser
      ? `<img class="new-user" src="${NEW_USER_ICON_URL}" />`
      : "";
    const headerLine = justArrived
      ? `<span class="name ${roleClass(char.role)}">${char.name}</span>${iconHTML} just showed up!<span class="timestamp">${timestampStr}</span><br />`
      : `<span class="name ${roleClass(char.role)}">${char.name}</span>${iconHTML}<span class="timestamp">${timestampStr}</span><br />`;

    return (
      `      <div class="message">
        <p>
          <img src="${char.avatar}" />
        </p>
        <p>
          ${headerLine}
          ${items.join(" <br />\n          ")}
        </p>
      </div>\n`
    );
  }

  function splitDiscordLine(line) {
    const idx = line.indexOf(":");
    if (idx === -1) return [null, null];
    const who = line.slice(0, idx).trim();
    const body = line.slice(idx + 1).trim();
    return [who, body];
  }

  function safePushReaction(blocks, currentChar, currentItems, rxnText, lineIdx, target) {
    if (currentChar) {
      currentItems.push(`<span class="rxn your-rxn">${rxnText}</span>`);
      return true;
    }
    for (let j = blocks.length - 1; j >= 0; j--) {
      if (blocks[j].type === "message") {
        blocks[j].items.push(`<span class="rxn your-rxn">${rxnText}</span>`);
        return true;
      }
    }
    target.textContent = `❌ Error on line ${lineIdx}: No previous message to attach reactions to.`;
    return false;
  }

  dcForm?.addEventListener("submit", (e) => {
    e.preventDefault();

    const channel = document.getElementById("dcChannel").value.trim();
    const date = document.getElementById("dcDate").value.trim();
    const startTimeStr = (document.getElementById("dcStartTime").value || "").trim();
    const startDate = parseStartTimeToDate(startTimeStr);
    if (!startDate) {
      dcOutput.textContent =
        "❌ Please provide a valid Start Time (e.g., 9:36 AM or 21:36).";
      return;
    }

    // per-message random timestamp increment
    const stepMinutesFor = () => Math.floor(Math.random() * 6);
    let currentTime = new Date(startDate.getTime());
    const rawMessages = (document.getElementById("dcMessages").value || "").trim();

    // Collect characters
    const charFieldsets = dcCharactersContainer.querySelectorAll(".dc-character");
    const characters = [];
    charFieldsets.forEach((fs) => {
      const name = fs.querySelector(".dc-name").value.trim();
      const avatar = fs.querySelector(".dc-avatar").value.trim();
      const role = fs.querySelector(".dc-role").value.trim();
      const newUserEl = fs.querySelector(".dc-new-user");
      const newUser = !!(newUserEl && newUserEl.checked);
      if (name) characters.push({ name, avatar, role, newUser });
    });

    if (characters.length < 1) {
      dcOutput.textContent = "❌ Please add at least one character with a name.";
      return;
    }

    const charMap = new Map(characters.map((c) => [lc(c.name), c]));

    // Parse + group lines
    const lines = rawMessages.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) {
      dcOutput.textContent = "❌ Please enter at least one message line.";
      return;
    }

    const blocks = [];
    let currentChar = null;
    let currentItems = [];
    let currentJustArrived = false;

    function flushCurrent() {
      if (!currentChar) return;
      blocks.push({
        type: "message",
        char: currentChar,
        items: currentItems.slice(),
        timestampStr: formatTimeAMPM(currentTime),
        justArrived: currentJustArrived,
      });
      currentTime = new Date(currentTime.getTime() + stepMinutesFor() * 60000);
      currentChar = null;
      currentItems = [];
      currentJustArrived = false;
    }

    for (let i = 0; i < lines.length; i++) {
      const [who, body] = splitDiscordLine(lines[i]);
      if (!who || !body) {
        dcOutput.textContent = `❌ Error on line ${i + 1}: missing ":" separator. Use "Character Name: message".`;
        return;
      }

      // Mod action (standalone)
      if (lc(who) === "mod action") {
        flushCurrent();
        blocks.push({ type: "note", text: body });
        continue;
      }

      // Reactions (attach to previous)
      if (/^reactions?$/i.test(who)) {
        const rxnMatch = body.match(/^\[\s*(.+?)\s*\]$/);
        const rxnText = (rxnMatch ? rxnMatch[1] : body).trim();
        if (!rxnText) {
          dcOutput.textContent = `❌ Error on line ${i + 1}: Reaction text is empty.`;
          return;
        }
        if (!safePushReaction(blocks, currentChar, currentItems, rxnText, i + 1, dcOutput)) return;
        continue;
      }

      // Normal speaker
      const char = charMap.get(lc(who));
      if (!char) {
        const known = characters.map((c) => `"${c.name}"`).join(", ");
        dcOutput.textContent = `❌ Error on line ${i + 1}: "${who}" not found among characters.\nKnown: ${known}`;
        return;
      }

      const sameSpeaker = currentChar && lc(currentChar.name) === lc(char.name);
      if (!sameSpeaker) {
        flushCurrent();
        currentChar = char;
        currentItems = [];
      }

      // Image?
      const imgMatch = body.match(dcImageRegex);
      if (imgMatch) {
        const url = (imgMatch[1] || imgMatch[2] || imgMatch[3] || "").trim();
        if (!url) {
          dcOutput.textContent = `❌ Error on line ${i + 1}: Image URL is empty.`;
          return;
        }
        currentItems.push(`<img src="${url}" class="large" />`);
        continue;
      }

      // "Just showed up!"
      if (JUST_ARRIVED_RE.test(body)) {
        currentJustArrived = true;
        currentItems.push(`<span class="wave-hi">🤗 Wave to say hi!</span>`);
        continue;
      }

      // Plain text + pings
      let textWithPings;
      try {
        textWithPings = applyPingsToText(body, characters, i + 1, dcOutput);
      } catch {
        return; // error already shown
      }
      currentItems.push(textWithPings);
    }

    // Final flush
    flushCurrent();

    // Render
    const messagesHTML = blocks
      .map((block) =>
        block.type === "note"
          ? `      <p class="discord-note">${block.text}</p>\n`
          : renderBlock(block.char, block.items, block.timestampStr, block.justArrived)
      )
      .join("");

    const generatedHTML = `
<div class="discord darkmode">
  <!-- CHANNEL HEADER -->
  <div class="channel">
    <p><span class="hash">#</span><span class="channelname">${channel}</span></p>
  </div>
  <!-- DATE DIVIDER -->
  <div class="dateline"><p>${date}</p></div>
  <!-- THE ACTUAL MESSAGES -->
${messagesHTML}
  <!-- FILE UPLOAD AND TYPING LINE -->
  <div>
    <p class="placeholder">
      <span class="hide">[Typing: </span>Message #${channel}<span class="hide">]</span>
    </p>
  </div>
</div>`.trim();

    dcOutput.textContent = generatedHTML;
    // --- Shared copy-to-clipboard helper and initialization ---
    function setupCopy(buttonEl, sourceEl, messageEl) {
      buttonEl?.addEventListener("click", () => {
        const textToCopy = (sourceEl.textContent || "").trim();
        if (!textToCopy) {
          messageEl.textContent = "Nothing to copy!";
          messageEl.style.color = "#aa0000";
          messageEl.classList.add("visible");
          setTimeout(() => messageEl.classList.remove("visible"), 2000);
          return;
        }
        navigator.clipboard.writeText(textToCopy)
          .then(() => {
            messageEl.textContent = "Copied!";
            messageEl.style.color = "#007700";
            messageEl.classList.add("visible");
            setTimeout(() => messageEl.classList.remove("visible"), 2000);
          })
          .catch(() => {
            messageEl.textContent = "❌ Copy failed.";
            messageEl.style.color = "#aa0000";
            messageEl.classList.add("visible");
            setTimeout(() => messageEl.classList.remove("visible"), 2000);
          });
      });
    }

    // apply to both tabs
    setupCopy(
      document.getElementById("copyButton"),
      output,
      document.getElementById("copyMessage")
    );
    setupCopy(
      document.getElementById("dcCopyButton"),
      dcOutput,
      document.getElementById("dcCopyMessage")
    );
  });
});

