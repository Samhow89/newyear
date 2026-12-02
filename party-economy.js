(() => {
  const STORAGE_KEY = "sam-party-arcade-economy-v1";
  const STARTER_CHARACTER = "brad";
  const DAILY_BONUS = 3;
  const characters = [
    { id: "brad", name: "Brad", image: "bouncer.png", price: 0 },
    { id: "ben", name: "Ben Innes", image: "dj.png", price: 75 },
    { id: "sam", name: "Sam Sheppard", image: "coaster.png", price: 95 },
    { id: "short-hair", name: "Short Hair", image: "paramedic.png", price: 120 },
    { id: "amanda", name: "Amanda", image: "amanda.png", price: 150 },
    { id: "scott", name: "Scott", image: "scott.png", price: 185 },
    { id: "shawn", name: "Shawn", image: "shawn.png", price: 225 },
    { id: "jude", name: "Coaster Jude", image: "jude.png", price: 275 }
  ];
  const charactersById = new Map(characters.map((character) => [character.id, character]));
  const souvenirs = [
    { id: "brad-clipboard", name: "Brad's Laminated Clipboard", icon: "📋", price: 35, description: "One tick on this and you are officially on a list." },
    { id: "ben-setlist", name: "Ben's Emergency Setlist", icon: "🎵", price: 50, description: "Every song somehow ends with Auld Lang Syne." },
    { id: "poulton-cone", name: "Official Poulton Traffic Cone", icon: "🚧", price: 65, description: "Signed by absolutely nobody. It is a cone." },
    { id: "snack-fast-pass", name: "Snack Table Fast Pass", icon: "🥨", price: 80, description: "Skip the queue, unless Nan is there. Nan outranks the pass." },
    { id: "scott-camera-battery", name: "Scott's Camera Battery", icon: "📷", price: 95, description: "It is on 0%, but the thumbnail is incredible." },
    { id: "jude-coaster", name: "Coaster Jude's Commemorative Coaster", icon: "🎢", price: 120, description: "Not an actual ride. Jude will explain the difference." }
  ];
  const souvenirsById = new Map(souvenirs.map((souvenir) => [souvenir.id, souvenir]));
  const gardenFlowers = [
    { id: "sunshine-daisy", name: "Brad's Boundary Daisy", icon: "🌼", price: 12, description: "Grows in a strict line and refuses to discuss the neighbours." },
    { id: "bassline-tulip", name: "Ben's Bassline Tulip", icon: "🌷", price: 20, description: "Bobs gently to a beat only it can hear." },
    { id: "authority-sunflower", name: "Sunflower of Questionable Authority", icon: "🌻", price: 30, description: "Has appointed itself supervisor of the garden." },
    { id: "apology-rose", name: "Emergency Apology Rose", icon: "🌹", price: 45, description: "For when you have accidentally stood on Martin's rake." },
    { id: "vibe-hyacinth", name: "Unlicensed Vibes Hyacinth", icon: "🪻", price: 60, description: "Smells faintly of a party playlist nobody approved." },
    { id: "chris-coin-bloom", name: "Chris Coin Chrysanthemum", icon: "🏵️", price: 85, description: "Martin insists it is legal tender. The bank disagrees." }
  ];
  const gardenFlowersById = new Map(gardenFlowers.map((flower) => [flower.id, flower]));

  function reportError(message, error) {
    console.error(message, error);
    document.querySelectorAll("[data-economy-status]").forEach((element) => {
      element.textContent = message;
      element.dataset.kind = "error";
    });
    window.dispatchEvent(new CustomEvent("party-economy-error", { detail: { message } }));
  }

  function readState() {
    let raw;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      reportError("Chris Coin saving is unavailable in this browser. Your balance could not be loaded.", error);
      return null;
    }

    if (raw === null) {
      const initialState = {
        version: 1,
        coins: 0,
        unlocked: [STARTER_CHARACTER],
        lastDailyClaim: "",
        souvenirs: [],
        garden: []
      };
      return writeState(initialState) ? initialState : null;
    }

    try {
      const stored = JSON.parse(raw);
      const validUnlocks = Array.isArray(stored.unlocked)
        && stored.unlocked.length > 0
        && stored.unlocked.includes(STARTER_CHARACTER)
        && stored.unlocked.every((id) => charactersById.has(id));
      const validSouvenirs = stored.souvenirs === undefined
        || (Array.isArray(stored.souvenirs) && stored.souvenirs.every((id) => souvenirsById.has(id)));
      const validGarden = stored.garden === undefined
        || (Array.isArray(stored.garden) && stored.garden.every((id) => gardenFlowersById.has(id)));
      if (
        stored.version !== 1
        || !Number.isSafeInteger(stored.coins)
        || stored.coins < 0
        || !validUnlocks
        || !validSouvenirs
        || !validGarden
        || (typeof stored.lastDailyClaim !== "string")
      ) {
        throw new Error("Saved Chris Coin data is not in the expected format.");
      }
      return {
        version: 1,
        coins: stored.coins,
        unlocked: [...new Set(stored.unlocked)],
        lastDailyClaim: stored.lastDailyClaim,
        souvenirs: [...new Set(stored.souvenirs || [])],
        garden: [...(stored.garden || [])]
      };
    } catch (error) {
      reportError("Saved Chris Coin data could not be read. Clear this site's saved data to start a new account.", error);
      return null;
    }
  }

  function writeState(state) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      reportError("Chris Coin changes could not be saved. Check that browser storage is enabled.", error);
      return false;
    }
  }

  function setStatus(message, kind) {
    document.querySelectorAll("[data-economy-status]").forEach((element) => {
      element.textContent = message;
      element.dataset.kind = kind || "success";
    });
  }

  function renderCharacterLocks(container, state) {
    container.querySelectorAll("[data-character-id]").forEach((button) => {
      const character = charactersById.get(button.dataset.characterId);
      const unlocked = Boolean(state && character && state.unlocked.includes(character.id));
      button.disabled = !unlocked;
      button.setAttribute("aria-disabled", String(!unlocked));
      button.classList.toggle("is-locked", !unlocked);
      let label = button.querySelector("[data-lock-label]");
      if (!unlocked && character) {
        if (!label) {
          label = document.createElement("small");
          label.dataset.lockLabel = "";
          label.className = "economy-lock-label";
          button.appendChild(label);
        }
        label.textContent = state ? `🔒 ${character.price} Chris Coins` : "🔒 Account unavailable";
      } else if (label) {
        label.remove();
      }
    });
  }

  function refresh() {
    const state = readState();
    document.querySelectorAll("[data-coin-balance]").forEach((element) => {
      element.textContent = state ? String(state.coins) : "Unavailable";
    });
    document.querySelectorAll("[data-character-picker]").forEach((container) => {
      renderCharacterLocks(container, state);
    });
    window.dispatchEvent(new CustomEvent("party-economy-updated", {
      detail: state
        ? {
          coins: state.coins,
          unlocked: [...state.unlocked],
          souvenirs: [...state.souvenirs],
          garden: [...state.garden]
        }
        : null
    }));
    return state;
  }

  function commit(state) {
    if (!writeState(state)) return false;
    refresh();
    return true;
  }

  function todayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  const api = {
    dailyBonus: DAILY_BONUS,
    characters: characters.map((character) => ({ ...character })),
    souvenirs: souvenirs.map((souvenir) => ({ ...souvenir })),
    gardenFlowers: gardenFlowers.map((flower) => ({ ...flower })),
    getState() {
      return readState();
    },
    getUnlockedCharacters() {
      const state = readState();
      return state ? characters.filter((character) => state.unlocked.includes(character.id)) : [];
    },
    isUnlocked(id) {
      const state = readState();
      return Boolean(state && state.unlocked.includes(id));
    },
    priceFor(id) {
      const character = charactersById.get(id);
      return character ? character.price : null;
    },
    refresh,
    notify: setStatus,
    addCoins(amount, reason) {
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        reportError("A Chris Coin reward was rejected because its amount was invalid.");
        return false;
      }
      const state = readState();
      if (!state) return false;
      state.coins += amount;
      if (!commit(state)) return false;
      const coinWord = amount === 1 ? "Chris Coin" : "Chris Coins";
      setStatus(`+${amount} ${coinWord}${reason ? ` — ${reason}` : ""}`, "success");
      return true;
    },
    spendCoins(amount, reason) {
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        reportError("A Chris Coin purchase was rejected because its cost was invalid.");
        return { ok: false, reason: "invalid-amount" };
      }
      const state = readState();
      if (!state) return { ok: false, reason: "storage" };
      if (state.coins < amount) {
        return { ok: false, reason: "not-enough-coins", balance: state.coins, price: amount };
      }
      state.coins -= amount;
      if (!commit(state)) return { ok: false, reason: "storage" };
      setStatus(`Spent ${amount} Chris Coins${reason ? ` — ${reason}` : ""}.`, "success");
      return { ok: true, state };
    },
    purchaseCharacter(id) {
      const character = charactersById.get(id);
      if (!character) return { ok: false, reason: "unknown-character" };
      const state = readState();
      if (!state) return { ok: false, reason: "storage" };
      if (state.unlocked.includes(id)) return { ok: false, reason: "already-owned", state };
      if (state.coins < character.price) {
        return { ok: false, reason: "not-enough-coins", balance: state.coins, price: character.price };
      }
      state.coins -= character.price;
      state.unlocked.push(id);
      if (!commit(state)) return { ok: false, reason: "storage" };
      setStatus(`${character.name} unlocked. Please use this power irresponsibly.`, "success");
      return { ok: true, state };
    },
    purchaseSouvenir(id) {
      const souvenir = souvenirsById.get(id);
      if (!souvenir) return { ok: false, reason: "unknown-souvenir" };
      const state = readState();
      if (!state) return { ok: false, reason: "storage" };
      if (state.souvenirs.includes(id)) return { ok: false, reason: "already-owned", state };
      if (state.coins < souvenir.price) {
        return { ok: false, reason: "not-enough-coins", balance: state.coins, price: souvenir.price };
      }
      state.coins -= souvenir.price;
      state.souvenirs.push(id);
      if (!commit(state)) return { ok: false, reason: "storage" };
      setStatus(`${souvenir.name} added to your collection. Brad has filed it under "evidence".`, "success");
      return { ok: true, state };
    },
    purchaseFlower(id) {
      const flower = gardenFlowersById.get(id);
      if (!flower) return { ok: false, reason: "unknown-flower" };
      const state = readState();
      if (!state) return { ok: false, reason: "storage" };
      if (state.coins < flower.price) {
        return { ok: false, reason: "not-enough-coins", balance: state.coins, price: flower.price };
      }
      state.coins -= flower.price;
      state.garden.push(id);
      if (!commit(state)) return { ok: false, reason: "storage" };
      setStatus(`${flower.name} planted. Martin has inspected the soil and nodded once.`, "success");
      return { ok: true, state };
    },
    claimDailyBonus() {
      const state = readState();
      if (!state) return { ok: false, reason: "storage" };
      if (state.lastDailyClaim === todayKey()) return { ok: false, reason: "already-claimed", state };
      state.coins += DAILY_BONUS;
      state.lastDailyClaim = todayKey();
      if (!commit(state)) return { ok: false, reason: "storage" };
      setStatus(`Daily drop claimed: +${DAILY_BONUS} Chris Coins. The economy remains unsupervised.`, "success");
      return { ok: true, state };
    }
  };

  window.PartyEconomy = api;
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null) refresh();
  });
  refresh();
})();
