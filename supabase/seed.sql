-- Local / staging seed data. Demo accounts sign in with a password: "tablimo-demo".
-- Awa signs in with her phone number (07 07 11 22 33), the others with their e-mail.

-- ---------------------------------------------------------------------------
-- Plans
-- ---------------------------------------------------------------------------
-- The single plan (Tablimo, 10 000 FCFA/mois) is created by migration 20261130000200_single_plan.sql.

-- ---------------------------------------------------------------------------
-- Demo users
-- ---------------------------------------------------------------------------
create function pg_temp.add_user(uid uuid, mail text, fullname text, phone text default null) returns void language sql as $$
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', mail,
    extensions.crypt('tablimo-demo', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_strip_nulls(jsonb_build_object('full_name', fullname, 'phone', phone)), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), uid, uid::text, jsonb_build_object('sub', uid::text, 'email', mail, 'email_verified', true), 'email', now(), now(), now());
$$;

select pg_temp.add_user('a0000000-0000-4000-8000-000000000001', 'admin@tablimo.test', 'Youssef (admin)');
select pg_temp.add_user('a0000000-0000-4000-8000-000000000002', 'p2250707112233@phone.tablimo.com', 'Awa Koné', '+2250707112233');
select pg_temp.add_user('a0000000-0000-4000-8000-000000000003', 'karim@tablimo.test', 'Karim Haddad');
select pg_temp.add_user('a0000000-0000-4000-8000-000000000004', 'marie@tablimo.test', 'Marie-Laure Yao');
select pg_temp.add_user('a0000000-0000-4000-8000-000000000005', 'koffi@tablimo.test', 'Koffi N''Guessan');

insert into public.platform_admins (user_id) values ('a0000000-0000-4000-8000-000000000001');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create function pg_temp.cat(r uuid, pos int, fr text, en text) returns uuid language sql as $$
  insert into public.categories (restaurant_id, position, name_fr, name_en) values (r, pos, fr, en) returning id;
$$;

-- variants: '[["Demi", "Half", 4000], ["Entier", "Whole", 7000]]'
create function pg_temp.dish(r uuid, c uuid, pos int, fr text, en text, dfr text, den text, price int,
  tags text[] default '{}', variants jsonb default null, avail boolean default true) returns uuid
language plpgsql as $$
declare d uuid; v jsonb; i int := 0;
begin
  insert into public.dishes (restaurant_id, category_id, position, name_fr, name_en, description_fr, description_en, price_fcfa, tags, available)
  values (r, c, pos, fr, en, dfr, den, price, tags, avail) returning id into d;
  if variants is not null then
    for v in select * from jsonb_array_elements(variants) loop
      insert into public.dish_variants (restaurant_id, dish_id, position, name_fr, name_en, price_fcfa)
      values (r, d, i, v ->> 0, v ->> 1, (v ->> 2)::int);
      i := i + 1;
    end loop;
  end if;
  return d;
end $$;

create function pg_temp.hours(r uuid, days int[], o time, c time) returns void language sql as $$
  insert into public.opening_hours (restaurant_id, weekday, opens_at, closes_at)
  select r, d, o, c from unnest(days) d;
$$;

-- ---------------------------------------------------------------------------
-- 1. Maquis — Chez Tantie Awa (Marcory)
-- ---------------------------------------------------------------------------
do $$
declare
  r uuid := 'b0000000-0000-4000-8000-000000000001';
  c uuid; kedjenou uuid;
begin
  insert into public.restaurants (id, slug, name, tagline_fr, tagline_en, cuisine, accent_color, whatsapp, phone, address, maps_url, latitude, longitude, published, status, plan_id)
  values (r, 'chez-tantie-awa', 'Chez Tantie Awa', 'Le vrai goût du maquis ivoirien', 'Authentic Ivorian maquis flavours', 'Maquis ivoirien',
    '#D35400', '+2250707112233', '+2250707112233', 'Rue Pierre et Marie Curie, Zone 4C, Marcory',
    'https://maps.google.com/?q=5.2950,-3.9900', 5.2950, -3.9900, true, 'active', 'tablimo');
  insert into public.memberships (restaurant_id, user_id, role) values
    (r, 'a0000000-0000-4000-8000-000000000002', 'owner');
  insert into public.branches (restaurant_id, name, slug, address, is_main) values (r, 'Marcory', 'marcory', 'Zone 4C, Marcory', true);

  c := pg_temp.cat(r, 1, 'Grillades', 'Grills');
  perform pg_temp.dish(r, c, 1, 'Poulet braisé', 'Braised chicken', 'Poulet bicyclette mariné, braisé au feu de bois, servi avec oignons et piment.', 'Free-range chicken marinated and wood-fire grilled, with onions and chili.', null, '{popular,spicy}', '[["Demi", "Half", 4000], ["Entier", "Whole", 7000]]');
  perform pg_temp.dish(r, c, 2, 'Poisson thon braisé', 'Grilled tuna', 'Thon entier braisé, sauce tomate-oignon, attiéké en option.', 'Whole grilled tuna with tomato-onion sauce.', 5000, '{popular}');
  perform pg_temp.dish(r, c, 3, 'Carpe braisée', 'Grilled tilapia', 'Carpe fraîche braisée, marinade maison au gingembre et à l''ail.', 'Fresh tilapia with house ginger-garlic marinade.', null, '{}', '[["Moyenne", "Medium", 5000], ["Grande", "Large", 7000]]');
  perform pg_temp.dish(r, c, 4, 'Choukouya de mouton', 'Lamb choukouya', 'Mouton grillé en morceaux, oignons, piment et épices kankankan.', 'Grilled lamb pieces with onions and kankankan spice.', 4000, '{spicy}');
  perform pg_temp.dish(r, c, 5, 'Brochettes de bœuf', 'Beef skewers', '3 brochettes marinées, servies avec frites d''igname.', '3 marinated skewers with yam fries.', 2000, '{}');

  c := pg_temp.cat(r, 2, 'Plats ivoiriens', 'Ivorian dishes');
  perform pg_temp.dish(r, c, 1, 'Garba', 'Garba', 'Attiéké, thon frit, piment cru et oignons. Le classique d''Abidjan.', 'Attiéké with fried tuna, raw chili and onions. The Abidjan classic.', 1000, '{popular,spicy}');
  kedjenou := pg_temp.dish(r, c, 2, 'Kedjenou de poulet', 'Chicken kedjenou', 'Poulet mijoté à l''étouffée dans la canari avec légumes, servi avec attiéké.', 'Chicken slow-cooked in a clay pot with vegetables, served with attiéké.', 5500, '{house}');
  perform pg_temp.dish(r, c, 3, 'Attiéké poisson braisé', 'Attiéké with grilled fish', 'Attiéké frais, poisson braisé du jour, sauce tomate.', 'Fresh attiéké with the grilled fish of the day.', 4500, '{}');
  perform pg_temp.dish(r, c, 4, 'Sauce graine & riz', 'Palm nut soup & rice', 'Sauce graine au poisson fumé et viande de bœuf.', 'Palm nut soup with smoked fish and beef.', 3500, '{}');
  perform pg_temp.dish(r, c, 5, 'Foutou banane sauce claire', 'Plantain foutou, light soup', 'Foutou banane, sauce claire au poulet et aubergines.', 'Pounded plantain with light chicken and eggplant soup.', 4000, '{}', null, false);
  perform pg_temp.dish(r, c, 6, 'Placali sauce kplala', 'Placali with kplala sauce', 'Placali, sauce kplala (feuilles de jute) au crabe.', 'Cassava dough with jute-leaf and crab sauce.', 3000, '{}');
  perform pg_temp.dish(r, c, 7, 'Alloco poulet', 'Alloco & chicken', 'Bananes plantain frites et cuisse de poulet braisée.', 'Fried plantain with a grilled chicken leg.', 3500, '{popular}');

  c := pg_temp.cat(r, 3, 'Accompagnements', 'Sides');
  perform pg_temp.dish(r, c, 1, 'Attiéké', 'Attiéké', 'Semoule de manioc fermentée, légère et parfumée.', 'Light, fragrant fermented cassava semolina.', 500, '{vegetarian}');
  perform pg_temp.dish(r, c, 2, 'Alloco', 'Fried plantain', 'Bananes plantains mûres frites, dorées et fondantes.', 'Ripe plantains fried until golden and soft.', 1000, '{vegetarian}');
  perform pg_temp.dish(r, c, 3, 'Frites d''igname', 'Yam fries', 'Igname coupée en bâtonnets et frite, croustillante.', 'Crispy fried yam sticks.', 1000, '{vegetarian}');
  perform pg_temp.dish(r, c, 4, 'Riz blanc', 'White rice', 'Riz parfumé cuit nature, parfait avec une sauce.', 'Plain fragrant rice, perfect with any sauce.', 500, '{vegetarian}');

  c := pg_temp.cat(r, 4, 'Boissons', 'Drinks');
  perform pg_temp.dish(r, c, 1, 'Bissap maison', 'Homemade bissap', 'Jus d''hibiscus frais, menthe et gingembre.', 'Fresh hibiscus juice with mint and ginger.', 500, '{house,vegetarian}');
  perform pg_temp.dish(r, c, 2, 'Gnamakoudji', 'Ginger juice', 'Jus de gingembre pressé, citron et ananas.', 'Fresh ginger juice with lemon and pineapple.', 500, '{house,vegetarian}');
  perform pg_temp.dish(r, c, 3, 'Flag', 'Flag beer', 'Bière locale bien fraîche.', 'Ice-cold local beer.', null, '{}', '[["33 cl", "33 cl", 700], ["65 cl", "65 cl", 1000]]');
  perform pg_temp.dish(r, c, 4, 'Bock', 'Bock beer', 'Bière blonde ivoirienne bien fraîche, 65 cl.', 'Ice-cold Ivorian lager, 65 cl.', 1000, '{}');
  perform pg_temp.dish(r, c, 5, 'Coca-Cola', 'Coca-Cola', 'Bouteille 33 cl servie bien fraîche.', '33 cl bottle, served ice-cold.', 600, '{}');
  perform pg_temp.dish(r, c, 6, 'Eau minérale', 'Mineral water', 'Eau minérale plate, servie fraîche.', 'Still mineral water, served chilled.', null, '{}', '[["Petite", "Small", 300], ["Grande", "Large", 600]]');

  insert into public.daily_specials (restaurant_id, valid_on, dish_id, title_fr, title_en, description_fr, description_en, price_fcfa)
  select r, d, kedjenou, 'Formule Kedjenou', 'Kedjenou set menu', 'Kedjenou de poulet + attiéké + bissap', 'Chicken kedjenou + attiéké + bissap', 5000
  from generate_series(current_date - 1, current_date + 7, interval '1 day') d;

  -- Several dishes of the day (a list on the menu).
  insert into public.daily_specials (restaurant_id, valid_on, dish_id, title_fr, title_en, description_fr, description_en, price_fcfa, position)
  select r, d, x.dish, x.fr, x.en, x.dfr, x.den, x.price, x.pos
  from generate_series(current_date - 1, current_date + 7, interval '1 day') d,
  lateral (values
    ((select id from public.dishes where restaurant_id = r and name_fr = 'Attiéké poisson braisé'), 'Attiéké poisson du jour', 'Fish of the day with attiéké', 'Poisson braisé du marché, attiéké, sauce tomate', 'Market fish, attiéké, tomato sauce', 4000, 2),
    ((select id from public.dishes where restaurant_id = r and name_fr = 'Garba'), 'Garba spécial', 'Special garba', 'Attiéké, thon frit, œuf et piment', 'Attiéké, fried tuna, egg and chilli', 1500, 3)
  ) as x(dish, fr, en, dfr, den, price, pos);

  perform pg_temp.hours(r, '{0,1,2,3,6}', '11:00', '23:30');
  perform pg_temp.hours(r, '{4,5}', '11:00', '01:00');
end $$;

-- ---------------------------------------------------------------------------
-- 2. Lebanese — Le Cèdre (Zone 4) — table QR codes, 2 branches
-- ---------------------------------------------------------------------------
do $$
declare
  r uuid := 'b0000000-0000-4000-8000-000000000002';
  c uuid; mixed uuid;
begin
  insert into public.restaurants (id, slug, name, tagline_fr, tagline_en, cuisine, accent_color, whatsapp, phone, address, maps_url, latitude, longitude, published, status, plan_id)
  values (r, 'le-cedre', 'Le Cèdre', 'Cuisine libanaise généreuse depuis 1998', 'Generous Lebanese cooking since 1998', 'Libanais',
    '#1F6F50', '+2250505223344', '+2250505223344', 'Boulevard de Marseille, Zone 4, Marcory',
    'https://maps.google.com/?q=5.2890,-3.9820', 5.2890, -3.9820, true, 'active', 'tablimo');
  insert into public.memberships (restaurant_id, user_id, role) values (r, 'a0000000-0000-4000-8000-000000000003', 'owner');
  insert into public.branches (restaurant_id, name, slug, address, is_main) values
    (r, 'Zone 4', 'zone-4', 'Boulevard de Marseille, Zone 4', true),
    (r, 'Cocody Riviera', 'riviera', 'Riviera 2, Cocody', false);

  c := pg_temp.cat(r, 1, 'Mezzés froids', 'Cold mezze');
  perform pg_temp.dish(r, c, 1, 'Houmous', 'Hummus', 'Purée de pois chiches, tahiné, citron, huile d''olive.', 'Chickpea purée, tahini, lemon, olive oil.', 3000, '{vegetarian,popular}');
  perform pg_temp.dish(r, c, 2, 'Moutabal', 'Moutabal', 'Caviar d''aubergine fumée au tahiné.', 'Smoky eggplant dip with tahini.', 3000, '{vegetarian}');
  perform pg_temp.dish(r, c, 3, 'Taboulé', 'Tabbouleh', 'Persil, menthe, tomate, boulgour, citron.', 'Parsley, mint, tomato, bulgur, lemon.', 3500, '{vegan}');
  perform pg_temp.dish(r, c, 4, 'Fattouche', 'Fattoush', 'Salade croquante, pain grillé, sumac, mélasse de grenade.', 'Crunchy salad, toasted bread, sumac, pomegranate molasses.', 3500, '{vegan}');

  c := pg_temp.cat(r, 2, 'Mezzés chauds', 'Hot mezze');
  perform pg_temp.dish(r, c, 1, 'Falafels', 'Falafel', '6 pièces, sauce tarator.', '6 pieces with tarator sauce.', 3500, '{vegan,popular}');
  perform pg_temp.dish(r, c, 2, 'Kebbé', 'Kibbeh', '4 boulettes de boulgour farcies à la viande et aux pignons.', '4 bulgur croquettes stuffed with meat and pine nuts.', 4000, '{}');
  perform pg_temp.dish(r, c, 3, 'Rakakat', 'Rakakat', 'Rouleaux croustillants au fromage.', 'Crispy cheese rolls.', 3500, '{vegetarian}');

  c := pg_temp.cat(r, 3, 'Chawarmas', 'Shawarma');
  perform pg_temp.dish(r, c, 1, 'Chawarma poulet', 'Chicken shawarma', 'Poulet mariné, toum (crème d''ail), cornichons, frites.', 'Marinated chicken, toum garlic sauce, pickles, fries.', null, '{popular,halal}', '[["Sandwich", "Sandwich", 2500], ["Assiette", "Plate", 6000]]');
  perform pg_temp.dish(r, c, 2, 'Chawarma bœuf', 'Beef shawarma', 'Bœuf mariné, tahiné, tomates, oignons persillés.', 'Marinated beef, tahini, tomato, parsley onions.', null, '{halal}', '[["Sandwich", "Sandwich", 3000], ["Assiette", "Plate", 7000]]');

  c := pg_temp.cat(r, 4, 'Grillades', 'Grills');
  perform pg_temp.dish(r, c, 1, 'Chich taouk', 'Shish taouk', 'Brochettes de poulet au citron et à l''ail, riz ou frites.', 'Lemon-garlic chicken skewers with rice or fries.', 7500, '{halal}');
  perform pg_temp.dish(r, c, 2, 'Kafta', 'Kafta', 'Viande hachée aux herbes grillée au charbon.', 'Charcoal-grilled herbed minced meat.', 7000, '{halal}');
  mixed := pg_temp.dish(r, c, 3, 'Grillade mixte', 'Mixed grill', 'Chich taouk, kafta et lahm méchoui pour les gourmands.', 'Shish taouk, kafta and lamb skewers for big appetites.', 12000, '{halal,house}');

  c := pg_temp.cat(r, 5, 'Desserts', 'Desserts');
  perform pg_temp.dish(r, c, 1, 'Baklawa', 'Baklava', 'Assortiment de 4 pâtisseries feuilletées aux pistaches.', '4 flaky pistachio pastries.', 2500, '{vegetarian}');
  perform pg_temp.dish(r, c, 2, 'Mouhallabié', 'Mouhalabieh', 'Flan au lait parfumé à la fleur d''oranger.', 'Orange-blossom milk pudding.', 2000, '{vegetarian}');

  c := pg_temp.cat(r, 6, 'Boissons', 'Drinks');
  perform pg_temp.dish(r, c, 1, 'Citronnade à la menthe', 'Mint lemonade', 'Citron pressé, menthe fraîche et une touche de fleur d''oranger.', 'Fresh lemon, mint and a hint of orange blossom.', 2000, '{vegan}');
  perform pg_temp.dish(r, c, 2, 'Ayran', 'Ayran', 'Boisson au yaourt salée.', 'Salted yoghurt drink.', 1500, '{vegetarian}');
  perform pg_temp.dish(r, c, 3, 'Cocktail de fruits frais', 'Fresh fruit cocktail', 'Mangue, ananas, fraise, selon la saison.', 'Mango, pineapple, strawberry — seasonal.', 2500, '{vegan}');

  insert into public.daily_specials (restaurant_id, valid_on, dish_id, title_fr, title_en, description_fr, description_en, price_fcfa)
  select r, d, mixed, 'Grillade mixte pour 2', 'Mixed grill for two', 'Grillade mixte, 2 mezzés au choix, 2 citronnades', 'Mixed grill, 2 mezze of your choice, 2 lemonades', 20000
  from generate_series(current_date - 1, current_date + 7, interval '1 day') d;

  perform pg_temp.hours(r, '{0,1,2,3,4,5,6}', '11:30', '23:00');

  insert into public.table_codes (restaurant_id, label, zone) values (r, 'T1', 'Salle'), (r, 'T2', 'Salle'), (r, 'TERRASSE', 'Terrasse');
  insert into public.subscriptions (restaurant_id, plan_id, status, starts_at, paid_until, amount_fcfa, payment_method, payment_reference, recorded_by, notes)
  values (r, 'tablimo', 'active', current_date - 10, current_date + 20, 10000, 'wave', 'WAVE-DEMO-0001', 'a0000000-0000-4000-8000-000000000001', 'Paiement reçu au restaurant');
end $$;

-- ---------------------------------------------------------------------------
-- 3. Café — Café du Plateau
-- ---------------------------------------------------------------------------
do $$
declare
  r uuid := 'b0000000-0000-4000-8000-000000000003';
  c uuid; formule uuid;
begin
  insert into public.restaurants (id, slug, name, tagline_fr, tagline_en, cuisine, accent_color, whatsapp, phone, address, maps_url, latitude, longitude, published, status, plan_id)
  values (r, 'cafe-du-plateau', 'Café du Plateau', 'Café, viennoiseries & jus frais au cœur du Plateau', 'Coffee, pastries & fresh juice in the heart of Plateau', 'Café',
    '#6B4226', '+2250101334455', '+2250101334455', 'Avenue Chardy, Plateau',
    'https://maps.google.com/?q=5.3230,-4.0170', 5.3230, -4.0170, true, 'active', 'tablimo');
  insert into public.memberships (restaurant_id, user_id, role) values (r, 'a0000000-0000-4000-8000-000000000004', 'owner');
  insert into public.branches (restaurant_id, name, slug, address, is_main) values (r, 'Plateau', 'plateau', 'Avenue Chardy', true);

  c := pg_temp.cat(r, 1, 'Cafés & thés', 'Coffee & tea');
  perform pg_temp.dish(r, c, 1, 'Expresso', 'Espresso', 'Café 100 % arabica, torréfié à Abidjan.', '100% arabica, roasted in Abidjan.', 1500, '{}');
  perform pg_temp.dish(r, c, 2, 'Cappuccino', 'Cappuccino', 'Espresso, lait mousseux et une pointe de cacao.', 'Espresso, foamed milk and a dusting of cocoa.', null, '{popular}', '[["Normal", "Regular", 2500], ["Grand", "Large", 3000]]');
  perform pg_temp.dish(r, c, 3, 'Café Touba', 'Touba coffee', 'Café épicé au poivre de Guinée.', 'Coffee spiced with grains of Selim.', 1000, '{house}');
  perform pg_temp.dish(r, c, 4, 'Thé à la menthe', 'Mint tea', 'Thé vert infusé à la menthe fraîche, sucré à votre goût.', 'Green tea brewed with fresh mint, sweetened to taste.', 1500, '{vegan}');
  perform pg_temp.dish(r, c, 5, 'Chocolat chaud', 'Hot chocolate', 'Cacao ivoirien, lait entier.', 'Ivorian cocoa, whole milk.', 2500, '{vegetarian}');

  c := pg_temp.cat(r, 2, 'Petit-déjeuner', 'Breakfast');
  formule := pg_temp.dish(r, c, 1, 'Formule petit-déj', 'Breakfast set', 'Boisson chaude, jus frais, viennoiserie et tartine.', 'Hot drink, fresh juice, pastry and toast.', 4500, '{popular}');
  perform pg_temp.dish(r, c, 2, 'Croissant', 'Croissant', 'Croissant pur beurre, cuit chaque matin.', 'All-butter croissant, baked every morning.', 800, '{vegetarian}');
  perform pg_temp.dish(r, c, 3, 'Pain au chocolat', 'Chocolate croissant', 'Pâte feuilletée pur beurre et deux barres de chocolat.', 'All-butter pastry with two bars of chocolate.', 900, '{vegetarian}');
  perform pg_temp.dish(r, c, 4, 'Omelette complète', 'Full omelette', 'Œufs, fromage, jambon de dinde, pain grillé.', 'Eggs, cheese, turkey ham, toast.', 3000, '{}');

  c := pg_temp.cat(r, 3, 'Jus frais', 'Fresh juices');
  perform pg_temp.dish(r, c, 1, 'Jus de gingembre', 'Ginger juice', 'Gingembre frais pressé, citron vert et miel. Ça pique !', 'Fresh-pressed ginger, lime and honey. It has a kick!', 1500, '{vegan,spicy}');
  perform pg_temp.dish(r, c, 2, 'Jus d''ananas', 'Pineapple juice', 'Ananas de Bonoua pressé minute.', 'Freshly pressed Bonoua pineapple.', 2000, '{vegan}');
  perform pg_temp.dish(r, c, 3, 'Smoothie mangue-passion', 'Mango-passion smoothie', 'Mangue et fruit de la passion mixés, sans sucre ajouté.', 'Blended mango and passion fruit, no added sugar.', 3000, '{vegan,new}');

  c := pg_temp.cat(r, 4, 'Pâtisseries', 'Pastries');
  perform pg_temp.dish(r, c, 1, 'Cake banane', 'Banana cake', 'Moelleux à la banane mûre, part généreuse.', 'Moist ripe-banana cake, generous slice.', 1500, '{vegetarian}');
  perform pg_temp.dish(r, c, 2, 'Tarte coco', 'Coconut tart', 'Tarte sablée garnie de noix de coco fraîche râpée.', 'Shortcrust tart filled with fresh grated coconut.', 2000, '{vegetarian}', null, false);

  insert into public.daily_specials (restaurant_id, valid_on, dish_id, title_fr, title_en, description_fr, description_en, price_fcfa)
  select r, d, formule, 'Formule du matin', 'Morning set', 'Jusqu''à 11 h : cappuccino + croissant + jus d''ananas', 'Until 11am: cappuccino + croissant + pineapple juice', 4000
  from generate_series(current_date - 1, current_date + 7, interval '1 day') d;

  perform pg_temp.hours(r, '{0,1,2,3,4}', '07:00', '19:00');
  perform pg_temp.hours(r, '{5}', '08:00', '15:00');
end $$;

-- A little demo traffic for the stats screens.
insert into public.daily_counters (restaurant_id, day, metric, count)
select r.id, d::date, m.metric, (m.lo + floor(random() * m.spread))::int
from public.restaurants r
cross join generate_series(current_date - 13, current_date, interval '1 day') d
cross join (values ('menu_view'::public.counter_metric, 40, 120), ('whatsapp_tap'::public.counter_metric, 3, 15)) m(metric, lo, spread);

insert into public.daily_counters (restaurant_id, day, metric, dish_id, count)
select d.restaurant_id, g::date, 'dish_view', d.id, (2 + floor(random() * 25))::int
from public.dishes d
cross join generate_series(current_date - 13, current_date, interval '1 day') g
where random() < 0.6;

insert into public.daily_counters (restaurant_id, day, metric, table_label, count)
select 'b0000000-0000-4000-8000-000000000002', g::date, 'menu_view', t.label, (3 + floor(random() * 20))::int
from public.table_codes t
cross join generate_series(current_date - 13, current_date, interval '1 day') g
where t.restaurant_id = 'b0000000-0000-4000-8000-000000000002';

insert into public.daily_counters (restaurant_id, day, metric, count)
select r.id, g::date, m.metric, (1 + floor(random() * 8))::int
from public.restaurants r
cross join generate_series(current_date - 13, current_date, interval '1 day') g
cross join (values ('share'::public.counter_metric), ('call_tap'::public.counter_metric), ('maps_tap'::public.counter_metric)) m(metric);

-- Le Cèdre uses the dark menu theme.
update public.restaurants set menu_theme = 'dark' where slug = 'le-cedre';

-- Demo subscriptions: the maquis and the café pay by Wave / Orange Money.
insert into public.subscriptions (restaurant_id, plan_id, status, starts_at, paid_until, amount_fcfa, payment_method, payment_reference, recorded_by)
values
  ('b0000000-0000-4000-8000-000000000001', 'tablimo', 'active', current_date - 12, current_date + 18, 10000, 'wave', 'WAVE-DEMO-0002', 'a0000000-0000-4000-8000-000000000001'),
  ('b0000000-0000-4000-8000-000000000003', 'tablimo', 'active', current_date - 25, current_date + 4, 10000, 'orange_money', 'OM-DEMO-0003', 'a0000000-0000-4000-8000-000000000001');

-- ---------------------------------------------------------------------------
-- Arabic translations (all three demo menus)
-- ---------------------------------------------------------------------------
create function pg_temp.ar(r uuid, fr text, nm text, descr text default null) returns void language sql as $$
  update public.dishes set name_ar = nm, description_ar = coalesce(descr, description_ar) where restaurant_id = r and name_fr = fr;
$$;
create function pg_temp.arc(r uuid, fr text, nm text) returns void language sql as $$
  update public.categories set name_ar = nm where restaurant_id = r and name_fr = fr;
$$;
create function pg_temp.arv(r uuid, fr text, nm text) returns void language sql as $$
  update public.dish_variants set name_ar = nm where restaurant_id = r and name_fr = fr;
$$;

do $$
declare
  m uuid := 'b0000000-0000-4000-8000-000000000001';
  l uuid := 'b0000000-0000-4000-8000-000000000002';
  c uuid := 'b0000000-0000-4000-8000-000000000003';
begin
  -- Maquis — Chez Tantie Awa
  update public.restaurants set tagline_ar = 'الطعم الحقيقي للماكي الإيفواري' where id = m;
  perform pg_temp.arc(m, 'Grillades', 'مشاوي');
  perform pg_temp.arc(m, 'Plats ivoiriens', 'أطباق إيفوارية');
  perform pg_temp.arc(m, 'Accompagnements', 'أطباق جانبية');
  perform pg_temp.arc(m, 'Boissons', 'مشروبات');
  perform pg_temp.ar(m, 'Poulet braisé', 'دجاج مشوي', 'دجاج بلدي متبّل ومشوي على الحطب، مع البصل والفلفل الحار.');
  perform pg_temp.ar(m, 'Poisson thon braisé', 'سمك تونة مشوي', 'تونة كاملة مشوية مع صلصة الطماطم والبصل.');
  perform pg_temp.ar(m, 'Carpe braisée', 'سمك بلطي مشوي', 'سمك طازج بتتبيلة الزنجبيل والثوم.');
  perform pg_temp.ar(m, 'Choukouya de mouton', 'شوكويا لحم غنم', 'قطع لحم غنم مشوية مع البصل والفلفل والبهارات.');
  perform pg_temp.ar(m, 'Brochettes de bœuf', 'أسياخ لحم بقر', '3 أسياخ متبّلة مع بطاطا اليام المقلية.');
  perform pg_temp.ar(m, 'Garba', 'غاربا', 'أتيكيه مع تونة مقلية وفلفل حار وبصل. الطبق الكلاسيكي في أبيدجان.');
  perform pg_temp.ar(m, 'Kedjenou de poulet', 'كيدجينو دجاج', 'دجاج مطهو ببطء في قدر فخاري مع الخضار، يُقدَّم مع الأتيكيه.');
  perform pg_temp.ar(m, 'Attiéké poisson braisé', 'أتيكيه مع سمك مشوي', 'أتيكيه طازج مع سمك اليوم المشوي وصلصة الطماطم.');
  perform pg_temp.ar(m, 'Sauce graine & riz', 'صلصة النخيل مع أرز', 'صلصة ثمار النخيل مع سمك مدخّن ولحم بقر.');
  perform pg_temp.ar(m, 'Foutou banane sauce claire', 'فوتو موز مع صلصة خفيفة', 'موز مهروس مع صلصة دجاج خفيفة وباذنجان.');
  perform pg_temp.ar(m, 'Placali sauce kplala', 'بلاكالي بصلصة كبلالا', 'عجينة الكسافا مع صلصة أوراق الجوت والسلطعون.');
  perform pg_temp.ar(m, 'Alloco poulet', 'ألوكو مع دجاج', 'موز الجنة المقلي مع فخذ دجاج مشوي.');
  perform pg_temp.ar(m, 'Attiéké', 'أتيكيه', 'سميد الكسافا المخمّر، خفيف وعطري.');
  perform pg_temp.ar(m, 'Alloco', 'ألوكو (موز مقلي)', 'موز الجنة الناضج مقلي حتى يصبح ذهبياً وطرياً.');
  perform pg_temp.ar(m, 'Frites d''igname', 'بطاطا اليام المقلية', 'أصابع اليام المقلية المقرمشة.');
  perform pg_temp.ar(m, 'Riz blanc', 'أرز أبيض', 'أرز عطري مطهو بدون إضافات، مثالي مع الصلصة.');
  perform pg_temp.ar(m, 'Bissap maison', 'بيساب منزلي', 'عصير الكركديه الطازج بالنعناع والزنجبيل.');
  perform pg_temp.ar(m, 'Gnamakoudji', 'عصير الزنجبيل', 'زنجبيل معصور مع الليمون والأناناس.');
  perform pg_temp.ar(m, 'Flag', 'بيرة فلاغ', 'بيرة محلية باردة جداً.');
  perform pg_temp.ar(m, 'Bock', 'بيرة بوك', 'بيرة إيفوارية شقراء باردة، 65 سل.');
  perform pg_temp.ar(m, 'Coca-Cola', 'كوكا كولا', 'زجاجة 33 سل تقدَّم باردة.');
  perform pg_temp.ar(m, 'Eau minérale', 'مياه معدنية', 'مياه معدنية غير غازية، تقدَّم باردة.');
  perform pg_temp.arv(m, 'Demi', 'نصف');
  perform pg_temp.arv(m, 'Entier', 'كامل');
  perform pg_temp.arv(m, 'Moyenne', 'وسط');
  perform pg_temp.arv(m, 'Grande', 'كبيرة');
  perform pg_temp.arv(m, 'Petite', 'صغيرة');
  perform pg_temp.arv(m, '33 cl', '33 سل');
  perform pg_temp.arv(m, '65 cl', '65 سل');
  update public.daily_specials set title_ar = 'وجبة كيدجينو', description_ar = 'كيدجينو دجاج + أتيكيه + بيساب' where restaurant_id = m and title_fr = 'Formule Kedjenou';
  update public.daily_specials set title_ar = 'أتيكيه وسمك اليوم', description_ar = 'سمك مشوي من السوق، أتيكيه، صلصة طماطم' where restaurant_id = m and title_fr = 'Attiéké poisson du jour';
  update public.daily_specials set title_ar = 'غاربا خاص', description_ar = 'أتيكيه، تونة مقلية، بيض وفلفل حار' where restaurant_id = m and title_fr = 'Garba spécial';

  -- Lebanese — Le Cèdre
  update public.restaurants set tagline_ar = 'مطبخ لبناني سخي منذ 1998', default_locale = 'fr' where id = l;
  perform pg_temp.arc(l, 'Mezzés froids', 'مقبلات باردة');
  perform pg_temp.arc(l, 'Mezzés chauds', 'مقبلات ساخنة');
  perform pg_temp.arc(l, 'Chawarmas', 'شاورما');
  perform pg_temp.arc(l, 'Grillades', 'مشاوي');
  perform pg_temp.arc(l, 'Desserts', 'حلويات');
  perform pg_temp.arc(l, 'Boissons', 'مشروبات');
  perform pg_temp.ar(l, 'Houmous', 'حمّص', 'حمّص مطحون بالطحينة والليمون وزيت الزيتون.');
  perform pg_temp.ar(l, 'Moutabal', 'متبّل', 'باذنجان مدخّن بالطحينة.');
  perform pg_temp.ar(l, 'Taboulé', 'تبّولة', 'بقدونس، نعناع، طماطم، برغل، ليمون.');
  perform pg_temp.ar(l, 'Fattouche', 'فتّوش', 'سلطة مقرمشة، خبز محمّص، سمّاق، دبس الرمّان.');
  perform pg_temp.ar(l, 'Falafels', 'فلافل', '6 قطع مع صلصة الطراطور.');
  perform pg_temp.ar(l, 'Kebbé', 'كبّة', '4 أقراص برغل محشوة باللحم والصنوبر.');
  perform pg_temp.ar(l, 'Rakakat', 'رقاقات', 'لفائف مقرمشة بالجبنة.');
  perform pg_temp.ar(l, 'Chawarma poulet', 'شاورما دجاج', 'دجاج متبّل، ثوم، مخلل، بطاطا مقلية.');
  perform pg_temp.ar(l, 'Chawarma bœuf', 'شاورما لحمة', 'لحم متبّل، طحينة، طماطم، بصل بالبقدونس.');
  perform pg_temp.ar(l, 'Chich taouk', 'شيش طاووق', 'أسياخ دجاج بالليمون والثوم، مع أرز أو بطاطا.');
  perform pg_temp.ar(l, 'Kafta', 'كفتة', 'لحم مفروم بالأعشاب مشوي على الفحم.');
  perform pg_temp.ar(l, 'Grillade mixte', 'مشاوي مشكّلة', 'شيش طاووق وكفتة ولحم مشوي لأصحاب الشهية.');
  perform pg_temp.ar(l, 'Baklawa', 'بقلاوة', '4 قطع بقلاوة بالفستق.');
  perform pg_temp.ar(l, 'Mouhallabié', 'مهلّبية', 'مهلّبية بماء الزهر.');
  perform pg_temp.ar(l, 'Citronnade à la menthe', 'ليموناضة بالنعناع', 'ليمون معصور ونعناع طازج ولمسة من ماء الزهر.');
  perform pg_temp.ar(l, 'Ayran', 'عيران', 'مشروب لبن مالح.');
  perform pg_temp.ar(l, 'Cocktail de fruits frais', 'كوكتيل فواكه طازجة', 'مانجو، أناناس، فراولة حسب الموسم.');
  perform pg_temp.arv(l, 'Sandwich', 'سندويش');
  perform pg_temp.arv(l, 'Assiette', 'صحن');
  update public.daily_specials set title_ar = 'مشاوي مشكّلة لشخصين', description_ar = 'مشاوي مشكّلة، مقبّلتان من اختيارك، ليموناضتان' where restaurant_id = l;

  -- Café — Café du Plateau
  update public.restaurants set tagline_ar = 'قهوة ومعجّنات وعصائر طازجة في قلب بلاتو' where id = c;
  perform pg_temp.arc(c, 'Cafés & thés', 'قهوة وشاي');
  perform pg_temp.arc(c, 'Petit-déjeuner', 'فطور');
  perform pg_temp.arc(c, 'Jus frais', 'عصائر طازجة');
  perform pg_temp.arc(c, 'Pâtisseries', 'حلويات');
  perform pg_temp.ar(c, 'Expresso', 'إسبريسو', 'قهوة أرابيكا 100%، محمّصة في أبيدجان.');
  perform pg_temp.ar(c, 'Cappuccino', 'كابتشينو', 'إسبريسو مع حليب رغوي ورشة كاكاو.');
  perform pg_temp.ar(c, 'Café Touba', 'قهوة توبا', 'قهوة متبّلة بفلفل غينيا.');
  perform pg_temp.ar(c, 'Thé à la menthe', 'شاي بالنعناع', 'شاي أخضر منقوع بالنعناع الطازج، يُحلّى حسب الرغبة.');
  perform pg_temp.ar(c, 'Chocolat chaud', 'شوكولا ساخنة', 'كاكاو إيفواري وحليب كامل الدسم.');
  perform pg_temp.ar(c, 'Formule petit-déj', 'وجبة الفطور', 'مشروب ساخن، عصير طازج، معجّنات وخبز محمّص.');
  perform pg_temp.ar(c, 'Croissant', 'كرواسون', 'كرواسون بالزبدة الطبيعية، يُخبز كل صباح.');
  perform pg_temp.ar(c, 'Pain au chocolat', 'كرواسون بالشوكولا', 'عجينة مورّقة بالزبدة مع قطعتين من الشوكولا.');
  perform pg_temp.ar(c, 'Omelette complète', 'أومليت كاملة', 'بيض، جبنة، لحم ديك رومي، خبز محمّص.');
  perform pg_temp.ar(c, 'Jus de gingembre', 'عصير الزنجبيل', 'زنجبيل طازج معصور مع الليمون الأخضر والعسل. لاذع!');
  perform pg_temp.ar(c, 'Jus d''ananas', 'عصير أناناس', 'أناناس بونوا معصور في الحال.');
  perform pg_temp.ar(c, 'Smoothie mangue-passion', 'سموذي مانجو وفاكهة العاطفة', 'مانجو وفاكهة العاطفة مخفوقة، بدون سكر مضاف.');
  perform pg_temp.ar(c, 'Cake banane', 'كيك الموز', 'كيك طري بالموز الناضج، قطعة سخية.');
  perform pg_temp.ar(c, 'Tarte coco', 'تارت جوز الهند', 'تارت بعجينة هشة محشوة بجوز الهند الطازج المبشور.');
  perform pg_temp.arv(c, 'Normal', 'عادي');
  perform pg_temp.arv(c, 'Grand', 'كبير');
  update public.daily_specials set title_ar = 'وجبة الصباح', description_ar = 'حتى الساعة 11: كابتشينو + كرواسون + عصير أناناس' where restaurant_id = c;
end $$;
