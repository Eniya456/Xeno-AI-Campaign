const express = require('express');
const cors = require('cors');
const { generateDemoData } = require('./dbGenerator');
const { AIEngine } = require('./aiEngine');

const app = express();
app.use(cors());
app.use(express.json());

// In-Memory Database State
let { customers, orders } = generateDemoData();

let segments = [
  {
    id: 'SEG-001',
    name: 'VIP High Spenders',
    description: 'Customers with total spend > ₹25000 and order count >= 5',
    filters: { minSpend: 25000, minOrders: 5 },
    audienceCount: 0
  },
  {
    id: 'SEG-002',
    name: 'Inactive Customers (60+ Days)',
    description: 'Customers who have not purchased in the last 60 days',
    filters: { lastPurchaseDaysAgo: 60 },
    audienceCount: 0
  }
];

let campaigns = [
  {
    id: 'CAMP-001',
    name: 'Summer Electronics Flash Sale',
    segmentId: 'SEG-001',
    segmentName: 'VIP High Spenders',
    channel: 'Email',
    message: 'Subject: Premium VIP Gadget Sale 💎\n\nDear {{name}}, we invite you to early private access to our tech collection. Tap: xeno.ai/vip-sale',
    status: 'Completed',
    sentDate: '2026-06-12',
    metrics: {
      sent: 240,
      delivered: 236,
      failed: 4,
      opened: 184,
      read: 184,
      clicked: 98,
      purchased: 34,
      revenue: 412000
    },
    healthScore: 88,
    healthRecommendations: [
      'Engagement metrics reflect healthy engagement benchmarks.',
      'Strong open rate. Audience segment is highly receptive to this channel.'
    ]
  }
];

let communicationEvents = [];
let webhookLogs = [];
let realTimeFeed = [];

// Helper function to filter customers by segment filters
function filterCustomersBySegment(filters) {
  const baseDate = new Date('2026-06-14T12:00:00Z');
  return customers.filter(c => {
    if (filters.minSpend !== undefined && c.totalSpend < filters.minSpend) return false;
    if (filters.maxSpend !== undefined && c.totalSpend > filters.maxSpend) return false;
    if (filters.minOrders !== undefined && c.orderCount < filters.minOrders) return false;
    if (filters.maxOrders !== undefined && c.orderCount > filters.maxOrders) return false;
    if (filters.city && c.city.toLowerCase() !== filters.city.toLowerCase()) return false;
    if (filters.customerType && c.customerType !== filters.customerType) return false;

    if (filters.lastPurchaseDaysAgo !== undefined) {
      if (!c.lastPurchaseDate) return true; // Never purchased
      const diffTime = baseDate.getTime() - new Date(c.lastPurchaseDate).getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays < filters.lastPurchaseDaysAgo) return false;
    }
    return true;
  });
}

// Compute initial audience sizes for pre-seeded segments
segments.forEach(seg => {
  seg.audienceCount = filterCustomersBySegment(seg.filters).length;
});

// Helper to log webhook traffic
function logWebhook(direction, event, payload) {
  const logEntry = {
    timestamp: new Date().toLocaleTimeString(),
    direction,
    event,
    payload
  };
  webhookLogs.unshift(logEntry);
  if (webhookLogs.length > 500) webhookLogs.pop();
}

// REST endpoints
app.get('/api/state', (req, res) => {
  res.json({
    customers: customers.slice(0, 1000), // Cap at 1000 for network efficiency
    orders: orders.slice(0, 1000),
    segments,
    campaigns,
    communicationEvents,
    webhookLogs,
    realTimeFeed
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  // Dynamic Name derivation
  const part = email.split('@')[0];
  const name = part.split(/[\._-]/).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  const token = 'session-token-' + Math.random().toString(36).substring(2);
  res.json({
    token,
    user: { email, name }
  });
});

app.post('/api/customers', (req, res) => {
  const { name, email, phone, city, preferredChannel } = req.body;
  const newCust = {
    id: `CUST-${String(customers.length + 1).padStart(5, '0')}`,
    name,
    email,
    phone,
    city,
    totalSpend: 0,
    lastPurchaseDate: '',
    customerType: 'New',
    preferredChannel,
    orderCount: 0,
    aiInsights: ['New signup profile created.'],
    purchaseFrequency: 0,
    engagementScore: 50,
    churnRisk: 'Low',
    churnRiskPct: 15,
    aiRecommendation: 'Introduce first-purchase discount code WELCOME15.'
  };

  customers.unshift(newCust);
  // Re-compute segment counts
  segments.forEach(seg => {
    seg.audienceCount = filterCustomersBySegment(seg.filters).length;
  });

  res.status(201).json(newCust);
});

app.delete('/api/customers/:id', (req, res) => {
  const { id } = req.params;
  customers = customers.filter(c => c.id !== id);
  orders = orders.filter(o => o.customerId !== id);
  segments.forEach(seg => {
    seg.audienceCount = filterCustomersBySegment(seg.filters).length;
  });
  res.json({ success: true });
});

app.post('/api/orders', (req, res) => {
  const { customerId, amount, category } = req.body;
  const newOrder = {
    id: `ORD-${String(orders.length + 1).padStart(6, '0')}`,
    customerId,
    amount: parseFloat(amount),
    date: new Date().toISOString().split('T')[0],
    category
  };

  orders.unshift(newOrder);

  // Update customer aggregate metrics
  const cIndex = customers.findIndex(c => c.id === customerId);
  if (cIndex !== -1) {
    const cust = customers[cIndex];
    const custOrders = orders.filter(o => o.customerId === customerId);
    cust.orderCount = custOrders.length;
    cust.totalSpend = custOrders.reduce((sum, o) => sum + o.amount, 0);
    cust.lastPurchaseDate = newOrder.date;

    // AI insights refresh
    cust.purchaseFrequency = parseFloat((cust.orderCount / 12).toFixed(1));
    const spendFactor = Math.min(100, (cust.totalSpend / 100000) * 100);
    const frequencyFactor = Math.min(100, (cust.orderCount / 20) * 100);
    cust.engagementScore = Math.round(spendFactor * 0.3 + frequencyFactor * 0.4 + 30);
    cust.customerType = cust.totalSpend > 25000 && cust.orderCount >= 5 ? 'VIP' : 'Regular';
    cust.churnRisk = 'Low';
    cust.churnRiskPct = 10;
  }

  segments.forEach(seg => {
    seg.audienceCount = filterCustomersBySegment(seg.filters).length;
  });

  res.status(201).json(newOrder);
});

app.post('/api/segments', (req, res) => {
  const { name, description, filters } = req.body;
  const newSeg = {
    id: `SEG-${String(segments.length + 1).padStart(3, '0')}`,
    name,
    description,
    filters,
    audienceCount: filterCustomersBySegment(filters).length
  };
  segments.push(newSeg);
  res.status(201).json(newSeg);
});

app.post('/api/campaigns', (req, res) => {
  const { name, segmentId, segmentName, channel, message, objective, predictions, healthDetails } = req.body;
  
  // Compute target size
  const segmentObj = segments.find(s => s.id === segmentId);
  const targetSize = segmentObj ? segmentObj.audienceCount : 100;

  const newCampaign = {
    id: `CAMP-${String(campaigns.length + 1).padStart(3, '0')}`,
    name,
    segmentId,
    segmentName,
    channel,
    message,
    status: 'Draft',
    sentDate: '',
    metrics: {
      sent: 0,
      delivered: 0,
      failed: 0,
      opened: 0,
      read: 0,
      clicked: 0,
      purchased: 0,
      revenue: 0
    },
    predictions: predictions || {
      expectedOpens: Math.round(targetSize * 0.8),
      expectedClicks: Math.round(targetSize * 0.8 * 0.3),
      expectedPurchases: Math.round(targetSize * 0.8 * 0.3 * 0.1),
      expectedRevenue: Math.round(targetSize * 0.8 * 0.3 * 0.1 * 1500),
      risk: 'Low',
      confidence: 90
    },
    healthScore: 85,
    healthDetails: healthDetails || {
      audienceQuality: 90,
      messageQuality: 88,
      channelSelection: 92,
      historicalEngagement: 85
    },
    healthRecommendations: ['Pre-launch verification completed. Campaign draft is healthy.']
  };

  campaigns.unshift(newCampaign);
  res.status(201).json(newCampaign);
});

// Launch simulated campaign delivery loop
app.post('/api/campaigns/:id/launch', (req, res) => {
  const { id } = req.params;
  const cIndex = campaigns.findIndex(c => c.id === id);
  if (cIndex === -1 || campaigns[cIndex].status === 'Sending') {
    return res.status(400).json({ error: 'Campaign not found or already running.' });
  }

  const campaign = campaigns[cIndex];
  campaign.status = 'Sending';
  campaign.sentDate = new Date().toISOString().split('T')[0];

  const segment = segments.find(s => s.id === campaign.segmentId);
  const targetCustomers = segment ? filterCustomersBySegment(segment.filters) : customers.slice(0, 100);
  const totalAudience = targetCustomers.length;

  campaign.metrics = {
    sent: 0,
    delivered: 0,
    failed: 0,
    opened: 0,
    read: 0,
    clicked: 0,
    purchased: 0,
    revenue: 0
  };

  logWebhook('CRM -> Channel', 'campaign_started', {
    campaignId: campaign.id,
    channel: campaign.channel,
    audienceSize: totalAudience,
    timestamp: new Date().toISOString()
  });

  res.json({ success: true, campaign });

  // Run async simulation loop
  const detailedCount = Math.min(120, totalAudience);
  let deliveryProb = 0.98;
  let openProb = 0.85;
  let clickProb = 0.35;
  let purchaseProb = 0.15;

  if (campaign.channel === 'SMS') {
    deliveryProb = 0.93; openProb = 0.22; clickProb = 0.08; purchaseProb = 0.05;
  } else if (campaign.channel === 'Email') {
    deliveryProb = 0.97; openProb = 0.42; clickProb = 0.18; purchaseProb = 0.12;
  } else if (campaign.channel === 'RCS') {
    deliveryProb = 0.96; openProb = 0.68; clickProb = 0.28; purchaseProb = 0.14;
  }

  let currentSent = 0;
  let currentDelivered = 0;
  let currentFailed = 0;
  let currentOpened = 0;
  let currentRead = 0;
  let currentClicked = 0;
  let currentPurchased = 0;
  let currentRevenue = 0;

  let tickCount = 0;
  const totalTicks = 20;
  const batchSize = Math.ceil(totalAudience / totalTicks);

  const runDetailedEvent = (cust, status, delay, purchaseAmount = 0) => {
    setTimeout(() => {
      const eventId = `EV-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
      const newEvent = {
        id: eventId,
        campaignId: campaign.id,
        campaignName: campaign.name,
        customerId: cust.id,
        customerName: cust.name,
        channel: campaign.channel,
        status,
        timestamp: new Date().toISOString(),
        revenueGenerated: status === 'Purchased' ? purchaseAmount : undefined
      };

      communicationEvents.unshift(newEvent);
      realTimeFeed.unshift(newEvent);
      if (realTimeFeed.length > 20) realTimeFeed.pop();

      logWebhook('Channel -> CRM', `event_${status.toLowerCase()}`, {
        eventId,
        campaignId: campaign.id,
        customerId: cust.id,
        status,
        channel: campaign.channel,
        latency: Math.floor(Math.random() * 150) + 100,
        timestamp: new Date().toISOString(),
        revenue: status === 'Purchased' ? purchaseAmount : undefined
      });
    }, delay);
  };

  const interval = setInterval(() => {
    tickCount++;
    const currentBatchStart = (tickCount - 1) * batchSize;
    const currentBatchEnd = Math.min(totalAudience, tickCount * batchSize);

    if (currentBatchStart >= totalAudience) {
      clearInterval(interval);
      campaign.status = 'Completed';

      const openRate = currentDelivered > 0 ? (currentOpened / currentDelivered) * 100 : 0;
      const ctr = currentOpened > 0 ? (currentClicked / currentOpened) * 100 : 0;
      const convRate = currentClicked > 0 ? (currentPurchased / currentClicked) * 100 : 0;

      let calculatedScore = 50 + openRate * 0.2 + ctr * 0.3 + convRate * 0.4;
      campaign.healthScore = Math.min(100, Math.max(30, Math.round(calculatedScore)));

      const recs = [];
      if (openRate < 35) recs.push('Open rate is lower than benchmark. Try revising standard copy or subject titles.');
      else recs.push('Strong open rate. Audience segment is highly receptive to this channel.');
      if (ctr < 15) recs.push('Click rate indicates a weak Call To Action. Make buttons or links more prominent.');
      if (convRate < 10) recs.push('Conversion drop-off is high. Ensure checkout paths or landing pages load fast and are relevant.');
      campaign.healthRecommendations = recs.length > 0 ? recs : ['Campaign metrics reflect healthy engagement benchmarks.'];

      logWebhook('CRM -> Channel', 'campaign_completed', {
        campaignId: campaign.id,
        totalSent: currentSent,
        totalRevenue: currentRevenue,
        timestamp: new Date().toISOString()
      });
      return;
    }

    for (let idx = currentBatchStart; idx < currentBatchEnd; idx++) {
      const cust = targetCustomers[idx];
      currentSent++;

      const isDetailed = idx < detailedCount;
      const baseDelay = isDetailed ? (idx * 200) : 0;

      if (isDetailed) {
        runDetailedEvent(cust, 'Sent', baseDelay + 50);
      }

      const isDelivered = Math.random() < deliveryProb;
      if (isDelivered) {
        currentDelivered++;
        if (isDetailed) runDetailedEvent(cust, 'Delivered', baseDelay + 400);

        const isOpened = Math.random() < openProb;
        if (isOpened) {
          currentOpened++;
          if (isDetailed) runDetailedEvent(cust, 'Opened', baseDelay + 800);
          if (isDetailed) runDetailedEvent(cust, 'Read', baseDelay + 1000);
          currentRead++;

          const isClicked = Math.random() < clickProb;
          if (isClicked) {
            currentClicked++;
            if (isDetailed) runDetailedEvent(cust, 'Clicked', baseDelay + 1400);

            const isPurchased = Math.random() < purchaseProb;
            if (isPurchased) {
              currentPurchased++;
              const purchaseVal = Math.floor(Math.random() * 4000) + 400;
              currentRevenue += purchaseVal;

              if (isDetailed) runDetailedEvent(cust, 'Purchased', baseDelay + 2000, purchaseVal);

              // Add simulated order back to customer account to keep database sync
              setTimeout(() => {
                const ord = {
                  id: `ORD-${String(orders.length + 1).padStart(6, '0')}`,
                  customerId: cust.id,
                  amount: purchaseVal,
                  date: new Date().toISOString().split('T')[0],
                  category: 'Apparel'
                };
                orders.unshift(ord);

                const cIdx = customers.findIndex(c => c.id === cust.id);
                if (cIdx !== -1) {
                  customers[cIdx].orderCount += 1;
                  customers[cIdx].totalSpend += purchaseVal;
                  customers[cIdx].lastPurchaseDate = ord.date;
                }
              }, baseDelay + 2200);
            }
          }
        }
      } else {
        currentFailed++;
        if (isDetailed) runDetailedEvent(cust, 'Failed', baseDelay + 300);
      }
    }

    campaign.metrics = {
      sent: currentSent,
      delivered: currentDelivered,
      failed: currentFailed,
      opened: currentOpened,
      read: currentRead,
      clicked: currentClicked,
      purchased: currentPurchased,
      revenue: currentRevenue
    };
  }, 500);
});

app.post('/api/ai/plan', (req, res) => {
  const { prompt } = req.body;
  const plan = AIEngine.executeMarketingAgent(prompt, customers, filterFn => filterCustomersBySegment(filterFn));
  res.json(plan);
});

app.post('/api/webhooks/clear', (req, res) => {
  webhookLogs = [];
  res.json({ success: true });
});

// Boot port
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Node/Express Backend server running on http://localhost:${PORT}`);
});
