/*
# Seed 18 vegetables for Ajay Vegetables Areth

1. Tables modified
- `vegetables`: inserts the 18 default vegetables with bilingual names, sample rates, units, and Pexels photo URLs, using stable sort_order values (1..18) as idempotency keys.
2. Security
- No policy changes; rows follow existing public-read policy.
3. Notes
- Re-running is safe: each insert is guarded by NOT EXISTS on sort_order.
*/

INSERT INTO vegetables (gu_name, hi_name, en_name, price, unit, image_url, in_stock, sort_order)
SELECT v.gu_name, v.hi_name, v.en_name, v.price, v.unit, v.image_url, true, v.sort_order
FROM (VALUES
  ('બટાકા','आलू','Potato',20,'kg','https://images.pexels.com/photos/144248/potatoes-vegetables-erdfrucht-bio-144248.jpeg?auto=compress&cs=tinysrgb&h=350',1),
  ('ડુંગળી','प्याज','Onion',30,'kg','https://images.pexels.com/photos/6316541/pexels-photo-6316541.jpeg?auto=compress&cs=tinysrgb&h=350',2),
  ('ટામેટા','टमाटर','Tomato',30,'kg','https://images.pexels.com/photos/29479888/pexels-photo-29479888.jpeg?auto=compress&cs=tinysrgb&h=350',3),
  ('ભીંડા','भिंडी','Ladyfinger',40,'kg','https://images.pexels.com/photos/34168070/pexels-photo-34168070.jpeg?auto=compress&cs=tinysrgb&h=350',4),
  ('રીંગણ','बैंगन','Brinjal',30,'kg','https://images.pexels.com/photos/41293327/pexels-photo-41293327.jpeg?auto=compress&cs=tinysrgb&h=350',5),
  ('ફ્લાવર','फूल गोभी','Cauliflower',35,'kg','https://images.pexels.com/photos/32640196/pexels-photo-32640196.jpeg?auto=compress&cs=tinysrgb&h=350',6),
  ('કોબી','पत्ता गोभी','Cabbage',25,'kg','https://images.pexels.com/photos/41283383/pexels-photo-41283383.jpeg?auto=compress&cs=tinysrgb&h=350',7),
  ('દૂધી','लौकी','Bottle Gourd',30,'kg','https://images.pexels.com/photos/9580760/pexels-photo-9580760.jpeg?auto=compress&cs=tinysrgb&h=350',8),
  ('કારેલા','करेला','Bitter Gourd',40,'kg','https://images.pexels.com/photos/28909474/pexels-photo-28909474.jpeg?auto=compress&cs=tinysrgb&h=350',9),
  ('કેપ્સિકમ','शिमला मिर्च','Capsicum',50,'kg','https://images.pexels.com/photos/28352592/pexels-photo-28352592.jpeg?auto=compress&cs=tinysrgb&h=350',10),
  ('લીલા મરચા','हरी मिर्च','Green Chilli',20,'250g','https://images.pexels.com/photos/10899475/pexels-photo-10899475.jpeg?auto=compress&cs=tinysrgb&h=350',11),
  ('આદુ','अदरक','Ginger',30,'250g','https://images.pexels.com/photos/10112136/pexels-photo-10112136.jpeg?auto=compress&cs=tinysrgb&h=350',12),
  ('લસણ','लहसुन','Garlic',40,'250g','https://images.pexels.com/photos/8618975/pexels-photo-8618975.jpeg?auto=compress&cs=tinysrgb&h=350',13),
  ('કોથમીર','हरा धनिया','Coriander',10,'gaddi','https://images.pexels.com/photos/10434722/pexels-photo-10434722.jpeg?auto=compress&cs=tinysrgb&h=350',14),
  ('લીંબુ','नींबू','Lemon',20,'250g','https://images.pexels.com/photos/28698837/pexels-photo-28698837.jpeg?auto=compress&cs=tinysrgb&h=350',15),
  ('ગાજર','गाजर','Carrot',30,'kg','https://images.pexels.com/photos/41499025/pexels-photo-41499025.jpeg?auto=compress&cs=tinysrgb&h=350',16),
  ('વટાણા','मटर','Green Peas',50,'kg','https://images.pexels.com/photos/38435617/pexels-photo-38435617.jpeg?auto=compress&cs=tinysrgb&h=350',17),
  ('પાલક','पालक','Spinach',20,'gaddi','https://images.pexels.com/photos/38571502/pexels-photo-38571502.jpeg?auto=compress&cs=tinysrgb&h=350',18)
) AS v(gu_name, hi_name, en_name, price, unit, image_url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM vegetables e WHERE e.sort_order = v.sort_order);
