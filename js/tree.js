// Пустая карта из 60 узлов, перенесённая с блок-схемы пользователя.
// Координаты нужны только для раскладки; названий, цен и эффектов пока нет.
const treeNodeData = [
    [1,"upgrade",50,60],[2,"opening",50,160],[3,"upgrade",50,260],[4,"upgrade",50,360],
    [5,"opening",8,570],[6,"opening",48,570],[7,"opening",70,570],[8,"upgrade",8,670],
    [9,"upgrade",8,770],[10,"upgrade",8,870],[11,"opening",8,970],[12,"upgrade",48,670],
    [13,"upgrade",48,770],[14,"opening",48,870],[15,"upgrade",70,670],[16,"opening",58,770],
    [17,"upgrade",35,870],[18,"opening",42,970],[19,"upgrade",42,1070],[20,"upgrade",55,870],
    [21,"upgrade",55,970],[22,"upgrade",68,870],[23,"opening",75,970],[24,"upgrade",28,570],
    [25,"upgrade",28,670],[26,"opening",28,770],[27,"opening",93,570],[28,"upgrade",93,670],
    [29,"upgrade",93,770],[30,"upgrade",93,870],[31,"opening",93,970],[32,"upgrade",28,970],
    [33,"opening",28,1070],[34,"opening",28,1170],[35,"opening",28,1270],[36,"upgrade",8,1070],
    [37,"upgrade",8,1170],[38,"upgrade",55,1070],[39,"upgrade",55,1170],[40,"upgrade",42,1170],
    [41,"upgrade",75,1070],[42,"upgrade",75,1170],[43,"opening",55,1270],[44,"opening",28,470],
    [45,"opening",74,470],[46,"upgrade",93,1070],[47,"upgrade",93,1170],[48,"opening",93,1270],
    [49,"upgrade",93,1370],[50,"upgrade",93,1470],[51,"opening",93,1570],[52,"opening",8,1270],
    [53,"upgrade",8,1370],[54,"upgrade",8,1470],[55,"opening",8,1570],[56,"upgrade",55,1370],
    [57,"opening",55,1470],[58,"opening",55,1570],[59,"opening",78,770],[60,"opening",84,820]
];

const treeEdges = [
    [1,2],[2,3],[3,4],[4,44],[4,45],
    [44,5],[44,24],[44,6],[5,8],[8,9],[9,10],[10,11],[11,36],[36,37],[37,52],[52,53],[53,54],[54,55],
    [24,25],[25,26],[6,12],[12,13],[13,14],
    [45,7],[45,27],[7,15],[15,16],[15,59],[15,60],
    [16,17],[16,20],[16,22],[17,18],[18,19],[19,40],[20,21],[21,38],[38,39],[22,23],[23,41],[41,42],
    [40,43],[39,43],[42,43],[43,56],[56,57],[57,58],
    [27,28],[28,29],[29,30],[30,31],[31,46],[46,47],[47,48],[48,49],[49,50],[50,51],
    [26,32],[14,32],[32,33],[33,34],[34,35]
];

const treeNodeLayer = document.querySelector("#treeNodeLayer");
const treeConnections = document.querySelector("#treeConnections");
const treeNodeById = new Map(treeNodeData.map(([id, type, x, y]) => [id, { id, type, x, y }]));
const svgNamespace = "http://www.w3.org/2000/svg";

function renderTree(visibleIds, researchedIds) {
    treeConnections.replaceChildren();
    treeNodeLayer.replaceChildren();

    treeEdges.forEach(([fromId, toId]) => {
        if (!visibleIds.has(fromId) || !visibleIds.has(toId)) return;
        const from = treeNodeById.get(fromId);
        const to = treeNodeById.get(toId);
        const connector = document.createElementNS(svgNamespace, "path");
        const bendY = Math.round((from.y + to.y) / 2);
        connector.setAttribute("d", from.x === to.x
            ? `M ${from.x} ${from.y} V ${to.y}`
            : `M ${from.x} ${from.y} V ${bendY} H ${to.x} V ${to.y}`);
        treeConnections.appendChild(connector);
    });

    treeNodeData.forEach(([id, type, x, y]) => {
        if (!visibleIds.has(id)) return;
        const node = document.createElement("button");
        const isOpening = type === "opening";
        const isResearched = researchedIds.has(id);
        const card = document.querySelector(`.upgrade-card[data-node-id="${id}"]`);
        const title = card?.querySelector("h3")?.textContent;
        node.type = "button";
        node.className = `tree-node ${isOpening ? "opening-node" : "upgrade-node"}${isResearched ? " researched-node" : ""}`;
        node.textContent = isOpening
            ? `${id} · ОТКРЫТИЕ${isResearched ? " ✓" : ""}`
            : `${id}${isResearched ? " ✓" : ""}`;
        node.dataset.nodeId = String(id);
        node.setAttribute("aria-label", `Узел ${id}: ${isOpening ? "открытие" : "улучшение"}${isResearched ? ", изучено" : ""}`);
        node.title = title ? `${id} — ${title}` : `Узел ${id}`;
        node.style.left = `${x}%`;
        node.style.top = `${y}px`;
        node.addEventListener("click", () => {
            if (!card) return;
            if (document.body.dataset.screen !== "upgrades") {
                document.querySelector('[data-tab="upgrades"]').click();
            }
            const details = card.closest("details");
            if (details) details.open = true;
            card.scrollIntoView({ behavior: "smooth", block: "center" });
            card.classList.add("highlight-card");
            window.setTimeout(() => card.classList.remove("highlight-card"), 1200);
        });
        treeNodeLayer.appendChild(node);
    });
}


