// Helper functions to simulate AI parsing and generation on the backend
class AIEngine {
  static parseNaturalLanguageSegment(query, customers, filterFn) {
    const filters = {};
    const explanations = [];

    const normalized = query.toLowerCase();

    // 1. Parse spend (more than/greater than/less than)
    const spendMoreRegex = /(?:spent|spend|purchase|buy)\s+(?:more than|greater than|>|over|above|at least)\s*(?:₹|rs\.?)?\s*(\d+)/i;
    const spendLessRegex = /(?:spent|spend|purchase|buy)\s+(?:less than|<|under|below)\s*(?:₹|rs\.?)?\s*(\d+)/i;

    const spendMoreMatch = normalized.match(spendMoreRegex);
    const spendLessMatch = normalized.match(spendLessRegex);

    if (spendMoreMatch) {
      const val = parseInt(spendMoreMatch[1], 10);
      filters.minSpend = val;
      explanations.push(`Total spend exceeds ₹${val.toLocaleString()}`);
    } else if (spendLessMatch) {
      const val = parseInt(spendLessMatch[1], 10);
      filters.maxSpend = val;
      explanations.push(`Total spend is less than ₹${val.toLocaleString()}`);
    }

    // 2. Parse recency
    const recencyRegex = /(?:not purchased|inactive|no purchase|last purchase|last order)\s+(?:in|for|more than)?\s*(\d+)\s*days/i;
    const recencyMatch = normalized.match(recencyRegex);
    if (recencyMatch) {
      const val = parseInt(recencyMatch[1], 10);
      filters.lastPurchaseDaysAgo = val;
      explanations.push(`No purchase recorded in the last ${val} days`);
    }

    // 3. Parse orders count
    const ordersMoreRegex = /(?:more than|greater than|>|at least)\s*(\d+)\s*(?:orders|purchases|times)/i;
    const ordersLessRegex = /(?:less than|<|under)\s*(\d+)\s*(?:orders|purchases|times)/i;
    const ordersMoreMatch = normalized.match(ordersMoreRegex);
    const ordersLessMatch = normalized.match(ordersLessRegex);

    if (ordersMoreMatch) {
      const val = parseInt(ordersMoreMatch[1], 10);
      filters.minOrders = val;
      explanations.push(`Order frequency is at least ${val} times`);
    } else if (ordersLessMatch) {
      const val = parseInt(ordersLessMatch[1], 10);
      filters.maxOrders = val;
      explanations.push(`Order frequency is less than ${val} times`);
    }

    // 4. Parse city
    const citiesList = ['mumbai', 'delhi', 'bengaluru', 'hyderabad', 'pune', 'chennai', 'kolkata', 'ahmedabad', 'jaipur', 'surat'];
    for (const city of citiesList) {
      if (normalized.includes(city)) {
        filters.city = city.charAt(0).toUpperCase() + city.slice(1);
        explanations.push(`Located in ${filters.city}`);
        break;
      }
    }

    // 5. Parse customer types
    if (normalized.includes('vip') || normalized.includes('high spender') || normalized.includes('premium')) {
      filters.customerType = 'VIP';
      explanations.push('Classified as VIP High Spender');
    } else if (normalized.includes('churn risk') || normalized.includes('lapsing') || normalized.includes('about to leave')) {
      filters.customerType = 'Churn Risk';
      explanations.push('Classified under Churn Risk cohort');
    } else if (normalized.includes('new') || normalized.includes('recent signup')) {
      filters.customerType = 'New';
      explanations.push('Classified as New Customer');
    }

    if (Object.keys(filters).length === 0) {
      filters.minSpend = 0;
      explanations.push('All active customers');
    }

    const matchedCount = filterFn(filters).length;
    const explanation = explanations.join(' AND ');

    return {
      filters,
      explanation,
      matchedCount
    };
  }

  static generateMessageCopy(channel, goal, audienceInfo) {
    const g = goal.toLowerCase();
    
    if (channel === 'WhatsApp') {
      if (g.includes('miss') || g.includes('inactive') || g.includes('back')) {
        return {
          greeting: 'Hey {{name}}! 👋',
          bodyCopy: "We've missed you. Here is an exclusive flat 20% OFF on your next purchase. Use code WELCOMEBACK. Valid only for 48 hours!",
          cta: 'Shop now: https://xeno.ai/shop'
        };
      }
      if (g.includes('premium') || g.includes('vip') || g.includes('electronics')) {
        return {
          greeting: 'Dear {{name}},',
          bodyCopy: 'As a valued VIP customer, we are delighted to invite you to our Private Tech Sale. Enjoy early-access 30% OFF on premium gadgets.',
          cta: 'RSVP here: https://xeno.ai/vip-tech'
        };
      }
      return {
        greeting: 'Hi {{name}}! 🌟',
        bodyCopy: 'Check out our newest arrivals curated just for you. Grab 15% OFF today using code CHOOSE15.',
        cta: 'Click here: https://xeno.ai/new'
      };
    }
    
    if (channel === 'SMS') {
      if (g.includes('miss') || g.includes('inactive') || g.includes('back')) {
        return {
          greeting: 'Hey {{name}}',
          bodyCopy: 'We miss you! Get 20% off your next order with code WELCOMEBACK. Reply STOP to opt out.',
          cta: 'Shop: xeno.ai/shop'
        };
      }
      return {
        greeting: 'VIP ALERT: Hi {{name}}',
        bodyCopy: 'Private collection launch today. Shop with early-access 30% discount. Reply STOP to opt out.',
        cta: 'Tap: xeno.ai/vip'
      };
    }
    
    if (channel === 'Email') {
      if (g.includes('miss') || g.includes('inactive') || g.includes('back')) {
        return {
          subjectLine: 'Flat 20% OFF - We miss you, {{name}}! 🎁',
          greeting: 'Dear {{name}},',
          bodyCopy: `It's been a while since your last purchase on ${audienceInfo}. We would love to welcome you back!\n\nHere is a special coupon just for you:\nUse code **WELCOMEBACK** at checkout for flat 20% off on our entire collection.`,
          cta: 'Shop Now: https://xeno.ai/shop'
        };
      }
      return {
        subjectLine: 'VIP Exclusive Invitation - Private Gadget Sale 💎',
        greeting: 'Dear {{name}},',
        bodyCopy: 'Because you are one of our top VIP high-spenders, you have been selected for exclusive early access to our Premium Tech Weekend. Get up to 35% discount on Apple, Bose, and Sony gear before the sale opens to the public. Use code: VIPTECH35.',
        cta: 'Access Private Catalog: https://xeno.ai/vip-tech'
      };
    }

    return {
      subjectLine: 'Interactive Catalog Preview',
      greeting: 'Hi {{name}}! ⚡',
      bodyCopy: 'Experience conversational commerce. We have unlocked early arrivals in your city. Select options below to view categories.',
      cta: 'Buttons: [Shop Online] [View Catalog] [Unsubscribe]'
    };
  }

  static executeMarketingAgent(prompt, customers, filterFn) {
    const normalized = prompt.toLowerCase();
    const parsedSegment = this.parseNaturalLanguageSegment(prompt, customers, filterFn);
    const audienceCount = parsedSegment.matchedCount;

    let recommendedChannel = 'WhatsApp';
    let channelReason = 'Highest historical engagement, fastest delivery, and best conversion performance for lapsed retail segments.';
    let channelConfidence = 92;
    let campaignName = 'Re-engagement Sprint';
    let objective = 'Bring back inactive customers';
    let explainabilityReasoning = 'These customers historically purchase multiple times per year but have become inactive recently. They are likely candidates for a re-engagement campaign.';
    let explainabilityBullets = [
      'High spenders: Cohort has contributed significant historical revenue.',
      'Inactive for 60 days: Passed the standard 45-day repurchase lifecycle window.',
      'Previously engaged customers: Responded to promotional campaigns before.',
      'High purchase frequency: Averages 3+ purchases per year.'
    ];

    let openRate = 85;
    let clickRate = 32;
    let conversionRate = 14;
    let averageTicket = 3500;
    let confidence = 90;
    let risk = 'Low';
    
    let audienceQuality = 92;
    let messageQuality = 90;
    let channelSelection = 95;
    let historicalEngagement = 88;

    if (normalized.includes('inactive') || normalized.includes('bring back') || normalized.includes('60 days') || normalized.includes('churn')) {
      campaignName = 'Lapsed Customer Win-back Campaign';
      objective = 'Bring back customers inactive for 60 days';
      recommendedChannel = 'WhatsApp';
      channelReason = 'WhatsApp exhibits a 4x higher CTR (34%) compared to Email (8%) for inactive retail cohorts, enabling faster customer conversations.';
      channelConfidence = 92;
      explainabilityReasoning = 'These customers historically purchase multiple times per year but have become inactive recently. They are likely candidates for a re-engagement campaign.';
      explainabilityBullets = [
        'High spenders: Historical average basket spend exceeds ₹5,000.',
        'Inactive for 60 days: Cohort is in critical churn risk boundary.',
        'Previously engaged: Highly responsive to mobile-first alerts in evening hours.',
        'High purchase frequency: Core segment with average of 4.2 orders historically.'
      ];
      openRate = 88;
      clickRate = 34;
      conversionRate = 12;
      averageTicket = 2200;
      confidence = 94;
      risk = 'Low';
      
      audienceQuality = 94;
      messageQuality = 91;
      channelSelection = 95;
      historicalEngagement = 86;
    } else if (normalized.includes('vip') || normalized.includes('high spender') || normalized.includes('premium')) {
      campaignName = 'VIP Luxe Tech Preview';
      objective = 'Promote premium gadgets to high spending VIP customers';
      recommendedChannel = 'RCS';
      channelReason = 'RCS rich-media carousels yield a 55% higher conversion rate on high-ticket luxury electronics by reducing checkout friction.';
      channelConfidence = 88;
      explainabilityReasoning = 'VIP high-spenders show strong interest in new catalog releases. Rich conversational media maximizes average order value for premium launches.';
      explainabilityBullets = [
        'High spenders: Minimum customer spend exceeds ₹25,000.',
        'High purchase frequency: Customer orders are placed at least 5 times.',
        'Category affinity: Focuses on users with high tech/electronics purchase density.',
        'Previously engaged: WhatsApp/RCS is their preferred communication medium.'
      ];
      openRate = 74;
      clickRate = 28;
      conversionRate = 18;
      averageTicket = 12500;
      confidence = 89;
      risk = 'Medium';
      
      audienceQuality = 98;
      messageQuality = 88;
      channelSelection = 92;
      historicalEngagement = 85;
    } else if (normalized.includes('city') || normalized.includes('mumbai') || normalized.includes('delhi')) {
      campaignName = 'Geotargeted Regional Festive Sale';
      objective = 'Promote seasonal stores to metropolitan buyers';
      recommendedChannel = 'Email';
      channelReason = 'Email is recommended as it allows long-form newsletters detailing local store coordinates and catalogs with maps.';
      channelConfidence = 85;
      explainabilityReasoning = 'Regional targeting is most effective when detailing local brick-and-mortar experiences. Email provides the layout canvas for maps and directions.';
      explainabilityBullets = [
        'Geographic Alignment: Matches users registered in target metropolises.',
        'Stable Spenders: Focuses on core metropolitan Regulars and VIPs.',
        'High purchase frequency: Shopping patterns peak during festive weekends.',
        'Previously engaged: Responds to long-form email newsletters.'
      ];
      openRate = 45;
      clickRate = 15;
      conversionRate = 8;
      averageTicket = 4500;
      confidence = 85;
      risk = 'Low';
      
      audienceQuality = 88;
      messageQuality = 85;
      channelSelection = 82;
      historicalEngagement = 80;
    }

    const predictedRevenue = Math.round(
      audienceCount * 0.98 * (openRate / 100) * (clickRate / 100) * (conversionRate / 100) * averageTicket
    );

    const draftMessages = {
      WhatsApp: this.generateMessageCopy('WhatsApp', objective, '60 days ago'),
      SMS: this.generateMessageCopy('SMS', objective, '60 days ago'),
      Email: this.generateMessageCopy('Email', objective, '60 days ago'),
      RCS: this.generateMessageCopy('RCS', objective, '60 days ago')
    };

    const campaignHealthScore = Math.round(
      (audienceQuality + messageQuality + channelSelection + historicalEngagement) / 4
    );

    return {
      segmentName: parsedSegment.explanation || 'Smart Segment',
      filters: parsedSegment.filters,
      audienceCount,
      explainabilityReasoning,
      explainabilityBullets,
      recommendedChannel,
      channelReason,
      channelConfidence,
      campaignName,
      objective,
      draftMessages,
      predictedPerformance: {
        openRate,
        clickRate,
        conversionRate,
        predictedRevenue,
        confidence,
        risk
      },
      campaignHealthScore,
      healthDetails: {
        audienceQuality,
        messageQuality,
        channelSelection,
        historicalEngagement
      },
      nextBestActions: [
        'Create a secondary SMS follow-up sequence for non-openers after 48 hours.',
        'Segment this cohort by gender to customize catalog messaging.',
        'A/B test a WhatsApp media message (Image vs Text only) to optimize click rate.'
      ]
    };
  }
}

module.exports = { AIEngine };
