import { colors } from "./colors.js";

/* =========================
   DOM ELEMENTS
========================= */
const settingsModal = document.querySelector(".settings-modal");
const colorsContainer = settingsModal.querySelector(".colors");
const tiersContainer = document.querySelector(".tiers");
const cardsContainer = document.querySelector(".cards");
const addElementBtn = document.getElementById("addElementBtn");
const elementImageInput = document.getElementById("elementImageInput");
const importImageBtn = document.getElementById("import-image-btn");
const exportBtn = document.getElementById("exportBtn");
const saveBtn = document.getElementById("saveBtn");
const loadBtn = document.getElementById("loadBtn");

/* =========================
   GLOBAL STATE
========================= */
let activeTier = null;
let activeTextElement = null;
let dragOverLock = null;

/* =========================
   DRAG & DROP SYSTEM
========================= */
const makeDraggableElement = (el) => {
  el.draggable = true;

  el.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", "");

    const img = el.querySelector("img");

    if (img) {
      e.dataTransfer.setDragImage(img, img.width / 2, img.height / 2);
    }

    el.classList.add("dragging");
  });

  el.addEventListener("dragend", () => el.classList.remove("dragging"));

  el.addEventListener("dragover", (e) => {
    e.preventDefault();
  });

  el.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith("image/")) return;

    handleImageFile(file, el);

    showToast("Image replaced!");
  });
};

const handleDragover = (e) => {
  e.preventDefault();

  const dragged = document.querySelector(".dragging");
  if (!dragged) return;

  const target = e.target.closest(".text-element");
  const container = e.target.closest(".items, .cards");

  if (!target || target === dragged || !container) return;

  const rect = target.getBoundingClientRect();
  const midX = rect.left + rect.width / 2;

  if (dragOverLock === target) return;
  dragOverLock = target;

  requestAnimationFrame(() => {
    if (!dragged.isConnected) return;

    if (e.clientX < midX) {
      container.insertBefore(dragged, target);
    } else {
      container.insertBefore(dragged, target.nextSibling);
    }

    dragOverLock = null;
  });
};

const handleDrop = (e) => e.preventDefault();

/* =========================
   TIER FUNCTIONS
========================= */
const resetTierImages = (tier) => {
  const items = tier.querySelectorAll(".items > *");
  items.forEach((node) => cardsContainer.appendChild(node));
};

const handleDeleteTier = () => {
  if (!activeTier) return;
  resetTierImages(activeTier);
  activeTier.remove();
  settingsModal.close();
};

const handleClearTier = () => {
  if (!activeTier) return;
  resetTierImages(activeTier);
  settingsModal.close();
};

const handlePrependTier = () => {
  if (!activeTier) return;
  tiersContainer.insertBefore(createTier(), activeTier);
  settingsModal.close();
};

const handleAppendTier = () => {
  if (!activeTier) return;
  tiersContainer.insertBefore(createTier(), activeTier.nextSibling);
  settingsModal.close();
};

const handleMoveTier = (tier, direction) => {
  const sibling = direction === "up" ? tier.previousElementSibling : tier.nextElementSibling;
  if (!sibling) return;
  const pos = direction === "up" ? "beforebegin" : "afterend";
  sibling.insertAdjacentElement(pos, tier);
};

const handleSettingsClick = (tier) => {
  activeTier = tier;
  activeTextElement = null;
  toggleTierMode(true);

  const labelEl = tier.querySelector(".label");
  settingsModal.querySelector(".tier-label").value = labelEl.innerText;

  const color = getComputedStyle(labelEl).getPropertyValue("--color");
  const colorInput = settingsModal.querySelector(`input[value="${color}"]`);
  if (colorInput) colorInput.checked = true;

  settingsModal.showModal();
};

/* =========================
   TIER CREATION
========================= */
const createTier = (label = "Change me") => {
  const tierColor = colors[tiersContainer.children.length % colors.length];
  const tier = document.createElement("div");
  tier.className = "tier";
  tier.innerHTML = `
    <div class="label" contenteditable="plaintext-only" style="--color:${tierColor}">
      <span>${label}</span>
    </div>
    <div class="items"></div>
    <div class="controls">
      <button class="settings" aria-label="Settings"><i class="bi bi-gear-fill"></i></button>
      <button class="moveup" aria-label="Move Up"><i class="bi bi-chevron-up"></i></button>
      <button class="movedown" aria-label="Move Down"><i class="bi bi-chevron-down"></i></button>
    </div>`;

  // Attach event listeners
  tier.querySelector(".settings").addEventListener("click", () => handleSettingsClick(tier));
  tier.querySelector(".moveup").addEventListener("click", () => handleMoveTier(tier, "up"));
  tier.querySelector(".movedown").addEventListener("click", () => handleMoveTier(tier, "down"));
  const itemsEl = tier.querySelector(".items");
  itemsEl.addEventListener("dragover", handleDragover);
  itemsEl.addEventListener("drop", handleDrop);

  itemsEl.addEventListener("drop", (e) => {
  e.preventDefault();
  e.stopPropagation();

  const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (!file.type.startsWith("image/")) return;

    handleImageFile(file, null, itemsEl);

    showToast("Image added to tier!");
  });

  itemsEl.addEventListener("dragover", (e) => {
    e.preventDefault();
    const dragged = document.querySelector(".dragging");
    if (dragged && itemsEl !== dragged.parentElement) {
      itemsEl.appendChild(dragged);
    }
  });

  return tier;
};



/* =========================
   INIT COLOR OPTIONS
========================= */
const initColorOptions = () => {
  colors.forEach((color) => {
    const label = document.createElement("label");
    label.style.setProperty("--color", color);
    label.innerHTML = `<input type="radio" name="color" value="${color}"/>`;
    colorsContainer.appendChild(label);
  });
};

/* =========================
   DEFAULT TIERS
========================= */
const initDefaultTiers = () => {
  ["S", "A", "B", "C", "D"].forEach((label) => {
    tiersContainer.appendChild(createTier(label));
  });
};

/* =========================
   TEXT ELEMENT FUNCTIONS
========================= */
function createUnifiedElement(appendToCards = true) {
  const div = document.createElement("div");
  div.className = "text-element";

  const span = document.createElement("span");
  span.className = "text-content";
  span.textContent = "Text";

  div.appendChild(span);

  div.addEventListener("click", () => openTextEditor(div));
  makeDraggableElement(div);

  if (appendToCards) {
    cardsContainer.appendChild(div);
    cardsContainer.scrollLeft = cardsContainer.scrollWidth;
  }

  return div;
}

function openTextEditor(el) {
  activeTextElement = el;
  activeTier = null;
  toggleTierMode(false);

  const textInput = settingsModal.querySelector(".text-element-input");
  const span = el.querySelector(".text-content");
  textInput.value = span.textContent;

  const currentColor = getComputedStyle(el).backgroundColor;
  const hex = rgbToHex(currentColor);
  const colorInput = settingsModal.querySelector(`input[value="${hex}"]`);
  if (colorInput) colorInput.checked = true;

  settingsModal.showModal();
}

function rgbToHex(rgb) {
  const nums = rgb.match(/\d+/g)?.map(Number) ?? [0, 0, 0];
  return "#" + nums.map((x) => x.toString(16).padStart(2, "0")).join("");
}

function toggleTierMode(isTierMode) {
  const tierControls = settingsModal.querySelectorAll("#delete, #clear, #prepend, #append, .tier-label");
  const textControls = settingsModal.querySelectorAll(".text-element-input, #delete-text-element, #import-image-btn");

  tierControls.forEach(el => el.style.display = isTierMode ? "block" : "none");
  textControls.forEach(el => el.style.display = isTierMode ? "none" : "block");
}

function handleImageFile(file, targetEl = null, targetContainer = null) {
  const reader = new FileReader();

  reader.onload = (event) => {
    const imageUrl = `url(${event.target.result})`;

    if (targetEl && targetEl.classList.contains("text-element")) {
      targetEl.style.backgroundImage = imageUrl;
      targetEl.style.backgroundColor = "#222";
      return;
    }

    const el = createUnifiedElement(false);

    el.querySelector(".text-content").textContent = "";
    el.style.backgroundImage = imageUrl;
    el.style.backgroundColor = "#222";

    if (targetContainer) {
      targetContainer.appendChild(el);
    } else {
      cardsContainer.appendChild(el);
    }

    requestAnimationFrame(() => autoFitText(el));
  };

  reader.readAsDataURL(file);
}

/* =========================
   AUTO-FIT TEXT
========================= */
function autoFitText(box) {
  const textEl = box.querySelector(".text-content");
  const maxHeight = box.clientHeight - 4;
  const maxWidth = box.clientWidth - 4;

  let fontSize = 20;
  const minFontSize = 6;
  textEl.style.fontSize = fontSize + "px";

  while ((textEl.scrollHeight > maxHeight || textEl.scrollWidth > maxWidth) && fontSize > minFontSize) {
    fontSize -= 0.5;
    textEl.style.fontSize = fontSize + "px";
  }

  return textEl.scrollHeight > maxHeight || textEl.scrollWidth > maxWidth;
}

/* =========================
   EVENT LISTENERS
========================= */

// Add new text element
addElementBtn.addEventListener("click", () => {
  const el = createUnifiedElement();
  openTextEditor(el);
});

// Modal background click
settingsModal.addEventListener("click", (e) => {
  if (e.target === settingsModal) settingsModal.close();
  else {
    const actionMap = {
      delete: handleDeleteTier,
      clear: handleClearTier,
      prepend: handlePrependTier,
      append: handleAppendTier,
      "delete-text-element": () => {
        if (!activeTextElement) return;
        activeTextElement.remove();
        settingsModal.close();
      },
    };
    const action = e.target.id;
    if (actionMap[action]) actionMap[action]();
  }
});

// Reset active states on modal close
settingsModal.addEventListener("close", () => {
  activeTier = null;
  activeTextElement = null;
});

// Tier label live edit
settingsModal.querySelector(".tier-label").addEventListener("input", (e) => {
  if (!activeTier) return;
  activeTier.querySelector(".label span").textContent = e.target.value;
});

// Color picker
colorsContainer.addEventListener("change", (e) => {
  const color = e.target.value;
  if (activeTextElement) {
    activeTextElement.style.backgroundColor = color;
  }
  if (activeTier) activeTier.querySelector(".label").style.setProperty("--color", color);
});

// Drop image to tier
cardsContainer.addEventListener("dragover", (e) => {
  e.preventDefault();

  const dragged = document.querySelector(".dragging");
  if (!dragged) return;

  const target = e.target.closest(".text-element");

  // Empty container
  if (!target) {
    cardsContainer.appendChild(dragged);
    return;
  }

  // Ignore self
  if (target === dragged) return;

  const rect = target.getBoundingClientRect();
  const midX = rect.left + rect.width / 2;

  if (e.clientX < midX) {
    cardsContainer.insertBefore(dragged, target);
  } else {
    cardsContainer.insertBefore(dragged, target.nextSibling);
  }
});

cardsContainer.addEventListener("drop", (e) => {
  e.preventDefault();
  e.stopPropagation();

  // Desktop image drop support
  const files = e.dataTransfer.files;

  if (files && files.length > 0) {
    const file = files[0];

    if (file.type.startsWith("image/")) {
      handleImageFile(file, null, cardsContainer);
      showToast("Image added from desktop!");
    }
  }
});

// Image import
importImageBtn.addEventListener("click", () => elementImageInput.click());
elementImageInput.addEventListener("change", (e) => {
  if (!activeTextElement) return;
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    activeTextElement.style.backgroundImage = `url(${event.target.result})`;
  };
  reader.readAsDataURL(file);
});

// Text input live update
settingsModal.querySelector(".text-element-input").addEventListener("input", (e) => {
  if (!activeTextElement) return;

  const span = activeTextElement.querySelector(".text-content");

  const oldValue = span.dataset.lastValid || "";
  const newValue = e.target.value;

  span.textContent = newValue;

  const overflow = autoFitText(activeTextElement);

  if (overflow) {
    span.textContent = oldValue;
    e.target.value = oldValue;

    activeTextElement.classList.add("text-limit-warning");
    setTimeout(() => activeTextElement.classList.remove("text-limit-warning"), 300);
  } else {
    span.dataset.lastValid = newValue;
  }
});

/* =========================
   EXPORT, SAVE & LOAD
========================= */
// Export as PNG
exportBtn.addEventListener("click", async () => {
  const controls = tiersContainer.querySelectorAll(".controls");
  controls.forEach(c => c.style.display = "none");

  const canvas = await html2canvas(tiersContainer, {
    scale: 3,
    backgroundColor: "#27272a",
    scrollY: -window.scrollY,
  });

  controls.forEach(c => c.style.display = "");
  const link = document.createElement("a");
  link.download = "tierlist.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

// Save tierlist
saveBtn.addEventListener("click", () => {
  const data = { tiers: [], cards: [] };

  document.querySelectorAll(".tier").forEach(tier => {
    const tierData = {
      label: tier.querySelector(".label span").textContent,
      color: tier.querySelector(".label").style.getPropertyValue("--color"),
      items: []
    };
    tier.querySelectorAll(".items > *").forEach(el => {
      tierData.items.push({
        text: el.querySelector(".text-content")?.textContent || "",
        bgColor: el.style.backgroundColor || "#222",
        bgImage: el.style.backgroundImage || ""
      });
    });
    data.tiers.push(tierData);
  });

  Array.from(cardsContainer.children).forEach(el => {
    data.cards.push({
      text: el.querySelector(".text-content")?.textContent || "",
      bgColor: el.style.backgroundColor || "#222",
      bgImage: el.style.backgroundImage || ""
    });
  });

  localStorage.setItem("tierlist-save", JSON.stringify(data));
  showToast("Tierlist saved!");
});

// Load tierlist
loadBtn.addEventListener("click", () => {
  const saved = localStorage.getItem("tierlist-save");
  if (!saved) return alert("No saved tierlist found!");

  let data;
  try {
    data = JSON.parse(saved);
  } catch {
    alert("Save data is corrupted!");
    return;
  }

  if (!data.tiers) {
    alert("Invalid save format!");
    return;
  }

  tiersContainer.innerHTML = "";
  cardsContainer.innerHTML = "";

  // Load tiers
  data.tiers.forEach(t => {
    const tier = createTier(t.label);
    tier.querySelector(".label").style.setProperty("--color", t.color);

    t.items.forEach(item => {
      const el = createUnifiedElement(false);

      el.querySelector(".text-content").textContent = item.text || "";
      el.style.backgroundColor = item.bgColor || "#222";

      if (item.bgImage && item.bgImage !== "none") {
        el.style.backgroundImage = item.bgImage;
      }

      tier.querySelector(".items").appendChild(el);

      requestAnimationFrame(() => autoFitText(el));
    });

    tiersContainer.appendChild(tier);
  });

  // Load cards
  if (data.cards) {
    data.cards.forEach(item => {
      const el = createUnifiedElement(false);

      el.querySelector(".text-content").textContent = item.text || "";
      el.style.backgroundColor = item.bgColor || "#222";

      if (item.bgImage && item.bgImage !== "none") {
        el.style.backgroundImage = item.bgImage;
      }

      cardsContainer.appendChild(el);

      requestAnimationFrame(() => autoFitText(el));
    });
  }

  showToast("Tierlist loaded!");
});

/* =========================
   INITIALIZATION
========================= */
initDefaultTiers();
initColorOptions();


const templateBtn = document.getElementById("templateBtn");
const templateSection = document.getElementById("templateSection");

let currentView = null;

function toggleView(view) {
  if (currentView === view) {
    templateSection.style.display = "none";
    currentView = null;
    return;
  }

  templateSection.style.display = "none";

  if (view === "template") templateSection.style.display = "block";

  currentView = view;
}

templateBtn.addEventListener("click", () => toggleView("template"));



const templates = [
  {
  name: "Default",
  tiers: [
    { label: "S", color: colors[0] },
    { label: "A", color: colors[1] },
    { label: "B", color: colors[2] },
    { label: "C", color: colors[3] },
    { label: "D", color: colors[4] },
  ],
  cards: [

  ]
},

  {
  name: "Food",
  tiers: [
    { label: "Bra", color: colors[0] },
    { label: "A", color: colors[6] },
    { label: "B", color: colors[8] },
    { label: "C", color: colors[3] },
    { label: "D", color: colors[4] },
  ],
  cards: [
    { text: "pizza", color: colors[0] },
  ]
},

  {
  name: "Anime Tier List",
  tiers: [
    { label: "S", color: colors[0] },
    { label: "A", color: colors[1] }
  ],
  cards: [
    { text: "Naruto", color: colors[0] },
    { text: "That One Guy", color: colors[6] }
  ]
},

{
    name: "One Piece new",
    tiers: [
      { label: "S", color: colors[0] }, 
      { label: "A", color: colors[1] },
      { label: "B", color: colors[2] }
    ],
    cards: [
      { text: "Luffy", bgImage: "./images/luffy.jpg" },
      { text: "Naruto", color: colors[0] }
    ]
}

];

const templateList = document.getElementById("templateList");

templates.forEach((template) => {
  const btn = document.createElement("button");
  btn.className = "template-btn";
  btn.textContent = template.name;

  btn.addEventListener("click", () => loadTemplate(template));

  templateList.appendChild(btn);
});

function createElementFromData(item) {
  const el = createUnifiedElement(false);

  if (item.text) {
    el.querySelector(".text-content").textContent = item.text;
  }

  if (item.color) {
    el.style.backgroundColor = item.color;
  }

  if (item.bgImage) {
    el.style.backgroundImage = `url(${item.bgImage})`;
  }

  return el;
}

function loadTemplate(template) {
  tiersContainer.innerHTML = "";
  cardsContainer.innerHTML = "";

  // Create tiers
  template.tiers.forEach(t => {
    const tier = createTier(t.label);

    if (t.color) {
      tier.querySelector(".label").style.setProperty("--color", t.color);
    }

    if (t.items) {
      t.items.forEach(item => {
        const el = createElementFromData(item);
        tier.querySelector(".items").appendChild(el);
      });
    }

    tiersContainer.appendChild(tier);
  });

  // Create cards
  if (template.cards) {
    template.cards.forEach(item => {
      const el = createElementFromData(item);
      cardsContainer.appendChild(el);
    });
  }

}

const toast = document.getElementById("toast");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toast._timeout);
  toast._timeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 2000);
}

const tourOverlay = document.getElementById("tourOverlay");
const tourHighlight = document.getElementById("tourHighlight");
const tourText = document.getElementById("tourText");
const tourTooltip = document.getElementById("tourTooltip");
const startTourBtn = document.getElementById("startTourBtn");

const tourNext = document.getElementById("tourNext");
const tourPrev = document.getElementById("tourPrev");
const tourSkip = document.getElementById("tourSkip");

let tourIndex = 0;


startTourBtn.addEventListener("click", startTour);

const tourSteps = [
  {
    element: ".tiers",
    text: "This is your Tier List. Drag elements into different rows to rank them from best to worst."
  },
  {
    element: ".label",
    text: "Click a tier label to rename it. You can use custom names like 'Best', 'Mid', or 'Trash'."
  },
  {
    element: ".settings",
    text: "Use the settings button to change row colors, rename rows, clear rows, delete rows, or add new rows above and below."
  },
  {
    element: ".moveup",
    text: "Use these arrows to move rows higher or lower in the tier list."
  },
  {
    element: "#addElementBtn",
    text: "Click here to create a new element. Elements can contain text or images."
  },
  {
    element: ".cards",
    text: "New elements appear here before being ranked into the tier list."
  },
  {
    element: ".cards",
    text: "Drag and drop elements between rows to rank them."
  },
  {
    element: ".tiers",
    text: "You can also drag images directly from your computer into the tier list to instantly create image elements."
  },
  {
    element: "#templateBtn",
    text: "Open Templates to quickly load premade tier lists."
  },
  {
    element: "#saveBtn",
    text: "Save your current tier list so you can continue editing later."
  },
  {
    element: "#loadBtn",
    text: "Load your previously saved tier list from your browser."
  },
  {
    element: "#exportBtn",
    text: "Export your finished tier list as an image you can share online or save to your device."
  },
  {
    element: ".tiers",
    text: "That's it! Start ranking your items by dragging them into different tiers."
  }
];

function startTour() {
  tourIndex = 0;
  tourOverlay.classList.remove("hidden");
  showStep();
}

function updateHighlight() {
  const step = tourSteps[tourIndex];
  const el = document.querySelector(step.element);

  if (!el) return;

  const rect = el.getBoundingClientRect();

  // highlight box
  tourHighlight.style.position = "fixed";
  tourHighlight.style.width = rect.width + "px";
  tourHighlight.style.height = rect.height + "px";
  tourHighlight.style.left = rect.left + "px";
  tourHighlight.style.top = rect.top + "px";

  // tooltip position
  tourTooltip.style.position = "fixed";
  tourTooltip.style.left =
    rect.left + rect.width / 2 - tourTooltip.offsetWidth / 2 + "px";

  tourTooltip.style.top =
    rect.top + rect.height + 10 + "px";
}

function showStep() {
  const step = tourSteps[tourIndex];
  const el = document.querySelector(step.element);

  if (!el) return;

  tourText.textContent = step.text;

  requestAnimationFrame(updateHighlight);
}

tourPrev.onclick = () => {
  if (tourIndex > 0) {
    tourIndex--;
    showStep();
  }
};

window.addEventListener("resize", updateHighlight);
window.addEventListener("scroll", updateHighlight, true);

tourSkip.onclick = endTour;

function endTour() {
  tourOverlay.classList.add("hidden");
}

tourNext.onclick = () => {
  if (tourIndex < tourSteps.length - 1) {
    tourIndex++;
    showStep();
  } else {
    endTour();
  }
};