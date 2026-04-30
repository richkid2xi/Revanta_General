// Mock Auth Session
export const getCurrentHotelId = () => {
  return localStorage.getItem('revanta_session_hotel_id') || 'H001';
};

export const getActiveBranchId = () => {
  return localStorage.getItem('revanta_active_branch') || 'b1';
};

export const generateMockReviews = () => {
  const reviews = [];
  const statuses = ['unread', 'read', 'resolved'];
  const itComments = [
    "Seamless cloud migration, highly professional.",
    "Cybersecurity audit was thorough and enlightening.",
    "The new CRM is a game-changer for our team.",
    "Prompt tech support when our servers went down.",
    "UI/UX design is sleek and modern.",
    "Managed IT services have reduced our downtime by 90%.",
    "Expert IT consulting for our digital roadmap.",
    "Software integration was complex but handled perfectly.",
    "Network setup at our new office was fast and reliable.",
    "AI implementation has already improved our analytics."
  ];

  const authors = [
    { name: "Kwame Asante", email: "kwame.a@example.com", phone: "+233 24 000 0000" },
    { name: "Abena Mensah", email: "abena.m@example.com", phone: "+233 20 111 1111" },
    { name: "Kofi Boateng", email: "kofi.b@example.com", phone: "+233 55 222 2222" },
    null
  ];

  const baseDate = new Date();

  for (let i = 0; i < 30; i++) {
    const rawDate = new Date(baseDate.getTime() - i * 12 * 3600000); // spread over 15 days
    const isAnon = i % 4 === 0;
    const rating = Math.floor(Math.random() * 3) + 3; // 3 to 5 stars

    reviews.push({
      hotelId: 'H001',
      branchId: i % 2 === 0 ? 'b1' : 'b2',
      id: `ELT-2026-${(30 - i).toString().padStart(3, '0')}`,
      rawDate: rawDate.getTime(),
      date: rawDate.toLocaleString(),
      shortDate: `${rawDate.getDate()} ${rawDate.toLocaleString('default', { month: 'short' })}`,
      rating: rating,
      status: statuses[i % 3],
      isAnonymous: isAnon,
      text: itComments[i % itComments.length],
      author: isAnon ? null : authors[i % authors.length],
      questions: [
        { id: 'q1', text: 'Overall satisfaction', value: rating },
        { id: 'q2', text: 'Product/Service satisfaction', value: Math.min(5, rating + (Math.random() > 0.5 ? 1 : 0)) },
        { id: 'q3', text: 'Value for money', value: rating },
        { id: 'q4', text: 'On-time delivery', value: rating >= 4 ? 'Yes' : 'Partially' },
        { id: 'q5', text: 'Staff professionalism', value: Math.max(1, rating - (Math.random() > 0.5 ? 1 : 0)) },
        { id: 'q6', text: 'Felt respected', value: rating >= 3 ? 'Yes' : 'No' },
        { id: 'q7', text: 'Dissatisfaction details', value: rating < 3 ? 'The response time was slow.' : '' },
        { id: 'q8', text: 'Use again', value: rating >= 4 ? 'Yes' : 'Maybe' },
        { id: 'q9', text: 'Recommend to others', value: rating >= 4 ? 'Yes' : 'Maybe' },
        { id: 'q10', text: 'Improvement suggestions', value: rating < 5 ? 'Keep up the good work but maybe lower prices slightly.' : '' }
      ],
      servicesSelected: ['Consultation', 'Product Purchase'],
      purpose: "Business",
      notes: ""
    });
  }
  return reviews;
};

export const getAllReviewsRaw = () => {
  const stored = localStorage.getItem('revanta_reviews');
  if (stored) {
    const parsed = JSON.parse(stored);
    
    // Detect legacy mock data (IDs starting with STY-), excess old data, or incomplete entries
    const isLegacy = parsed.length > 0 && parsed.some(r => r.id && r.id.startsWith('STY-'));
    const isExcessive = parsed.length > 30 && isLegacy;
    const isIncomplete = parsed.length > 0 && parsed.some(r => r.id && r.id.startsWith('ELT-') && (!r.questions || r.questions.length < 10));

    if (parsed.length === 0 || isLegacy || isExcessive || isIncomplete) {
      const initial = generateMockReviews();
      localStorage.setItem('revanta_reviews', JSON.stringify(initial));
      return initial;
    }
    return parsed;
  }
  const initial = generateMockReviews();
  localStorage.setItem('revanta_reviews', JSON.stringify(initial));
  return initial;
};

export const getReviews = () => {
  const hotelId = getCurrentHotelId();
  const branchId = getActiveBranchId();
  const all = getAllReviewsRaw();
  return all.filter(r => r.hotelId === hotelId && r.branchId === branchId);
};

export const updateReview = (id, updates) => {
  const all = getAllReviewsRaw();
  const hotelId = getCurrentHotelId();
  const branchId = getActiveBranchId();
  const index = all.findIndex(r => r.id === id && r.hotelId === hotelId && r.branchId === branchId);
  if (index !== -1) {
    all[index] = { ...all[index], ...updates };
    localStorage.setItem('revanta_reviews', JSON.stringify(all));
  }
  return all.filter(r => r.hotelId === hotelId && r.branchId === branchId);
};

export const addReview = (reviewData) => {
  const all = getAllReviewsRaw();
  const hotelId = reviewData.hotelId || getCurrentHotelId();
  const branchId = reviewData.branchId || getActiveBranchId();
  const nextNum = all.length + 1;
  const review = {
    ...reviewData,
    hotelId,
    branchId,
    id: reviewData.id || `ELT-2026-${nextNum.toString().padStart(3, '0')}`,
  };
  all.unshift(review); // newest first
  localStorage.setItem('revanta_reviews', JSON.stringify(all));
  window.dispatchEvent(new Event('revanta_reviews_updated'));
  return review;
};
export const getHotelSettings = () => {
  const hotelId = getCurrentHotelId();
  const defaultSettings = {
    hotelId,
    name: "EliTech CreaTives",
    logo: null,
    primaryLocation: "Accra, Greater Accra",
    services: {
      roomStay: true,
      events: true,
      conference: true,
      poolOrGym: true,
      spa: true,
      other: true
    },
    branches: [
      { id: 'b1', name: 'Main Branch', location: 'Accra, Ghana', token: 'GR-ACC-01' },
      { id: 'b2', name: 'Secondary Branch', location: 'Airport Residential, Accra', token: 'GR-AIR-02' }
    ]
  };

  const stored = localStorage.getItem(`revanta_settings_${hotelId}`);
  if (stored) {
    const parsed = JSON.parse(stored);
    // Merge services to ensure newly added options (like 'other' and 'events') show up
    return {
      ...parsed,
      services: {
        ...defaultSettings.services,
        ...(parsed.services || {})
      }
    };
  }
  
  localStorage.setItem(`revanta_settings_${hotelId}`, JSON.stringify(defaultSettings));
  return defaultSettings;
};

export const updateHotelSettings = (updates) => {
  const hotelId = getCurrentHotelId();
  const current = getHotelSettings();
  const updated = { ...current, ...updates };
  localStorage.setItem(`revanta_settings_${hotelId}`, JSON.stringify(updated));
  window.dispatchEvent(new Event('revanta_settings_updated'));
  return updated;
};

export const findBranchByToken = (token) => {
  // Try to find the branch across all local storage settings keys
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('revanta_settings_')) {
      const settings = JSON.parse(localStorage.getItem(key));
      const branch = settings.branches?.find(b => b.token === token);
      if (branch) {
        return { hotelId: settings.hotelId, branch, hotelName: settings.name };
      }
    }
  }
  // If not found in storage, check default
  const defaultSettings = getHotelSettings();
  const branch = defaultSettings.branches?.find(b => b.token === token);
  if (branch) {
    return { hotelId: defaultSettings.hotelId, branch, hotelName: defaultSettings.name };
  }
  return null;
};
