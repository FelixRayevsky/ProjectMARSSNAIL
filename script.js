// ======================================
// ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК МАГАЗИНА
// ======================================

const shopTabs = document.querySelectorAll(".shop-tab");
const shopPanels = document.querySelectorAll(".shop-panel");
const earnButton = document.querySelector("#earnButton");
const upgradeTreeView = document.querySelector("#upgradeTreeView");
const terraformingView = document.querySelector("#terraformingView");
const sceneCaption = document.querySelector("#sceneCaption");

const sceneCopy = {
    snails: "Кликни по улитке, чтобы заработать",
    buildings: "Твоя улитка помогает строить колонию",
    upgrades: "Выбери развитие колонии на дереве",
    terraforming: "Пора изменить Красную планету"
};

function setScreen(screenName) {
    shopTabs.forEach(tab => {
        const selected = tab.dataset.tab === screenName;
        tab.classList.toggle("active", selected);
        tab.setAttribute("aria-current", selected ? "page" : "false");
    });
    shopPanels.forEach(panel => panel.classList.toggle("active", panel.id === screenName));

    document.body.dataset.screen = screenName;
    upgradeTreeView.hidden = screenName !== "upgrades";
    terraformingView.hidden = screenName !== "terraforming";
    earnButton.hidden = screenName === "upgrades" || screenName === "terraforming";
    sceneCaption.hidden = screenName === "upgrades" || screenName === "terraforming";
    sceneCaption.textContent = sceneCopy[screenName];
}

shopTabs.forEach(tab => {
    tab.addEventListener("click", () => {
        setScreen(tab.dataset.tab);
    });
});

setScreen("snails");

// Настройки пока содержат только удобный переключатель анимации.
const settingsDialog = document.querySelector("#settingsDialog");
document.querySelector("#settingsButton").addEventListener("click", () => settingsDialog.showModal());
document.querySelector("#reduceMotion").addEventListener("change", event => {
    document.body.classList.toggle("reduce-motion", event.target.checked);
});


// ======================================
// ИГРОВЫЕ РЕСУРСЫ
// ======================================

let moneyUE = 0;
let clickIncome = 1;
let passiveIncome = 0;
let water = 0;
let oxygen = 0;
let waterIncome = 0;
let oxygenIncome = 0;
let pyrolysisCompleted = false;

const moneyUECount = document.querySelector("#moneyUECount");
const moneyUERate = document.querySelector("#moneyUERate");
const waterResource = document.querySelector("#waterResource");
const waterCount = document.querySelector("#waterCount");
const waterRate = document.querySelector("#waterRate");
const oxygenResource = document.querySelector("#oxygenResource");
const oxygenCount = document.querySelector("#oxygenCount");
const oxygenRate = document.querySelector("#oxygenRate");
const snailButton = document.querySelector(".snail-button");

const snailCards = [...document.querySelectorAll("#snailsList .shop-card")];
const buildingCards = [...document.querySelectorAll("#buildingsList .building-card")];
const upgradeCards = [...document.querySelectorAll("#upgradesList .upgrade-card")];
const lockedUpgradesList = document.querySelector("#lockedUpgradesList");
const lockedUpgradeCount = document.querySelector("#lockedUpgradeCount");
const completedUpgradesList = document.querySelector("#completedUpgradesList");
const completedUpgradeCount = document.querySelector("#completedUpgradeCount");
const researchedNodeIds = new Set();
const nodePrerequisites = new Map([
    [1, []], [2, [1]], [3, [2]], [4, [3]],
    [44, [4]], [5, [44]], [24, [44]], [6, [44]], [45, [4]]
]);

snailCards.forEach(card => { card.hidden = true; });
buildingCards.forEach(card => { card.hidden = true; });
document.querySelectorAll("#terraforming .project-card").forEach(card => {
    card.hidden = true;
});

document.querySelectorAll(".shop-card").forEach(card => {
    const price = card.querySelector(".card-price");
    const button = card.querySelector(".buy-button");
    if (!button) return;

    card.classList.toggle("has-count", Boolean(card.querySelector(".snail-count")));
    const count = card.querySelector(".snail-count");
    if (count) count.textContent = `×${readNumber(count.textContent)}`;
    if (price && !button.contains(price)) {
        const label = document.createElement("span");
        label.className = "button-label";
        label.textContent = button.textContent.trim() || "Выполнить";
        price.textContent = price.textContent.replaceAll("moneyUE", "UE");
        button.replaceChildren(label, price);
    }
});


// ======================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ======================================

function readNumber(text) {
    const normalized = text.replace(/[\s\u00a0]/g, "");
    const match = normalized.match(/[0-9]+(?:[.,][0-9]+)?/);
    return match ? Number(match[0].replace(",", ".")) : 0;
}

function nodeCost(card) {
    return readNumber(card.querySelector(".card-price")?.textContent ?? "");
}

function isNodeAvailable(nodeId) {
    const parents = nodePrerequisites.get(nodeId);
    return parents !== undefined && parents.every(parentId => researchedNodeIds.has(parentId));
}

function unlockedNamesFor(nodeId) {
    const mapping = {
        2: { snails: ["Обычная улитка"] },
        44: { snails: ["Улитка-рабочий"] },
        5: { projects: ["pyrolysis"] },
        6: { buildings: ["Генератор кислорода"] },
        45: { buildings: ["Генератор воды"] }
    };
    return mapping[nodeId] ?? {};
}

function syncUnlockedItems() {
    const unlocked = new Map();
    researchedNodeIds.forEach(nodeId => {
        const targets = unlockedNamesFor(nodeId);
        Object.entries(targets).forEach(([kind, names]) => {
            if (!unlocked.has(kind)) unlocked.set(kind, new Set());
            names.forEach(name => unlocked.get(kind).add(name));
        });
    });

    snailCards.forEach(card => {
        const name = card.querySelector("h3")?.textContent.trim();
        card.hidden = !unlocked.get("snails")?.has(name);
    });
    buildingCards.forEach(card => {
        const name = card.querySelector("h3")?.textContent.trim();
        card.hidden = !unlocked.get("buildings")?.has(name);
    });
    document.querySelectorAll("#terraforming .project-card").forEach(card => {
        card.hidden = !unlocked.get("projects")?.has(card.dataset.projectId);
    });
    updateSnailIncomes();
    updateBuildingIncomes();
}

function refreshProgressionUI() {
    const availableIds = new Set();
    const visibleTreeIds = new Set(researchedNodeIds);

    upgradeCards.forEach(card => {
        const nodeId = Number(card.dataset.nodeId);
        const button = card.querySelector(".buy-button");
        const label = button.querySelector(".button-label");

        if (researchedNodeIds.has(nodeId)) {
            completedUpgradesList.appendChild(card);
            button.disabled = true;
            label.textContent = "Изучено";
            visibleTreeIds.add(nodeId);
        } else if (isNodeAvailable(nodeId)) {
            document.querySelector("#upgradesList").appendChild(card);
            availableIds.add(nodeId);
            visibleTreeIds.add(nodeId);
            button.disabled = moneyUE < nodeCost(card);
            label.textContent = "Купить";
        } else {
            lockedUpgradesList.appendChild(card);
            button.disabled = true;
            label.textContent = "Закрыто";
        }
    });

    lockedUpgradeCount.textContent = String(lockedUpgradesList.children.length);
    completedUpgradeCount.textContent = String(completedUpgradesList.children.length);
    syncUnlockedItems();
    renderTree(visibleTreeIds, researchedNodeIds);
}

function applyNodeEffect(nodeId) {
    switch (nodeId) {
        case 1:
            clickIncome += 1;
            break;
        case 3: {
            const commonSnail = snailCards.find(card => card.querySelector("h3")?.textContent.trim() === "Обычная улитка");
            if (commonSnail) commonSnail.dataset.researchMultiplier = "5";
            updateSnailIncomes();
            break;
        }
        case 4:
            clickIncome += 3;
            break;
        case 24:
            updateSnailIncomes();
            break;
    }
}

function purchaseNode(card) {
    const nodeId = Number(card.dataset.nodeId);
    const cost = nodeCost(card);
    if (!isNodeAvailable(nodeId) || moneyUE < cost) return;

    moneyUE -= cost;
    researchedNodeIds.add(nodeId);
    applyNodeEffect(nodeId);
    refreshProgressionUI();
    updateMoney();
}

function updateMoney() {
    moneyUECount.textContent = moneyUE.toFixed(2);
    updateBuyButtons();
}

function updateBuyButtons() {
    snailCards.forEach(card => {
        card.querySelector(".buy-button").disabled =
            moneyUE < Number(card.dataset.price);
    });
    buildingCards.forEach(card => {
        card.querySelector(".buy-button").disabled =
            card.hidden || moneyUE < Number(card.dataset.price);
    });
    upgradeCards.forEach(card => {
        const nodeId = Number(card.dataset.nodeId);
        card.querySelector(".buy-button").disabled =
            researchedNodeIds.has(nodeId) || !isNodeAvailable(nodeId) || moneyUE < nodeCost(card);
    });
}

function updatePassiveIncome() {
    const snailIncome = snailCards.reduce((total, card) => {
        return total +
            Number(card.dataset.count) *
            Number(card.dataset.currentIncome);
    }, 0);
    passiveIncome = snailIncome;

    moneyUERate.textContent = passiveIncome.toFixed(2);
}


// ======================================
// КЛИК ПО ГЛАВНОЙ УЛИТКЕ
// ======================================

earnButton.addEventListener("click", () => {
    moneyUE += clickIncome;
    updateMoney();

    const textEffect = document.createElement("span");
    textEffect.textContent = `+${clickIncome}`;
    textEffect.classList.add("click-income-effect");
    textEffect.style.left = `${25 + Math.random() * 40}%`;
    textEffect.style.top = `${25 + Math.random() * 40}%`;

    snailButton.appendChild(textEffect);
    textEffect.addEventListener("animationend", () => textEffect.remove());
});


// ======================================
// АНИМАЦИЯ ГЛАВНОЙ УЛИТКИ
// ======================================

snailButton.addEventListener("click", () => {
    snailButton.classList.remove("clicked");
    void snailButton.offsetWidth;
    snailButton.classList.add("clicked");
});

const snailEffects = [
    "clickEffect.png",
    "wowEffect.png",
    "curlEffect1.png",
    "curlEffect2.png",
    "curlEffect3.png",
    "curlEffect4.png",
    "mlgEffect.png"
];

snailButton.addEventListener("click", () => {
    const effect = document.createElement("img");

    const randomEffect =
        snailEffects[Math.floor(Math.random() * snailEffects.length)];

    effect.src = `assets/assetEffects/${randomEffect}`;
    effect.classList.add("snail-effect");
    effect.style.left = `${Math.random() * 80}%`;
    effect.style.top = `${10 + Math.random() * 65}%`;

    snailButton.appendChild(effect);
    effect.addEventListener("animationend", () => effect.remove());
});


// ======================================
// ЭФФЕКТЫ КНОПОК ПОКУПКИ
// ======================================

const buyEffects = ["ueEffect1.png", "ueEffect2.png", "ueEffect3.png"];

document.querySelectorAll(".buy-button").forEach(button => {
    button.addEventListener("click", () => {
        if (button.disabled) return;

        const effect = document.createElement("img");

        const randomEffect =
            buyEffects[Math.floor(Math.random() * buyEffects.length)];

        effect.src = `assets/assetEffects/${randomEffect}`;
        effect.classList.add("buy-effect");
        effect.style.left = `${10 + Math.random() * 45}%`;
        effect.style.top = `${10 + Math.random() * 35}%`;

        button.appendChild(effect);
        effect.addEventListener("animationend", () => effect.remove());
    });
});


// Эффекты узлов дерева подключим следующим этапом.

// ======================================
// ПЕРЕСЧЁТ ДОХОДА УЛИТОК
// ======================================

function updateSnailIncomes() {
    snailCards.forEach(card => {
        const baseIncome = Number(card.dataset.baseIncome);

        const individualMultiplier =
            Number(card.dataset.snailMultiplier);

        const isCommonSnail = card.querySelector("h3")?.textContent.trim() === "Обычная улитка";
        const researchMultiplier =
            (isCommonSnail ? Number(card.dataset.researchMultiplier ?? 1) : 1) *
            (researchedNodeIds.has(24) ? 2 : 1);

        const currentIncome =
            baseIncome *
            individualMultiplier *
            researchMultiplier;

        card.dataset.currentIncome = currentIncome;

        card.querySelector(".card-income").textContent =
            `1 улитка: +${currentIncome.toFixed(2)} UE/с`;
        card.querySelector(".card-total-income").textContent =
            `Все улитки: +${(Number(card.dataset.count) * currentIncome).toFixed(2)} UE/с`;
    });

    updatePassiveIncome();
}

function updateBuildingIncomes() {
    waterIncome = 0;
    oxygenIncome = 0;
    buildingCards.forEach(card => {
        const baseIncome = Number(card.dataset.baseIncome);
        const multiplier = Number(card.dataset.buildingMultiplier);
        const currentIncome = baseIncome * multiplier;
        card.dataset.currentIncome = String(currentIncome);
        const resourceType = card.dataset.resourceType;
        const resourceName = resourceType === "water" ? "воды" : "кислорода";
        const resourceRate = currentIncome * Number(card.dataset.count);
        if (resourceType === "water") waterIncome += resourceRate;
        if (resourceType === "oxygen") oxygenIncome += resourceRate;
        card.querySelector(".card-income").textContent =
            `1 генератор: +${currentIncome.toFixed(2)} ${resourceName}/сек`;
        card.querySelector(".card-total-income").textContent =
            `Все генераторы: +${resourceRate.toFixed(2)} ${resourceName}/сек`;
    });
    waterResource.hidden = waterIncome <= 0;
    oxygenResource.hidden = oxygenIncome <= 0;
    waterRate.textContent = waterIncome.toFixed(1);
    oxygenRate.textContent = oxygenIncome.toFixed(1);
    waterCount.textContent = water.toFixed(1);
    oxygenCount.textContent = oxygen.toFixed(1);
    updateProjectButton();
    updatePassiveIncome();
}


// ======================================
// ПОКУПКА УЛИТОК
// ======================================

snailCards.forEach(card => {
    const buyButton = card.querySelector(".buy-button");
    const countElement = card.querySelector(".snail-count");
    const priceElement = card.querySelector(".card-price");
    const incomeElement = card.querySelector(".card-income");
    const totalIncomeElement = document.createElement("span");
    totalIncomeElement.className = "card-total-income";
    incomeElement.insertAdjacentElement("afterend", totalIncomeElement);

    const baseIncome = readNumber(incomeElement.textContent);

    let price = readNumber(priceElement.textContent);
    let count = 0;
    let individualMultiplier = 1;

    card.dataset.count = "0";
    countElement.textContent = "×0";
    card.dataset.price = String(price);
    card.dataset.baseIncome = String(baseIncome);
    card.dataset.snailMultiplier = "1";
    card.dataset.currentIncome = String(baseIncome);

    buyButton.addEventListener("click", () => {
        if (moneyUE < price) return;

        moneyUE -= price;
        count += 1;

        // Со второй покупки доходность этого вида растёт на 10%
        if (count > 1) {
            individualMultiplier *= 1.1;
        }

        card.dataset.count = String(count);
        card.dataset.snailMultiplier =
            String(individualMultiplier);

        countElement.textContent =
            `×${count}`;

        // Следующая покупка дороже на 20%
        price = Number((price * 1.2).toFixed(2));

        card.dataset.price = String(price);

        priceElement.textContent =
            `${price.toFixed(2)} UE`;

        updateSnailIncomes();
        updateMoney();
    });
});

buildingCards.forEach(card => {
    const buyButton = card.querySelector(".buy-button");
    const countElement = card.querySelector(".snail-count");
    const priceElement = card.querySelector(".card-price");
    const incomeElement = card.querySelector(".card-income");
    const totalIncomeElement = card.querySelector(".card-total-income");
    const baseIncome = readNumber(incomeElement.textContent);
    const resourceType = card.querySelector("h3")?.textContent.trim() === "Генератор воды" ? "water" :
        card.querySelector("h3")?.textContent.trim() === "Генератор кислорода" ? "oxygen" : "";
    let price = readNumber(priceElement.textContent);
    let count = 0;
    let multiplier = 1;

    countElement.textContent = "×0";
    card.dataset.count = "0";
    card.dataset.price = String(price);
    card.dataset.baseIncome = String(baseIncome);
    card.dataset.resourceType = resourceType;
    card.dataset.buildingMultiplier = "1";
    card.dataset.currentIncome = String(baseIncome);
    totalIncomeElement.textContent = "Все постройки: +0.00 UE/с";

    buyButton.addEventListener("click", () => {
        if (card.hidden || moneyUE < price) return;
        moneyUE -= price;
        count += 1;
        if (count > 1) multiplier *= 1.1;

        card.dataset.count = String(count);
        card.dataset.buildingMultiplier = String(multiplier);
        countElement.textContent = `×${count}`;
        price = Number((price * 1.2).toFixed(2));
        card.dataset.price = String(price);
        priceElement.textContent = `${price.toFixed(2)} UE`;

        updateBuildingIncomes();
        updateMoney();
    });
});

const pyrolysisCard = document.querySelector('[data-project-id="pyrolysis"]');
const pyrolysisButton = pyrolysisCard.querySelector(".buy-button");
pyrolysisButton.addEventListener("click", () => {
    const waterCost = Number(pyrolysisCard.dataset.waterCost);
    const oxygenCost = Number(pyrolysisCard.dataset.oxygenCost);
    if (pyrolysisCompleted || water < waterCost || oxygen < oxygenCost) return;
    water -= waterCost;
    oxygen -= oxygenCost;
    moneyUE += Number(pyrolysisCard.dataset.reward);
    pyrolysisCompleted = true;
    pyrolysisCard.querySelector(".project-progress").textContent = "Выполнено: 1 / 1";
    pyrolysisCard.querySelector(".project-reward").textContent =
        `Проект завершён! +${Number(pyrolysisCard.dataset.reward)} UE`;
    updateBuildingIncomes();
    updateMoney();
});

function updateProjectButton() {
    if (!pyrolysisCard || !pyrolysisButton) return;
    const enoughResources = water >= Number(pyrolysisCard.dataset.waterCost) &&
        oxygen >= Number(pyrolysisCard.dataset.oxygenCost);
    pyrolysisButton.disabled = pyrolysisCompleted || !enoughResources;
    const label = pyrolysisButton.querySelector(".button-label");
    if (label) label.textContent = pyrolysisCompleted ? "Завершено" : "Запустить";
}

upgradeCards.forEach(card => {
    card.querySelector(".buy-button").addEventListener("click", () => purchaseNode(card));
});


// ======================================
// НАЧАЛЬНОЕ ОТОБРАЖЕНИЕ
// ======================================

updateSnailIncomes();
updateBuildingIncomes();
refreshProgressionUI();
updateBuyButtons();


// ======================================
// ПАССИВНЫЙ ДОХОД КАЖДУЮ СЕКУНДУ
// ======================================

setInterval(() => {
    moneyUE += passiveIncome;
    water += waterIncome;
    oxygen += oxygenIncome;
    updateMoney();
    waterCount.textContent = water.toFixed(1);
    oxygenCount.textContent = oxygen.toFixed(1);
    updateProjectButton();
}, 1000);


