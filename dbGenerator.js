class SeededRandom {
  constructor(seed) {
    this.seed = seed;
  }
  next() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }
  nextRange(min, max) {
    return min + this.next() * (max - min);
  }
  nextInt(min, max) {
    return Math.floor(this.nextRange(min, max));
  }
  pick(arr) {
    return arr[this.nextInt(0, arr.length)];
  }
}

function generateDemoData(seed = 12345) {
  const rng = new SeededRandom(seed);

  const firstNames = [
    'Aarav', 'Kabir', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Aanya', 'Diya',
    'Pihu', 'Prisha', 'Ira', 'Ahana', 'Aaradhya', 'Saisha', 'Kiara', 'Navya', 'Anika', 'Myra',
    'Sara', 'Amit', 'Rahul', 'Priya', 'Sneha', 'Sandeep', 'Neha', 'Rohan', 'Vikram',
    'Ishaan', 'Rudra', 'Ananya', 'Tanvi', 'Riya', 'Karan', 'Arjun', 'Siddharth', 'Varun', 'Divya',
    'Meera', 'Sanjay', 'Deepak', 'Manish', 'Jyoti', 'Sunita', 'Rajesh', 'Anil', 'Alok'
  ];

  const lastNames = [
    'Sharma', 'Verma', 'Patel', 'Reddy', 'Gupta', 'Rao', 'Nair', 'Joshi', 'Singh', 'Kumar',
    'Chatterjee', 'Banerjee', 'Mehta', 'Shah', 'Deshmukh', 'Kulkarni', 'Iyer', 'Iyengar', 'Das', 'Sen',
    'Choudhury', 'Prasad', 'Mishra', 'Trivedi', 'Jha', 'Bose', 'Saxena', 'Pandey', 'Pillai', 'Menon',
    'Naidu', 'Shetty', 'Bhat', 'Hegde', 'Gowda', 'Patil', 'More', 'Shinde', 'Jadhav', 'Rathore'
  ];

  const cities = [
    'Mumbai', 'Delhi', 'Bengaluru', 'Hyderabad', 'Pune',
    'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Surat'
  ];

  const categories = [
    'Electronics', 'Apparel', 'Groceries', 'Home Decor', 'Beauty', 'Books'
  ];

  const channels = ['WhatsApp', 'SMS', 'Email', 'RCS'];

  // 1. Generate 5,000 customers
  const customers = [];
  const customerMap = new Map();

  for (let i = 1; i <= 5000; i++) {
    const id = `CUST-${String(i).padStart(5, '0')}`;
    const firstName = rng.pick(firstNames);
    const lastName = rng.pick(lastNames);
    const name = `${firstName} ${lastName}`;
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}.${rng.nextInt(10, 99)}@gmail.com`;
    const phone = `+91 ${rng.nextInt(6, 9)}${rng.nextInt(0, 9)}${rng.nextInt(0, 9)}${rng.nextInt(0, 9)}${rng.nextInt(0, 9)} ${rng.nextInt(10000, 99999)}`;
    const city = rng.pick(cities);
    const preferredChannel = rng.pick(channels);

    const customer = {
      id,
      name,
      email,
      phone,
      city,
      totalSpend: 0,
      lastPurchaseDate: '',
      customerType: 'Regular',
      preferredChannel,
      orderCount: 0,
      aiInsights: [],
      purchaseFrequency: 0,
      engagementScore: 0,
      churnRisk: 'Low',
      churnRiskPct: 0,
      aiRecommendation: ''
    };

    customers.push(customer);
    customerMap.set(id, customer);
  }

  // 2. Generate 20,000 orders
  const orders = [];
  const customerIds = customers.map(c => c.id);

  const getSkewedCustomerId = () => {
    const u = rng.next();
    const index = Math.floor(Math.pow(u, 2.5) * customers.length);
    return customerIds[index];
  };

  const baseDate = new Date('2026-06-14T12:00:00Z');

  for (let i = 1; i <= 20000; i++) {
    const orderId = `ORD-${String(i).padStart(6, '0')}`;
    const customerId = getSkewedCustomerId();
    const category = rng.pick(categories);

    let amount = 0;
    if (category === 'Electronics') amount = rng.nextInt(3000, 45000);
    else if (category === 'Apparel') amount = rng.nextInt(500, 8000);
    else if (category === 'Home Decor') amount = rng.nextInt(1000, 15000);
    else if (category === 'Groceries') amount = rng.nextInt(150, 4000);
    else if (category === 'Beauty') amount = rng.nextInt(300, 5000);
    else amount = rng.nextInt(100, 2500);

    const daysAgo = rng.nextInt(0, 365);
    const orderDateObj = new Date(baseDate.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    const date = orderDateObj.toISOString().split('T')[0];

    orders.push({
      id: orderId,
      customerId,
      amount,
      date,
      category
    });
  }

  // 3. Aggregate order data
  const customerOrdersMap = new Map();
  for (const order of orders) {
    if (!customerOrdersMap.has(order.customerId)) {
      customerOrdersMap.set(order.customerId, []);
    }
    customerOrdersMap.get(order.customerId).push(order);
  }

  for (const customer of customers) {
    const cOrders = customerOrdersMap.get(customer.id) || [];
    customer.orderCount = cOrders.length;

    if (cOrders.length > 0) {
      customer.totalSpend = cOrders.reduce((sum, o) => sum + o.amount, 0);

      let latestDateStr = cOrders[0].date;
      for (const o of cOrders) {
        if (o.date > latestDateStr) {
          latestDateStr = o.date;
        }
      }
      customer.lastPurchaseDate = latestDateStr;
    } else {
      customer.totalSpend = 0;
      customer.lastPurchaseDate = '';
    }

    const lastPurchaseTime = customer.lastPurchaseDate ? new Date(customer.lastPurchaseDate).getTime() : 0;
    const daysSinceLastPurchase = lastPurchaseTime ? Math.floor((baseDate.getTime() - lastPurchaseTime) / (1000 * 60 * 60 * 24)) : 365;

    if (customer.totalSpend > 25000 && customer.orderCount >= 5) {
      customer.customerType = 'VIP';
    } else if (daysSinceLastPurchase > 90) {
      customer.customerType = 'Churn Risk';
    } else if (customer.orderCount <= 1 && daysSinceLastPurchase <= 30) {
      customer.customerType = 'New';
    } else {
      customer.customerType = 'Regular';
    }

    // AI score formulas
    const spendFactor = Math.min(100, (customer.totalSpend / 100000) * 100);
    const frequencyFactor = Math.min(100, (customer.orderCount / 20) * 100);
    const recencyFactor = Math.max(0, 100 - (daysSinceLastPurchase / 3.65));

    customer.purchaseFrequency = parseFloat((customer.orderCount / 12).toFixed(1));
    customer.engagementScore = Math.round(spendFactor * 0.3 + frequencyFactor * 0.4 + recencyFactor * 0.3);

    if (customer.customerType === 'Churn Risk') {
      customer.churnRisk = 'High';
      customer.churnRiskPct = rng.nextInt(75, 98);
      customer.aiRecommendation = 'Re-engage via SMS or WhatsApp with code CHOOSE25 REACTIVATE coupon.';
    } else if (daysSinceLastPurchase > 45) {
      customer.churnRisk = 'Medium';
      customer.churnRiskPct = rng.nextInt(40, 74);
      customer.aiRecommendation = 'Schedule seasonal category cross-sell via Email.';
    } else {
      customer.churnRisk = 'Low';
      customer.churnRiskPct = rng.nextInt(5, 39);
      customer.aiRecommendation = 'Enroll in VIP catalog preview and invite-only loyalty program.';
    }

    customer.aiInsights = [
      `Lifetime value spend: ₹${customer.totalSpend.toLocaleString()}`,
      `Preferred channel activity: ${customer.preferredChannel}`,
      `Engagement score at: ${customer.engagementScore}/100`
    ];
  }

  return { customers, orders };
}

module.exports = { generateDemoData };
