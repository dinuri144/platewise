-- PlateWise canonical public recipe seed for manual Neon SQL Editor review.
-- Adds only missing public recipes and missing expected ingredient rows.
-- Existing matching data must already equal the canonical dataset or this transaction aborts.
-- IDs are deterministic text values because Prisma's cuid() default is client-generated.
-- Execute the entire script in one SQL Editor run after verifying the selected project/branch/database.

BEGIN;
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
SELECT pg_advisory_xact_lock(1347174740, 1381380948);

DO $recipe_seed$
DECLARE
    recipe_data CONSTANT jsonb := '[
  {
    "name": "Banana Milk Smoothie",
    "description": "A quick smoothie made with banana and milk.",
    "imageUrl": null,
    "mealType": "SNACK",
    "cuisine": "International",
    "servings": 1,
    "prepTimeMinutes": 5,
    "caloriesPerServing": 220,
    "proteinPerServing": 8,
    "carbsPerServing": 35,
    "fatPerServing": 6,
    "instructions": "Peel and slice the banana. Add banana and milk to a blender. Blend until smooth and serve immediately.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": null,
    "nutritionSource": "Initial estimate - not yet verified",
    "nutritionVerified": false,
    "sourceName": null,
    "sourceUrl": null,
    "dietaryTags": [
      "vegetarian"
    ],
    "allergens": [
      "milk"
    ]
  },
  {
    "name": "Chicken Vegetable Rice",
    "description": "A balanced rice meal with chicken and vegetables.",
    "imageUrl": null,
    "mealType": "DINNER",
    "cuisine": "Sri Lankan",
    "servings": 1,
    "prepTimeMinutes": 30,
    "caloriesPerServing": 450,
    "proteinPerServing": 32,
    "carbsPerServing": 50,
    "fatPerServing": 11,
    "instructions": "Cook the rice separately. Cut chicken into small pieces and cook thoroughly with spices. Add chopped vegetables and onion. Serve with the cooked rice.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": null,
    "nutritionSource": "Initial estimate - not yet verified",
    "nutritionVerified": false,
    "sourceName": null,
    "sourceUrl": null,
    "dietaryTags": [
      "high-protein"
    ],
    "allergens": []
  },
  {
    "name": "Gotukola Mallum",
    "description": "A Sri Lankan leafy green dish prepared with gotukola, grated coconut and spices.",
    "imageUrl": null,
    "mealType": "LUNCH",
    "cuisine": "Sri Lankan",
    "servings": 1,
    "prepTimeMinutes": 15,
    "caloriesPerServing": 70,
    "proteinPerServing": 2.5,
    "carbsPerServing": 5,
    "fatPerServing": 4.5,
    "instructions": "Wash gotukola thoroughly and chop it finely. Mix with grated coconut, chopped red onion, green chilli and a little salt. Add lime juice and mix well. Serve fresh as a side dish.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": 50,
    "nutritionSource": "Initial estimate - not yet verified",
    "nutritionVerified": false,
    "sourceName": "Original preparation based on traditional Sri Lankan mallum",
    "sourceUrl": "https://doi.org/10.1016/j.profoo.2016.02.012",
    "dietaryTags": [
      "vegan",
      "vegetarian",
      "gluten-free"
    ],
    "allergens": [
      "coconut"
    ]
  },
  {
    "name": "Hath Maluwa (Seven Vegetable Curry)",
    "description": "A traditional Sri Lankan curry combining vegetables, legumes, coconut milk and spices.",
    "imageUrl": null,
    "mealType": "LUNCH",
    "cuisine": "Sri Lankan",
    "servings": 1,
    "prepTimeMinutes": 40,
    "caloriesPerServing": 147.3,
    "proteinPerServing": 3.8,
    "carbsPerServing": 7.8,
    "fatPerServing": 11.2,
    "instructions": "Prepare and cut the vegetables into small pieces. Add pumpkin, kiriala, kangkung, mukunuwenna, cowpea and jackfruit seeds to a pot. Add coconut milk, onion, garlic, green chilli and spices. Cook gently until the vegetables and legumes are tender. Adjust salt and serve.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": 100,
    "nutritionSource": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "nutritionVerified": true,
    "sourceName": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "sourceUrl": "https://doi.org/10.1016/j.profoo.2016.02.012",
    "dietaryTags": [
      "vegetarian",
      "gluten-free"
    ],
    "allergens": [
      "cashew",
      "coconut"
    ]
  },
  {
    "name": "Kiribath (Sri Lankan Milk Rice)",
    "description": "Traditional Sri Lankan milk rice prepared with rice, coconut milk and water.",
    "imageUrl": null,
    "mealType": "BREAKFAST",
    "cuisine": "Sri Lankan",
    "servings": 15,
    "prepTimeMinutes": 40,
    "caloriesPerServing": 105.4,
    "proteinPerServing": 1.3,
    "carbsPerServing": 10.5,
    "fatPerServing": 6.7,
    "instructions": "Wash the rice and cook it with water until soft. Add thick coconut milk and salt. Stir gently until the mixture becomes creamy. Spread the cooked rice on a flat tray, allow it to cool slightly and cut into pieces.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": 55,
    "nutritionSource": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "nutritionVerified": true,
    "sourceName": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "sourceUrl": "https://doi.org/10.1016/j.profoo.2016.02.012",
    "dietaryTags": [
      "vegetarian",
      "gluten-free"
    ],
    "allergens": [
      "coconut"
    ]
  },
  {
    "name": "Kola Kenda (Sri Lankan Herbal Porridge)",
    "description": "A traditional herbal porridge made with green leaves, red rice and coconut milk.",
    "imageUrl": null,
    "mealType": "BREAKFAST",
    "cuisine": "Sri Lankan",
    "servings": 3,
    "prepTimeMinutes": 15,
    "caloriesPerServing": 139,
    "proteinPerServing": 2.8,
    "carbsPerServing": 12.7,
    "fatPerServing": 8.7,
    "instructions": "Wash the red rice and cook it with water until soft. Wash the edible green leaves, blend them with water and strain the juice. Add coconut milk to the cooked rice and stir. Add the strained green leaf juice and salt. Heat gently and serve warm.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": 240,
    "nutritionSource": "Nestlé Sri Lanka - Kola Kenda recipe",
    "nutritionVerified": true,
    "sourceName": "Nestlé Sri Lanka",
    "sourceUrl": "https://www.nestle.lk/en/cooking/recipes/breakfast-recipes/kola-kenda",
    "dietaryTags": [
      "vegetarian",
      "gluten-free"
    ],
    "allergens": [
      "coconut"
    ]
  },
  {
    "name": "Polos Curry (Young Jackfruit Curry)",
    "description": "A traditional Sri Lankan curry made with tender young jackfruit and spices.",
    "imageUrl": null,
    "mealType": "LUNCH",
    "cuisine": "Sri Lankan",
    "servings": 1,
    "prepTimeMinutes": 50,
    "caloriesPerServing": 191.9,
    "proteinPerServing": 2.7,
    "carbsPerServing": 7.9,
    "fatPerServing": 16.7,
    "instructions": "Cut the tender jackfruit into small pieces. Mix with chilli powder, curry powder, turmeric, cinnamon, garlic, curry leaves and salt. Add thin coconut milk and cook until the jackfruit becomes tender. Add thick coconut milk and simmer until the curry thickens.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": 100,
    "nutritionSource": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "nutritionVerified": true,
    "sourceName": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "sourceUrl": "https://doi.org/10.1016/j.profoo.2016.02.012",
    "dietaryTags": [
      "vegan",
      "vegetarian",
      "gluten-free"
    ],
    "allergens": [
      "coconut"
    ]
  },
  {
    "name": "Sri Lankan Dhal Curry",
    "description": "A traditional Sri Lankan lentil curry prepared with coconut milk and spices.",
    "imageUrl": null,
    "mealType": "LUNCH",
    "cuisine": "Sri Lankan",
    "servings": 1,
    "prepTimeMinutes": 25,
    "caloriesPerServing": 280,
    "proteinPerServing": 15,
    "carbsPerServing": 35,
    "fatPerServing": 8,
    "instructions": "Wash the dhal thoroughly. Add dhal, water, turmeric and salt to a pot. Cook until soft. Add coconut milk, onion and curry spices. Simmer until the curry reaches the desired consistency.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": null,
    "nutritionSource": "Initial estimate - not yet verified",
    "nutritionVerified": false,
    "sourceName": null,
    "sourceUrl": null,
    "dietaryTags": [
      "vegetarian",
      "gluten-free"
    ],
    "allergens": [
      "coconut"
    ]
  },
  {
    "name": "Sri Lankan Egg Fried Rice",
    "description": "Rice cooked with eggs and fresh vegetables.",
    "imageUrl": null,
    "mealType": "LUNCH",
    "cuisine": "Sri Lankan",
    "servings": 1,
    "prepTimeMinutes": 20,
    "caloriesPerServing": 420,
    "proteinPerServing": 18,
    "carbsPerServing": 58,
    "fatPerServing": 12,
    "instructions": "Cook the rice and allow it to cool. Scramble the eggs in a pan. Add chopped carrots and onion. Add the rice and mix everything well. Cook until heated through.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": null,
    "nutritionSource": "Initial estimate - not yet verified",
    "nutritionVerified": false,
    "sourceName": null,
    "sourceUrl": null,
    "dietaryTags": [
      "high-protein"
    ],
    "allergens": [
      "eggs"
    ]
  },
  {
    "name": "Sri Lankan Pittu",
    "description": "A traditional steamed food made with rice flour and grated coconut.",
    "imageUrl": null,
    "mealType": "BREAKFAST",
    "cuisine": "Sri Lankan",
    "servings": 5,
    "prepTimeMinutes": 30,
    "caloriesPerServing": 55,
    "proteinPerServing": 0.9,
    "carbsPerServing": 8.3,
    "fatPerServing": 2.2,
    "instructions": "Mix rice flour with grated coconut and a pinch of salt. Sprinkle water gradually and mix until the flour forms small crumbs. Place the mixture into a pittu steamer in layers and steam until fully cooked. Serve with curry or coconut milk.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": 15,
    "nutritionSource": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "nutritionVerified": true,
    "sourceName": "A Recipe Book of Traditional Sri Lankan Food (Adikari & Lakmali, 2016)",
    "sourceUrl": "https://doi.org/10.1016/j.profoo.2016.02.012",
    "dietaryTags": [
      "vegetarian"
    ],
    "allergens": [
      "coconut"
    ]
  },
  {
    "name": "Sri Lankan String Hoppers",
    "description": "Steamed rice flour nests traditionally served with curry and coconut sambol.",
    "imageUrl": null,
    "mealType": "BREAKFAST",
    "cuisine": "Sri Lankan",
    "servings": 2,
    "prepTimeMinutes": 30,
    "caloriesPerServing": 220,
    "proteinPerServing": 4,
    "carbsPerServing": 48,
    "fatPerServing": 1,
    "instructions": "Place roasted rice flour in a bowl. Gradually add warm water and salt to make a soft dough. Fill a string hopper press with the dough and press into small circular nests on string hopper mats. Steam until cooked. Serve with dhal curry or coconut sambol.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": null,
    "nutritionSource": "Initial estimate - not yet verified",
    "nutritionVerified": false,
    "sourceName": "Original preparation based on traditional Sri Lankan method",
    "sourceUrl": "https://www.srilanka.travel/culinary-tourism/food-range.php",
    "dietaryTags": [
      "vegetarian"
    ],
    "allergens": []
  },
  {
    "name": "Vegetable Omelette",
    "description": "A simple egg omelette with fresh vegetables.",
    "imageUrl": null,
    "mealType": "BREAKFAST",
    "cuisine": "Sri Lankan",
    "servings": 1,
    "prepTimeMinutes": 10,
    "caloriesPerServing": 250,
    "proteinPerServing": 16,
    "carbsPerServing": 8,
    "fatPerServing": 17,
    "instructions": "Beat the eggs in a bowl. Add chopped onion and carrots. Heat a little oil in a pan. Pour in the egg mixture and cook both sides until fully set.",
    "isActive": true,
    "userId": null,
    "servingSizeGrams": null,
    "nutritionSource": "Initial estimate - not yet verified",
    "nutritionVerified": false,
    "sourceName": null,
    "sourceUrl": null,
    "dietaryTags": [
      "high-protein",
      "low-carb"
    ],
    "allergens": [
      "eggs"
    ]
  }
]'::jsonb;
    ingredient_data CONSTANT jsonb := '[
  {
    "recipe_name": "Banana Milk Smoothie",
    "ingredientName": "Banana",
    "quantity": 1,
    "unit": "pcs",
    "isOptional": false
  },
  {
    "recipe_name": "Banana Milk Smoothie",
    "ingredientName": "Milk",
    "quantity": 200,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Chicken Vegetable Rice",
    "ingredientName": "Rice",
    "quantity": 150,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Chicken Vegetable Rice",
    "ingredientName": "Chicken",
    "quantity": 100,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Chicken Vegetable Rice",
    "ingredientName": "Carrots",
    "quantity": 40,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Chicken Vegetable Rice",
    "ingredientName": "Onion",
    "quantity": 30,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Gotukola Mallum",
    "ingredientName": "Gotukola",
    "quantity": 50,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Gotukola Mallum",
    "ingredientName": "Grated Coconut",
    "quantity": 25,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Gotukola Mallum",
    "ingredientName": "Red Onion",
    "quantity": 9,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Gotukola Mallum",
    "ingredientName": "Green Chilli",
    "quantity": 5,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Gotukola Mallum",
    "ingredientName": "Lime Juice",
    "quantity": 5,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Pumpkin",
    "quantity": 50,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Kiriala",
    "quantity": 50,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Kangkung",
    "quantity": 50,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Mukunuwenna",
    "quantity": 50,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Cowpea",
    "quantity": 50,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Cashew",
    "quantity": 12,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Jackfruit Seeds",
    "quantity": 25,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Coconut Milk",
    "quantity": 140,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Red Onion",
    "quantity": 3,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Green Chilli",
    "quantity": 5,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Garlic",
    "quantity": 1,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Hath Maluwa (Seven Vegetable Curry)",
    "ingredientName": "Curry Leaves",
    "quantity": 1,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Kiribath (Sri Lankan Milk Rice)",
    "ingredientName": "White Rice",
    "quantity": 500,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Kiribath (Sri Lankan Milk Rice)",
    "ingredientName": "Thick Coconut Milk",
    "quantity": 280,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Kiribath (Sri Lankan Milk Rice)",
    "ingredientName": "Water",
    "quantity": 420,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Kiribath (Sri Lankan Milk Rice)",
    "ingredientName": "Salt",
    "quantity": 2,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Kola Kenda (Sri Lankan Herbal Porridge)",
    "ingredientName": "Edible Green Leaves",
    "quantity": 2,
    "unit": "cups",
    "isOptional": false
  },
  {
    "recipe_name": "Kola Kenda (Sri Lankan Herbal Porridge)",
    "ingredientName": "Coconut Milk",
    "quantity": 360,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Kola Kenda (Sri Lankan Herbal Porridge)",
    "ingredientName": "Water",
    "quantity": 240,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Kola Kenda (Sri Lankan Herbal Porridge)",
    "ingredientName": "Red Rice",
    "quantity": 2,
    "unit": "tbsp",
    "isOptional": false
  },
  {
    "recipe_name": "Kola Kenda (Sri Lankan Herbal Porridge)",
    "ingredientName": "Salt",
    "quantity": 2,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Tender Jackfruit (Polos)",
    "quantity": 250,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Sliced Coconut",
    "quantity": 14,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Red Onion",
    "quantity": 9,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Chilli Powder",
    "quantity": 9,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Curry Powder",
    "quantity": 5,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Thick Coconut Milk",
    "quantity": 350,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Thin Coconut Milk",
    "quantity": 240,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Coconut Oil",
    "quantity": 5,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Curry Leaves",
    "quantity": 1,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Cinnamon",
    "quantity": 1,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Polos Curry (Young Jackfruit Curry)",
    "ingredientName": "Garcinia",
    "quantity": 2,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Dhal Curry",
    "ingredientName": "Dhal",
    "quantity": 100,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Dhal Curry",
    "ingredientName": "Onion",
    "quantity": 30,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Dhal Curry",
    "ingredientName": "Coconut Milk",
    "quantity": 50,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Egg Fried Rice",
    "ingredientName": "Rice",
    "quantity": 150,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Egg Fried Rice",
    "ingredientName": "Eggs",
    "quantity": 2,
    "unit": "pcs",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Egg Fried Rice",
    "ingredientName": "Carrots",
    "quantity": 50,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Egg Fried Rice",
    "ingredientName": "Onion",
    "quantity": 30,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Pittu",
    "ingredientName": "Rice Flour",
    "quantity": 250,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Pittu",
    "ingredientName": "Grated Coconut",
    "quantity": 150,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Pittu",
    "ingredientName": "Thick Coconut Milk",
    "quantity": 70,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan Pittu",
    "ingredientName": "Salt",
    "quantity": 2,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan String Hoppers",
    "ingredientName": "Roasted Rice Flour",
    "quantity": 250,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan String Hoppers",
    "ingredientName": "Water",
    "quantity": 180,
    "unit": "ml",
    "isOptional": false
  },
  {
    "recipe_name": "Sri Lankan String Hoppers",
    "ingredientName": "Salt",
    "quantity": 2,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Vegetable Omelette",
    "ingredientName": "Eggs",
    "quantity": 2,
    "unit": "pcs",
    "isOptional": false
  },
  {
    "recipe_name": "Vegetable Omelette",
    "ingredientName": "Onion",
    "quantity": 20,
    "unit": "g",
    "isOptional": false
  },
  {
    "recipe_name": "Vegetable Omelette",
    "ingredientName": "Carrots",
    "quantity": 30,
    "unit": "g",
    "isOptional": false
  }
]'::jsonb;
    recipe_count integer;
    distinct_recipe_count integer;
    ingredient_count integer;
    distinct_ingredient_count integer;
    inactive_recipe_count integer;
    actual_ingredient_count integer;
    conflicts text;
BEGIN
    SELECT COUNT(*)::integer, COUNT(DISTINCT recipe_row."name")::integer
    INTO recipe_count, distinct_recipe_count
    FROM jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS recipe_row;

    SELECT COUNT(*)::integer,
           COUNT(DISTINCT (ingredient_row.recipe_name, ingredient_row."ingredientName"))::integer
    INTO ingredient_count, distinct_ingredient_count
    FROM jsonb_to_recordset(ingredient_data) AS ingredient_row(
        recipe_name text,
        "ingredientName" text,
        quantity double precision,
        unit text,
        "isOptional" boolean
    );

    IF recipe_count <> 12 OR distinct_recipe_count <> 12 THEN
        RAISE EXCEPTION 'Seed payload must contain exactly 12 distinct recipes; found % rows and % distinct names.',
            recipe_count, distinct_recipe_count;
    END IF;

    IF ingredient_count <> 60 OR distinct_ingredient_count <> 60 THEN
        RAISE EXCEPTION 'Seed payload must contain exactly 60 distinct recipe ingredients; found % rows and % distinct pairs.',
            ingredient_count, distinct_ingredient_count;
    END IF;

    SELECT string_agg(
               format('%s (%s public rows)', duplicate.name, duplicate.row_count),
               ', '
           )
    INTO conflicts
    FROM (
        SELECT existing."name" AS name, COUNT(*) AS row_count
        FROM public."Recipe" AS existing
        JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected
          ON expected."name" = existing."name"
        WHERE existing."userId" IS NULL
        GROUP BY existing."name"
        HAVING COUNT(*) > 1
    ) AS duplicate;

    IF conflicts IS NOT NULL THEN
        RAISE EXCEPTION 'Duplicate public recipe records found; no seed data was written: %', conflicts;
    END IF;

    SELECT string_agg(DISTINCT existing."name", ', ')
    INTO conflicts
    FROM public."Recipe" AS existing
    JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected
      ON expected."name" = existing."name"
    WHERE existing."userId" IS NULL
      AND (
          existing."description" IS DISTINCT FROM expected."description"
          OR existing."imageUrl" IS DISTINCT FROM expected."imageUrl"
          OR existing."mealType" IS DISTINCT FROM expected."mealType"
          OR existing."cuisine" IS DISTINCT FROM expected."cuisine"
          OR existing."servings" IS DISTINCT FROM expected."servings"
          OR existing."prepTimeMinutes" IS DISTINCT FROM expected."prepTimeMinutes"
          OR existing."caloriesPerServing" IS DISTINCT FROM expected."caloriesPerServing"
          OR existing."proteinPerServing" IS DISTINCT FROM expected."proteinPerServing"
          OR existing."carbsPerServing" IS DISTINCT FROM expected."carbsPerServing"
          OR existing."fatPerServing" IS DISTINCT FROM expected."fatPerServing"
          OR existing."instructions" IS DISTINCT FROM expected."instructions"
          OR existing."isActive" IS DISTINCT FROM expected."isActive"
          OR existing."userId" IS DISTINCT FROM expected."userId"
          OR existing."servingSizeGrams" IS DISTINCT FROM expected."servingSizeGrams"
          OR existing."nutritionSource" IS DISTINCT FROM expected."nutritionSource"
          OR existing."nutritionVerified" IS DISTINCT FROM expected."nutritionVerified"
          OR existing."sourceName" IS DISTINCT FROM expected."sourceName"
          OR existing."sourceUrl" IS DISTINCT FROM expected."sourceUrl"
          OR existing."dietaryTags" IS DISTINCT FROM expected."dietaryTags"
          OR existing."allergens" IS DISTINCT FROM expected."allergens"
      );

    IF conflicts IS NOT NULL THEN
        RAISE EXCEPTION 'Conflicting existing public recipe data found; no seed data was written: %', conflicts;
    END IF;

    SELECT string_agg(
               format('%s / %s (%s rows)', duplicate.recipe_name, duplicate.ingredient_name, duplicate.row_count),
               ', '
           )
    INTO conflicts
    FROM (
        SELECT recipe."name" AS recipe_name,
               actual."ingredientName" AS ingredient_name,
               COUNT(*) AS row_count
        FROM public."Recipe" AS recipe
        JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected_recipe
          ON expected_recipe."name" = recipe."name"
        JOIN public."RecipeIngredient" AS actual
          ON actual."recipeId" = recipe."id"
        WHERE recipe."userId" IS NULL
        GROUP BY recipe."name", actual."ingredientName"
        HAVING COUNT(*) > 1
    ) AS duplicate;

    IF conflicts IS NOT NULL THEN
        RAISE EXCEPTION 'Duplicate existing ingredient rows found; no seed data was written: %', conflicts;
    END IF;

    SELECT string_agg(
               DISTINCT format('%s / %s', recipe."name", actual."ingredientName"),
               ', '
           )
    INTO conflicts
    FROM public."Recipe" AS recipe
    JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected_recipe
      ON expected_recipe."name" = recipe."name"
    JOIN public."RecipeIngredient" AS actual
      ON actual."recipeId" = recipe."id"
    WHERE recipe."userId" IS NULL
      AND NOT EXISTS (
          SELECT 1
          FROM jsonb_to_recordset(ingredient_data) AS expected_ingredient(
              recipe_name text,
              "ingredientName" text,
              quantity double precision,
              unit text,
              "isOptional" boolean
          )
          WHERE expected_ingredient.recipe_name = recipe."name"
            AND expected_ingredient."ingredientName" = actual."ingredientName"
      );

    IF conflicts IS NOT NULL THEN
        RAISE EXCEPTION 'Unexpected existing ingredient rows found; no seed data was written: %', conflicts;
    END IF;

    SELECT string_agg(
               DISTINCT format('%s / %s', recipe."name", actual."ingredientName"),
               ', '
           )
    INTO conflicts
    FROM jsonb_to_recordset(ingredient_data) AS expected_ingredient(
        recipe_name text,
        "ingredientName" text,
        quantity double precision,
        unit text,
        "isOptional" boolean
    )
    JOIN public."Recipe" AS recipe
      ON recipe."name" = expected_ingredient.recipe_name
     AND recipe."userId" IS NULL
    JOIN public."RecipeIngredient" AS actual
      ON actual."recipeId" = recipe."id"
     AND actual."ingredientName" = expected_ingredient."ingredientName"
    WHERE actual."quantity" IS DISTINCT FROM expected_ingredient.quantity
       OR actual."unit" IS DISTINCT FROM expected_ingredient.unit
       OR actual."isOptional" IS DISTINCT FROM expected_ingredient."isOptional";

    IF conflicts IS NOT NULL THEN
        RAISE EXCEPTION 'Conflicting existing ingredient data found; no seed data was written: %', conflicts;
    END IF;

    SELECT string_agg(expected."name", ', ')
    INTO conflicts
    FROM jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected
    WHERE NOT EXISTS (
              SELECT 1
              FROM public."Recipe" AS existing
              WHERE existing."name" = expected."name"
                AND existing."userId" IS NULL
          )
      AND EXISTS (
              SELECT 1
              FROM public."Recipe" AS id_collision
              WHERE id_collision."id" = 'seed-recipe-' || md5(expected."name")
          );

    IF conflicts IS NOT NULL THEN
        RAISE EXCEPTION 'Generated recipe ID conflicts with an existing record; no seed data was written: %', conflicts;
    END IF;

    SELECT string_agg(
               DISTINCT format('%s / %s', expected_ingredient.recipe_name, expected_ingredient."ingredientName"),
               ', '
           )
    INTO conflicts
    FROM jsonb_to_recordset(ingredient_data) AS expected_ingredient(
        recipe_name text,
        "ingredientName" text,
        quantity double precision,
        unit text,
        "isOptional" boolean
    )
    JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected_recipe
      ON expected_recipe."name" = expected_ingredient.recipe_name
    LEFT JOIN public."Recipe" AS recipe
      ON recipe."name" = expected_ingredient.recipe_name
     AND recipe."userId" IS NULL
    WHERE NOT EXISTS (
              SELECT 1
              FROM public."RecipeIngredient" AS existing
              WHERE existing."recipeId" = COALESCE(
                        recipe."id",
                        'seed-recipe-' || md5(expected_recipe."name")
                    )
                AND existing."ingredientName" = expected_ingredient."ingredientName"
          )
      AND EXISTS (
              SELECT 1
              FROM public."RecipeIngredient" AS id_collision
              WHERE id_collision."id" = 'seed-ingredient-' ||
                    md5(expected_ingredient.recipe_name || chr(31) || expected_ingredient."ingredientName")
          );

    IF conflicts IS NOT NULL THEN
        RAISE EXCEPTION 'Generated ingredient ID conflicts with an existing record; no seed data was written: %', conflicts;
    END IF;

    INSERT INTO public."Recipe" (
        "id",
        "name",
        "description",
        "imageUrl",
        "mealType",
        "cuisine",
        "servings",
        "prepTimeMinutes",
        "caloriesPerServing",
        "proteinPerServing",
        "carbsPerServing",
        "fatPerServing",
        "instructions",
        "isActive",
        "userId",
        "createdAt",
        "updatedAt",
        "servingSizeGrams",
        "nutritionSource",
        "nutritionVerified",
        "sourceName",
        "sourceUrl",
        "dietaryTags",
        "allergens"
    )
    SELECT
        'seed-recipe-' || md5(expected."name"),
        expected."name",
        expected."description",
        expected."imageUrl",
        expected."mealType",
        expected."cuisine",
        expected."servings",
        expected."prepTimeMinutes",
        expected."caloriesPerServing",
        expected."proteinPerServing",
        expected."carbsPerServing",
        expected."fatPerServing",
        expected."instructions",
        expected."isActive",
        expected."userId",
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP,
        expected."servingSizeGrams",
        expected."nutritionSource",
        expected."nutritionVerified",
        expected."sourceName",
        expected."sourceUrl",
        expected."dietaryTags",
        expected."allergens"
    FROM jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected
    WHERE NOT EXISTS (
        SELECT 1
        FROM public."Recipe" AS existing
        WHERE existing."name" = expected."name"
          AND existing."userId" IS NULL
    );

    INSERT INTO public."RecipeIngredient" (
        "id",
        "recipeId",
        "ingredientName",
        "quantity",
        "unit",
        "isOptional"
    )
    SELECT
        'seed-ingredient-' ||
            md5(expected_ingredient.recipe_name || chr(31) || expected_ingredient."ingredientName"),
        recipe."id",
        expected_ingredient."ingredientName",
        expected_ingredient.quantity,
        expected_ingredient.unit,
        expected_ingredient."isOptional"
    FROM jsonb_to_recordset(ingredient_data) AS expected_ingredient(
        recipe_name text,
        "ingredientName" text,
        quantity double precision,
        unit text,
        "isOptional" boolean
    )
    JOIN public."Recipe" AS recipe
      ON recipe."name" = expected_ingredient.recipe_name
     AND recipe."userId" IS NULL
    WHERE NOT EXISTS (
        SELECT 1
        FROM public."RecipeIngredient" AS existing
        WHERE existing."recipeId" = recipe."id"
          AND existing."ingredientName" = expected_ingredient."ingredientName"
    );

    SELECT COUNT(*)::integer
    INTO recipe_count
    FROM public."Recipe" AS recipe
    JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected
      ON expected."name" = recipe."name"
    WHERE recipe."userId" IS NULL;

    IF recipe_count <> 12 THEN
        RAISE EXCEPTION 'Post-seed verification expected 12 public recipes, found %.', recipe_count;
    END IF;

    SELECT COUNT(*)::integer
    INTO inactive_recipe_count
    FROM public."Recipe" AS recipe
    JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected
      ON expected."name" = recipe."name"
    WHERE recipe."userId" IS NULL
      AND recipe."isActive" IS DISTINCT FROM TRUE;

    IF inactive_recipe_count <> 0 THEN
        RAISE EXCEPTION 'Post-seed verification found % inactive canonical public recipes.', inactive_recipe_count;
    END IF;

    SELECT COUNT(*)::integer
    INTO actual_ingredient_count
    FROM public."Recipe" AS recipe
    JOIN jsonb_populate_recordset(NULL::public."Recipe", recipe_data) AS expected
      ON expected."name" = recipe."name"
    JOIN public."RecipeIngredient" AS ingredient
      ON ingredient."recipeId" = recipe."id"
    WHERE recipe."userId" IS NULL;

    IF actual_ingredient_count <> 60 THEN
        RAISE EXCEPTION 'Post-seed verification expected 60 associated ingredients, found %.', actual_ingredient_count;
    END IF;

    IF EXISTS (
        SELECT 1
        FROM jsonb_to_recordset(ingredient_data) AS expected_ingredient(
            recipe_name text,
            "ingredientName" text,
            quantity double precision,
            unit text,
            "isOptional" boolean
        )
        JOIN public."Recipe" AS recipe
          ON recipe."name" = expected_ingredient.recipe_name
         AND recipe."userId" IS NULL
        LEFT JOIN public."RecipeIngredient" AS ingredient
          ON ingredient."recipeId" = recipe."id"
         AND ingredient."ingredientName" = expected_ingredient."ingredientName"
        WHERE ingredient."id" IS NULL
           OR ingredient."quantity" IS DISTINCT FROM expected_ingredient.quantity
           OR ingredient."unit" IS DISTINCT FROM expected_ingredient.unit
           OR ingredient."isOptional" IS DISTINCT FROM expected_ingredient."isOptional"
    ) THEN
        RAISE EXCEPTION 'Post-seed verification found missing or mismatched canonical ingredients.';
    END IF;
END
$recipe_seed$;

COMMIT;

WITH expected(name, expected_ingredients) AS (
    VALUES
        ('Banana Milk Smoothie', 2),
        ('Chicken Vegetable Rice', 4),
        ('Gotukola Mallum', 5),
        ('Hath Maluwa (Seven Vegetable Curry)', 12),
        ('Kiribath (Sri Lankan Milk Rice)', 4),
        ('Kola Kenda (Sri Lankan Herbal Porridge)', 5),
        ('Polos Curry (Young Jackfruit Curry)', 11),
        ('Sri Lankan Dhal Curry', 3),
        ('Sri Lankan Egg Fried Rice', 4),
        ('Sri Lankan Pittu', 4),
        ('Sri Lankan String Hoppers', 3),
        ('Vegetable Omelette', 3)
),
actual AS (
    SELECT
        expected.name,
        expected.expected_ingredients,
        COUNT(DISTINCT recipe."id") AS public_records,
        COUNT(DISTINCT recipe."id") FILTER (WHERE recipe."isActive" IS TRUE) AS active_records,
        COUNT(ingredient."id") AS actual_ingredient_rows
    FROM expected
    LEFT JOIN public."Recipe" AS recipe
      ON recipe."name" = expected.name
     AND recipe."userId" IS NULL
    LEFT JOIN public."RecipeIngredient" AS ingredient
      ON ingredient."recipeId" = recipe."id"
    GROUP BY expected.name, expected.expected_ingredients
)
SELECT
    name,
    expected_ingredients,
    public_records,
    active_records,
    actual_ingredient_rows,
    CASE
        WHEN public_records = 1
         AND active_records = 1
         AND actual_ingredient_rows = expected_ingredients
        THEN 'OK'
        ELSE 'CHECK'
    END AS status
FROM actual
ORDER BY name;

WITH expected(name, expected_ingredients) AS (
    VALUES
        ('Banana Milk Smoothie', 2),
        ('Chicken Vegetable Rice', 4),
        ('Gotukola Mallum', 5),
        ('Hath Maluwa (Seven Vegetable Curry)', 12),
        ('Kiribath (Sri Lankan Milk Rice)', 4),
        ('Kola Kenda (Sri Lankan Herbal Porridge)', 5),
        ('Polos Curry (Young Jackfruit Curry)', 11),
        ('Sri Lankan Dhal Curry', 3),
        ('Sri Lankan Egg Fried Rice', 4),
        ('Sri Lankan Pittu', 4),
        ('Sri Lankan String Hoppers', 3),
        ('Vegetable Omelette', 3)
),
actual AS (
    SELECT
        expected.name,
        expected.expected_ingredients,
        COUNT(DISTINCT recipe."id") AS public_records,
        COUNT(DISTINCT recipe."id") FILTER (WHERE recipe."isActive" IS TRUE) AS active_records,
        COUNT(ingredient."id") AS actual_ingredient_rows
    FROM expected
    LEFT JOIN public."Recipe" AS recipe
      ON recipe."name" = expected.name
     AND recipe."userId" IS NULL
    LEFT JOIN public."RecipeIngredient" AS ingredient
      ON ingredient."recipeId" = recipe."id"
    GROUP BY expected.name, expected.expected_ingredients
)
SELECT
    COUNT(*) AS expected_recipe_names,
    SUM(expected_ingredients) AS expected_ingredient_rows,
    SUM(public_records) AS public_recipe_records,
    SUM(active_records) AS active_public_recipe_records,
    SUM(actual_ingredient_rows) AS actual_ingredient_rows,
    COUNT(*) FILTER (
        WHERE public_records = 1
          AND active_records = 1
          AND actual_ingredient_rows = expected_ingredients
    ) AS recipes_with_expected_counts
FROM actual;
