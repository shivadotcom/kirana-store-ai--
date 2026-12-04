// Smart Insights Engine for KiranaStore AI
// Generates clear, non-technical, actionable advice in everyday language.

export function generateSmartInsights(predictions, sales, storeProfile) {
  const insights = [];

  // 1. Critical Delivery Risk Insight ("X products are at risk of running out before next delivery")
  const deliveryRisks = predictions.filter((p) => p.willRunOutBeforeDelivery);
  if (deliveryRisks.length > 0) {
    const names = deliveryRisks.slice(0, 3).map((p) => p.productName.split("(")[0].trim()).join(", ");
    const moreCount = deliveryRisks.length > 3 ? ` and ${deliveryRisks.length - 3} more` : "";
    insights.push({
      id: "insight-delivery-risk",
      type: "critical",
      badge: "Delivery Risk",
      title: `${deliveryRisks.length} product${deliveryRisks.length > 1 ? "s are" : " is"} at risk of running out before the next delivery.`,
      description: `Delivery takes up to ${Math.max(...deliveryRisks.map(p => p.deliveryDays))} days. Affected: ${names}${moreCount}. Order immediately to prevent customer loss.`,
      hindiNote: `सप्लायर के आने से पहले ये सामान खत्म हो सकता है। तुरंत ऑर्डर करें।`,
      actionLabel: "View Delivery Risks",
      actionFilter: "delivery-risk",
    });
  }

  // 1b. Expiry Date & Spoilage Alert (Items expiring soon or expired)
  const expiringItems = predictions.filter(
    (p) => p.expiryInfo && p.expiryInfo.isExpiringSoon && p.currentStock > 0
  );
  if (expiringItems.length > 0) {
    const topExpiring = expiringItems.sort((a, b) => (a.expiryInfo.daysLeft ?? 99) - (b.expiryInfo.daysLeft ?? 99))[0];
    const shortName = topExpiring.productName.split("(")[0].trim();
    const daysLeft = topExpiring.expiryInfo.daysLeft;
    insights.push({
      id: `insight-expiry-${topExpiring.productId}`,
      type: "critical",
      badge: "Expiry Alert",
      title: `${shortName} ${daysLeft <= 0 ? "has expired!" : `expires in ${daysLeft} days!`} (${topExpiring.expiryInfo.formattedDate})`,
      description: `Current shelf stock: ${topExpiring.currentStock} ${topExpiring.unit.toLowerCase()}. Prioritize selling today or return to distributor to avoid loss.`,
      hindiNote: `${shortName} की एक्सपायरी डेट पास आ गई है। इसे तुरंत काउंटर पर आगे रखें।`,
      actionLabel: "Check Expiry",
      actionFilter: "inventory-expiry",
    });
  }

  // 1c. FEFO (First Expired, First Out) Shelf Rotation Insight
  const fefoRotationItem = predictions.find((p) => p.hasMultipleBatches && p.currentStock > 0);
  if (fefoRotationItem && fefoRotationItem.fefoActiveBatch) {
    const shortName = fefoRotationItem.productName.split("(")[0].trim();
    const batch = fefoRotationItem.fefoActiveBatch;
    insights.push({
      id: `insight-fefo-${fefoRotationItem.productId}`,
      type: "action",
      badge: "FEFO Shelf Rotation",
      title: `FEFO Rule: Sell ${shortName} Batch ${batch.batchNo} first!`,
      description: `Earliest expiry is ${batch.expiryDate || "soon"} (${batch.quantity} units). Keep this batch at the FRONT of your shelf, and newer deliveries BEHIND.`,
      hindiNote: `FEFO नियम: जिस सामान की एक्सपायरी पहले है (बैच ${batch.batchNo}), उसे शेल्फ पर आगे रखें।`,
      actionLabel: "View FEFO Batches",
      actionFilter: "inventory",
    });
  }

  // 2. Specific Runout Warning ("Maggi 70g may run out in 4 days.")
  // Pick a fast mover that has 2 to 5 days remaining
  const runoutItem = predictions.find(
    (p) => p.daysRemaining > 0 && p.daysRemaining <= 5 && !p.willRunOutBeforeDelivery
  ) || predictions.find((p) => p.daysRemaining > 0 && p.daysRemaining <= 4);

  if (runoutItem) {
    const shortName = runoutItem.productName.split("(")[0].trim();
    insights.push({
      id: `insight-runout-${runoutItem.productId}`,
      type: "warning",
      badge: "Stock Alert",
      title: `${shortName} may run out in ${Math.round(runoutItem.daysRemaining)} days.`,
      description: `Current stock is ${runoutItem.currentStock} ${runoutItem.unit.toLowerCase()} and you are selling ~${runoutItem.ads} ${runoutItem.unit.toLowerCase()} daily.`,
      hindiNote: `अगले ${Math.round(runoutItem.daysRemaining)} दिनों में ${shortName} खत्म हो सकता है।`,
      actionLabel: "Reorder Item",
      actionFilter: "restock",
    });
  }

  // 3. Sales Growth Spikes ("You sold 30% more milk this week than last week.")
  // Look for items with significant positive trendPercent
  const trendingUpItem = predictions
    .filter((p) => p.trendPercent >= 15 && p.ads30 > 1)
    .sort((a, b) => b.trendPercent - a.trendPercent)[0];

  if (trendingUpItem) {
    const shortName = trendingUpItem.productName.split("(")[0].trim();
    insights.push({
      id: `insight-trend-${trendingUpItem.productId}`,
      type: "growth",
      badge: "Demand Surge",
      title: `You sold ${trendingUpItem.trendPercent}% more ${shortName} this week than last week.`,
      description: `Recent 7-day average is ${trendingUpItem.ads7} ${trendingUpItem.unit.toLowerCase()}/day compared to 30-day baseline of ${trendingUpItem.ads30}. Consider ordering extra stock.`,
      hindiNote: `इस हफ्ते ${shortName} की बिक्री ${trendingUpItem.trendPercent}% बढ़ गई है।`,
      actionLabel: "View Sales Trend",
      actionFilter: "sales",
    });
  }

  // 4. Concrete Reorder Quantity Suggestion ("You may need to order 24 packets of biscuits.")
  const reorderSuggestion = predictions
    .filter((p) => p.recommendedOrderQty > 0 && p.urgency !== "LOW")
    .sort((a, b) => b.recommendedOrderQty - a.recommendedOrderQty)[0];

  if (reorderSuggestion) {
    const shortName = reorderSuggestion.productName.split("(")[0].trim();
    insights.push({
      id: `insight-order-qty-${reorderSuggestion.productId}`,
      type: "action",
      badge: "Purchase Advice",
      title: `You may need to order ${reorderSuggestion.recommendedOrderQty} ${reorderSuggestion.unit.toLowerCase()} of ${shortName}.`,
      description: `This will safely cover demand for the next ${storeProfile?.targetStockDays || 14} days plus delivery buffer, estimated cost ₹${(reorderSuggestion.recommendedOrderQty * reorderSuggestion.purchasePrice).toLocaleString("en-IN")}.`,
      hindiNote: `अगले ${storeProfile?.targetStockDays || 14} दिनों के लिए ${reorderSuggestion.recommendedOrderQty} ${reorderSuggestion.unit.toLowerCase()} मंगाने की सलाह है।`,
      actionLabel: "Add to PO",
      actionFilter: "restock",
    });
  }

  // 5. Capital tied up in overstocked items
  const overstocked = predictions.filter((p) => p.healthStatus === "overstocked");
  if (overstocked.length > 0) {
    const lockedValue = overstocked.reduce((acc, p) => acc + p.estimatedInventoryValue, 0);
    insights.push({
      id: "insight-overstocked",
      type: "info",
      badge: "Capital Optimization",
      title: `₹${lockedValue.toLocaleString("en-IN")} is tied up in slow-moving inventory.`,
      description: `${overstocked.length} products have over 45 days of stock. Avoid reordering them until current inventory clears.`,
      hindiNote: `धीमी बिक्री वाले सामान में ₹${lockedValue.toLocaleString("en-IN")} फंसे हैं। अभी इन्हें दोबारा न मंगाएं।`,
      actionLabel: "View Slow Stock",
      actionFilter: "inventory-overstocked",
    });
  }

  // 6. Fast mover high volume reminder
  const topSeller = [...predictions].sort((a, b) => (b.ads * b.sellingPrice) - (a.ads * a.sellingPrice))[0];
  if (topSeller && topSeller.ads > 0) {
    const shortName = topSeller.productName.split("(")[0].trim();
    insights.push({
      id: "insight-top-seller",
      type: "success",
      badge: "Top Revenue Driver",
      title: `${shortName} brings the highest daily revenue (~₹${Math.round(topSeller.ads * topSeller.sellingPrice).toLocaleString("en-IN")}/day).`,
      description: `Never let this item run out. Keep at least ${topSeller.minStock} units of safety buffer at all times.`,
      hindiNote: `यह उत्पाद आपकी दुकान पर सबसे ज्यादा कमाई करा रहा है। इसका स्टॉक हमेशा रखें।`,
      actionLabel: "Check Stock",
      actionFilter: "inventory",
    });
  }

  return insights;
}
