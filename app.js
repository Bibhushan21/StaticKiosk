const searchInput = document.getElementById("searchInput");
const productList = document.getElementById("productList");
const resultCount = document.getElementById("resultCount");
const emptyState = document.getElementById("emptyState");

let debounceTimer = null;
let allProducts = [];

function formatMoney(value) {
    return new Intl.NumberFormat("de-DE", {
        style: "currency",
        currency: "EUR",
        maximumFractionDigits: 2
    }).format(value);
}

function parseProductsCsv(csvText) {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) {
        return [];
    }

    const headers = lines[0].replace(/^\uFEFF/, "").split(",").map((h) => h.trim().toLowerCase());
    const idxName = headers.indexOf("product_name");
    const idxQty = headers.indexOf("quantity");
    const idxUnit = headers.indexOf("unit");
    const idxPrice = headers.indexOf("price");
    const idxPfand = headers.indexOf("pfand");

    if (idxName < 0 || idxQty < 0 || idxUnit < 0 || idxPrice < 0) {
        throw new Error("CSV header must include product_name, quantity, unit, price.");
    }

    return lines.slice(1).filter(Boolean).map((line) => {
        const cols = line.split(",");
        const price = Number.parseFloat(cols[idxPrice] || "0");
        const pfand = idxPfand >= 0 ? Number.parseFloat(cols[idxPfand] || "0") : 0;
        return {
            product_name: (cols[idxName] || "").trim(),
            quantity: (cols[idxQty] || "").trim(),
            unit: (cols[idxUnit] || "").trim(),
            price: Number.isNaN(price) ? 0 : price,
            pfand: Number.isNaN(pfand) ? 0 : pfand,
            total_price: (Number.isNaN(price) ? 0 : price) + (Number.isNaN(pfand) ? 0 : pfand)
        };
    });
}

function renderProducts(products) {
    productList.innerHTML = "";

    for (const product of products) {
        const card = document.createElement("li");
        card.className = "product-card";
        card.innerHTML = `
            <div class="product-main">
                <p class="product-name">${product.product_name}</p>
                <p class="product-meta">${product.quantity} ${product.unit}</p>
                <p class="price-breakdown">
                    <span class="chip">Base ${formatMoney(product.price)}</span>
                    <span class="chip">Pfand ${formatMoney(product.pfand)}</span>
                    <span class="chip">Total ${formatMoney(product.total_price)}</span>
                </p>
            </div>
            <p class="price"><span class="price-label">Final Price</span>${formatMoney(product.total_price)}</p>
        `;
        productList.appendChild(card);
    }
}

function applySearch(prefix) {
    const query = prefix.trim().toLowerCase();
    const filtered = query
        ? allProducts.filter((product) => product.product_name.toLowerCase().startsWith(query))
        : allProducts;

    renderProducts(filtered);
    resultCount.textContent = `${filtered.length} products found`;
    emptyState.classList.toggle("hidden", filtered.length > 0);
}

async function bootstrap() {
    try {
        const response = await fetch("./products.csv", { cache: "no-store" });
        if (!response.ok) {
            throw new Error(`Failed to load CSV: ${response.status}`);
        }
        const csvText = await response.text();
        allProducts = parseProductsCsv(csvText);
        applySearch("");
    } catch (error) {
        resultCount.textContent = "Unable to load products.csv.";
        emptyState.classList.remove("hidden");
        emptyState.textContent = "Check that products.csv is in the same folder as index.html.";
    }
}

searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => applySearch(searchInput.value), 120);
});

bootstrap();
