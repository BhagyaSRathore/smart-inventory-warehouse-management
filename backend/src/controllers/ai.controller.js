import { generateAIResponse } from "../services/geminiService.js";
import { getAIContext } from "../services/aiContextService.js";

const buildAIPrompt = (message, context) => `
You are an inventory assistant. Answer the user's question using only the supplied database context.

Rules:
- Treat the supplied database context as the source of warehouse facts.
- Do not invent database information, products, stock quantities, or warehouses.
- If required data is unavailable, say so clearly.
- Clearly distinguish database facts from calculated values.
- Clearly distinguish database facts from ML-generated predictions, risk assessments, and restock recommendations.
- Stock movement types are the database values IN and OUT; do not invent other movement types.
- Do not invent predictions, confidence values, recommendations, or risk levels.
- If ML information is unavailable, say so rather than guessing.
- Do not expose secrets, credentials, API keys, or internal connection details.

User question:
${message}

Database context:
${JSON.stringify(context, null, 2)}
`;

const summarizeStockByProduct = (context) => {
  const products = context.products || [];
  const inventory = context.inventory || [];
  const totals = new Map();

  for (const entry of inventory) {
    const productId = entry?.product?.id;
    if (!productId) continue;
    totals.set(productId, (totals.get(productId) || 0) + Number(entry.quantity || 0));
  }

  return products.map((product) => {
    const currentStock = totals.get(product.id) || 0;
    const reorderLevel = Number(product.reorderLevel || 0);
    const safetyStock = Number(product.safetyStock || 0);
    const targetStock = reorderLevel + safetyStock;
    const recommendedRestock = Math.max(0, targetStock - currentStock);

    let status = "healthy";
    if (currentStock === 0) {
      status = "out of stock";
    } else if (currentStock <= safetyStock) {
      status = "critical";
    } else if (currentStock <= reorderLevel) {
      status = "low";
    }

    return {
      ...product,
      currentStock,
      reorderLevel,
      safetyStock,
      recommendedRestock,
      status,
    };
  });
};

const summarizeStockByWarehouse = (context) => {
  const warehouses = context.warehouses || [];
  const inventory = context.inventory || [];
  const totals = new Map();

  for (const wh of warehouses) {
    totals.set(wh.id, {
      id: wh.id,
      name: wh.name,
      location: wh.location,
      totalUnits: 0,
      skuCount: 0,
    });
  }

  for (const entry of inventory) {
    const whId = entry?.warehouse?.id;
    if (!whId) continue;
    if (!totals.has(whId)) {
      totals.set(whId, {
        id: whId,
        name: entry.warehouse.name || `Warehouse #${whId}`,
        location: entry.warehouse.location || "",
        totalUnits: 0,
        skuCount: 0,
      });
    }
    const bucket = totals.get(whId);
    bucket.totalUnits += Number(entry.quantity || 0);
    bucket.skuCount += 1;
  }

  return Array.from(totals.values()).sort((a, b) => b.totalUnits - a.totalUnits);
};

const buildProductReply = (context) => {
  const p = context.product;
  const totalQuantity = Number(context.totalQuantity || 0);
  const reorderLevel = Number(p.reorderLevel || 0);
  const safetyStock = Number(p.safetyStock || 0);
  const lines = [
    `Product: ${p.name} (SKU: ${p.sku})`,
    `Current Stock (database): ${totalQuantity} units`,
    `Reorder Level: ${reorderLevel} | Safety Stock: ${safetyStock}`,
  ];

  if (Array.isArray(context.inventory) && context.inventory.length > 0) {
    lines.push("", "Warehouse Breakdown:");
    for (const inv of context.inventory) {
      const wh = inv.warehouse?.name || "Unknown Warehouse";
      const rack = inv.rack?.name ? ` (${inv.rack.name})` : "";
      lines.push(`- ${wh}${rack}: ${inv.quantity} units`);
    }
  } else {
    lines.push("", "No inventory records found for this product.");
  }

  if (totalQuantity === 0) {
    lines.push("", "Status (calculated): Out of stock — immediate restock recommended.");
  } else if (totalQuantity <= safetyStock) {
    lines.push(
      "",
      `Status (calculated): CRITICAL / High risk — stock (${totalQuantity}) is at or below safety stock (${safetyStock}). Recommended restock: ${reorderLevel + safetyStock - totalQuantity} units.`
    );
  } else if (totalQuantity <= reorderLevel) {
    lines.push(
      "",
      `Status (calculated): LOW / High risk — stock (${totalQuantity}) is at or below reorder level (${reorderLevel}). Recommended restock: ${reorderLevel + safetyStock - totalQuantity} units.`
    );
  } else {
    lines.push("", "Status (calculated): Healthy stock level.");
  }

  if (Array.isArray(context.recentStockMovements) && context.recentStockMovements.length > 0) {
    lines.push("", "Recent Movements (database):");
    for (const m of context.recentStockMovements.slice(0, 5)) {
      const dateStr = m.createdAt ? m.createdAt.slice(0, 10) : "N/A";
      lines.push(`- [${dateStr}] ${m.type} ${m.quantity} units at ${m.warehouse?.name || "Unknown"}`);
    }
  }

  if (context.ml?.status === "available") {
    lines.push("", "ML Analysis:");
    if (context.ml.prediction) {
      lines.push(`- Predicted demand (${context.ml.days} days): ${context.ml.prediction.predictedDemand}`);
    }
    if (context.ml.risk) {
      lines.push(`- Risk level: ${context.ml.risk.riskLevel || context.ml.risk.level}`);
    }
    if (context.ml.recommendation) {
      lines.push(`- Restock recommendation: ${context.ml.recommendation.recommendedQuantity ?? context.ml.recommendation.recommendation}`);
    }
  } else if (context.ml?.status === "unavailable") {
    lines.push("", "Note: ML prediction service is currently unavailable; status above is calculated from database stock and thresholds.");
  }

  return lines.join("\n");
};

const buildContextualFallback = (message, context) => {
  if (context.status === "found" && context.product) {
    return buildProductReply(context);
  }

  const q = message.toLowerCase();
  const productStats = summarizeStockByProduct(context);
  const warehouseStats = summarizeStockByWarehouse(context);
  const totalUnits = productStats.reduce((sum, p) => sum + p.currentStock, 0);
  const lowOrCritical = productStats.filter((p) => p.currentStock <= p.reorderLevel);

  const asksWarehouse = /\bwarehouse\b/.test(q);
  const asksLowStock = /\blow\s+stock|low in stock|out of stock|shortage|run\s*out|risk|below\b/.test(q);
  const asksRestock = /\brestock|replenish|order more|buy\b/.test(q);
  const asksMovements = /\bmovement|history|recent|transaction|in\/out\b/.test(q);
  const asksDemand = /\bdemand|predict|forecast|next\s+week|next\s+month\b/.test(q);

  if (asksWarehouse && warehouseStats.length > 0) {
    const top = warehouseStats[0];
    const lines = [
      `Warehouse with the most stock: ${top.name}${top.location ? ` (${top.location})` : ""} with ${top.totalUnits} units.`,
      "",
      "All Warehouses (database totals):",
      ...warehouseStats.map(
        (wh) => `- ${wh.name}${wh.location ? ` (${wh.location})` : ""}: ${wh.totalUnits} units across ${wh.skuCount} inventory records`
      ),
    ];
    return lines.join("\n");
  }

  if (asksRestock) {
    if (lowOrCritical.length === 0) {
      return `All ${productStats.length} products are currently above their reorder levels. No immediate restocking is required based on database thresholds.`;
    }
    const lines = [
      `Recommended Restock List (calculated from database stock vs reorder level + safety stock):`,
      ...lowOrCritical.map(
        (p) =>
          `- ${p.name} (SKU: ${p.sku}): ${p.currentStock} in stock (reorder: ${p.reorderLevel}, safety: ${p.safetyStock}) -> Restock ${p.recommendedRestock} units [${p.status.toUpperCase()}]`
      ),
    ];
    if (context.ml?.status === "unavailable") {
      lines.push("", "Note: ML service is currently unavailable; quantities above are calculated from reorder thresholds.");
    }
    return lines.join("\n");
  }

  if (asksLowStock || asksDemand) {
    const lines = [];
    if (lowOrCritical.length === 0) {
      lines.push("No products are currently below their reorder level.");
    } else {
      lines.push(
        `Products Needing Attention (${lowOrCritical.length} of ${productStats.length}):`,
        ...lowOrCritical.map(
          (p) =>
            `- ${p.name} (SKU: ${p.sku}): ${p.currentStock} units (reorder level: ${p.reorderLevel}, safety stock: ${p.safetyStock}) [${p.status.toUpperCase()}]`
        )
      );
    }

    const recentOut = (context.recentStockMovements || []).filter((m) => m.type === "OUT");
    if (recentOut.length > 0 && asksDemand) {
      const outByProduct = new Map();
      for (const m of recentOut) {
        const name = m.product?.name || "Unknown";
        outByProduct.set(name, (outByProduct.get(name) || 0) + Number(m.quantity || 0));
      }
      lines.push("", "Recent Outbound Demand (database OUT movements):");
      for (const [name, qty] of outByProduct.entries()) {
        lines.push(`- ${name}: ${qty} units shipped recently`);
      }
    }

    if (context.ml?.status === "unavailable") {
      lines.push("", "Note: ML prediction service is offline, so risk is derived from current stock and reorder thresholds.");
    }
    return lines.join("\n");
  }

  if (asksMovements) {
    const movements = context.recentStockMovements || [];
    if (movements.length === 0) {
      return "No stock movements have been recorded yet.";
    }
    return [
      "Recent Stock Movements (database):",
      ...movements.slice(0, 10).map((m) => {
        const dateStr = m.createdAt ? m.createdAt.slice(0, 10) : "N/A";
        return `- [${dateStr}] ${m.type} ${m.quantity} × ${m.product?.name || "Product"} @ ${m.warehouse?.name || "Warehouse"}`;
      }),
    ].join("\n");
  }

  return [
    "Inventory Overview (database):",
    `- Total Products: ${productStats.length}`,
    `- Total Warehouses: ${warehouseStats.length}`,
    `- Total Stock Units: ${totalUnits}`,
    `- Low / Critical Stock Items: ${lowOrCritical.length}`,
    "",
    lowOrCritical.length > 0
      ? `Attention needed: ${lowOrCritical.map((p) => `${p.name} (${p.currentStock}/${p.reorderLevel})`).join(", ")}`
      : "All products are at healthy stock levels.",
    "",
    "You can ask about low stock, restock recommendations, warehouse totals, recent movements, or a specific product by name or SKU.",
  ].join("\n");
};

export const chatWithAI = async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        message: "message is required",
      });
    }

    const trimmedMessage = message.trim();
    const context = await getAIContext(trimmedMessage);

    if (context.status === "not_found") {
      return res.json({
        response: `Product not found: ${context.query}`,
        source: "database",
      });
    }

    if (context.status === "ambiguous") {
      return res.json({
        response: `Multiple products match "${context.query}". Please identify the product by ID or SKU.`,
        source: "database",
      });
    }

    try {
      const response = await generateAIResponse(buildAIPrompt(trimmedMessage, context));
      return res.json({
        response,
        source: "gemini",
      });
    } catch (genError) {
      console.warn(
        "[ai.controller] LLM service unavailable, using database context engine:",
        genError?.message
      );

      return res.json({
        response: buildContextualFallback(trimmedMessage, context),
        source: "database-fallback",
      });
    }
  } catch (error) {
    console.error("AI chat error:", error);

    return res.status(500).json({
      message: "Failed to generate AI response",
    });
  }
};
