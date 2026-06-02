import { TouristPlace, AccessibilityFeatures, Review, User } from './types.js';

// Realistic list of Indian cities and states
const citiesAndStates = [
  { city: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946 },
  { city: 'Mysuru', state: 'Karnataka', country: 'India', lat: 12.2958, lng: 76.6394 },
  { city: 'Hampi', state: 'Karnataka', country: 'India', lat: 15.3350, lng: 76.4600 },
  { city: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.0827, lng: 80.2707 },
  { city: 'Madurai', state: 'Tamil Nadu', country: 'India', lat: 9.9252, lng: 78.1198 },
  { city: 'Ooty', state: 'Tamil Nadu', country: 'India', lat: 11.4102, lng: 76.6950 },
  { city: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.3850, lng: 78.4867 },
  { city: 'Tirupati', state: 'Andhra Pradesh', country: 'India', lat: 13.6288, lng: 79.4192 },
  { city: 'Kochi', state: 'Kerala', country: 'India', lat: 9.9312, lng: 76.2673 },
  { city: 'Agra', state: 'Uttar Pradesh', country: 'India', lat: 27.1767, lng: 78.0081 },
  { city: 'Jaipur', state: 'Rajasthan', country: 'India', lat: 26.9124, lng: 75.7873 },
  { city: 'Mubai', state: 'Maharashtra', country: 'India', lat: 19.0760, lng: 72.8777 },
  { city: 'Panaji', state: 'Goa', country: 'India', lat: 15.4909, lng: 73.8278 },
  { city: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6139, lng: 77.2090 },
  { city: 'Varanasi', state: 'Uttar Pradesh', country: 'India', lat: 25.3176, lng: 82.9739 },
];

const categories = ['Heritage', 'Nature', 'Religious', 'Beach', 'Wildlife', 'Adventure', 'Urban'];

const placeNamesTemplate = [
  { name: 'Palace', cats: ['Heritage'] },
  { name: 'Fort', cats: ['Heritage'] },
  { name: 'National Park', cats: ['Wildlife'] },
  { name: 'Wildlife Sanctuary', cats: ['Wildlife'] },
  { name: 'Temple', cats: ['Religious'] },
  { name: 'Beach', cats: ['Beach'] },
  { name: 'Falls', cats: ['Nature'] },
  { name: 'Botanical Garden', cats: ['Nature'] },
  { name: 'Museum', cats: ['Heritage', 'Urban'] },
  { name: 'Lake', cats: ['Nature'] },
  { name: 'Hill Resort', cats: ['Nature', 'Adventure'] },
  { name: 'Sunset Point', cats: ['Nature'] },
];

const accessibilitySentences = [
  { item: 'wheelchair_access', good: 'Extremely wheelchair accessible with wide paths.', bad: 'Lacks wheelchair access, very narrow corridors.' },
  { item: 'braille_support', good: 'Braille leaflets and braille signboards are available near all displays.', bad: 'No braille or tactile signage present.' },
  { item: 'audio_guide', good: 'Free interactive audio guides are available in English and local languages.', bad: 'Audio guides were not working and unavailable.' },
  { item: 'sign_language_support', good: 'Sign language interpreters are provided for tours.', bad: 'Staff did not understand sign language at all.' },
  { item: 'accessible_toilet', good: 'Spacious accessible toilets with multiple handrails.', bad: 'Toilets are dirty and not wheelchair compliant.' },
  { item: 'ramp_availability', good: 'Excellent, wide ramps are installed with low inclines.', bad: 'Ramps are too steep or completely missing in some areas.' },
  { item: 'parking_availability', good: 'Dedicated disabled parking slots right next to the entrance gate.', bad: 'Extremely crowded and lacks reserved accessible parking.' }
];

const userNames = [
  'Gireesh', 'Ramesh', 'Suresh', 'Anita', 'Sunitha', 'Vijay', 'Rahul', 'Priya', 'Deepak', 'Aishwarya',
  'Karnataka Tourist', 'Anand', 'Ganesh', 'Kavitha', 'Shiva', 'Karthik', 'Srinivas', 'Lokesh', 'Kumar', 'Meena',
  'Lakshmi', 'Ravi', 'Sanjay', 'Arun', 'Venkat', 'Harish', 'Rajesh', 'Manjunath', 'Naveen', 'Vikram',
  'Aditi', 'Neha', 'Divya', 'Pooja', 'Sandhya', 'Sneha', 'Jyothi', 'Swathi', 'Roopa', 'Bharathi'
];

const languages = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu'] as const;

// Helper to calculate accessibility index
export function calculateAccessibilityIndex(features: AccessibilityFeatures): number {
  const score = (
    (features.wheelchair_access ? 0.25 : 0) +
    (features.braille_support ? 0.15 : 0) +
    (features.audio_guide ? 0.15 : 0) +
    (features.sign_language_support ? 0.15 : 0) +
    (features.accessible_toilet ? 0.15 : 0) +
    (features.parking_availability ? 0.15 : 0)
  ) * 100;
  return Math.round(score);
}

export function generateSeedData() {
  console.log('Starting seed generation...');
  
  // 1. Generate 100 Places
  const places: TouristPlace[] = [];
  
  for (let i = 1; i <= 100; i++) {
    const cityObj = citiesAndStates[(i - 1) % citiesAndStates.length];
    const category = categories[(i - 1) % categories.length];
    
    // Choose appropriate name suffix based on category
    const validTemplates = placeNamesTemplate.filter(t => t.cats.includes(category));
    const template = validTemplates.length > 0 
      ? validTemplates[Math.floor(Math.sin(i) * 50 + 50) % validTemplates.length]
      : placeNamesTemplate[0];
      
    const locationPrefix = cityObj.city;
    const placeName = `${locationPrefix} ${category} ${template.name} ${i}`;
    
    // Accessibility traits - varying distributions so we have poor, moderate, good, excellent
    const levelSin = Math.sin(i);
    const wheelchair = levelSin > -0.3; // 65% positive
    const braille = levelSin > 0.4;    // 30% positive
    const audio = levelSin > 0.1;      // 45% positive
    const sign_lang = levelSin > 0.3;  // 35% positive
    const toilet = levelSin > -0.1;    // 55% positive
    const ramps = wheelchair && levelSin > -0.2; // ramp matches wheelchair mostly
    const parking = levelSin > -0.4;   // 70% positive

    const accessibility: AccessibilityFeatures = {
      wheelchair_access: wheelchair,
      braille_support: braille,
      audio_guide: audio,
      sign_language_support: sign_lang,
      accessible_toilet: toilet,
      ramp_availability: ramps,
      parking_availability: parking
    };

    const accessibility_index = calculateAccessibilityIndex(accessibility);

    // Minor noise to coordinate to disperse them around the city center
    const latNoise = (Math.sin(i * 10) * 0.08);
    const lngNoise = (Math.cos(i * 10) * 0.08);

    places.push({
      id: `place_${i}`,
      name: placeName,
      city: cityObj.city,
      state: cityObj.state,
      country: cityObj.country,
      category,
      latitude: Number((cityObj.lat + latNoise).toFixed(5)),
      longitude: Number((cityObj.lng + lngNoise).toFixed(5)),
      image: `https://images.unsplash.com/photo-${1500000000000 + i * 1000}?auto=format&fit=crop&w=800&q=80`,
      description: `A marvelous destination in ${cityObj.city}, ${cityObj.state} famous for its ${category.toLowerCase()} value and beautiful landscape. Extremely recommended for families and individuals keen on experiencing cultural integrity of India with varying levels of physical accessibility features.`,
      accessibility,
      accessibility_index
    });
  }

  // 2. Generate 500 Users
  const users: User[] = [];
  
  // Custom first user to match the engineer's test role/email or admin
  users.push({
    id: `user_admin`,
    name: 'Administrator',
    email: 'admin@tourism.org',
    role: 'Admin',
    preferred_language: 'English',
    accessibility_needs: ['wheelchair_access', 'ramp_availability', 'parking_availability'],
    age_group: 'Adult',
    budget: 'High'
  });

  users.push({
    id: `user_test`,
    name: 'Gireesh Kumar',
    email: 'gireeshggireeshg446@gmail.com',
    role: 'Tourist',
    preferred_language: 'English',
    accessibility_needs: ['wheelchair_access', 'ramp_availability'],
    age_group: 'Adult',
    budget: 'Medium'
  });

  const accessibilityNeedsKeys = [
    'wheelchair_access',
    'braille_support',
    'audio_guide',
    'sign_language_support',
    'accessible_toilet',
    'ramp_availability',
    'parking_availability'
  ];

  for (let u = 3; u <= 500; u++) {
    const nameSeed = userNames[(u - 1) % userNames.length];
    const name = `${nameSeed} ${u}`;
    const email = `tourist${u}@gmail.com`;
    const preferred_language = languages[u % languages.length];
    
    // Random accessibility requirements
    const needs: string[] = [];
    if (u % 3 === 0) needs.push('wheelchair_access');
    if (u % 4 === 0) needs.push('ramp_availability');
    if (u % 5 === 0) needs.push('accessible_toilet');
    if (u % 6 === 0) needs.push('braille_support');
    if (u % 7 === 0) needs.push('audio_guide');
    if (u % 8 === 0) needs.push('sign_language_support');
    if (u % 9 === 0) needs.push('parking_availability');

    const age_groups = ['Senior', 'Adult', 'Youth'];
    const budgets = ['Low', 'Medium', 'High'];

    users.push({
      id: `user_${u}`,
      name,
      email,
      role: 'Tourist',
      preferred_language,
      accessibility_needs: needs,
      age_group: age_groups[u % age_groups.length],
      budget: budgets[u % budgets.length]
    });
  }

  // 3. Generate 1000 Reviews
  const reviews: Review[] = [];

  // Review templates for dynamic generation
  const positiveFeedbacks = [
    'The accessibility features here are outstanding! Felt completely safe and inclusive.',
    'Very friendly staff, helped our group with accessibility right from the entrance.',
    'Ramps are smooth, toilets are clean and spacious. Highly appreciate the management.',
    'The guide was extremely responsive and knew sign language! Incredible experience.',
    'Lovely place to visit for seniors. Beautiful and easy walking tracks.'
  ];

  const negativeFeedbacks = [
    'Disappointed to find the wheelchair ramp broken near the temple stairs.',
    'They advertised braille support but none of the exhibits had tactile labels.',
    'Hard to navigate as a senior citizen. Too many steep climbs and no seating zones.',
    'Parking slots for disabled visitors were occupied by local vehicles. No monitoring.',
    'Signboards were poorly lit, very difficult for anyone with low vision.'
  ];

  const generalReviews = [
    'An absolute jewel of architectural beauty. Loved every single corner!',
    'A nice place to check out with your family, although parking can get really chaotic.',
    'Stunning scenery, a must-visit during sunrise. Carry some food alongside.',
    'Decent destination, but very overcrowded on weekends. Better visit early.',
    'Nice heritage value and historical carvings are definitely educational.'
  ];

  const reviewsByLang = {
    English: {
      pos: 'Wonderful place! The ramps were excellent and elevators operated beautifully.',
      neg: 'Extremely poor accessibility. No support for wheelchairs or senior citizens.',
      neu: 'A historic spot worthy of appreciation, but could support accessibility much better.'
    },
    Kannada: {
      pos: 'ಅದ್ಭುತ ಪ್ರವಾಸಿ ತಾಣ! ಅಂಗವಿಕಲರು ಸುಲಭವಾಗಿ ಭೇಟಿ ನೀಡಲು ಇಲ್ಲಿ ಉತ್ತಮ ರ‍್ಯಾಂಪ್ ಮತ್ತು ಪಾರ್ಕಿಂಗ್ ವ್ಯವಸ್ಥೆ ಇದೆ.',
      neg: 'ಅಂಗವಿಕಲರಿಗೆ ಇಲ್ಲಿ ಯಾವುದೇ ಸರಿಯಾದ ಸೌಲಭ್ಯಗಳಿಲ್ಲ. ಮೆಟ್ಟಿಲುಗಳು ಮಾತ್ರ ಇವೆ.',
      neu: 'ಐತಿಹಾಸಿಕವಾಗಿ ಸುಂದರವಾಗಿದೆ, ಆದರೆ ಇನ್ನೂ ಹೆಚ್ಚಿನ ಸೌಲಭ್ಯಗಳನ್ನು ಒದಗಿಸಬೇಕಾಗಿದೆ.'
    },
    Hindi: {
      pos: 'बहुत ही सुंदर पर्यटन स्थल! यहाँ व्हीलचेयर और बुजुर्गों के लिए रैंप की बेहतरीन सुविधा है।',
      neg: 'यहाँ दिव्यांगों के लिए कोई सुविधा नहीं है। बहुत परेशानी हुई।',
      neu: 'संस्कृति की दृष्टि से अच्छा स्थान है, सुगमता में सुधार की आवश्यकता है।'
    },
    Tamil: {
      pos: 'மிகவும் அருமையான சுற்றுலாத் தலம்! மாற்றுத்திறனாளிகளுக்கு ஏற்ற சாய்தளப் பாதைகள் அற்புதமாக உள்ளன.',
      neg: 'முதியவர்கள் மற்றும் மாற்றுத்திறனாளிகளுக்கு இங்கு சரியான வசதிகள் இல்லை.',
      neu: 'வரலாற்று சிறப்புமிக்க இடம், ஆனால் அணுகல் தன்மையை மேம்படுத்த வேண்டும்.'
    },
    Telugu: {
      pos: 'అద్భుతమైన పర్యాటక ప్రదేశం! ఇక్కడ వృద్ధులకు మరియు గరభిణీ స్త్రీలకు రాంప్స్ చాలా బాగున్నాయి.',
      neg: 'ఇక్కడ సరైన ఎగ్జిట్ లేదా వీల్ చైర్ సదుపాయం లేదు. చాలా ఇబ్బంది పడ్డాము.',
      neu: 'చాలా పురాతన కట్టడం, కానీ యాక్సెస్ సౌకర్యాలు మరికాస్త మెరుగుపడాలి.'
    }
  };

  for (let r = 1; r <= 1000; r++) {
    // Round robin over user_ids (from index 1 to 499)
    const user = users[1 + (r % 498)];
    // Round robin place_id
    const place = places[r % 100];
    const ratingSin = Math.sin(r * 3.5);
    
    // Choose rating and sentiment
    let rating = 3;
    let sentiment: 'Positive' | 'Negative' | 'Neutral' = 'Neutral';

    if (ratingSin > 0.3) {
      rating = 5 - (r % 2); // 4 or 5
      sentiment = 'Positive';
    } else if (ratingSin < -0.3) {
      rating = 1 + (r % 2); // 1 or 2
      sentiment = 'Negative';
    } else {
      rating = 3;
      sentiment = 'Neutral';
    }

    // Determine language of review based on user preferred language
    const lang = user.preferred_language || 'English';
    const langTemplates = reviewsByLang[lang];

    let review_text = '';
    const has_accessibility_feedback = r % 2 === 0;

    if (has_accessibility_feedback) {
      // Create a statement combining feedback types
      if (sentiment === 'Positive') {
        review_text = `${langTemplates.pos} ${positiveFeedbacks[r % positiveFeedbacks.length]}`;
      } else if (sentiment === 'Negative') {
        review_text = `${langTemplates.neg} ${negativeFeedbacks[r % negativeFeedbacks.length]}`;
      } else {
        review_text = `${langTemplates.neu} ${generalReviews[r % generalReviews.length]}`;
      }
    } else {
      review_text = generalReviews[r % generalReviews.length];
    }

    const reviewDate = new Date(2026, 0 + (r % 5), 1 + (r % 27)).toISOString().split('T')[0];

    reviews.push({
      review_id: `review_${r}`,
      user_id: user.id,
      user_name: user.name,
      place_id: place.id,
      rating,
      review_text,
      language: lang,
      date: reviewDate,
      sentiment,
      has_accessibility_feedback
    });
  }

  console.log(`Generated: ${places.length} places, ${users.length} users, ${reviews.length} reviews.`);
  
  return {
    places,
    users,
    reviews
  };
}
