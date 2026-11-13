-- TravelMind AI Seed Data
-- Run after schema.sql
USE travelmind_ai;

-- Insert destinations
INSERT INTO destinations (name, description, location, category, estimated_budget, recommended_duration, best_time, activities, image_url, nature_score, adventure_score, beach_score, history_score, culture_score, food_score, photography_score, shopping_score) VALUES
('Coorg', 'Known as the Scotland of India, Coorg is famous for its coffee plantations, misty hills, and rich biodiversity.', 'Karnataka', 'Hill Station', 15000, 3, 'October to March', '["Coffee plantation tours", "Trekking", "River rafting", "Wildlife spotting", "Waterfall visits"]', 'https://images.unsplash.com/photo-1596422846543-75c6fc6ac79b', 95, 80, 10, 40, 70, 85, 90, 60),

('Chikmagalur', 'Birthplace of coffee in India, Chikmagalur offers serene hills, waterfalls, and ancient temples.', 'Karnataka', 'Hill Station', 12000, 3, 'September to May', '["Coffee estate stays", "Mullayanagiri trek", "Hebbe Falls visit", "Baba Budangiri", "Wildlife sanctuary"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 90, 75, 5, 50, 65, 80, 88, 55),

('Mysuru', 'The cultural capital of Karnataka, famous for its palaces, silk, sandalwood, and Dasara festival.', 'Karnataka', 'Heritage', 10000, 2, 'October to March', '["Mysore Palace tour", "Chamundi Hill", "Brindavan Gardens", "Silk shopping", "Sandalwood factory"]', 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220', 60, 30, 5, 95, 90, 85, 80, 90),

('Gokarna', 'A serene beach town with pristine beaches and ancient temples, less commercialized than Goa.', 'Karnataka', 'Beach', 8000, 3, 'October to March', '["Beach hopping", "Temple visits", "Trekking to Paradise Beach", "Sunset at Om Beach", "Yoga retreats"]', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2', 70, 60, 95, 70, 60, 75, 85, 40),

('Wayanad', 'Green paradise with spice plantations, wildlife sanctuaries, and ancient caves.', 'Kerala', 'Hill Station', 14000, 3, 'October to May', '["Edakkal Caves", "Wayanad Wildlife Sanctuary", "Chembra Peak trek", "Spice plantation tour", "Banasura Sagar Dam"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 95, 85, 10, 50, 70, 80, 90, 50),

('Munnar', 'Picturesque hill station with endless tea gardens, misty mountains, and cool climate.', 'Kerala', 'Hill Station', 16000, 3, 'September to March', '["Tea museum visit", "Eravikulam National Park", "Mattupetty Dam", "Top Station viewpoint", "Tea plantation walk"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 98, 60, 5, 30, 65, 80, 95, 55),

('Ooty', 'Queen of hill stations with botanical gardens, toy train, and pleasant weather year-round.', 'Tamil Nadu', 'Hill Station', 13000, 3, 'April to June, September to November', '["Toy train ride", "Botanical Gardens", "Ooty Lake boating", "Doddabetta Peak", "Tea factory visit"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 90, 50, 10, 40, 70, 75, 85, 70),

('Goa', 'India\'s beach capital with vibrant nightlife, Portuguese heritage, and golden sands.', 'Goa', 'Beach', 20000, 4, 'November to February', '["Beach parties", "Water sports", "Church tours", "Spice plantation", "Casino visits", "Flea markets"]', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2', 50, 70, 98, 75, 80, 90, 80, 85),

('Jaipur', 'The Pink City with magnificent forts, palaces, and vibrant bazaars.', 'Rajasthan', 'Heritage', 18000, 3, 'October to March', '["Amber Fort", "City Palace", "Hawa Mahal", "Jantar Mantar", "Bazaar shopping", "Elephant ride"]', 'https://images.unsplash.com/photo-1477587458883-47145e9b0e7a', 30, 50, 5, 98, 95, 90, 85, 95),

('Udaipur', 'City of Lakes with romantic palaces, serene lakes, and rich Rajput history.', 'Rajasthan', 'Heritage', 18000, 3, 'October to March', '["City Palace", "Lake Pichola boat ride", "Jag Mandir", "Saheliyon ki Bari", "Vintage car museum"]', 'https://images.unsplash.com/photo-1477587458883-47145e9b0e7a', 40, 40, 10, 95, 95, 88, 90, 90),

('Manali', 'Adventure hub in the Himalayas with snow-capped peaks, rivers, and valleys.', 'Himachal Pradesh', 'Adventure', 22000, 4, 'October to June', '["Rohtang Pass", "Solang Valley adventure", "River rafting", "Paragliding", "Hadimba Temple", "Old Manali cafes"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 85, 98, 5, 50, 70, 80, 95, 70),

('Alleppey', 'Venice of the East with tranquil backwaters, houseboats, and coconut groves.', 'Kerala', 'Backwaters', 15000, 3, 'November to February', '["Houseboat stay", "Backwater cruise", "Alleppey Beach", "Kuttanad village tour", "Ayurvedic spa"]', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2', 80, 40, 70, 60, 80, 90, 85, 60);

-- Insert travel packages
INSERT INTO travel_packages (destination_id, name, description, duration_days, price_per_person, inclusions, exclusions, image_url, max_travelers) VALUES
(1, 'Coorg Coffee Trail', 'Experience the best of Coorg coffee plantations and nature', 3, 12000, '["2 nights accommodation", "All meals", "Coffee plantation tour", "Guide", "Transport from Bangalore"]', '["Flights", "Personal expenses", "Adventure activities"]', 'https://images.unsplash.com/photo-1596422846543-75c6fc6ac79b', 10),

(1, 'Coorg Adventure Escape', 'Thrilling adventure activities in the hills of Coorg', 4, 18000, '["3 nights accommodation", "All meals", "River rafting", "Trekking", "Zip lining", "Guide", "Transport"]', '["Flights", "Personal expenses", "Travel insurance"]', 'https://images.unsplash.com/photo-1596422846543-75c6fc6ac79b', 8),

(2, 'Chikmagalur Coffee Retreat', 'Peaceful stay in coffee estates with nature walks', 3, 10000, '["2 nights homestay", "All meals", "Estate walk", "Waterfall visit", "Bird watching"]', '["Transport to Chikmagalur", "Personal expenses", "Adventure activities"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 10),

(3, 'Mysuru Heritage Tour', 'Explore the royal heritage of Mysuru in 2 days', 2, 8000, '["1 night hotel", "Breakfast", "Palace entry fees", "Guide", "Local transport"]', '["Lunch/Dinner", "Flights/Trains", "Shopping", "Personal expenses"]', 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220', 15),

(4, 'Gokarna Beach Bliss', 'Relaxing beach getaway with temple visits', 3, 7000, '["2 nights beach resort", "All meals", "Beach activities", "Temple tour", "Sunset cruise"]', '["Transport", "Water sports", "Personal expenses", "Travel insurance"]', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2', 12),

(5, 'Wayanad Wildlife Explorer', 'Wildlife and nature exploration in Wayanad', 3, 13000, '["2 nights resort", "All meals", "Safari", "Cave visit", "Guide", "Local transport"]', '["Transport to Wayanad", "Personal expenses", "Camera fees"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 10),

(6, 'Munnar Tea Garden Escape', 'Serene stay amidst tea plantations of Munnar', 3, 14000, '["2 nights tea estate resort", "All meals", "Tea museum", "National park", "Guide"]', '["Flights", "Personal expenses", "Adventure activities", "Shopping"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 8),

(7, 'Ooty Hill Station Classic', 'Classic Ooty experience with toy train and gardens', 3, 11000, '["2 nights hotel", "Breakfast", "Toy train", "Botanical garden", "Lake boating", "Guide"]', '["Lunch/Dinner", "Transport to Ooty", "Personal expenses", "Shopping"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 15),

(8, 'Goa Beach Party Package', 'Ultimate Goa experience with beaches and nightlife', 4, 18000, '["3 nights beach resort", "Breakfast", "Water sports", "Party passes", "Bike rental", "Airport transfer"]', '["Flights", "Lunch/Dinner", "Casino entry", "Personal expenses", "Travel insurance"]', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2', 10),

(9, 'Jaipur Royal Heritage', 'Experience the royal grandeur of the Pink City', 3, 15000, '["2 nights heritage hotel", "Breakfast", "Fort/palace entries", "Guide", "Elephant ride", "Local transport"]', '["Flights/Trains", "Lunch/Dinner", "Shopping", "Personal expenses", "Camera fees"]', 'https://images.unsplash.com/photo-1477587458883-47145e9b0e7a', 12),

(10, 'Udaipur Lake Romance', 'Romantic getaway in the City of Lakes', 3, 16000, '["2 nights lake view hotel", "All meals", "Boat rides", "Palace tours", "Cultural show", "Guide"]', '["Flights", "Personal expenses", "Shopping", "Spa", "Travel insurance"]', 'https://images.unsplash.com/photo-1477587458883-47145e9b0e7a', 10),

(11, 'Manali Adventure Mania', 'Adventure packed trip in the Himalayas', 4, 20000, '["3 nights hotel", "All meals", "Rohtang Pass", "Solang Valley", "River rafting", "Paragliding", "Guide", "Local transport"]', '["Flights", "Personal expenses", "Travel insurance", "Shopping", "Additional adventures"]', 'https://images.unsplash.com/photo-1602216056095-41a272a6f299', 8),

(12, 'Alleppey Backwater Bliss', 'Peaceful houseboat experience in Kerala backwaters', 3, 13000, '["1 night houseboat", "1 night resort", "All meals", "Backwater cruise", "Village tour", "Ayurvedic massage"]', '["Flights/Trains", "Personal expenses", "Shopping", "Additional spa", "Travel insurance"]', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2', 8);
-- Insert payment methods
INSERT INTO payment_methods (name, description, logo_url, is_active) VALUES
('Credit / Debit Card', 'Pay securely using Visa, Mastercard, RuPay, and American Express credit or debit cards.', 'https://img.icons8.com/color/48/visa.png', TRUE),
('UPI', 'Instant bank-to-bank transfers using UPI apps such as Google Pay, PhonePe, and Paytm.', 'https://img.icons8.com/color/48/google-pay.png', TRUE),
('Net Banking', 'Transfer funds directly from your bank account through secure net banking.', 'https://img.icons8.com/color/48/bank-building.png', TRUE),
('Mobile Wallets', 'Pay using mobile wallets like Paytm, PhonePe, Amazon Pay, and Mobikwik.', 'https://img.icons8.com/color/48/paytm.png', TRUE),
('Cash on Delivery', 'Book now and pay in cash when you check in at the destination.', 'https://img.icons8.com/color/48/cash.png', TRUE),
('EMI / No Cost EMI', 'Convert your booking amount into easy monthly instalments on select cards.', 'https://img.icons8.com/color/48/installment-plan.png', FALSE),
('PayPal', 'International payments through PayPal for bookings made outside India.', 'https://img.icons8.com/color/48/paypal.png', FALSE);
